// The names are shared with the three printed designs on the garage wall.
export const prints = [
  { id: "pass", title: "High Pass", href: "#road" },
  { id: "rock", title: "Red Rock", href: "#road/rock" },
  { id: "pines", title: "Pine Ridge", href: "#road/pines" },
];
export function tripKey(hash = location.hash) {
  if (!/^#road(?:$|\/)/.test(hash)) return "";
  return prints.find((p) => p.href === hash)?.id || "pass";
}
export function openPrint(section) {
  const id = tripKey(),
    index = prints.findIndex((p) => p.id === id);
  const next = prints[(index + 1) % prints.length];
  section.dataset.view = id;
  section
    .querySelector("#lookout")
    .replaceChildren(
      prints[index].title,
      Object.assign(document.createElement("span"), { textContent: "." }),
    );
  const link = section.querySelector("#next-print");
  link.href = next.href;
  link.setAttribute("aria-label", "Next stop, " + next.title);
  link.querySelector("span").textContent = next.title;
  section.querySelector("#print-number").textContent = "0" + (index + 1) + " / 03";
}
