#!/bin/bash
# chaine_textes_v3_lot1.sh - enchainement AUTONOME des sons des textes v3, lot 1,
# depuis le Mac : generation (gen_textes_v3_lot1.sh) PUIS controle
# (apres_textes_v3_lot1.sh SANS --deployer : ASR, nouvelles graines, liste des
# refus). RIEN n'est mis en ligne.
#
#   nohup bash tools/tts/chaine_textes_v3_lot1.sh >/dev/null 2>&1 &   # lancer (refuse si deja en cours)
#   bash tools/tts/chaine_textes_v3_lot1.sh --etat                     # etat lisible
#
# Journal : ~/Library/Logs/kerskol_textes_v3_lot1.log
# Etat    : .livrables-phase3/textes-v3/ETAT.txt (mis a jour toutes les 5 min)
#
# Priorite carte graphique : les veilleurs d'images (kerskol-kits, ComfyUI du
# port 8190) se mettent en pause d'eux-memes, puis reprennent seuls, tant qu'un
# process Mac contient « gen_corrections_v2 » dans sa ligne de commande. Ce
# script se relance donc avec l'argument --priorite-gpu=gen_corrections_v2
# (sans effet ici) pendant TOUTE la chaine (generation + ASR/graines sur GPU).
# Aucun process n'est tue.
set -uo pipefail

MARQUEUR="--priorite-gpu=gen_corrections_v2"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SELF="$REPO/tools/tts/chaine_textes_v3_lot1.sh"
LOG=~/Library/Logs/kerskol_textes_v3_lot1.log
ETAT="$REPO/.livrables-phase3/textes-v3/ETAT.txt"
LOCK=/tmp/kerskol_chaine_textes_v3_lot1.lock

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >> "$LOG"; }
etat() {  # $1 = phase
  mkdir -p "$(dirname "$ETAT")"
  {
    echo "TEXTES V3 LOT 1 - sons (374 clips) - $(date '+%d/%m/%Y %H:%M')"
    echo "Phase : $1"
    echo
    bash "$REPO/tools/tts/gen_textes_v3_lot1.sh" --etat 2>/dev/null
    echo
    echo "Controle (ASR) : $(tail -1 ~/Library/Logs/kerskol_apres_textes_v3_lot1.log 2>/dev/null || echo 'pas commence')"
    echo
    echo "Journal : $LOG"
    echo "Rien n'est mis en ligne par cette chaine. Mise en ligne : apres ecoute et feu vert de Manu,"
    echo "  nohup bash tools/tts/apres_textes_v3_lot1.sh --deployer >/dev/null 2>&1 &"
  } > "$ETAT.tmp" && mv "$ETAT.tmp" "$ETAT"
}

if [ "${1:-}" = "--etat" ]; then
  cat "$ETAT" 2>/dev/null || echo "pas encore d'etat ($ETAT)"
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then
    echo "Chaine : EN COURS (pid $(cat "$LOCK/pid"))"
  else
    echo "Chaine : ARRETEE"
  fi
  exit 0
fi

# relance avec le marqueur de priorite (visible par pgrep -f des veilleurs)
case " $* " in *" $MARQUEUR "*) ;; *) exec bash "$SELF" "$@" "$MARQUEUR" ;; esac

if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then
    echo "deja en cours (pid $(cat "$LOCK/pid")) : rien lance."; exit 0
  fi
  rm -rf "$LOCK"; mkdir "$LOCK"
fi
echo $$ > "$LOCK/pid"

# mise a jour de l'etat toutes les 5 min (sous-process a nous, arrete a la fin)
PHASE_FILE="$LOCK/phase"
echo "generation" > "$PHASE_FILE"
( while [ -d "$LOCK" ]; do etat "$(cat "$PHASE_FILE" 2>/dev/null)"; sleep 300; done ) &
MAJ_PID=$!
fin() { kill "$MAJ_PID" 2>/dev/null; rm -rf "$LOCK"; }
phase() { echo "$1" > "$PHASE_FILE"; etat "$1"; }
trap fin EXIT

log "=== chaine textes v3 lot 1 (pid $$) : generation puis controle, SANS mise en ligne ==="
cd "$REPO" || exit 1

# 1. generation (boucle de relance ssh interne, reprenable)
bash tools/tts/gen_textes_v3_lot1.sh
AV="$(bash tools/tts/gen_textes_v3_lot1.sh --etat | head -1)"
log "generation : $AV"
if ! [[ "$AV" =~ fait\ ([0-9]+)/([0-9]+) ]] || [ "${BASH_REMATCH[1]}" != "${BASH_REMATCH[2]}" ]; then
  phase "ARRET : generation non finie - relancer : nohup bash tools/tts/chaine_textes_v3_lot1.sh >/dev/null 2>&1 &"
  log "=== ARRET : generation non finie ($AV) ==="
  exit 1
fi

# 2. controle ASR + graines + liste des refus (jamais --deployer ici)
phase "controle ASR + nouvelles graines"
if bash tools/tts/apres_textes_v3_lot1.sh; then
  REFUS="$(grep -vc '^#' tools/tts/data/cles_textes_v3_lot1_refusees.txt 2>/dev/null || true)"
  phase "TERMINE : sons faits et controles (${REFUS:-?} refus ASR). A ECOUTER avant mise en ligne."
  log "=== FIN : controle termine, ${REFUS:-?} refus. Les veilleurs d'images reprennent seuls. ==="
  exit 0
fi
phase "ARRET pendant le controle : voir ~/Library/Logs/kerskol_apres_textes_v3_lot1.log (reprenable)"
log "=== ARRET pendant le controle (apres_textes_v3_lot1.sh) ==="
exit 1
