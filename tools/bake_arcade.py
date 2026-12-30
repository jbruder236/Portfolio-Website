"""Regenerate the optional static contact lightmap from the browser meshes.

Development tool only. Requires Python 3.12, numpy, scipy, xatlas, embreex,
playwright with Chromium and ImageMagick. Run after changing cabinet geometry.
The static export already includes its outputs.
"""

from base64 import b64decode
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from gzip import compress
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from multiprocessing import get_context
from os import cpu_count
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from threading import Thread

import numpy as np
import xatlas
from build_portfolio import FILES, ROOT
from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene
from playwright.sync_api import sync_playwright
from scipy import ndimage

OUT = ROOT / "portfolio" / "arcade"
SAMPLES = 128

EXTRACT = """
async () => {
 const T = await import("./web/vendor/three.module.min.js");
 const { makeCabinet } = await import("./portfolio/arcade/cabinet.js");
 const { surfaces } = await import("./portfolio/arcade/occlusion.js");
 const {root} = makeCabinet({scene:new T.Scene(),renderer:{shadowMap:{}},refresh(){}});
 root.position.set(0,0,0);
 root.scale.setScalar(1);
 root.rotation.set(0,0,0);
 root.updateMatrixWorld();
 const parts=surfaces(root),counts=parts.map(o=>o.geometry.index.count);
 const coords=new Float32Array(counts.reduce((a,b)=>a+b,0)*6);
 const p=new T.Vector3(), n=new T.Vector3();
 let i=0;
 for(const o of parts){
   const {position,normal}=o.geometry.attributes;
   const m=new T.Matrix3().getNormalMatrix(o.matrixWorld);
   for(const vertex of o.geometry.index.array){
     p.fromBufferAttribute(position,vertex).applyMatrix4(o.matrixWorld).toArray(coords,i);
     n.fromBufferAttribute(normal,vertex).applyNormalMatrix(m).toArray(coords,i+3);
     i+=6;
   }
 }
 const bytes=new Uint8Array(coords.buffer);
 let raw="";
 for(let j=0;j<bytes.length;j+=32768)raw+=String.fromCharCode(...bytes.subarray(j,j+32768));
 return {counts,raw:btoa(raw)};
}
"""


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def extract():
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        for name in FILES:
            if (
                name.endswith((".js", ".webp"))
                and name != "portfolio/arcade/visibility.webp"
            ):
                target = Path(tmp, name)
                target.parent.mkdir(exist_ok=True, parents=True)
                target.write_bytes((ROOT / name).read_bytes())
        Path(tmp, "index.html").write_text("<!doctype html><title>Cabinet</title>")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=tmp))
        with server:
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                browser = pw.chromium.launch()
                page = browser.new_page()
                page.goto(f"http://127.0.0.1:{server.server_port}/")
                pack = page.evaluate(EXTRACT)
                browser.close()
            finally:
                server.shutdown()
    counts = np.array(pack["counts"], dtype="<u4")
    data = np.frombuffer(b64decode(pack["raw"]), dtype="<f4").reshape(-1, 3, 6)
    return counts, data


def unwrap(tri):
    vertices, indices = np.unique(
        np.round(tri.reshape(-1, 6), 4), axis=0, return_inverse=True
    )
    faces = indices.reshape(-1, 3).astype("uint32")
    atlas = xatlas.Atlas()
    atlas.add_mesh(vertices[:, :3].copy(), faces, vertices[:, 3:].copy())
    packing = xatlas.PackOptions()
    packing.padding = 3
    packing.resolution = 2870
    atlas.generate(pack_options=packing)
    assert atlas.atlas_count == 1
    mapping, triangles, tex = atlas[0]
    assert np.all(mapping[triangles] == faces)
    print("Atlas", atlas.width, atlas.height, atlas.chart_count, "charts", flush=True)
    return tex[triangles], (atlas.height, atlas.width)


def samples(uv, shape):
    # Pixel centres with barycentric coordinates within a nondegenerate face.
    h, w = shape
    pixels = uv * [w, h] - 0.5
    lo = np.maximum(np.ceil(pixels.min(axis=1)).astype(int), 0)
    hi = np.minimum(np.floor(pixels.max(axis=1)).astype(int), [w - 1, h - 1])
    valid = np.all(hi >= lo, axis=1)
    positions = np.zeros((h, w, 2), "f")
    owner = np.full((h, w), -1, "i")
    for i in np.flatnonzero(valid):
        (x0, y0), (x1, y1) = lo[i], hi[i]
        a, b, c = pixels[i]
        ux, uy = b - a
        vx, vy = c - a
        area = ux * vy - uy * vx
        if abs(area) < 1e-9:
            continue
        x = np.arange(x0, x1 + 1)[None, :] - a[0]
        y = np.arange(y0, y1 + 1)[:, None] - a[1]
        u = (x * vy - y * vx) / area
        v = (y * ux - x * uy) / area
        iy, ix = np.nonzero((u >= 0) & (v >= 0) & (u + v <= 1))
        owner[iy + y0, ix + x0] = i
        positions[iy + y0, ix + x0, 0] = u[iy, ix]
        positions[iy + y0, ix + x0, 1] = v[iy, ix]
    return owner, positions


def normalize(arr):
    return arr / np.maximum(np.linalg.norm(arr, axis=1)[:, None], 1e-7)


def prepare_tracer(vertices):
    # Each process owns its BVH and keeps the underlying mesh alive.
    global trace_scene, trace_mesh
    trace_scene = EmbreeScene()
    trace_mesh = TriangleMesh(trace_scene, vertices)


def trace(values, phi):
    normal = normalize(values[:, 3:])
    origin = np.ascontiguousarray(values[:, :3] + normal * 0.33, dtype="f")
    axis = np.zeros_like(normal)
    axis[:, 0] = 1
    axis[np.abs(normal[:, 0]) > 0.8] = (0, 1, 0)
    tangent = normalize(np.cross(axis, normal))
    bitangent = np.cross(normal, tangent)
    visibility = np.zeros(len(values), "f")
    for ray in range(SAMPLES):
        radius = np.sqrt((ray + 0.5) / SAMPLES)
        theta = phi + ray * 2.39996323
        direction = np.sqrt(1 - radius**2) * normal + radius * (
            np.sin(theta) * tangent + np.cos(theta) * bitangent
        )
        dist = trace_scene.run(origin, direction.astype("f"), query="DISTANCE")
        visibility += 1 - np.exp(-dist / 132)
    return 0.09 + 0.91 * visibility / SAMPLES


def bake(tri, uv, shape):
    owner, positions = samples(uv, shape)
    valid = np.flatnonzero(owner >= 0)
    print("Tracing", len(valid), "texels", flush=True)
    result = np.ones(shape, "f")
    rng = np.random.default_rng(1995)
    # Cosine-weighted hemisphere samples with an independent rotation per
    # texel. Distances in millimetres give finer contrast at contact points.
    workers = min(cpu_count() or 1, 4)
    with ProcessPoolExecutor(
        max_workers=workers,
        mp_context=get_context("spawn"),
        initializer=prepare_tracer,
        initargs=(tri[:, :, :3].copy(),),
    ) as pool:
        pending = []
        for start in range(0, len(valid), 100000):
            chunk = valid[start : start + 100000]
            rows = tri[owner.flat[chunk]]
            u, v = positions.reshape(-1, 2)[chunk].T
            weights = np.stack((1 - u - v, u, v), axis=1)
            values = np.einsum("ijk,ij->ik", rows, weights)
            phi = rng.random((len(rows), 1), dtype="f") * np.float32(2 * np.pi)
            pending.append((chunk, pool.submit(trace, values, phi)))
        done = 0
        for chunk, job in pending:
            result.flat[chunk] = job.result()
            done += len(chunk)
            if done % 500000 == 0 or done == len(valid):
                print(f"{done:,} texels", flush=True)
    # Extend edge colours into chart gutters for bilinear and mip sampling.
    outside = owner < 0
    near = ndimage.distance_transform_edt(
        outside, return_distances=False, return_indices=True
    )
    filled = result[tuple(near)]
    return np.rint(ndimage.gaussian_filter(filled, 0.62) * 255).astype("uint8")


def main():
    counts, tri = extract()
    cross = np.cross(tri[:, 1, :3] - tri[:, 0, :3], tri[:, 2, :3] - tri[:, 0, :3])
    visible = np.linalg.norm(cross, axis=1) > 1e-5
    print(len(tri), "triangles", visible.sum(), "non-degenerate", flush=True)
    uv, shape = unwrap(tri[visible])
    pixels = bake(tri[visible], uv, shape)
    packed = np.zeros((len(tri), 3, 2), dtype="<u2")
    packed[visible] = np.rint(np.clip(uv, 0, 1) * 65535)
    h, w = shape
    run(
        [
            "magick",
            "-size",
            f"{w}x{h}",
            "-depth",
            "8",
            "gray:-",
            "-quality",
            "95",
            str(OUT / "visibility.webp"),
        ],
        input=pixels.tobytes(),
        check=True,
    )
    (OUT / "corners.bin").write_bytes(
        compress(counts.tobytes() + packed.tobytes(), mtime=0)
    )


if __name__ == "__main__":
    main()
