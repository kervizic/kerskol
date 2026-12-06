#!/bin/bash
# gen_textes_v3_lot1.sh - generation des sons des textes v3, lot 1 (257 textes
# reecrits + 117 sons manquants = 374 clips parole V2) sur le GPU de manu-win,
# pilotee DEPUIS LE MAC (meme methode que gen_corrections_v2.sh : un ssh tenu
# ouvert par nohup + caffeinate, et une boucle qui relance si la connexion
# tombe ; la generation est reprenable).
#
# 1. Preparer le code sur manu-win (une fois, depuis la branche textes-v3-lot1) :
#      bash tools/tts/gen_textes_v3_lot1.sh --preparer
# 2. Lancer (retour immediat, survit a la fermeture du terminal) :
#      nohup bash tools/tts/gen_textes_v3_lot1.sh >/dev/null 2>&1 &
# 3. Avancement :
#      bash tools/tts/gen_textes_v3_lot1.sh --etat
# Journal Mac : ~/Library/Logs/kerskol_gen_textes_v3_lot1.log
# Journal PC  : C:\kerskol-tts\gen_textes_v3_lot1.log (detail clip par clip)
# Etape suivante : tools/tts/apres_textes_v3_lot1.sh
set -uo pipefail

WIN="manu-win"
OPTS=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ServerAliveCountMax=10)
LOG=~/Library/Logs/kerskol_gen_textes_v3_lot1.log
CODE_WIN='C:\kerskol-tts\textes_v3_code_20261206'
CODE_WIN_FWD='C:/kerskol-tts/textes_v3_code_20261206'
AVANCEMENT='C:\kerskol-tts\sortie_textes_v3_lot1\avancement.txt'
CACHE_SRC='C:\kerskol-tts\sortie_corrections_v2\phrases_cache'   # autre lot : LECTURE seule
CACHE_WIN='C:\kerskol-tts\sortie_textes_v3_lot1\phrases_cache'    # notre copie
MAX_ESSAIS=30
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >> "$LOG"; }
etat() { ssh "${OPTS[@]}" "$WIN" "Get-Content $AVANCEMENT -ErrorAction SilentlyContinue" 2>/dev/null | tr -d '\r'; }

if [ "${1:-}" = "--preparer" ]; then
  cd "$REPO" || exit 1
  [ "$(git branch --show-current)" = "textes-v3-lot1" ] || { echo "pas sur la branche textes-v3-lot1"; exit 1; }
  # Les 374 cles doivent etre dans le catalogue de generation (si voix-une-feminin
  # est fusionnee, la source du catalogue est corrections-v2-textes.json :
  # python3 tools/tts/textes_v3_lot1.py --fusionner-source, puis commit).
  (cd tools/tts && python3 textes_v3_lot1.py --verifier) || { echo "cles absentes du catalogue : rien copie"; exit 1; }
  ssh "${OPTS[@]}" "$WIN" "New-Item -ItemType Directory -Force -Path $CODE_WIN\\data | Out-Null" || { echo "manu-win injoignable"; exit 1; }
  scp -q "${OPTS[@]}" tools/tts/*.py tools/tts/gen_textes_v3_lot1.cmd "$WIN:$CODE_WIN_FWD/" || exit 1
  scp -q "${OPTS[@]}" tools/tts/data/*.json tools/tts/data/*.txt "$WIN:$CODE_WIN_FWD/data/" || exit 1
  # Copie (lecture seule de la source) du cache de phrases V2 : les phrases deja
  # synthetisees sont reprises, et le cache de l'autre lot n'est jamais modifie.
  # robocopy : codes de sortie < 8 = succes ; /XC /XN /XO = n'ecrase rien chez nous.
  ssh "${OPTS[@]}" "$WIN" "robocopy $CACHE_SRC $CACHE_WIN /E /XC /XN /XO /R:1 /W:1 /NFL /NDL /NJH /NP | Out-Null; if (\$LASTEXITCODE -ge 8) { 'ECHEC robocopy ' + \$LASTEXITCODE } else { 'cache copie : ' + (Get-ChildItem $CACHE_WIN -File).Count + ' fichiers' }" | tr -d '\r'
  echo "code copie dans $CODE_WIN (cles : $(grep -vc '^#' tools/tts/data/cles_v3_lot1_tout.txt))"
  exit 0
fi

if [ "${1:-}" = "--etat" ]; then
  e="$(etat)"
  [ -n "$e" ] || e="pas encore de fichier d avancement (chargement du modele ?)"
  echo "$e"
  if pgrep -f "gen_textes_v3_lot1.sh" | grep -vq "^$$\$"; then echo "Mac : boucle de generation EN COURS"; else echo "Mac : boucle de generation ARRETEE"; fi
  ssh "${OPTS[@]}" "$WIN" "Get-Content C:\\kerskol-tts\\gen_textes_v3_lot1.log -Tail 3" 2>/dev/null | tr -d '\r'
  exit 0
fi

# une seule boucle a la fois, et jamais en meme temps qu'une autre generation
LOCK=/tmp/kerskol_gen_textes_v3_lot1.lock
if pgrep -f "gen_corrections_v2.sh|gen_plusse" > /dev/null; then echo "une autre generation tourne : rien lance."; exit 0; fi
if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then
    echo "deja en cours (pid $(cat "$LOCK/pid")) : rien lance."; exit 0
  fi
  rm -rf "$LOCK"; mkdir "$LOCK"
fi
echo $$ > "$LOCK/pid"
trap 'rm -rf "$LOCK"' EXIT

log "=== boucle de generation textes v3 lot 1 (pid $$) ==="
for essai in $(seq 1 "$MAX_ESSAIS"); do
  log "essai $essai : ssh $WIN gen_textes_v3_lot1.cmd"
  caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c $CODE_WIN\\gen_textes_v3_lot1.cmd" >> "$LOG" 2>&1
  rc=$?
  e="$(etat)"
  log "ssh termine (rc=$rc) : ${e:-avancement illisible}"
  if [[ "$e" =~ fait\ ([0-9]+)/([0-9]+) ]] && [ "${BASH_REMATCH[1]}" = "${BASH_REMATCH[2]}" ]; then
    log "=== FINI : ${BASH_REMATCH[1]}/${BASH_REMATCH[2]} clips. Etape suivante : tools/tts/apres_textes_v3_lot1.sh ==="
    exit 0
  fi
  sleep 60
done
log "=== ARRET apres $MAX_ESSAIS essais : verifier manu-win, puis relancer ce script ==="
exit 1
