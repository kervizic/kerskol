# Générateur de grilles — Maison des jeux

Génère HORS LIGNE les grilles du jeu « Relie les fruits » (puzzle type
Numberlink, famille Nikoli, libre de droits). Les grilles sont stockées en JSON
dans `frontend/src/domain/jeux/grilles/relie-p<N>.json` (une par palier) et
embarquées dans le build.

## Garanties

- Grille **entièrement remplie** (l'union des chemins couvre toutes les cases).
- Solution **unique**, prouvée par un solveur qui compte les solutions et
  s'arrête à 2 (on ne garde que les grilles à solution unique dans la limite de
  nœuds du solveur). Le même solveur est porté en TS (`frontend/src/domain/jeux/
  solveur.ts`) et re-vérifie l'unicité dans les tests (`grilles.test.ts`).
- ≥ 40 grilles par palier (le dépôt en contient 45), distinctes à rotation /
  miroir près.
- **Sans raccourci** : aucune façon de relier toutes les paires en laissant une
  case vide (`verifier.mjs`, `compterSolutionsRelache` = 1).
- Déterministe (graine fixe par palier) : regénérable à l'identique.

## Paliers (échelle 2, 30/11)

Calée sur la progression des jeux de référence type Flow : **moins de paires,
chemins plus longs, montée plus douce**. À taille égale, moins de paires = plus
difficile (chemins plus longs, moins de repères).

| Palier | Grille | Paires | Longueur moyenne d'un chemin | Grilles |
| --- | --- | --- | --- | --- |
| 1 | 4×4 | 3 | 5,3 cases | 45 |
| 2 | 5×5 | 4 | 6,3 cases | 45 |
| 3 | 6×6 | 6 | 6,0 cases | 45 (dont 1 Craftoonix, MIT) |
| 4 | 6×6 | 5 | 7,2 cases | 45 |
| 5 | 7×7 | 8 | 6,1 cases | 45 |
| 6 | 7×7 | 7 | 7,0 cases | 45 |

Ancienne échelle : 4×4/4, 5×5/5, 6×6/7, 7×7/10, 7×7/12 (chemins moyens 4 à 5
cases). Identifiants désormais `r<palier>-NNN` (les anciens `p<palier>-NNN` de
l'historique ne désignent plus les mêmes grilles).

Doit rester aligné avec `frontend/src/domain/jeux/difficulte.ts` (`PALIERS`).

### Limites mesurées (règle « sans raccourci » de Manu)

Taux de grilles sans raccourci parmi les candidats du générateur :
4×4/3 2,6 % · 5×5/4 0,8 % · 6×6/6 0,2 % · 6×6/5 0,04 % · 7×7/8 0,04 % ·
7×7/7 0,013 % · **7×7/6 : 0 sur 40 000** · **8×8 (8 à 11 paires) : 0 sur
35 000**. D'où : 7 paires minimum en 7×7, pas de palier 8×8 (de toute façon
limite à 390 px : cases de ~44 px).

### Étude des jeux open source (`analyse-opensource.mjs`)

| Dépôt | Licence | Niveaux | Passent le vérificateur | Usage |
| --- | --- | --- | --- | --- |
| Craftoonix/numberlink-generator-solver | MIT | 4 200 (5×5 à 10×10, 2 à 9 paires, bouts aléatoires) | 16 : 13 en 5×5 (5-6 paires), 3 en 6×6 (6-7 paires), 0 en 7×7+ | 1 reprise (6×6/6, palier 3) ; les autres n'ont pas le profil d'un palier |
| xpxcd-14/flow3ds | code MIT, **packs = niveaux du jeu commercial Flow Free** | 750 (5×5 à 9×9) | 54 (7 %) | statistiques seulement, rien repris |
| thomasahle/numberlink | AGPL-3.0 | générateur + puzzles | — | inspiration seulement |
| mzucker/flow_solver | non précisée, niveaux Flow Free | — | — | rien repris |

Progression de référence relevée (flow3ds, moyenne des chemins) : 5×5/4-5
(5-6 cases) → 6×6/5-6 (6-7) → 7×7/6-7 (7-8) → 8×8/7-8 (8-9). Seulement ~7 %
de ces niveaux respectent notre règle « sans raccourci ».

## Méthode

1. Un chemin **hamiltonien** aléatoire couvrant toute la grille est produit par
   l'algorithme *backbite* (part d'un serpent, applique des mouvements qui
   transforment un chemin hamiltonien en un autre — ne échoue jamais, rapide).
2. Il est découpé en K segments (≥ 2 cases) : chaque segment devient une paire,
   ses extrémités sont les deux fruits.
3. Le solveur vérifie l'unicité. On recommence tant que la solution n'est pas
   unique.

Le palier 6 (7×7/7) est le plus coûteux : ~1 min 30 (200 000 candidats).

## Usage

```bash
# Tous les paliers (45 grilles chacun), avec les grilles open source retenues
node tools/jeux/analyse-opensource.mjs <dossier craftoonix> craftoonix --export imports.json
node tools/jeux/generate.mjs --count 45 --import imports.json

# Un seul palier
node tools/jeux/generate.mjs --count 45 --palier 4

# Mesurer le taux d'unicité (diagnostic)
node tools/jeux/generate.mjs --probe --palier 5 --count 2000
```

Node seul, aucune dépendance npm.
