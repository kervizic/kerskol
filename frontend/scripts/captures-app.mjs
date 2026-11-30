// Captures Playwright de l'APPLI REELLE en mode demo (donnees fictives, aucun
// reseau) : revue visuelle de la mascotte et des grilles du jeu.
//
// Prerequis : serveur Vite de dev lance sur BASE (defaut http://localhost:5199),
// public/theme/tokens.css absent (sinon conflit dev avec theme/tokens.css).
// Usage : node scripts/captures-app.mjs <outDir> [mascotte|relie]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.env.BASE || "http://localhost:5199";
const out = resolve(process.argv[2] || "/tmp/captures");
const quoi = process.argv[3] || "mascotte";
mkdirSync(out, { recursive: true });

const P = "demo-lou";
const url = (chemin) => `${BASE}/enfant/${P}/${chemin}?demo=1`;

// Reponse calculable depuis l'enonce (sinon null -> on repond faux expres).
function calculer(texte) {
  const t = texte.replace(/\s+/g, " ").replace(/−/g, "-").replace(/×/g, "x");
  let m = t.match(/(\d+) ?([+\-x]) ?(\d+) ?=/);
  if (m) {
    const a = +m[1], b = +m[3];
    return String(m[2] === "+" ? a + b : m[2] === "-" ? a - b : a * b);
  }
  if ((m = t.match(/moiti[ée] de (\d+)/i))) return String(+m[1] / 2);
  if ((m = t.match(/double de (\d+)/i))) return String(+m[1] * 2);
  return null;
}

async function shot(page, nom, fullPage = false) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: resolve(out, `${nom}.jpg`), type: "jpeg", quality: 70, fullPage });
  console.log("capture", nom);
}

async function mascotte(page, w) {
  await page.goto(url("village"));
  await page.waitForSelector(".kk-mascotte img");
  await shot(page, `accueil-${w}`);

  await page.goto(url("maison-jeux"));
  await page.waitForSelector("text=La Maison des jeux");
  await page.waitForSelector(".kk-jeu");
  await shot(page, `maison-jeux-${w}`);

  await page.goto(url("seance"));
  const vus = { ok: false, ko: false, indice: false };
  for (let i = 0; i < 60; i++) {
    if (await page.locator("text=Belle seance").count()) break;
    await page.waitForSelector(".kk-seance main, text=Belle seance", { timeout: 8000 }).catch(() => {});
    if (await page.locator("text=Belle seance").count()) break;
    const indice = page.getByRole("button", { name: "Indice" });
    if (!vus.indice && (await indice.count())) {
      await indice.click();
      await shot(page, `indice-${w}`);
      vus.indice = true;
    }
    const texte = await page.locator(".kk-seance main").innerText();
    const rep = calculer(texte);
    const qcm = page.locator(".kk-qcm button, .kk-choices button, [data-choix]");
    if (rep !== null && !vus.ok) {
      await page.keyboard.type(rep);
    } else if (await qcm.count()) {
      await qcm.first().click();
    } else {
      await page.keyboard.type("0");
    }
    const valider = page.getByRole("button", { name: "Valider" });
    if (await valider.count()) await valider.click().catch(() => {});
    await page.keyboard.press("Enter").catch(() => {});
    await page.waitForTimeout(300);
    // « Tu es sur ? » eventuel
    const oui = page.getByRole("button", { name: /^Oui/ });
    if (await oui.count()) await oui.first().click().catch(() => {});
    await page.waitForSelector(".kk-banner", { timeout: 4000 }).catch(() => {});
    if ((await page.locator(".kk-banner--ok").count()) && !vus.ok) {
      await shot(page, `bonne-reponse-${w}`);
      vus.ok = true;
    } else if ((await page.locator(".kk-banner--ko").count()) && !vus.ko) {
      await shot(page, `erreur-${w}`);
      vus.ko = true;
    }
    const suite = page.getByRole("button", { name: /Continuer|J'ai compris/ });
    if (await suite.count()) await suite.first().click().catch(() => {});
    await page.waitForTimeout(250);
  }
  if (await page.locator("text=Belle seance").count()) await shot(page, `fin-seance-${w}`);
  console.log("vus", w, JSON.stringify(vus));
}

const browser = await chromium.launch();
try {
  for (const w of [390, 820]) {
    const page = await browser.newPage({ viewport: { width: w, height: 844 } });
    page.on("pageerror", (e) => console.log(`[${w}] ERREUR`, e.message));
    if (quoi === "mascotte") await mascotte(page, w);
    else {
      const { relie } = await import("./captures-relie.mjs");
      await relie(page, w, out, shot);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
