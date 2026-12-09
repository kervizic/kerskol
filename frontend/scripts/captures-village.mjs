// Captures de MAQUETTE du village dessine : le VRAI composant, en mode demo
// local avec des progressions SIMULEES (?village=debut|encours|fin), aucune
// donnee reelle, aucun reseau.
//
// Prerequis : serveur Vite de dev sur BASE (defaut http://localhost:5199).
// Usage : node scripts/captures-village.mjs <outDir> [chromium|webkit] [grille|scene|v2]
// « v2 » : captures v2-1..8 de la scene V2 (village nu, bulle au toucher,
// bouton « ? »). SEUL=<motif> ne fait que les captures dont le nom contient le motif.
// Sortie « grille » (defaut) : maquette-*.jpg + fete-*.png (vignettes de la fete).
// Sortie « scene » : scene-1..7-*.jpg (village en scene ; ?village=ce2 pour le
// CE2) + controle des recouvrements de pancartes / zones a toucher (console).
import { chromium, webkit } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.env.BASE || "http://localhost:5199";
const out = resolve(process.argv[2] || "/tmp/captures-village");
const moteur = process.argv[3] === "webkit" ? webkit : chromium;
const suffixe = process.argv[3] === "webkit" ? "-webkit" : "";
const MODE = ["scene", "v2"].includes(process.argv[4]) ? process.argv[4] : "grille";
const SEUL = process.env.SEUL || "";
mkdirSync(out, { recursive: true });

const P = "demo-lou";
const url = (scenario) => `${BASE}/enfant/${P}/village?demo=1&village=${scenario}`;
const CACHE_BANDEAU = ".kk-demo-banner{display:none!important}";

const IPAD_PAYSAGE = { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true };
const IPAD_PORTRAIT = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, hasTouch: true };
const ORDI = { viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 };
const IPHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: moteur === chromium };

// Etapes « en cours » (memes valeurs que demoVillage.ts) : sert a preparer la
// memoire pour declencher UNE fete (ecole 2 -> 3).
const ENCOURS = { ecole: 3, epicerie: 4, phare: 2, mairie: 2, bibliotheque: 3, kiosque: 4, horloge: 2, poste: 1, moulin: 2, chateau: 1, port: 3 };

async function page(browser, ctxOpts, memoire, premiereVisite = false) {
  const ctx = await browser.newContext({ ...ctxOpts, colorScheme: "light", reducedMotion: "no-preference" });
  await ctx.addInitScript(
    ([cle, val, nomsVus]) => {
      try {
        // Une seule fois par onglet (un rechargement garde la memoire).
        if (window.sessionStorage.getItem("__memoire_preparee")) return;
        window.sessionStorage.setItem("__memoire_preparee", "1");
        window.localStorage.clear();
        if (val) window.localStorage.setItem(cle, val);
        // Les noms de la premiere visite ne doivent pas gener les captures.
        if (nomsVus) window.localStorage.setItem("kerskol_village_noms_vus", "1");
      } catch {
        /* ignore */
      }
    },
    [`kerskol_village_${P}`, memoire ? JSON.stringify({ v: 1, etapes: memoire }) : null, !premiereVisite],
  );
  const p = await ctx.newPage();
  return { ctx, p };
}

async function attendreVillage(p) {
  await p.addStyleTag({ content: CACHE_BANDEAU });
  await p.waitForSelector("[data-testid=village-dessine] .kk-vd-batiment");
  // Scene : les images lazy hors ecran sont forcees (capture de toute la scene).
  await p.evaluate(() => document.querySelectorAll(".kk-vs-batiment img").forEach((i) => (i.loading = "eager")));
  // Toutes les images visibles chargees (lazy : on attend celles du viewport).
  await p.waitForFunction(() =>
    [...document.querySelectorAll(".kk-vd-batiment img")].every((i) => {
      const r = i.getBoundingClientRect();
      return r.top > window.innerHeight || (i.complete && i.naturalWidth > 0);
    }),
  );
  // Images decodees (sinon une image chargee peut manquer a la capture).
  await p.evaluate(() =>
    Promise.all([...document.querySelectorAll(".kk-vd-batiment img")].map((i) => (i.complete ? i.decode().catch(() => {}) : null))),
  );
  await p.waitForTimeout(500);
}

async function capture(browser, nom, ctxOpts, scenario, opts = {}) {
  const { fullPage = false, avant } = opts;
  if (SEUL && !nom.includes(SEUL)) return;
  const { ctx, p } = await page(browser, ctxOpts, null, opts.premiereVisite);
  await p.goto(url(scenario));
  await attendreVillage(p);
  if (fullPage) {
    // Charge les images lazy du bas de page avant la capture pleine page.
    await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, 0);
    });
    await p.waitForTimeout(500);
    // Fenetre agrandie a toute la page : le bouton « C'est parti » (colle en
    // bas) reste en bas de la capture, comme sur le telephone apres defilement.
    const h = await p.evaluate(() => document.documentElement.scrollHeight);
    await p.setViewportSize({ width: ctxOpts.viewport.width, height: h });
    await p.waitForTimeout(400);
  }
  if (opts.controle) await controleScene(p, nom);
  if (avant) await avant(p);
  await p.screenshot({ path: resolve(out, `${nom}${suffixe}.jpg`), type: "jpeg", quality: 82 });
  console.log("capture", nom);
  await ctx.close();
}

// Controle a l'ecran : pancartes et zones a toucher qui se recouvrent, et
// elements hors de la scene (rectangles reels mesures dans la page).
async function controleScene(p, nom) {
  const res = await p.evaluate(() => {
    const scene = document.querySelector(".kk-vs");
    if (!scene) return null;
    const S = scene.getBoundingClientRect();
    const el = [
      ...[...document.querySelectorAll(".kk-vs-batiment")].map((e) => ({ id: e.dataset.batiment, quoi: "zone", r: e.getBoundingClientRect() })),
      ...[...document.querySelectorAll(".kk-vs-nom")].map((e) => ({ id: e.dataset.nom, quoi: "nom", r: e.getBoundingClientRect() })),
      ...[...document.querySelectorAll(".kk-vs-bulle")].map((e) => ({ id: e.dataset.bulle, quoi: "bulle", r: e.getBoundingClientRect() })),
    ];
    const conflits = [];
    for (let i = 0; i < el.length; i++)
      for (let j = i + 1; j < el.length; j++) {
        const a = el[i].r, b = el[j].r;
        if (el[i].id !== el[j].id && el[i].quoi !== "zone" && el[j].quoi !== "bulle" && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
          conflits.push(`${el[i].id}/${el[i].quoi} x ${el[j].id}/${el[j].quoi}`);
      }
    const hors = el.filter((e) => e.r.left < S.left - 1 || e.r.right > S.right + 1 || e.r.top < S.top - 1 || e.r.bottom > S.bottom + 1).map((e) => `${e.id}/${e.quoi}`);
    const petites = el.filter((e) => e.quoi === "zone" && (e.r.width < 88 || e.r.height < 88)).map((e) => `${e.id} ${Math.round(e.r.width)}x${Math.round(e.r.height)}`);
    const tailles = [...document.querySelectorAll(".kk-vs-nom, .kk-vs-bulle__phrase")].map((e) => parseFloat(getComputedStyle(e).fontSize));
    const police = tailles.length ? Math.min(...tailles) : null;
    return { scene: `${Math.round(S.width)}x${Math.round(S.height)}`, conflits, hors, petites, police };
  });
  console.log("controle", nom, JSON.stringify(res));
}

async function captureScene(browser, nom, ctxOpts, scenario, opts = {}) {
  await capture(browser, nom, ctxOpts, scenario, { ...opts, controle: true });
}

const browser = await moteur.launch();
try {
  if (MODE === "v2") {
    const toucher = (id) => async (p) => {
      await p.click(`[data-batiment=${id}]`);
      await p.waitForSelector(".kk-vs-bulle");
      await p.waitForTimeout(700);
      await controleScene(p, `bulle ${id}`);
    };
    const noms = async (p) => {
      await p.click(".kk-vs-noms-bouton");
      await p.waitForSelector(".kk-vs-nom");
      await p.waitForTimeout(500);
      await controleScene(p, "noms");
    };
    await captureScene(browser, "v2-1-debut", IPAD_PAYSAGE, "debut");
    await captureScene(browser, "v2-2-en-cours", IPAD_PAYSAGE, "encours");
    await captureScene(browser, "v2-3-fin", IPAD_PAYSAGE, "fin");
    await captureScene(browser, "v2-4-ce2", IPAD_PAYSAGE, "ce2");
    await captureScene(browser, "v2-5-touche", IPAD_PAYSAGE, "encours", { avant: toucher("ecole") });
    await captureScene(browser, "v2-5b-touche-phare", IPAD_PAYSAGE, "encours", { avant: toucher("phare") });
    await captureScene(browser, "v2-6-noms", IPAD_PAYSAGE, "encours", { avant: noms });
    await captureScene(browser, "v2-7-ipad-portrait", IPAD_PORTRAIT, "encours", { fullPage: true });
    await captureScene(browser, "v2-8-iphone", IPHONE, "encours", { fullPage: true });
    await captureScene(browser, "v2-8b-iphone-touche", IPHONE, "encours", { avant: toucher("bibliotheque") });
    await captureScene(browser, "v2-9-ordinateur", ORDI, "encours");
    await captureScene(browser, "v2-0-premiere-visite", IPAD_PAYSAGE, "encours", { premiereVisite: true });
  } else if (MODE === "scene") {
    await captureScene(browser, "scene-1-debut", IPAD_PAYSAGE, "debut");
    await captureScene(browser, "scene-2-en-cours", IPAD_PAYSAGE, "encours");
    await captureScene(browser, "scene-3-fin", IPAD_PAYSAGE, "fin");
    await captureScene(browser, "scene-4-ce2", IPAD_PAYSAGE, "ce2");
    await captureScene(browser, "scene-5-ipad-portrait", IPAD_PORTRAIT, "encours", { fullPage: true });
    await captureScene(browser, "scene-6-iphone", IPHONE, "encours", { fullPage: true });
    await captureScene(browser, "scene-7-fiche", IPAD_PAYSAGE, "encours", {
      avant: async (p) => {
        await p.click("[data-batiment=ecole]");
        await p.waitForSelector(".kk-vd-fiche img");
        await p.waitForTimeout(700);
      },
    });
    if (process.env.ORDI) await captureScene(browser, "scene-8-ordinateur", ORDI, "encours");
  } else {
    await capture(browser, "maquette-1-debut", IPAD_PAYSAGE, "debut");
    await capture(browser, "maquette-2-en-cours", IPAD_PAYSAGE, "encours");
    await capture(browser, "maquette-3-fin", IPAD_PAYSAGE, "fin");
    await capture(browser, "maquette-4-ipad-portrait", IPAD_PORTRAIT, "encours");
    await capture(browser, "maquette-5-iphone", IPHONE, "encours", { fullPage: true });
    await capture(browser, "maquette-6-fiche", IPAD_PAYSAGE, "encours", {
      avant: async (p) => {
        await p.click("[data-batiment=ecole]");
        await p.waitForSelector(".kk-vd-fiche img");
        await p.waitForTimeout(700);
      },
    });

    // Fete de passage : memoire = « en cours » sauf l'ecole a l'etape 2.
    const { ctx, p } = await page(browser, IPAD_PAYSAGE, { ...ENCOURS, ecole: 2 });
    await p.goto(url("encours"));
    await p.addStyleTag({ content: CACHE_BANDEAU });
    const fete = p.locator(".kk-vd-fete");
    await fete.waitFor();
    await p.waitForTimeout(450);
    await fete.screenshot({ path: resolve(out, `fete-1${suffixe}.png`) });
    await p.waitForTimeout(820); // ~1,25 s : le nouveau batiment arrive, etincelles
    await fete.screenshot({ path: resolve(out, `fete-2${suffixe}.png`) });
    await p.waitForTimeout(1300); // ~2,5 s : texte + bouton
    await fete.screenshot({ path: resolve(out, `fete-3${suffixe}.png`) });
    // Une seule fois : apres « Super ! » puis rechargement, plus de fete.
    await p.getByRole("button", { name: "Super !" }).click();
    await p.reload();
    await p.waitForSelector("[data-testid=village-dessine] .kk-vd-batiment");
    await p.waitForTimeout(800);
    console.log("fete rejouee apres rechargement :", await p.locator(".kk-vd-fete").count());
    await ctx.close();
  }
} finally {
  await browser.close();
}
