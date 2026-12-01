// Capture de la BIBLIOTHEQUE avec voix : ouvre un texte nouvellement lu, lance
// « Écouter » et capture le bouton actif + le surlignage du mot en cours, en 390
// et 820 px. La page est servie depuis l'ORIGINE du site (goto puis setContent)
// pour que /voix/lecture/<id>.{json,opus,m4a} se chargent pour de vrai.
// Tourne dans l'image mcr.microsoft.com/playwright (VPS) ; pas de connexion requise.
//
// Usage : node stories/capture_biblio.mjs <outDir> ["Titre du texte"] [origine]
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(here, "../stories-dist");
const outDir = resolve(process.argv[2] || "../../docs/captures");
const titre = process.argv[3] || "La famille de Gribouille";
const origine = process.argv[4] || "https://kerskol.fr";
mkdirSync(outDir, { recursive: true });
const js = readFileSync(resolve(distDir, "stories.js"), "utf8");
const css = readFileSync(resolve(distDir, "stories.css"), "utf8");

const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
try {
  for (const w of [390, 820]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, bypassCSP: true });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log(`  [${w}] ERROR: ${e.message}`));
    await page.goto(`${origine}/credits.html`, { waitUntil: "load" });
    await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const story = page.locator('[data-story="biblio-lecture-voix"]');
    await story.waitFor({ timeout: 10000 });
    await story.getByRole("button", { name: titre }).first().click();
    const play = story.locator(".kk-lr__play");
    await play.waitFor({ timeout: 15000 });
    await play.click();
    await page.waitForSelector('[data-story="biblio-lecture-voix"] .kk-lr__mot--mot', { timeout: 15000 });
    await page.waitForTimeout(2500);
    const etat = await play.innerText();
    const mot = await story.locator(".kk-lr__mot--mot").first().innerText();
    await story.locator(".kk-lr").scrollIntoViewIfNeeded();
    const file = resolve(outDir, `biblio-voix-${w}.png`);
    await page.screenshot({ path: file });
    console.log(`capture: ${file} (bouton « ${etat.trim()} », mot surligne « ${mot} »)`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
