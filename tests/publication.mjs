import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";

const root = new URL("../docs/", import.meta.url);
const origin = "https://jamesbruder.com/";
const text = (path) => readFileSync(new URL(path, root), "utf8");
const html = text("index.html");

function asset(path) {
  const url = new URL(path, root);
  assert.ok(url.href.startsWith(root.href), path);
  assert.ok(statSync(url).isFile(), path);
}

test("Pages publishes the canonical domain, share image and sitemap", () => {
  assert.equal(text("CNAME").trim(), new URL(origin).hostname);
  asset(".nojekyll");
  assert.ok(html.includes('<link rel="canonical" href="' + origin + '"'));
  assert.ok(html.includes('property="og:url" content="' + origin + '"'));
  const share = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
  assert.equal(share.origin, new URL(origin).origin);
  asset(share.pathname.slice(1));
  assert.ok(text("robots.txt").includes("Sitemap: " + origin + "sitemap.xml"));
  assert.ok(text("sitemap.xml").includes("<loc>" + origin + "</loc>"));
});

test("the downloadable vCard contains only the public professional contact details", () => {
  const file = html.match(/id="save-contact" href="([^"]+)"/)[1];
  const address = html.match(/href="mailto:([^"]+)"/)[1];
  assert.ok(file.endsWith(".vcf"));
  assert.equal(
    text(file),
    [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:Bruder;James;;;",
      "FN:James Bruder",
      "TITLE:Software Engineer",
      "EMAIL;TYPE=INTERNET:" + address,
      "URL:" + origin,
      "END:VCARD",
      "",
    ].join("\r\n"),
  );
});

test("the home screen launches the portfolio with both icon sizes", () => {
  const file = html.match(/rel="manifest" href="([^"]+)"/)[1];
  asset(file);
  const manifest = JSON.parse(text(file));
  const base = new URL(file, origin);
  assert.equal(new URL(manifest.start_url, base).href, origin + "index.html");
  assert.equal(new URL(manifest.scope, base).href, origin);
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.short_name, "Garage");
  for (const size of [192, 512]) {
    const icon = manifest.icons.find((item) => item.sizes === size + "x" + size);
    const url = new URL(icon.src, base);
    assert.equal(url.origin, base.origin);
    const bytes = readFileSync(new URL(url.pathname.slice(1), root));
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
});

test("the entry point loads local assets and all its navigation targets exist", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, path] of html.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:href|src)="([^"]+)"/g)) {
    if (path !== origin) asset(path);
  }
  for (const [, fragment] of html.matchAll(/\bhref="#([^"/]+)/g)) {
    assert.ok(ids.includes(fragment), fragment);
  }
  for (const license of [
    "web/vendor/three.LICENSE",
    "portfolio/fonts/dm-sans-LICENSE.txt",
    "portfolio/fonts/space-grotesk-LICENSE.txt",
  ]) {
    asset(license);
  }
});
