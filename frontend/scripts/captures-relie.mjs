// Captures d'une grille par palier de « Relie les fruits » (390 px), via une
// page de test servie par le Vite de dev (cap-tmp/relie.html + relie.tsx, temporaires, hors git).
const PALIERS_CAPTURE = [1, 2, 3, 4, 5, 6];
export async function relie(page, w, out, shot) {
  if (w !== 390) return;
  for (const p of PALIERS_CAPTURE) {
    await page.goto(`${process.env.BASE || "http://localhost:5199"}/cap-tmp/relie.html?p=${p}&i=0`);
    await page.waitForSelector("text=paires");
    await shot(page, `relie-palier${p}-${w}`, true);
  }
}
