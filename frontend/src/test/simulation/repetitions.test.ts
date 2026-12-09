// Simulation des repetitions de questions (cf. ./repetitions.ts).
// Par defaut : petit echantillon + garde-fous (rapide, en CI).
// Rapport complet : SIM_REPETITIONS=1 npx vitest run src/test/simulation
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { RefRow } from "../../lib/voix/couverture";
import { classeDansMarge } from "../../lib/types";
import { referentiel, simuler, tailleBanque, type SimOptions, type SimResultat } from "./repetitions";

const url = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const rows: RefRow[] = JSON.parse(readFileSync(url("../../lib/voix/__fixtures__/referentiel-ce2.json"), "utf8"));
const ref = referentiel(rows);
const COMPLET = Boolean(process.env.SIM_REPETITIONS);

const pc = (n: number, d: number) => (d === 0 ? "0" : ((100 * n) / d).toFixed(1));

function ligne(nom: string, r: SimResultat): string {
  return [
    nom.padEnd(10),
    String(r.questions).padStart(5),
    String(r.doublonsSeance).padStart(6),
    `${pc(r.dejaVuesSeancePrecedente, r.questions)}%`.padStart(8),
    `${pc(r.dejaVues7j, r.questions)}%`.padStart(8),
    `${pc(r.dejaVues7jApresReussite, r.questions)}%`.padStart(8),
    `${pc(r.vuesAuMoins2, r.distinctes)}%`.padStart(8),
    `${pc(r.vuesAuMoins3, r.distinctes)}%`.padStart(8),
  ].join(" ");
}

const MATIERES = ["MA", "FR", "QM", "EMC"];
const TOUTES = ["MA", "FR", "QM", "EMC", "ST", "HIST", "GEO"];

function options(matieres: string[], memoire: boolean, seances = 30): SimOptions {
  // 3 seances par jour (rythme d'Iris le 08/12 : 5 seances dans la journee).
  return { matieres, seances, seancesParJour: 3, tauxReussite: 0.85, graine: 2026, memoire };
}

describe("Simulation des repetitions de questions", () => {
  it("aucune question exacte posee deux fois dans une meme seance", () => {
    const r = simuler(ref, options(TOUTES, true, COMPLET ? 30 : 9));
    expect(r.questions).toBeGreaterThan(50);
    expect(r.doublonsSeance).toBe(0);
  });

  it("avec memoire : nettement moins de questions deja vues sur 7 jours", () => {
    const n = COMPLET ? 30 : 12;
    const avant = simuler(ref, options(TOUTES, false, n));
    const apres = simuler(ref, options(TOUTES, true, n));
    expect(apres.dejaVues7jApresReussite).toBeLessThan(avant.dejaVues7jApresReussite);
  });

  it.runIf(COMPLET)("rapport complet (avant / apres)", () => {
    const L: string[] = [];
    L.push("\n=== REPETITIONS (30 seances, 3/jour, 85 % de reussite) ===");
    L.push("matieres   quest doubl. seance-1  vues<7j apr.reus  >=2fois  >=3fois");
    for (const mem of [false, true]) {
      L.push(mem ? "-- APRES (memoire des questions vues) --" : "-- AVANT --");
      for (const m of [...MATIERES.map((x) => [x]), TOUTES]) {
        L.push(ligne(m.length > 1 ? "TOUTES" : m[0], simuler(ref, options(m, mem))));
      }
    }
    const avant = simuler(ref, options(TOUTES, false));
    const apres = simuler(ref, options(TOUTES, true));
    L.push("\n-- TOUTES matieres : part des questions deja vues < 7 j, par matiere (AVANT -> APRES) --");
    const parMat = (r: SimResultat) => {
      const m: Record<string, { p: number; v: number }> = {};
      for (const [c, v] of Object.entries(r.parCompetence)) {
        const k = c.split(".")[0];
        m[k] ??= { p: 0, v: 0 };
        m[k].p += v.posees;
        m[k].v += v.dejaVues7j;
      }
      return m;
    };
    const ma = parMat(avant);
    const mp = parMat(apres);
    for (const k of Object.keys(ma).sort())
      L.push(`  ${k.padEnd(5)} ${pc(ma[k].v, ma[k].p).padStart(5)}% (${ma[k].p} q) -> ${mp[k] ? pc(mp[k].v, mp[k].p).padStart(5) + "% (" + mp[k].p + " q)" : "-"}`);
    L.push("\n-- Types les plus repetitifs (toutes matieres, AVANT -> APRES, % de questions deja vues < 7 j) --");
    const types = Object.entries(avant.parCompetence)
      .filter(([, v]) => v.posees >= 4)
      .sort((a, b) => b[1].dejaVues7j / b[1].posees - a[1].dejaVues7j / a[1].posees)
      .slice(0, 15);
    for (const [c, v] of types) {
      const ap = apres.parCompetence[c];
      L.push(
        `  ${c.padEnd(28)} ${pc(v.dejaVues7j, v.posees).padStart(5)}% (${v.posees} q) -> ${ap ? pc(ap.dejaVues7j, ap.posees).padStart(5) + "% (" + ap.posees + " q)" : "non tiree"}`
      );
    }
    L.push("\n-- Top questions les plus posees (AVANT) --");
    for (const t of avant.top.slice(0, 10)) L.push(`  ${t.fois}x ${t.competence} : ${t.texte.slice(0, 70)}`);
    L.push("\n-- Top questions les plus posees (APRES) --");
    for (const t of apres.top.slice(0, 10)) L.push(`  ${t.fois}x ${t.competence} : ${t.texte.slice(0, 70)}`);

    // Notions suivies (lot questions-plus 1, 09/12 : 2 -> 10 questions par niveau).
    L.push("\n-- Notions suivies (une matiere seule, memoire, 30 seances) : posees / distinctes / max par question / deja vues < 7 j --");
    for (const [c, m] of [["EMC.REPUBLIQUE.DROITS", "EMC"], ["QM.VIVANT.CHAINES", "QM"]]) {
      const v = simuler(ref, options([m], true)).parCompetence[c];
      L.push(`  ${c.padEnd(24)} ${v ? `${v.posees} / ${v.distinctes} / ${v.maxFois}x / ${pc(v.dejaVues7j, v.posees)}%` : "non tiree"}`);
    }

    // Horizon long (45 jours, 3 seances/jour) : seul horizon ou le delai de
    // retour d'une question reussie (RETOUR_REUSSIE_JOURS) se voit.
    const SEANCES_LONG = 135;
    const long = simuler(ref, options(TOUTES, true, SEANCES_LONG));
    L.push(`\n-- Horizon long (memoire, ${SEANCES_LONG} seances sur 45 j, toutes matieres) --`);
    L.push(`  questions posees            : ${long.questions}`);
    L.push(`  longueur moyenne de seance  : ${(long.questions / SEANCES_LONG).toFixed(2)} questions`);
    L.push(`  deja vues (sans limite)     : ${pc(long.dejaVuesTout, long.questions)}%`);
    L.push(`  deja reussies il y a < 30 j : ${pc(long.dejaVues30jApresReussite, long.questions)}%`);

    // Taille reelle des banques (competence x niveau), portee CE2.
    const banques = ref.sources
      .filter((s) => {
        const c = ref.competences.find((x) => x.code === s.competence);
        return c && classeDansMarge(c.classe_min, c.classe_max, "CE2");
      })
      .map((s) => ({ c: s.competence, n: s.niveau, taille: tailleBanque(s) }))
      .sort((a, b) => a.taille - b.taille);
    L.push(`\n-- Banques (competence x niveau) : ${banques.length} --`);
    for (const seuil of [3, 5, 10, 20]) L.push(`  <= ${seuil} questions distinctes : ${banques.filter((b) => b.taille <= seuil).length}`);
    L.push("  Les plus petites :");
    for (const b of banques.filter((x) => x.taille <= 6)) L.push(`    ${b.c} N${b.n} : ${b.taille}`);
    // eslint-disable-next-line no-console
    console.log(L.join("\n"));
    expect(banques.length).toBeGreaterThan(0);
  }, 600_000);
});
