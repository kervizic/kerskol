# tools/tts — Voix française Kerskol (Qwen3-TTS)

Chaîne de génération des clips voix. Le moteur tourne **uniquement** sur le PC
Windows de Manu (GPU NVIDIA, accès SSH via Tailscale `manu-win`). Le Mac et le
VPS ne génèrent pas d'audio.

## Principe

- **Catalogue = source unique.** Chaque clip porte une *clé logique* (ce que le
  front interroge) et une *identité physique* = `sha1(version_voix + texte_nettoyé)`
  → un fichier `<clip_id>.mp3`. Deux textes nettoyés identiques partagent le fichier.
- Les **fichiers audio ne vont PAS dans git.** Seul le **manifest JSON** est
  committé (`frontend/public/voix/manifest.json`). Les MP3 sont déposés sur le
  VPS (`/opt/kerskol/audio`, servi par le vhost kerskol, cache long immutable).
- Recette de synthèse **imposée et figée** : réutilise la chaîne éprouvée
  `C:\Audiobooks\pipeline` (`core.py`, `voix.py`) — Qwen3-TTS-12Hz-1.7B-Base,
  empreinte `ref_naf_D` calculée une fois, seed 1234, `cap_tokens`, crête
  < −40 dB ⇒ MUET, regen multi-graines.

## Fichiers

| Fichier | Rôle | Tourne où |
|---|---|---|
| `nombres_fr.py` | nombres 0→10000 en lettres + décomposition en clés | partout |
| `dictees.py` | parse les migrations SQL, reconstruit le texte **corrigé** | partout |
| `nettoyage.py` | nettoyage texte TTS + `clip_id` (hash) — **source unique** | partout |
| `catalogue.py` | construit la liste `{key,text,cat}`, comptes, estimation GPU | partout |
| `gen_kerskol.py` | génération + contrôles + encodage MP3 + manifest | **PC Windows** |
| `data/phrases.json` | phrases statiques (opérateurs, consignes, messages, titres) | — |

## Catégories de clips

`nombre` · `operateur` (opérateurs + amorces maths) · `consigne` · `message` ·
`titre` · `dictee` (une phrase corrigée = un clip).

## Commandes

```bash
# Comptes (Mac, stdlib only) :
python3 catalogue.py            # complet
python3 catalogue.py --pilot    # sous-ensemble pilote

# Génération (PC Windows, venv C:\Audiobooks\venv) :
python gen_kerskol.py --out C:\kerskol-tts\sortie --pilot
#   reprise automatique (saute les clips déjà encodés), journal.json, manifest.json
```

Le PC a besoin des migrations SQL des dictées : variable `KERSKOL_MIGRATIONS`
ou dossier `migrations/` à côté des scripts (les 3 fichiers `0032/0033/0035`).

## Contrôles

- **MUET** : crête < −40 dB. **EMBALLÉ** : durée ≥ 95 % du plafond `cap/12`.
- **SUSPECT** : durée hors `[0,5 ; 1,7] × (caractères/20,3)` s. Pour les textes
  < 15 caractères (un nombre, « Bravo »), la durée attendue est peu fiable :
  seuil élargi à `[0,3 ; 3,0] ×` et borné `[0,25 s ; 6 s]`.
- Regen graines `1234 → 4321 → 2025 → 777 → 9999`, on garde la 1re qui passe ;
  backup horodaté avant tout écrasement.

## Format web

MP3 mono 24 kHz 64 kb/s, normalisé EBU R128 (−18 LUFS, −1,5 dBTP). Choisi car lu
nativement partout **y compris Safari iOS** (contrairement à Opus/OGG), léger,
sans conteneur, trivial à mettre en cache côté PWA.

## Parole V2 des corrections de maths (PILOTE du 01/12, pas en prod)

Retour d'écoute de Manu (kit SIGNES, 01/12) : « = » lu « agoile » ou sauté,
« > » et « × » sautés, « ÷ » mal lu, « unités » lu « unite », phrases
télégraphiques incompréhensibles pour un enfant de 8 ans.

- `parle_maths.py` : texte AFFICHÉ → texte PARLÉ V2. Accents remis (les gabarits
  du front écrivent « unites », « Resultat », « moitie »…), un gabarit réécrit en
  phrases simples par style de générateur (tables, opérations posées, conversions,
  fractions, monnaie…), tous les signes en lettres (= égale, × fois, − moins,
  ÷ divisé par, + plusse, < est plus petit que, > est plus grand que, a/b en
  fraction d'école), unités abrégées en toutes lettres, UNE étape par ligne.
- `gen_kerskol.generer_texte` : un texte multi-lignes est synthétisé ligne par
  ligne puis collé avec `PAUSE_ETAPE` (0,55 s) de silence. Un texte d'une ligne
  (toute la prod actuelle) est généré exactement comme avant.
- Activation UNIQUEMENT par `KERSKOL_PAROLE_V2=<fichier de clés>` (ex.
  `data/cles_pilote_signes_v2.txt`, 46 clés). Sans cette variable, catalogue,
  clip_id et manifest sont strictement ceux de la prod (testé).
- `asr_parole_v2.py` (PC Windows, CPU) : WER, signes entendus, clip complet.
- Tests : `python3 -m unittest test_parle_maths test_respelling`.

### Corrections « pourquoi » (03/12, branche `voix-parole-v2-pilote`, pas en prod)

Demande de Manu : chaque correction dit d'abord POURQUOI (l'idée, avec les mots
de l'école), puis une étape par phrase, puis « Donc … ». Ex. « 55 × 10, c'est
55 dizaines. 55 dizaines et 0 unité, ça s'écrit 550. Donc 55 × 10 = 550. »
(jamais « on ajoute un zéro » ni « un zéro à la place des unités », refusé
par Manu le 03/12).

- Les textes AFFICHÉS sont réécrits dans le front (source unique :
  `frontend/src/domain/calcul/corrections.ts`, testé sur toutes les valeurs des
  générateurs). Le texte PARLÉ suit le texte affiché : les anciens gabarits de
  `parle_maths.py` sont supprimés, seule la passe générique reste (signes en
  lettres, une phrase par ligne).
- `data/voix-corrections-v2.json` : les ~1 500 textes affichés qui ont changé
  (sans voix tant que les sons ne sont pas régénérés). Écrit par le front :
  `VOIX_WRITE_V2=1 npx vitest run src/lib/voix/couverture.test.ts
  src/domain/calcul/corrections.test.ts` (écrit aussi
  `data/exemples-corrections-v2.json`, 3 valeurs par style). Ajouté au catalogue
  UNIQUEMENT si `KERSKOL_PAROLE_V2` est défini.
- `styles_corrections_v2.py --ecrire` : classe ces textes par style et écrit
  `data/cles_corrections_v2.txt` (toutes les clés, génération complète) et
  `data/cles_pilote_pourquoi_v2.txt` (une correction réelle par style, écoute
  pilote). `--tableau` : exemple affiché / dit par style.
- Le garde-fou de couverture voix du front tolère ces textes (et eux seuls)
  tant qu'ils sont dans la liste : la vider après génération + déploiement.

### Accord « une » devant un nom féminin (05/12, branche `voix-une-feminin`)

Retour de Manu : « 7 milliers, 1 centaine » était dit « un centaine ».
`parle_maths.feminins` (appliqué par `parler_v2` après `milliers_en_lettres`,
texte PARLÉ seulement) : un nombre qui finit par « un » (1, 21, 31, 61, 81, 101,
1001… jamais 11, 71, 91) devant un nom de `nombres_fr.NOMS_FEMININS` se dit
« une », « vingt et une », « cent une », « deux mille une ». « 1 euro », « 1 mètre »,
« 1 kilo », « 1 litre », « 1 millier », « 1 jour » restent masculins.
Contrôle ASR : « un » entendu en lettres devant un nom féminin = refus (`une` dans
`signes_manquants`). Textes source des 1 518 corrections :
`data/corrections-v2-textes.json` (séparés de la liste de tolérance du front,
vidée au déploiement). `apres_corrections_v2.sh` : `KERSKOL_BRANCHE_V2=<branche>`.

### Corrections sans redondance (06/12, branche `corrections-sans-redondance`)

Retour de Manu : « Dans 7405 il y a de la redondance à fond ». Gabarits de
`corrections.ts` réécrits pour ne plus dire deux fois la même chose (« Il vaut
0 dizaine. 0 dizaine, c'est 0. », « 0 dizaine, c'est 0 billet », « Donc » qui
recopie la phrase d'avant...), test anti-redondance dans `corrections.test.ts`.
- Textes changés : `VOIX_WRITE_SR=1 npx vitest run src/lib/voix/sansRedondance.test.ts`
  (ajoute le lot `sans-redondance` à `data/voix-corrections-v2.json`), puis
  `python3 sans_redondance.py --ecrire` (ajoute à `corrections-v2-textes.json`,
  rien n'est retiré, et écrit `data/cles_sans_redondance.txt`).
- Sons : `nohup bash tools/tts/chaine_sans_redondance.sh >/dev/null 2>&1 & disown`
  (génération + ASR + graines, sortie `C:\kerskol-tts\sortie_sans_redondance`,
  état : `bash tools/tts/chaine_sans_redondance.sh --etat`). Rien en ligne.
- Mise en ligne : `WIN_OUT='C:\kerskol-tts\sortie_sans_redondance' DEPLOY_KEYS=<clés
  non refusées> python3 tools/tts/deploy_lot.py`, puis tolérance réduite aux refus.

### Chiffre d'un rang + nombre à trous (10/12, branche `valeur-chiffre-court`)

Retour de Manu : « Dans 7458, quelle est la valeur du chiffre des dizaines ? » est
un piège (on répond 5). L'exercice `valeur_chiffre` (MA.NUM.DECOMPOSER niveau 3,
sans migration : vérif `val` déjà autorisée) tire au hasard :
- A. « Dans 7458, quel est le chiffre des dizaines ? » → 5 ; correction « Dans 7458,
  le chiffre des dizaines est 5. » ;
- B. « 7458 = 7000 + 400 + … + 8 » → 50 ; correction « 7458 = 7000 + 400 + 50 + 8. »
Voix par MORCEAUX pour n'importe quel nombre (aucun clip entier par tirage) : les
corrections se lisent déjà ; les énoncés attendent 5 morceaux
(`data/cles_valeur_chiffre_court.txt`, `catalogue.FRAGMENTS_MANUELS`, inertes côté
front tant qu'ils sont dans `verbalize.BRIQUES_EN_ATTENTE`).
- Sons : `nohup bash tools/tts/chaine_valeur_chiffre_court.sh >/dev/null 2>&1 & disown`
  (attend la fin de la chaîne questions-plus lot 2, puis génération + ASR + graines,
  sortie `C:\kerskol-tts\sortie_valeur_chiffre_court`, état :
  `bash tools/tts/chaine_valeur_chiffre_court.sh --etat`, refus :
  `~/Library/Logs/kerskol_valeur_chiffre_court_refusees.txt`). Rien en ligne.
- Après mise en ligne : vider `BRIQUES_EN_ATTENTE` (le test verbalize le rappelle).
