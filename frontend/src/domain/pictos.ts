// Picto (emoji) par ETIQUETTE pour les exercices « remettre dans l'ordre ».
// Chaque carte montre une petite image en plus du texte : pour un enfant de 8
// ans qui lit encore lentement, l'image aide a reconnaitre l'etape d'un coup
// d'oeil. Les emoji sont rendus par la police d'emoji du systeme (style « flat »,
// proche de Fluent Emoji deja utilise dans l'appli via public/img/emoji).
//
// Regle : `pictoPourEtiquette` renvoie TOUJOURS un caractere non vide (une image
// generique en dernier recours), pour que CHAQUE etiquette d'un exercice d'ordre
// ait un picto (cf. test ordre-regles : « un picto par etiquette »).

// Normalisation douce (minuscules, sans accents) pour comparer le texte.
function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

// Regles par MOT-CLE contenu dans l'etiquette, de la plus specifique a la plus
// generale (la premiere qui matche gagne). On met les cas composes AVANT les cas
// simples (ex. « sortie de l'oeuf » avant « oeuf »).
const REGLES: Array<[RegExp, string]> = [
  // Cycle de vie / reproduction
  [/sortie de l.?oeuf|eclosion/, "🐣"],
  [/fecondation/, "🧬"],
  [/oeuf/, "img:oeuf"],
  [/poussin/, "🐥"],
  [/poule/, "🐔"],
  // Cycle de la grenouille : 4 images Fluent DISTINCTES (oeuf, tetard,
  // tetard a pattes, grenouille), jamais deux fois la meme.
  [/tetard a pattes/, "img:tetard-pattes"],
  [/tetard/, "img:tetard"],
  [/grenouille/, "img:grenouille"],
  [/chenille/, "🐛"],
  [/chrysalide|cocon/, "🟫"],
  [/papillon/, "🦋"],
  [/graine/, "🌰"],
  [/pousse/, "🌱"],
  [/plante/, "🪴"],
  [/fleur/, "🌸"],
  [/fruit|pomme/, "🍎"],
  // Chaines alimentaires
  [/herbe|feuille/, "🌿"],
  [/lapin/, "🐰"],
  [/renard/, "🦊"],
  [/souris/, "🐭"],
  [/serpent/, "🐍"],
  [/aigle/, "🦅"],
  [/oiseau/, "🐦"],
  // Eau / matiere
  [/glace|glacon/, "🧊"],
  [/eau liquide|\beau\b/, "💧"],
  [/vapeur/, "💨"],
  // Moments de la journee / temps
  [/lever du soleil|le matin|\bmatin\b|reveil/, "🌅"],
  [/coucher du soleil|le soir|\bsoir\b/, "🌇"],
  [/\bnuit\b|le coucher|coucher\b|dormir|dort/, "🌙"],
  [/\bmidi\b/, "🌞"],
  [/\becole\b/, "🏫"],
  [/\bhier\b/, "⏮️"],
  [/aujourd.?hui/, "📍"],
  [/\bdemain\b/, "⏭️"],
  // Saisons
  [/printemps/, "🌷"],
  [/\bete\b/, "☀️"],
  [/automne/, "🍂"],
  [/hiver/, "❄️"],
  // Ages de la vie / famille
  [/bebe/, "👶"],
  [/adolescent/, "🧑"],
  [/adulte/, "🧔"],
  [/grand-?pere|grands-?parents/, "👴"],
  [/\bpere\b|parents/, "👨"],
  [/enfant/, "🧒"],
  // Gateau / recette
  [/prepare la pate|\bpate\b/, "🥣"],
  [/cuire|four/, "🔥"],
  [/mange|gateau/, "🍰"],
  // Emotions / se calmer
  [/arrete|arreter/, "✋"],
  [/respire/, "😮‍💨"],
  [/parle|dire|dis\b/, "🗣️"],
  // Politesse / entraide (scene Leo) : « maman aide » AVANT « aide » seul.
  [/\bmaman\b|aide leo/, "🤝"],
  [/merci/, "🙏"],
  [/demande de l.?aide|aide\b|aides/, "🙋"],
  // Election / republique
  [/candidat/, "🗣️"],
  [/vote/, "🗳️"],
  [/compte|voix/, "🔢"],
  // Geo / voyages
  // Routes (commerce triangulaire) AVANT les continents seuls.
  [/de l.?europe vers/, "⛵"],
  [/de l.?afrique vers/, "🌊"],
  [/de l.?amerique vers/, "🍬"],
  [/pacifique/, "🏝️"],
  [/ocean|atlantique/, "🌊"],
  [/europe/, "🏰"],
  [/afrique/, "🦒"],
  [/amerique/, "🌎"],
  [/continent/, "🗺️"],
  // Histoire : rois, periodes, 1789
  // Rois : un picto par roi (une frise de rois ne doit jamais montrer 3 fois
  // la meme couronne) ; couronne generique pour les autres.
  [/francois/, "🎨"],
  [/henri/, "🕊️"],
  [/louis xiv\b/, "☀️"],
  [/louis|\broi\b|monarque/, "👑"],
  [/prehistoire/, "🦴"],
  [/antiquite/, "🏛️"],
  [/moyen age/, "🏰"],
  [/temps modernes/, "⛵"],
  [/revolution|bastille/, "🚩"],
  [/etats generaux|reunion/, "🏛️"],
  [/declaration|droits/, "📜"],
  // Lot « questions-plus » 1 (09/12), en FIN de liste : ne change aucune
  // etiquette existante. Chaines alimentaires (« gros poisson » avant
  // « poisson ») puis droits de l'enfant (Lina malade, Jade s'exprime).
  [/mulot/, "🐭"],
  [/chouette/, "🦉"],
  [/salade/, "🥬"],
  [/limace/, "🐌"],
  [/herisson/, "🦔"],
  [/sauterelle/, "🦗"],
  [/algue/, "🌿"],
  [/gros poisson/, "🦈"],
  [/poisson/, "🐟"],
  [/fievre/, "🤒"],
  [/appelle le medecin/, "📞"],
  [/medecin soigne/, "🩺"],
  [/a une idee/, "💡"],
  [/leve le doigt/, "☝️"],
  [/explique son idee/, "💬"],
  [/donne son avis/, "👍"],
  // Lot « questions-plus » 2 (10/12), en FIN de liste : ne change aucune
  // etiquette existante (regles longues et precises, propres aux 18 nouveaux
  // exercices d'ordre de Vivre ensemble).
  [/cloche sonne/, "🔔"],
  [/eleves se rangent/, "👫"],
  [/classe monte en marchant/, "🚶"],
  [/assoit en silence/, "🤫"],
  [/regarde le feu des pietons/, "🚦"],
  [/attend le bonhomme vert/, "🟢"],
  [/traverse en marchant/, "🚸"],
  [/ines dit bonjour/, "👋"],
  [/demande une baguette/, "🥖"],
  [/paie la baguette/, "💶"],
  [/demande le sel/, "🧂"],
  [/passe le sel/, "🤲"],
  [/repond de rien/, "😊"],
  [/eloigne du groupe/, "🚶"],
  [/se fache tres fort/, "😠"],
  [/va au coin calme/, "🛋️"],
  [/rejouent ensemble/, "🎲"],
  [/^je vais vers elle$/, "🚶"],
  [/^je lui demande pourquoi$/, "❓"],
  [/^j.ecoute sa reponse$/, "👂"],
  [/^je la console$/, "🤗"],
  [/bande bleue/, "🟦"],
  [/bande blanche/, "⬜"],
  [/bande rouge/, "🟥"],
  [/conseil municipal est elu/, "👥"],
  [/conseil elit le maire/, "🎖️"],
  [/ecrit au maire/, "✉️"],
  [/conseil municipal en discute/, "💬"],
  [/ouvriers construisent/, "🏗️"],
  [/ecrit un nom/, "✍️"],
  [/plie son bulletin/, "📄"],
  [/le met dans l.urne/, "📥"],
  [/met son bulletin/, "📥"],
  [/ouvre l.urne/, "📦"],
  [/annonce le delegue/, "📣"],
  [/joue a la tablette/, "📱"],
  [/yeux fatiguent/, "🥱"],
  [/eteint la tablette/, "📴"],
  [/joue au ballon dehors/, "⚽"],
  [/joue a la console/, "🎮"],
  [/met son jeu en pause/, "⏸️"],
  [/dine avec sa famille/, "🍽️"],
  [/recoit un message bizarre/, "📩"],
  [/montre l.ecran a papa/, "👀"],
  [/bloque cet inconnu/, "🚫"],
  [/ecrit un message mechant/, "⌨️"],
  [/mia a de la peine/, "😢"],
  [/comprend son erreur/, "💭"],
  [/excuse aupres de mia/, "🙇"],
  [/lit une chose etonnante/, "😲"],
  [/se demande si c.est vrai/, "🤔"],
  [/verifie dans un livre/, "📖"],
  [/connait la bonne reponse/, "✅"],
  [/voit une publicite/, "📺"],
  [/veut le jouet/, "🧸"],
  [/reflechissent ensemble/, "💭"],
];

// Un picto est soit un emoji (rendu par la police du systeme), soit une image
// Fluent Emoji (MIT) du depot, notee "img:<nom>" -> /img/emoji/<nom>.svg.
export const PREFIXE_IMG = "img:";
export function pictoImageSrc(picto: string): string | null {
  return picto.startsWith(PREFIXE_IMG) ? `/img/emoji/${picto.slice(PREFIXE_IMG.length)}.svg` : null;
}

// Renvoie un picto PERTINENT, ou "" si l'etiquette n'en a pas (ex. un mot-outil
// « le », « les » d'une phrase a remettre en variante « ligne »). Le composant
// n'affiche alors aucune image. Pour les exercices d'ordre a « scene », toutes
// les etiquettes sont couvertes (garde-fou : test ordre-regles « picto par
// etiquette »).
export function pictoPourEtiquette(label: string): string {
  const n = norm(label);
  for (const [re, emoji] of REGLES) {
    if (re.test(n)) return emoji;
  }
  return "";
}
