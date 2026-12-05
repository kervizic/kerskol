#!/bin/bash
# gen_corrections_v2.sh - generation des 1 518 corrections « pourquoi » (parole
# V2) sur le GPU de manu-win, pilotee DEPUIS LE MAC.
#
# Pourquoi depuis le Mac : le compte ssh de manu-win (claude-agent, non admin)
# ne peut ni creer de tache planifiee « sans session » ni lancer de process qui
# survive a la fin du ssh (WMI / S4U refuses, Start-Process tue a la
# deconnexion). On garde donc la methode de gen_plusse : un ssh tenu ouvert par
# un process systeme du Mac (nohup + caffeinate), et ICI une boucle qui RELANCE
# toute seule si la connexion tombe (la generation est reprenable : mp3 deja
# faits sautes, phrases deja synthetisees reprises du cache).
#
# Lancer (retour immediat, survit a la fermeture du terminal) :
#   nohup bash tools/tts/gen_corrections_v2.sh >/dev/null 2>&1 &
# Avancement :
#   bash tools/tts/gen_corrections_v2.sh --etat
# Journal Mac : ~/Library/Logs/kerskol_gen_corrections_v2.log
# Journal PC  : C:\kerskol-tts\gen_corrections_v2.log (detail clip par clip)
set -uo pipefail

WIN="manu-win"
OPTS=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ServerAliveCountMax=10)
LOG=~/Library/Logs/kerskol_gen_corrections_v2.log
AVANCEMENT='C:\kerskol-tts\sortie_corrections_v2\avancement.txt'
MAX_ESSAIS=30

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >> "$LOG"; }
etat() { ssh "${OPTS[@]}" "$WIN" "Get-Content $AVANCEMENT -ErrorAction SilentlyContinue" 2>/dev/null | tr -d '\r'; }

if [ "${1:-}" = "--etat" ]; then
  e="$(etat)"
  [ -n "$e" ] || e="pas encore de fichier d avancement (chargement du modele ?)"
  echo "$e"
  if pgrep -f "gen_corrections_v2.sh" | grep -vq "^$$\$"; then echo "Mac : boucle de generation EN COURS"; else echo "Mac : boucle de generation ARRETEE"; fi
  ssh "${OPTS[@]}" "$WIN" "Get-Content C:\\kerskol-tts\\gen_corrections_v2.log -Tail 3" 2>/dev/null | tr -d '\r'
  exit 0
fi

# une seule boucle a la fois (jamais deux generations sur la meme sortie)
LOCK=/tmp/kerskol_gen_corrections_v2.lock
if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then
    echo "deja en cours (pid $(cat "$LOCK/pid")) : rien lance."; exit 0
  fi
  rm -rf "$LOCK"; mkdir "$LOCK"
fi
echo $$ > "$LOCK/pid"
trap 'rm -rf "$LOCK"' EXIT

log "=== boucle de generation (pid $$) ==="
for essai in $(seq 1 "$MAX_ESSAIS"); do
  log "essai $essai : ssh $WIN gen_corrections_v2.cmd"
  caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c C:\\kerskol-tts\\gen_corrections_v2.cmd" >> "$LOG" 2>&1
  rc=$?
  e="$(etat)"
  log "ssh termine (rc=$rc) : ${e:-avancement illisible}"
  if [[ "$e" =~ fait\ ([0-9]+)/([0-9]+) ]] && [ "${BASH_REMATCH[1]}" = "${BASH_REMATCH[2]}" ]; then
    log "=== FINI : ${BASH_REMATCH[1]}/${BASH_REMATCH[2]} clips. Etape suivante : tools/tts/apres_corrections_v2.sh ==="
    exit 0
  fi
  sleep 60
done
log "=== ARRET apres $MAX_ESSAIS essais : verifier manu-win, puis relancer ce script ==="
exit 1
