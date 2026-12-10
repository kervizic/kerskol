// Golden deterministe « Vivre ensemble » (EMC). Verifie :
//   * la banque (couverture competence x niveau, cles uniques) ;
//   * les comparateurs MIROIR du serveur (qcm / ordre / tri / texte) ;
//   * un spot-check (cle, format, attendu) CROISE avec supabase/tests/emc_test.sql
//     (meme table de valeurs des deux cotes) ;
//   * le garde-fou de contenu (consigne / attendu / explication non vides, qcm
//     a au moins deux options, attendu present dans les options du qcm).

import { describe, it, expect } from "vitest";
import {
  BANQUE_EMC,
  COMPETENCES_EMC,
  itemsEmcDe,
  estJusteEmc,
  itemEmcParCle,
} from "./index";
import { COMPETENCES_RESPECT } from "./respect";
import { COMPETENCES_EMOTIONS } from "./emotions";
import { COMPETENCES_REPUBLIQUE } from "./republique";
import { COMPETENCES_ECRANS } from "./ecrans";
import { COMPETENCES_EMC_CM1 } from "./cm1";
import { BANQUE_QM } from "../qm";
import { canonTri, libelleBin } from "../qm/types";

describe("banque EMC — Respecter les autres et les regles", () => {
  it("32 items (4 competences x 4 niveaux x 2)", () => {
    const respect = BANQUE_EMC.filter((i) => i.competence.startsWith("EMC.RESPECT.") || i.competence === "EMC.CE1_ENTRAIDE" || i.competence === "EMC.CE1_EGALITE");
    expect(respect.length).toBe(48);
  });
  it("couverture des 4 competences respect x niveaux", () => {
    for (const c of COMPETENCES_RESPECT) {
      for (let n = 1; n <= 4; n++) expect(itemsEmcDe(c, n).length, `${c} N${n}`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("banque EMC — Mes emotions", () => {
  it("24 items (3 competences x 4 niveaux x 2)", () => {
    const emo = BANQUE_EMC.filter((i) => i.competence.startsWith("EMC.EMOTIONS."));
    expect(emo.length).toBe(24);
  });
  it("couverture des 3 competences emotions x niveaux", () => {
    for (const c of COMPETENCES_EMOTIONS) {
      for (let n = 1; n <= 4; n++) expect(itemsEmcDe(c, n).length, `${c} N${n}`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("banque EMC — Droits et devoirs, la Republique", () => {
  it("64 items (4 competences x 4 niveaux x 2, + 32 du lot questions-plus 1 sur DROITS)", () => {
    const rep = BANQUE_EMC.filter((i) => i.competence.startsWith("EMC.REPUBLIQUE."));
    expect(rep.length).toBe(64);
  });
  it("lot questions-plus 1 : DROITS a 10 questions par niveau", () => {
    for (let n = 1; n <= 4; n++) expect(itemsEmcDe("EMC.REPUBLIQUE.DROITS", n).length, `N${n}`).toBe(10);
  });
  it("couverture des 4 competences republique x niveaux", () => {
    for (const c of COMPETENCES_REPUBLIQUE) {
      for (let n = 1; n <= 4; n++) expect(itemsEmcDe(c, n).length, `${c} N${n}`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("banque EMC — Bien utiliser les ecrans", () => {
  it("32 items (4 competences x 4 niveaux x 2)", () => {
    const ecr = BANQUE_EMC.filter((i) => i.competence.startsWith("EMC.ECRANS."));
    expect(ecr.length).toBe(32);
  });
  it("couverture des 4 competences ecrans x niveaux", () => {
    for (const c of COMPETENCES_ECRANS) {
      for (let n = 1; n <= 4; n++) expect(itemsEmcDe(c, n).length, `${c} N${n}`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("banque EMC — complement CM1", () => {
  it("56 items CM1 (7 competences x 4 niveaux x 2)", () => {
    const cm1 = BANQUE_EMC.filter((i) => COMPETENCES_EMC_CM1.includes(i.competence as never));
    expect(cm1.length).toBe(56);
    expect(COMPETENCES_EMC_CM1.length).toBe(7);
  });
  it("couverture des 7 competences CM1 x niveaux (2 par niveau)", () => {
    for (const c of COMPETENCES_EMC_CM1) {
      for (let n = 1; n <= 4; n++) expect(itemsEmcDe(c, n).length, `${c} N${n}`).toBe(2);
    }
  });
});

describe("banque EMC — totaux et qualite", () => {
  it("224 items au total (24 competences x 8, + 32 du lot questions-plus 1), cles uniques", () => {
    expect(BANQUE_EMC.length).toBe(224);
    expect(COMPETENCES_EMC.length).toBe(24);
    const cles = new Set(BANQUE_EMC.map((i) => i.cle));
    expect(cles.size).toBe(BANQUE_EMC.length);
  });

  it("les competences EMC sont bien prefixees EMC.", () => {
    for (const c of COMPETENCES_EMC) expect(c.startsWith("EMC.")).toBe(true);
  });

  it("chaque item a une consigne, un attendu non vide et une explication", () => {
    for (const i of BANQUE_EMC) {
      expect(i.consigne.trim().length, i.cle).toBeGreaterThan(0);
      expect(i.attendu.trim().length, i.cle).toBeGreaterThan(0);
      expect(i.explication.trim().length, i.cle).toBeGreaterThan(0);
      if (i.format === "qcm") expect((i.options ?? []).length, i.cle).toBeGreaterThanOrEqual(2);
      if (i.format === "tri") {
        expect((i.options ?? []).length, i.cle).toBeGreaterThanOrEqual(2);
        expect((i.bins ?? []).length, i.cle).toBeGreaterThanOrEqual(2);
      }
      if (i.format === "ordre") expect((i.options ?? []).length, i.cle).toBeGreaterThanOrEqual(2);
    }
  });

  it("qcm : l'attendu est une des options", () => {
    for (const i of BANQUE_EMC.filter((x) => x.format === "qcm")) {
      expect(i.options, i.cle).toContain(i.attendu);
    }
  });

  it("formats autorises (qcm / tri / ordre / texte)", () => {
    for (const i of BANQUE_EMC) {
      expect(["qcm", "tri", "ordre", "texte"], i.cle).toContain(i.format);
    }
  });
});

describe("estJusteEmc / itemEmcParCle", () => {
  it("juge une bonne et une mauvaise reponse", () => {
    expect(estJusteEmc("emc-res-moq-n2-a", "défendre Sami et prévenir un adulte")).toBe(true);
    expect(estJusteEmc("emc-res-moq-n2-a", "rigoler avec Léo")).toBe(false);
    expect(estJusteEmc("cle-bidon", "x")).toBe(false);
  });
  it("texte : accents EXIGES", () => {
    expect(estJusteEmc("emc-emo-rec-n4-b", "colère")).toBe(true);
    expect(estJusteEmc("emc-emo-rec-n4-b", "colere")).toBe(false);
  });
  it("ordre : la bonne suite est acceptee, une mauvaise refusee", () => {
    const it2 = itemEmcParCle("emc-emo-cal-n3-a")!;
    expect(estJusteEmc(it2.cle, it2.attendu)).toBe(true);
    expect(estJusteEmc(it2.cle, "je parle calmement>je respire doucement>je m'arrête")).toBe(false);
  });
});

// ===========================================================================
// SPOT-CHECK CROISE : ces triplets (cle, format, attendu) DOIVENT etre
// identiques cote SQL (supabase/tests/emc_test.sql). Si tu modifies un item,
// mets a jour les DEUX fichiers.
// ===========================================================================
describe("spot-check croise front <-> SQL", () => {
  const SPOT: Array<[string, string, string]> = [
    ["emc-res-reg-n2-b", "tri", "ranger son matériel=on le fait;écouter la maîtresse=on le fait;se moquer d'un camarade=on ne le fait pas;jeter du papier par terre=on ne le fait pas"],
    ["emc-res-pol-n3-b", "ordre", "Léo demande de l'aide>Maman aide Léo>Léo dit merci"],
    ["emc-res-moq-n2-a", "qcm", "défendre Sami et prévenir un adulte"],
    ["emc-res-moq-n4-a", "texte", "adulte"],
    ["emc-emo-rec-n2-b", "tri", "c'est mon anniversaire=joie;on a cassé mon jouet exprès=colère;je suis seul dans le noir=peur"],
    ["emc-emo-cal-n3-a", "ordre", "je m'arrête>je respire doucement>je parle calmement"],
    ["emc-emo-rec-n4-b", "texte", "colère"],
    ["emc-rep-sym-n2-a", "qcm", "Liberté, Égalité, Fraternité"],
    ["emc-rep-sym-n4-a", "texte", "Marseillaise"],
    ["emc-rep-vot-n2-b", "ordre", "on présente les candidats>chacun vote>on compte les voix"],
    ["emc-rep-com-n4-a", "texte", "maire"],
    ["emc-ecr-don-n2-a", "tri", "mon adresse=on garde pour soi;mon mot de passe=on garde pour soi;mon dessin animé préféré=on peut dire;ma couleur préférée=on peut dire"],
    ["emc-ecr-cri-n2-a", "qcm", "c'est sûrement truqué"],
    ["emc-ecr-pol-n4-b", "texte", "poli"],
    ["emc-ecr-cri-n4-a", "texte", "croire"],
  ];
  it("chaque triplet correspond a la banque", () => {
    for (const [cle, format, attendu] of SPOT) {
      const item = itemEmcParCle(cle);
      expect(item, cle).toBeDefined();
      expect(item!.format, cle).toBe(format);
      expect(item!.attendu, cle).toBe(attendu);
    }
  });
});

// ===========================================================================
// SPOT-CHECK CROISE CM1 : identiques cote SQL (supabase/tests/emc_cm1_test.sql).
// ===========================================================================
describe("spot-check croise CM1 front <-> SQL", () => {
  const SPOT: Array<[string, string, string]> = [
    ["emc-dro-n2-a", "tri", "aller à l'école=un droit de l'enfant;être soigné quand on est malade=un droit de l'enfant;jouer et se reposer=un droit de l'enfant;faire tout ce qu'on veut sans règle=pas un droit"],
    ["emc-dro-n4-a", "texte", "enfant"],
    ["emc-sym-n2-a", "qcm", "Liberté, Égalité, Fraternité"],
    ["emc-sym-n4-a", "texte", "Fraternité"],
    ["emc-coo-n3-b", "qcm", "en parler à un adulte de confiance"],
    ["emc-ega-n2-a", "tri", "une fille peut devenir pompière=vrai;un garçon peut faire de la danse=vrai;seuls les garçons sont bons en maths=faux;seules les filles peuvent cuisiner=faux"],
    ["emc-pru-n2-a", "tri", "mon mot de passe=on garde pour soi;mon adresse=on garde pour soi;mon dessin préféré=on peut partager;mon jeu préféré=on peut partager"],
    ["emc-eng-n1-b", "qcm", "on vote"],
    ["emc-eng-n4-a", "texte", "délégué"],
    ["emc-coo-n4-b", "texte", "confiance"],
  ];
  it("chaque triplet CM1 correspond a la banque", () => {
    for (const [cle, format, attendu] of SPOT) {
      const item = itemEmcParCle(cle);
      expect(item, cle).toBeDefined();
      expect(item!.format, cle).toBe(format);
      expect(item!.attendu, cle).toBe(attendu);
    }
  });
  it("harcelement : le reflexe « adulte de confiance » est present", () => {
    // Les items sur le fait d'etre embete renvoient a un adulte de confiance.
    expect(itemEmcParCle("emc-coo-n3-b")!.attendu).toContain("adulte de confiance");
    expect(itemEmcParCle("emc-pru-n3-b")!.attendu).toContain("adulte de confiance");
  });
});

// Textes v3, lot 1 : libelles de tri affiches (« poli / impoli ») distincts des
// IDENTIFIANTS envoyes au serveur et stockes en base (« mot poli / pas poli ») :
// la base ne change pas, et l'ancien comme le nouveau libelle sont reconnus.
describe("tri : libelles affiches et identifiants stables (textes v3)", () => {
  const CLES = ["emc-res-reg-n2-b", "emc-res-pol-n2-b", "emc-emo-cal-n2-b", "emc-rep-sym-n2-b",
    "emc-rep-com-n2-b", "emc-ecr-don-n2-a", "emc-ecr-pol-n2-b", "qm-viv-pla-n2-a", "qm-viv-pla-n3-b",
    "qm-viv-hyg-n2-a", "qm-viv-hyg-n3-b"];
  const tous = [...BANQUE_EMC, ...BANQUE_QM];
  it("chaque libelle correspond a une categorie, et l'attendu n'utilise que les identifiants", () => {
    for (const cle of CLES) {
      const it0 = tous.find((i) => i.cle === cle)!;
      expect(it0, cle).toBeTruthy();
      expect(Object.keys(it0.binsLibelles ?? {}).sort(), cle).toEqual([...(it0.bins ?? [])].sort());
      for (const p of it0.attendu.split(";")) expect(it0.bins, cle).toContain(p.split("=")[1]);
    }
  });
  it("poli / impoli : attendu en base inchange, ancien et nouveau libelle reconnus", () => {
    const pol = BANQUE_EMC.find((i) => i.cle === "emc-res-pol-n2-b")!;
    expect(pol.attendu).toBe("merci=mot poli;s'il te plaît=mot poli;pardon=mot poli;tais-toi=pas poli");
    expect(pol.consigne).toBe("Ce mot est-il poli ou impoli ? Classe chaque mot.");
    expect(pol.bins!.map((b) => libelleBin(pol.binsLibelles, b))).toEqual(["poli", "impoli"]);
    expect(estJusteEmc(pol.cle, "merci=mot poli;s'il te plaît=mot poli;pardon=mot poli;tais-toi=pas poli")).toBe(true);
    expect(estJusteEmc(pol.cle, "merci=poli;s'il te plaît=poli;pardon=poli;tais-toi=impoli")).toBe(true);
    expect(estJusteEmc(pol.cle, "merci=poli;s'il te plaît=poli;pardon=impoli;tais-toi=impoli")).toBe(false);
    expect(canonTri("merci=poli;tais-toi=impoli", pol.binsLibelles)).toBe("merci=mot poli;tais-toi=pas poli");
  });
  it("aucune consigne de tri CE2 en « X, ou pas X »", () => {
    for (const cle of CLES) expect(tous.find((i) => i.cle === cle)!.consigne, cle).not.toMatch(/ou pas|, ou non \?|pas poli|pas besoin|pas bonne/);
  });
});
