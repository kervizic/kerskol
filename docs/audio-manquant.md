# État des clips audio (voix C1_s33)

> Mis à jour le 2026-10-26 après bascule de la voix Naf → **C1_s33** (clonage
> Qwen3-TTS). Le catalogue est désormais **complet** : il n'y a plus de clip
> manquant. Ce document décrit l'état réel ; pour un diagnostic frais, relancer
> `python tools/tts/catalogue.py` (comptes) et comparer au manifest déployé.

- Voix : `c1s33-v1` (voix inventée par description VoiceDesign, puis clonée depuis
  une courte référence propre ; empreinte unique, comme l'ancienne voix Naf).
- Emplacement sur le VPS : `/opt/kerskol/audio/c1s33-v1/<clip_id>.mp3`.
- `clip_id = sha1("{voix}\x1f" + texte_prononcé)[:16]` (cf. `tools/tts/nettoyage.py`).
  Le **texte prononcé** passe par `tools/tts/respelling.py` (corrections d'écoute :
  « vinte-quatre » pour que le t de vingt s'entende (sauf les nombres passés en
  écriture normale le 30/11, voir plus bas), « plusse », « ! » sur les
  consignes encourageantes, « esse » pour la lettre s). L'affichage reste inchangé.
- Format : mp3 mono 24 kHz 64 kbit/s, normalisé EBU R128.

## Catalogue complet : **1348 clés / 1348 clips** (0 manquant)

| Catégorie | Clés |
|---|---:|
| Nombres | 1010 |
| Opérateurs + amorces | 13 |
| Consignes | 23 |
| Messages | 22 |
| Titres | 15 |
| Indices | 58 |
| Dictées (phrase par phrase) | 207 |
| **Total** | **1348** |

Tous ces clips sont générés et déployés en `c1s33-v1`. Les fichiers Naf
(`naf_D-v1`) restent sur le VPS mais ne sont plus référencés par le manifest.

## Clips à générer (en attente)

Aucun. `consigne:relie-les-fruits` (« Relie les fruits pareils ! Remplis toutes
les cases. ») a été générée (graine 1234, ASR conforme) et déployée le 30/11.

## Lot du 30/11 (votes de Manu)

Déployé par `deploy_lot.py` en mode remplacement (`WIN_OUT=C:\kerskol-tts\sortie_1130
DEPLOY_KEYS=all`), sources des sons dans `C:\kerskol-tts\pilot3` (versions
approuvées du 27/10, réutilisées telles quelles) et `C:\kerskol-tts\lot1130`.

- `op:plus` : « plusse » (approuvé) au lieu de « pluss » ; vaut pour tous les
  calculs lus en briques. Les corrections en prose entière contenant « + » :
  voir « Lot plusse » ci-dessous.
- 124, 221, 324, 522, 924 : écriture normale approuvée.
- Généralisation aux autres nombres ≥ 100 en vingt-deux…vingt-neuf : 57 sur 67
  remplacés (ASR whisper small au moins aussi bon : nombre reconnu, langue fr à
  0,05 près, pause interne non allongée). Gardés en « vinte- » : 122 (vote), 123,
  126, 327, 429, 526, 529, 622, 625, 626, 722. Liste : `respelling.ECRITURE_NORMALE`.
- À refaire (candidats en écoute, rien de déployé) : 31, 61, 101, « Écoute bien ».

## Lot « plusse » (30/11 après-midi)

- Règle `respelling.signe_plus` : le **signe** « + » (isolé entre espaces, ou collé
  entre deux chiffres) est envoyé au modèle sous la forme « plusse » ; le mot
  « plus » (« le plus grand », « de plus ») n'est jamais touché (tests :
  `tools/tts/test_respelling.py`). Pilote ASR (whisper small) : « plus » reconnu
  dans 8/8 phrases, langue fr ≥ 0,98 → écriture « plusse » retenue.
- Le manifest garde `text` = affichage nettoyé (« 3 + 4 ») pour que le front
  retrouve la prose par texte, et trace `spoken` (« 3 plusse 4 »).
- Clés : `tools/tts/data/cles_plusse.txt` = 491 clés « + » (490 corrections `txt:`
  + `frag:au-debut-reste-donne`) + `frag:cl`, `frag:dl` (nouvel audio
  « centilitres », « décilitres ») + 8 fragments dont le texte existait déjà en
  prod (`frag:moins` = `op:moins`, `frag:fois`, `frag:dans`…) : simplement
  rattachés au mp3 existant par `deploy_lot` (bug corrigé : le mode normal
  ignorait les clés dont le cid était déjà connu).
- Déployé le 30/11 : pilote (8 corrections + `frag:au-debut-reste-donne`,
  `frag:cl`, `frag:dl`) + les 8 rattachements.
- Génération du reste : `C:\kerskol-tts\gen_plusse.cmd` (code dans
  `C:\kerskol-tts\plusse_code`, sortie `C:\kerskol-tts\sortie_plusse`, graine
  1234 sans re-tirage sur simple SUSPECT de durée, comme l'existant), lancée
  détachée depuis le Mac (log `~/Library/Logs/kerskol_gen_plusse.log`).
- Pour finir : `bash tools/tts/apres_plusse.sh` (avancement / relance si arrêtée ;
  sinon ASR, nouvel essai graines 4321,2025 des clips tronqués, déploiement en
  remplacement, verif_fichiers, 3 manifests, tests voix). Relançable sans risque.
- Vu au passage à l'ASR (non traité, à confirmer à l'écoute) : le signe « − »
  (U+2212) des corrections semble ne pas être prononcé (« 929 − 252 » transcrit
  « 929 252 »).

## Régénération

Sur le PC Windows (GPU), venv `C:\Audiobooks\venv` :

```
python gen_kerskol.py --out C:\kerskol-tts\sortie_c1s33 \
  --ref C:\Audiobooks\references\ref_c1s33.json --voice c1s33-v1
```

Reprise automatique (saute les clips déjà encodés). Contrôle ASR :
`relecture.py --out C:\kerskol-tts\sortie_c1s33` ; alignement karaoké :
`alignement.py --out C:\kerskol-tts\sortie_c1s33`.

## Relance du lot complet (5 170 clips) si le Mac redémarre

Le lanceur `C:\kerskol-tts\gen_full.cmd` sur manu-win est reprenable et attend le
GPU libre (`--wait-gpu`, ne tue jamais de processus) : il suffit de le relancer,
depuis le Mac, dans une session détachée qui survit à la fermeture du SSH :
```
nohup caffeinate -i ssh -o BatchMode=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=10 \
  manu-win "cmd /c C:\kerskol-tts\gen_full.cmd" > ~/Library/Logs/kerskol_gen_full.log 2>&1 &
```
Vérifier l'avancement : `nvidia-smi` sur manu-win (GPU chargé) ou compter les
`.wav` dans `C:\kerskol-tts\sortie_c1s33`.

## Voix des textes de la Bibliothèque (lecture rythmée, 01/12)

État au 01/12 04:40 : **60/60 textes avec voix** (CE2 39/39, CE1 8/8, CM1 13/13),
427 morceaux de phrases contrôlés, 8 régénérés avec une autre graine, 0 refusé. Chaque phrase est générée en C1_s33 (graine 1234, puis
4321, 2025, 77, 9999, 31337 si refusée) et contrôlée par Whisper small CPU (WER
<= 0,25 ou écart phonétique <= 12 %, langue fr) ; un texte n'est assemblé, aligné
et servi que si **toutes** ses phrases passent (jamais de lecture partielle).

Correctif du 01/12 : l'alignement aeneas coupait la fin de 27 textes (détection
d'« outro » LibriVox) ; corrigé dans `aligner.py`, les 44 textes alors servis ont
été réalignés, et un contrôle rejette désormais tout alignement qui ne couvre pas
l'audio jusqu'au bout.

**Reprise (une seule commande, depuis le Mac, autant de fois que nécessaire) :**
```
bash tools/lecture/apres_lecture.sh
```
Elle affiche l'avancement par classe, relance la génération si elle est arrêtée
(reprenable), aligne en Docker sur le VPS les textes prêts, commite, lance
`backup.sh` puis `deploy.sh`, et vérifie version.json, manifeste, audio servi,
tests lecture et kertec ×4. `--statut` : avancement seul ; `--realigner` : refait
aussi l'alignement des textes déjà servis. Journal :
`~/Library/Logs/kerskol_apres_lecture.log`.

Textes refusés (KO) : détail par phrase dans `C:\kerskol-tts\lecture_etat\<id>.json`
(essais, graines, ce que Whisper a entendu). Capture de contrôle :
`node stories/capture_biblio.mjs` (Playwright en Docker sur le VPS, voir l'en-tête).
