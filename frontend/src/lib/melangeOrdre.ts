// Ordre d'AFFICHAGE des cartes d'un exercice « remettre dans l'ordre ».
// Partage par RemiseEnOrdre (rendu) et par la voix (« Relire » lit les cartes
// dans l'ordre ou l'enfant les voit).
// Melange DETERMINISTE (graine = cle) : stable entre deux rendus, mais garanti
// different de l'ordre correct (sinon l'exercice serait deja resolu).
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function melanger(labels: string[], seed: number): string[] {
  if (labels.length < 2) return labels.slice();
  const correct = labels.join("");
  let s = seed || 1;
  for (let essai = 0; essai < 6; essai++) {
    const a = labels.slice();
    for (let i = a.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const j = s % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.join("") !== correct) return a;
  }
  // Repli : rotation d'un cran (toujours != ordre correct pour n >= 2).
  return [...labels.slice(1), labels[0]];
}

// Ordre d'affichage pour une cle d'item : stable, jamais l'ordre correct (n >= 2).
export function ordreAffiche(labels: string[], cle: string): string[] {
  return melanger(labels, hash(cle));
}
