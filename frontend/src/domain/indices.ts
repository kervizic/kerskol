// Indices (bouton « Indice », icone Lucide Lightbulb) affiches aux NIVEAUX 1 et 2
// SEULEMENT, sur la page d'exercice. Un indice aide l'enfant SANS donner la
// reponse : il rappelle la methode ou le piege, en une ou deux phrases COURTES
// redigees POUR L'ORAL (pas de « / », pas de fleche, pas de symbole, pas
// d'abreviation, pas de guillemet decoratif). L'utilisation d'un indice n'est
// JAMAIS enregistree : l'escalier des niveaux suffit (au niveau 3 il n'y a plus
// d'indice ; si l'enfant echoue il redescend au niveau 2).
//
// Un indice par competence (les codes sont ceux du referentiel). Les memes
// textes sont verses au catalogue voix (tools/tts/data/phrases.json, cle
// « indice:<competence> ») pour une future synthese audio.

export const INDICES: Record<string, string> = {
  // --- Francais -------------------------------------------------------------
  "FR.CONJ.PRESENT":
    "Le présent, c'est maintenant. Regarde bien le petit mot devant le verbe. Avec nous, le verbe finit souvent par ons. Avec vous, il finit souvent par ez.",
  "FR.CONJ.FUTUR":
    "Le futur, c'est demain. Souvent, on entend le son r juste avant la fin, comme dans je chanterai.",
  "FR.CONJ.IMPARFAIT":
    "L'imparfait, c'est avant, autrefois. Souvent le verbe se termine par ais, ait ou aient.",
  "FR.CONJ.PASSE_COMPOSE":
    "Le passé composé, c'est deux mots. D'abord avoir ou être, puis le verbe. Avec être, pense à accorder avec le sujet.",
  "FR.CONJ.PASSE_SIMPLE":
    "Le passé simple, c'est le passé des histoires. Pour il, souvent le verbe finit par a, comme il chanta. Pour ils, souvent par èrent, comme ils chantèrent.",
  "FR.CONJ.IMPERATIF":
    "L'impératif, c'est pour donner un ordre. Avec tu et un verbe en er, il n'y a pas de s à la fin, comme range. Avec nous, le verbe finit par ons. Avec vous, par ez.",
  "FR.ORTHO.DETECTIVE":
    "Lis la phrase tout doucement dans ta tête. Cherche les petits mots qui se ressemblent et qui se cachent.",

  // --- Grammaire (indices aux niveaux 1 et 2 seulement) ---------------------
  "FR.GRAM.NATURE":
    "Le nom dit une personne, un animal ou une chose, comme chat. Le verbe dit une action, comme jouer. L'adjectif décrit, comme grand. Le petit mot devant le nom est un déterminant.",
  "FR.GRAM.SUJET_VERBE":
    "Le verbe dit l'action. Pour trouver le sujet, demande-toi qui fait l'action, comme dans la fille court.",
  "FR.GRAM.TYPES_PHRASES":
    "Écoute la phrase. Si elle attend une réponse, elle pose une question. Si elle montre une émotion forte, c'est une exclamation. Si elle commande, elle donne un ordre.",
  "FR.GRAM.PONCTUATION":
    "On met un point quand la phrase raconte quelque chose. On met un point d'interrogation quand la phrase pose une question. Un nom de personne ou de ville prend une majuscule.",
  "FR.GRAM.GROUPE_NOMINAL":
    "Regarde le petit mot du début. Le mot les montre qu'il y a plusieurs choses, c'est le pluriel. Le nom dit la chose, l'adjectif la décrit.",

  // --- Vocabulaire (indices aux niveaux 1 et 2 seulement) -------------------
  "FR.VOC.ALPHABET":
    "Dans le dictionnaire, les mots sont rangés par la première lettre. Si deux mots commencent par la même lettre, on regarde la lettre d'après.",
  "FR.VOC.FAMILLES":
    "Les mots d'une même famille se ressemblent au début et parlent de la même chose. Cherche le petit morceau qu'ils ont en commun, comme dent dans dentiste.",
  "FR.VOC.SYN_CONTRAIRES":
    "Un synonyme veut dire presque la même chose. Un contraire veut dire le contraire. Parfois on ajoute un petit mot devant pour dire le contraire, comme mal ou dé.",
  "FR.VOC.PREFIXE_SUFFIXE":
    "Un préfixe se met au début du mot, comme re qui veut dire encore. Un petit bout à la fin, comme eur, montre la personne qui fait l'action.",
  "FR.VOC.CATEGORIES":
    "Cherche le mot général qui regroupe tous les autres. Le chien et le chat sont des animaux.",

  // --- Mots a savoir (indices aux niveaux 1 et 2 seulement) -----------------
  "FR.MOTS.INVARIABLES":
    "Ces petits mots ne changent jamais. Écoute bien les lettres de la fin qu'on n'entend pas, comme le s de toujours ou le p de beaucoup.",

  // --- Comprendre un texte (indices aux niveaux 1 et 2 seulement) -----------
  "FR.LECTURE.INFO":
    "Relis le texte tout doucement. La réponse est écrite dans le texte. Cherche le mot ou le petit groupe de mots qui répond à la question.",
  "FR.LECTURE.INFERENCE":
    "Le texte ne dit pas tout. Regarde ce que fait le personnage ou ce qui se passe, et devine. Par exemple, s'il saute de joie, c'est qu'il est content.",
  "FR.LECTURE.ORDRE":
    "Cherche ce qui se passe en premier, puis ensuite, puis à la fin. Les petits mots comme d'abord, puis et enfin t'aident à trouver l'ordre.",
  "FR.LECTURE.VRAIFAUX":
    "Relis la phrase, puis cherche dans le texte si c'est pareil. Si le texte dit la même chose, c'est vrai. Si le texte dit le contraire, c'est faux.",
  "FR.LECTURE.SENS_MOT":
    "Relis toute la phrase où se trouve le mot. Les autres mots autour t'aident à deviner ce qu'il veut dire.",

  // --- Les mots de la maitresse (indices aux niveaux 1 et 2 seulement) ------
  "FR.MAITRESSE.MOTS":
    "Regarde bien chaque lettre. Écoute les lettres de la fin qu'on n'entend pas, et pense aux accents.",
  "FR.MAITRESSE.DICTEE":
    "Lis la phrase tout doucement dans ta tête. Cherche le mot qui manque ou le mot piégé qui se cache.",

  // --- Calcul mental --------------------------------------------------------
  "MA.CM.ADDITION":
    "Va d'abord jusqu'à dix. Pour huit plus cinq : huit plus deux font dix, puis encore trois.",
  "MA.CM.COMPL_SUP":
    "Avance par bonds : d'abord jusqu'à la dizaine suivante, puis de dix en dix. Additionne tes bonds.",
  "MA.CM.DIV_RESTE":
    "Fais des paquets avec le petit nombre. Récite sa table sans dépasser le grand nombre. Ce qui reste à la fin, trop petit pour faire un paquet, c'est le reste.",
  "MA.CM.DIV10_100":
    "Imagine que le nombre est une somme en euros. Tu la changes en billets de 10 euros. Combien de billets ? C'est la réponse. Pour diviser par 100, prends des billets de 100 euros.",
  "MA.CM.DOUBLES":
    "Le double, c'est deux fois le même nombre. Tu l'ajoutes avec lui-même.",
  "MA.CM.MOITIES":
    "Coupe le nombre en dizaines et en unités. Prends la moitié de chaque morceau, puis remets-les ensemble.",
  "MA.CM.SOMMES_DIFF":
    "Ajoute d'abord les dizaines, puis les unités. Pour neuf, ajoute dix, puis enlève un.",

  // --- Geometrie (indices aux niveaux 1 et 2 seulement) ---------------------
  "MA.GEO.FIGURES":
    "Compte les côtés et regarde les coins. Le carré a quatre côtés pareils. Le rectangle a des côtés longs et des côtés courts. Le triangle a trois côtés. Le cercle est tout rond, sans coin.",
  "MA.GEO.VOCABULAIRE":
    "Un côté, c'est un bord droit. Un sommet, c'est un coin où deux côtés se rejoignent. Un angle droit est bien carré, comme le coin d'une feuille.",
  "MA.GEO.SOLIDES":
    "Pense à un objet qui a la même forme. Le cube est comme un dé, le pavé comme une boîte, la boule comme un ballon, le cylindre comme une boîte de conserve.",
  "MA.GEO.SYMETRIE":
    "Imagine que tu plies la figure sur le trait du milieu. Si les deux moitiés se posent l'une sur l'autre, il y a un axe de symétrie.",
  "MA.GEO.CONSTRUIRE":
    "Touche les nœuds du quadrillage pour poser les coins. Le trait se trace tout seul entre deux points. Compte bien les carreaux de chaque côté.",

  // --- Se reperer (indices aux niveaux 1 et 2 seulement) --------------------
  "MA.REPERE.QUADRILLAGE":
    "Pour trouver une case, lis d'abord la lettre de la colonne, puis le numéro de la ligne. La lettre d'abord, le chiffre ensuite.",
  "MA.REPERE.DEPLACEMENTS":
    "Avance une case à la fois. Vers la droite, tu changes de colonne. Vers le haut, tu changes de ligne et tu montes.",
  "MA.REPERE.PLAN":
    "Lève ta main droite. Sur le plan, ce qui est du côté de cette main est à droite. L'autre côté est à gauche.",
  "MA.REPERE.PROGRAMMER":
    "Lis les cartes une par une, dans l'ordre. Fais avancer le robot case par case. Quand il tourne à droite ou à gauche, il change de direction avant de repartir.",

  // --- Tableaux et graphiques (indices aux niveaux 1 et 2 seulement) --------
  "MA.DONNEES.TABLEAU":
    "Pour lire une case, suis d'abord la ligne, puis descends dans la bonne colonne. L'endroit où la ligne et la colonne se croisent donne le nombre.",
  "MA.DONNEES.COMPLETER":
    "Regarde le total. Additionne les nombres que tu connais, puis cherche ce qu'il manque pour arriver jusqu'au total.",
  "MA.DONNEES.BARRES":
    "Suis la barre jusqu'en haut, puis regarde le trait en face. Le nombre à côté de ce trait donne la hauteur de la barre.",
  "MA.DONNEES.PICTOGRAMME":
    "Compte les images d'une ligne. Si chaque image vaut deux objets, ajoute deux pour chaque image, comme deux et deux et deux.",
  "MA.DONNEES.COMPARER":
    "Lis d'abord les deux nombres. Pour savoir combien il y en a de plus, enlève le plus petit nombre du plus grand.",

  // --- Fractions ------------------------------------------------------------
  "MA.FRAC.SIMPLES":
    "Le chiffre du bas dit en combien de parts on coupe. Le chiffre du haut dit combien de parts on prend.",

  // --- Mesures --------------------------------------------------------------
  "MA.MES.DUREES":
    "Pense à tout mettre dans la même unité. Une heure, c'est soixante minutes.",
  "MA.MES.HEURE":
    "Regarde d'abord la petite aiguille pour les heures, puis la grande aiguille pour les minutes.",
  "MA.MES.LONGUEURS":
    "Pense à tout mettre dans la même unité. Un mètre, c'est cent centimètres.",
  "MA.MES.MASSES_CONTENANCES":
    "Pense à tout mettre dans la même unité. Un kilo, c'est mille grammes. Un litre, c'est mille millilitres.",

  // --- Numeration -----------------------------------------------------------
  "MA.NUM.COMPARER":
    "Regarde d'abord lequel a le plus de chiffres. S'ils en ont autant, compare les chiffres un par un en partant de la gauche.",
  "MA.NUM.DECOMPOSER":
    "Coupe le nombre en tranches : les milliers, les centaines, les dizaines et les unités.",
  "MA.NUM.LIRE_ECRIRE":
    "Coupe le nombre en tranches : d'abord les milliers, puis les centaines, puis le reste.",
  "MA.NUM.SUITE":
    "Regarde de combien on avance à chaque fois entre deux nombres.",

  // --- Problemes ------------------------------------------------------------
  "MA.PB.ADD_SUB":
    "Demande-toi si on met ensemble ou si on enlève.",
  "MA.PB.DEUX_ETAPES":
    "Fais une étape à la fois. Trouve d'abord le premier résultat, puis sers-t'en pour la suite.",
  "MA.PB.MESURES":
    "Pense à tout mettre dans la même unité avant de calculer.",
  "MA.PB.MONNAIE":
    "Pour payer, commence par le plus gros billet possible. Pour rendre la monnaie, avance depuis le prix jusqu'à la somme donnée.",
  "MA.PB.MULT_DIV":
    "Demande-toi si on partage en parts égales ou si on groupe par paquets.",

  // --- Calcul pose ----------------------------------------------------------
  "MA.POSE.ADDITION":
    "Commence par les unités, à droite. Si ça fait dix ou plus, écris les unités en bas et retiens la dizaine dans la colonne d'à côté.",
  "MA.POSE.SOUSTRACTION":
    "Commence par les unités, à droite. Si le chiffre du haut est trop petit, échange 1 dizaine contre 10 unités.",
  "MA.POSE.MULTIPLICATION":
    "Commence par les unités, à droite, et n'oublie pas les retenues.",
  "MA.POSE.DIVISION":
    "Fais des paquets avec le petit nombre. Le nombre de paquets va à droite. Ce qui reste va en bas, et il doit être plus petit que la taille d'un paquet.",
  "MA.DEC.DROITE":
    "La droite est partagée en dix petits pas entre deux nombres entiers. Chaque pas, c'est un dixième. Compte les pas depuis l'entier de gauche pour trouver le chiffre après la virgule.",
  "MA.DEC.RANGER":
    "Pour comparer, regarde d'abord la partie entière. Si elle est pareille, regarde le chiffre des dixièmes, juste après la virgule. Attention, 0,7 est plus grand que 0,07.",

  // --- Questionner le monde : Le vivant -------------------------------------
  "QM.VIVANT.CARACTERISTIQUES":
    "Un être vivant naît, grandit, mange et aura des petits. Une chose qui ne grandit pas et ne mange pas n'est pas vivante.",
  "QM.VIVANT.CYCLES":
    "Cherche d'abord le tout début, par exemple l'œuf ou la graine. Puis suis ce qui grandit, étape par étape.",
  "QM.VIVANT.CHAINES":
    "Commence toujours par la plante. Ensuite, c'est l'animal qui la mange, puis l'animal plus grand qui mange le premier.",
  "QM.VIVANT.PLANTES":
    "Pense à ce qui tombe du ciel et à ce qui brille le jour. Une plante a besoin d'eau et de lumière.",
  "QM.VIVANT.CORPS":
    "Chaque partie du corps a un rôle. Les yeux voient, les oreilles entendent, les os tiennent le corps debout.",
  "QM.VIVANT.HYGIENE":
    "Pour être en forme, on mange des fruits et des légumes, on bouge, on dort assez et on se brosse les dents.",

  // --- Questionner le monde : La matière ------------------------------------
  "QM.MATIERE.ETATS":
    "Un solide garde sa forme, comme un caillou. Un liquide coule et prend la forme du verre. Un gaz, comme l'air, est partout et invisible.",
  "QM.MATIERE.EAU":
    "Le froid rend l'eau dure, c'est la glace. La chaleur la change en vapeur. Pense à ce que fait le froid et ce que fait le chaud.",
  "QM.MATIERE.MELANGES":
    "Le sucre se cache dans l'eau, il se dissout. Le sable, lui, tombe au fond. Demande-toi si on voit encore ce qu'on a ajouté.",
  "QM.MATIERE.AIR":
    "On ne voit pas l'air, mais il prend de la place : il gonfle un ballon. Quand il bouge, c'est le vent.",

  // --- Questionner le monde : Les objets ------------------------------------
  "QM.OBJETS.CIRCUIT":
    "L'ampoule s'allume seulement si le chemin fait une boucle complète. Si l'interrupteur est ouvert ou si un fil est coupé, le courant ne passe pas.",
  "QM.OBJETS.FONCTIONS":
    "Demande-toi à quoi sert l'objet, ce qu'on fait avec. Les ciseaux coupent, le stylo écrit, la montre donne l'heure.",
  "QM.OBJETS.LEVIERS":
    "Sur une balance, le côté le plus lourd descend. Elle est équilibrée quand les deux côtés ont le même poids.",
  "QM.OBJETS.NUMERIQUE":
    "Devant un écran, on demande à un adulte, on fait des pauses pour les yeux, et on ne parle jamais à un inconnu.",

  // --- Questionner le monde : L'espace --------------------------------------
  "QM.ESPACE.SEREPERER":
    "Un plan montre les lieux vus d'en haut, comme si on volait. La maquette est un petit modèle en volume.",
  "QM.ESPACE.PLANETE":
    "La Terre est une boule. Les grands morceaux de terre sont les continents, les grandes étendues d'eau sont les océans.",
  "QM.ESPACE.FRANCE":
    "Nous habitons en France. Sa capitale est Paris, et la Seine traverse Paris.",
  "QM.ESPACE.CARDINAUX":
    "Le soleil se lève à l'est et se couche à l'ouest. Sur la plupart des cartes, le nord est en haut.",
  "QM.ESPACE.PAYSAGES":
    "La ville a des immeubles, la campagne des champs, la montagne de hauts sommets, le littoral le bord de la mer.",

  // --- Questionner le monde : Le temps --------------------------------------
  "QM.TEMPS.CALENDRIER":
    "Une semaine a 7 jours, une année a 12 mois. Après lundi vient mardi. Le même jour revient chaque 7 jours.",
  "QM.TEMPS.FRISE":
    "Cherche ce qui se passe en premier, puis ensuite. Le matin vient avant le soir, hier avant demain.",
  "QM.TEMPS.GENERATIONS":
    "Les grands-parents sont nés avant les parents, et les parents avant les enfants. Le plus âgé, c'est le grand-parent.",
  "QM.TEMPS.AUTREFOIS":
    "Autrefois, c'était il y a longtemps : la plume, la bougie, l'ardoise. Aujourd'hui : l'ordinateur, l'électricité.",
  "QM.TEMPS.JOURNUIT":
    "Le jour, le soleil éclaire. La nuit, on voit la lune. Il fait jour puis nuit parce que la Terre tourne.",

  // --- Vivre ensemble / EMC (indices aux niveaux 1 et 2 seulement) ----------
  "EMC.RESPECT.REGLES":
    "Pense à la règle qui aide tout le monde. En classe, on lève le doigt pour parler et on écoute les autres.",
  "EMC.RESPECT.POLITESSE":
    "Les mots gentils font du bien. On dit bonjour, merci, s'il te plaît et pardon.",
  "EMC.RESPECT.DIFFERENCES":
    "Chacun est différent et c'est très bien. Les filles et les garçons ont les mêmes droits et peuvent tout faire.",
  "EMC.RESPECT.MOQUERIE":
    "On ne rit jamais méchamment de quelqu'un. Si on t'embête ou si tu vois une moquerie, parle à un adulte de confiance.",
  "EMC.EMOTIONS.RECONNAITRE":
    "Écoute ton corps. La joie fait sourire, la peur fait battre le cœur, la colère donne chaud, la tristesse donne envie de pleurer.",
  "EMC.EMOTIONS.CALME":
    "Quand une émotion est forte, on s'arrête et on respire doucement. On utilise des mots, jamais les mains.",
  "EMC.EMOTIONS.EMPATHIE":
    "Imagine ce que l'autre ressent. S'il est triste, on le console. S'il a besoin d'aide, on l'aide.",
  "EMC.REPUBLIQUE.DROITS":
    "Les enfants ont des droits, comme aller à l'école. À l'école, ils ont aussi des devoirs, comme écouter et respecter les autres.",
  "EMC.REPUBLIQUE.SYMBOLES":
    "Pense à ce qu'on voit sur la mairie. Le drapeau est bleu, blanc, rouge. Le chant de la France est la Marseillaise.",
  "EMC.REPUBLIQUE.COMMUNE":
    "La commune, c'est ton village ou ta ville. La personne qui la dirige est le maire, et il travaille à la mairie.",
  "EMC.REPUBLIQUE.VOTER":
    "Pour choisir sans se disputer, on vote. Chacun a une voix, et celui qui a le plus de voix est élu.",
  "EMC.ECRANS.TEMPS":
    "Les écrans, c'est bien mais pas trop longtemps. On fait des pauses, on bouge, et on les éteint avant de dormir.",
  "EMC.ECRANS.DONNEES":
    "Ton adresse et ton mot de passe restent secrets. Si on te demande tes informations, préviens un adulte.",
  "EMC.ECRANS.POLITESSE":
    "Derrière l'écran, il y a une vraie personne. On reste poli dans les messages, comme quand on se parle en vrai.",
  "EMC.ECRANS.ESPRITCRITIQUE":
    "Sur Internet, tout n'est pas vrai. Avant de croire une chose, on réfléchit et on vérifie avec un adulte.",

  // --- Sciences et technologie (programme 2026 ; indices aux niveaux 1 et 2) -
  "ST.MATIERE.ETATS":
    "La balance mesure la masse. Le sel et le sucre se dissolvent dans l'eau ; le sable, non : on le récupère avec un filtre (filtration).",
  "ST.PHYSIQUE.LUMIERE":
    "Transparent : on voit au travers. Translucide : la lumière passe un peu. Opaque : la lumière ne passe pas et forme une ombre.",
  "ST.VIVANT.CLASSER":
    "Une espèce = des individus qui ont des petits ensemble. Ovipare : pond des œufs. Vivipare : les petits naissent déjà formés.",
  "ST.VIVANT.ECOSYSTEMES":
    "Un écosystème = des êtres vivants, leur milieu et leurs relations. Dans une chaîne, la flèche va du mangé vers le mangeur.",
  "ST.CORPS.SANTE":
    "Le cerveau commande le corps, la mémoire et les émotions. À la puberté, le corps grandit : cela arrive à des âges différents, c'est normal.",
  "ST.TERRE.CIEL":
    "Thermomètre (température), pluviomètre (pluie), anémomètre (vent). La Lune change de forme : ce sont ses phases.",
  "ST.OBJETS.TECHNIQUE":
    "Chaque partie d'un objet a une fonction (le bouchon protège la pointe du stylo). Un programme commande un robot, dans le bon ordre.",

  // --- Histoire (nouveau programme 2026 ; indices aux niveaux 1 et 2) -------
  "HIST.MOYENAGE":
    "Au Moyen Âge, le seigneur commande la seigneurie ; les paysans cultivent la terre et doivent la dîme à l'Église.",
  "HIST.MONARCHIE":
    "François Ier aimait les arts (Léonard de Vinci) ; Henri IV signe l'édit de Nantes en 1598 ; Louis XIV, le Roi-Soleil, règne depuis Versailles.",
  "HIST.EXPLORATIONS":
    "Avec la caravelle et la boussole, Christophe Colomb atteint l'Amérique en 1492. La traite a déporté des millions d'Africains réduits en esclavage.",
  "HIST.REVOLUTION":
    "En 1789 : les Lumières, les cahiers de doléances, la prise de la Bastille le 14 juillet, puis la Déclaration des droits de l'Homme et du citoyen.",
  "HIST.FRISE":
    "La frise range les événements dans le temps. Un siècle, c'est cent ans. En chiffres romains, V vaut 5, X vaut 10, C vaut 100.",

  // --- Géographie (nouveau programme 2026 ; indices aux niveaux 1 et 2) -----
  "GEO.NOURRIR":
    "Se nourrir, c'est manger et boire. Le riz, le blé et le maïs sont des céréales : les aliments de base du monde.",
  "GEO.INEGALITES":
    "Le planisphère montre toute la Terre. L'eau potable, l'école et les soins sont des besoins essentiels : tous n'y ont pas encore accès.",
  "GEO.DEPLACER":
    "On se déplace sur terre (train, voiture), sur l'eau (bateau) ou dans les airs (avion). On mesure les trajets en kilomètres et en temps.",
  "GEO.COMMUNIQUER":
    "Internet relie les ordinateurs du monde. De grands câbles au fond des océans et des satellites transportent les communications.",

  // --- EMC CM1 (indices aux niveaux 1 et 2 seulement) -----------------------
  "EMC.DROITS":
    "Chaque enfant a des droits : aller à l'école, être soigné, jouer. On a aussi des devoirs, comme respecter les autres.",
  "EMC.SYMBOLES":
    "Pense aux symboles de la France : le drapeau bleu blanc rouge, Marianne, la devise Liberté Égalité Fraternité, la Marseillaise.",
  "EMC.COOPERATION":
    "Coopérer, c'est écouter, partager et s'entraider. Si quelqu'un t'embête, tu en parles à un adulte de confiance.",
  "EMC.EGALITE":
    "Filles et garçons ont les mêmes droits et peuvent faire les mêmes jeux et les mêmes métiers.",
  "EMC.PRUDENCE":
    "Sur Internet, on ne donne jamais son adresse ni son mot de passe. On demande à un adulte avant de cliquer.",
  "EMC.ENGAGEMENT":
    "Le délégué représente la classe : on le choisit en votant. S'engager, c'est aider les autres.",
  "EMC.LAICITE":
    "La laïcité, c'est la liberté de croire ou de ne pas croire. À l'école, on accueille tout le monde pareil et on respecte les croyances de chacun.",
};

// Indice d'une competence, UNIQUEMENT aux niveaux 1 et 2 (sinon null : plus
// d'indice au niveau 3 et au-dela, l'escalier des niveaux prend le relais).
export function indicePour(competence: string, niveau: number): string | null {
  if (niveau > 2) return null;
  return INDICES[competence] ?? null;
}
