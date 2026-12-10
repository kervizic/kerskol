#!/bin/bash
# chaine_questions_plus_lot2.sh - sons du lot 2 « questions-plus » (442 nouvelles
# questions du reste de « Vivre ensemble », 1 869 sons), enchainement AUTONOME
# depuis le Mac (copie de chaine_questions_plus_lot1.sh) : generation sur le GPU de
# manu-win PUIS controle (ASR, nouvelles graines 4321/2025/777, liste des refus).
# RIEN n'est mis en ligne, rien n'est commite par ce script.
#
#   bash tools/tts/chaine_questions_plus_lot2.sh --preparer           # copie code + cles sur manu-win (une fois)
#   bash tools/tts/chaine_questions_plus_lot2.sh --essai              # 5 premiers clips + leur ASR, puis s'arrete
#   nohup bash tools/tts/chaine_questions_plus_lot2.sh >/dev/null 2>&1 &   # tout (refuse si deja en cours)
#   bash tools/tts/chaine_questions_plus_lot2.sh --etat               # etat lisible
#
# Journal Mac : ~/Library/Logs/kerskol_questions_plus_lot2.log
# Etat        : .livrables-phase3/questions-plus-lot2/ETAT.txt (toutes les 5 min)
# PID         : /tmp/kerskol_chaine_questions_plus_lot2.lock/pid
# Refus ASR   : .livrables-phase3/questions-plus-lot2/cles_refusees.txt (a la fin)
# PC          : code C:\kerskol-tts\questions_plus_lot2_code, sons
#               C:\kerskol-tts\sortie_questions_plus_lot2\c1s33-v1\<id>.mp3,
#               journaux C:\kerskol-tts\gen_questions_plus_lot2.log / asr_questions_plus_lot2.log
#
# Reprenable a tout moment : relancer la meme commande (clips faits et clips deja
# controles sautes ; une graine deja passee est notee dans graines_faites.txt et
# n'est pas rejouee). Le ssh de manu-win ne peut pas faire survivre un process :
# la boucle reste cote Mac (caffeinate) et relance si la connexion tombe.
#
# Priorite carte graphique : les veilleurs d'images (kerskol-kits) cedent la
# carte tant qu'un process Mac contient « gen_corrections_v2 » (pgrep -f). Le
# script se relance donc avec l'argument --priorite-gpu=gen_corrections_v2 (sans
# effet ici), comme chaine_textes_v3_lot1.sh. gen_kerskol --wait-gpu attend en
# plus que la carte soit libre avant chaque clip. Aucun process n'est tue.
#
# Tout le corps est dans main() (lu en entier avant execution) : modifier ou
# changer de branche pendant la chaine ne la perturbe pas.
set -uo pipefail

main() {
MARQUEUR="--priorite-gpu=gen_corrections_v2"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SELF="$REPO/tools/tts/chaine_questions_plus_lot2.sh"
LOG=~/Library/Logs/kerskol_questions_plus_lot2.log
DOSSIER="$REPO/.livrables-phase3/questions-plus-lot2"
ETAT="$DOSSIER/ETAT.txt"
REFUS="$DOSSIER/cles_refusees.txt"
LOCK=/tmp/kerskol_chaine_questions_plus_lot2.lock
WIN="manu-win"
OPTS=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ServerAliveCountMax=10)
CODE_WIN='C:\kerskol-tts\questions_plus_lot2_code'
CODE_WIN_FWD='C:/kerskol-tts/questions_plus_lot2_code'
OUT_WIN='C:\kerskol-tts\sortie_questions_plus_lot2'
OUT_WIN_FWD='C:/kerskol-tts/sortie_questions_plus_lot2'
KEYS_REL="tools/tts/data/cles_questions_plus_lot2.txt"
MAX_ESSAIS=30
LOT_ASR=150
ENV_GEN="set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set TRANSFORMERS_OFFLINE=1&& set KERSKOL_MIGRATIONS=C:\\kerskol-tts\\migrations&& set KERSKOL_PAROLE_V2=$CODE_WIN\\data\\cles_questions_plus_lot2.txt&& set PYTHONIOENCODING=utf-8"
ENV_ASR="set PATH=C:\\Audiobooks\\venv\\Lib\\site-packages\\torch\\lib;%PATH%&& set KERSKOL_ASR_AVIS2_DEVICE=cuda&& set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set PYTHONIOENCODING=utf-8"

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >> "$LOG"; }
win() { ssh "${OPTS[@]}" "$WIN" "$1"; }
avancement() { win "Get-Content $OUT_WIN\\avancement.txt -ErrorAction SilentlyContinue" 2>/dev/null | tr -d '\r'; }
fini() { [[ "$1" =~ fait\ ([0-9]+)/([0-9]+) ]] && [ "${BASH_REMATCH[1]}" = "${BASH_REMATCH[2]}" ]; }

ecrire_etat() {  # $1 = phase
  mkdir -p "$DOSSIER"
  local av; av="$(avancement)"
  {
    echo "QUESTIONS-PLUS LOT 2 - sons - $(date '+%d/%m/%Y %H:%M')"
    echo "Phase : $1"
    echo "Generation : ${av:-pas encore de fichier d avancement (chargement du modele ?)}"
    echo "Controle (ASR) : $(win "Get-Content C:\\kerskol-tts\\asr_questions_plus_lot2.log -Tail 1 -ErrorAction SilentlyContinue" 2>/dev/null | tr -d '\r' || true)"
    echo "Refus ASR : $( [ -f "$REFUS" ] && grep -vc '^#' "$REFUS" || echo 'pas encore')"
    echo "Journal : $LOG"
    echo "Rien n'est mis en ligne par cette chaine (voir ETAT.md pour la mise en ligne)."
  } > "$ETAT.tmp" && mv "$ETAT.tmp" "$ETAT"
}

if [ "${1:-}" = "--etat" ]; then
  cat "$ETAT" 2>/dev/null || echo "pas encore d'etat ($ETAT)"
  echo "Maintenant : $(avancement)"
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then
    echo "Chaine : EN COURS (pid $(cat "$LOCK/pid"))"
  else
    echo "Chaine : ARRETEE"
  fi
  tail -3 "$LOG" 2>/dev/null
  return 0
fi

if [ "${1:-}" = "--preparer" ]; then
  cd "$REPO" || return 1
  (cd tools/tts && python3 questions_plus_lot2.py --verifier) || { echo "cles absentes du catalogue : rien copie"; return 1; }
  win "New-Item -ItemType Directory -Force -Path $CODE_WIN\\data | Out-Null; New-Item -ItemType Directory -Force -Path $OUT_WIN | Out-Null" || { echo "manu-win injoignable"; return 1; }
  local py=(); for f in tools/tts/*.py; do case "$f" in *" "*) ;; *) py+=("$f") ;; esac; done  # pas les copies Finder « 2 »
  scp -q "${OPTS[@]}" "${py[@]}" tools/tts/gen_questions_plus_lot2.cmd "$WIN:$CODE_WIN_FWD/" || return 1
  local dat=(); for f in tools/tts/data/*.json tools/tts/data/*.txt; do case "$f" in *" "*) ;; *) dat+=("$f") ;; esac; done
  scp -q "${OPTS[@]}" "${dat[@]}" "$WIN:$CODE_WIN_FWD/data/" || return 1
  echo "code copie dans $CODE_WIN ($(grep -vc '^#' "$KEYS_REL") cles)"
  return 0
fi

# relance avec le marqueur de priorite (visible par pgrep -f des veilleurs)
case " $* " in *" $MARQUEUR "*) ;; *) exec bash "$SELF" "$@" "$MARQUEUR" ;; esac
ESSAI=0; case " $* " in *" --essai "*) ESSAI=1 ;; esac

if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then
    echo "deja en cours (pid $(cat "$LOCK/pid")) : rien lance."; return 0
  fi
  rm -rf "$LOCK"; mkdir "$LOCK"
fi
echo $$ > "$LOCK/pid"
TMP="$LOCK/tmp"; mkdir -p "$TMP"
cp "$REPO/$KEYS_REL" "$TMP/cles.txt" || { rm -rf "$LOCK"; return 1; }
PHASE_FILE="$LOCK/phase"
echo "generation" > "$PHASE_FILE"
( while [ -d "$LOCK" ]; do ecrire_etat "$(cat "$PHASE_FILE" 2>/dev/null)"; sleep 300; done ) &
MAJ_PID=$!
trap 'kill "$MAJ_PID" 2>/dev/null; rm -rf "$LOCK"' EXIT
phase() { echo "$1" > "$PHASE_FILE"; ecrire_etat "$1"; log "phase : $1"; }

asr() {  # $1 = fichier de cles (sur le PC, relatif au code) ; par lots jusqu'a « restants 0 »
  local fin
  for _ in $(seq 1 40); do
    win "cmd /c \"cd /d $CODE_WIN && $ENV_ASR&& C:\\Audiobooks\\venv_asr\\Scripts\\python.exe -u asr_parole_v2.py --out $OUT_WIN --keys-file $1 --max $LOT_ASR --avis2 medium >> C:\\kerskol-tts\\asr_questions_plus_lot2.log 2>&1\"" \
      || { log "ERREUR ASR (voir C:\\kerskol-tts\\asr_questions_plus_lot2.log)"; return 1; }
    fin="$(win "Get-Content C:\\kerskol-tts\\asr_questions_plus_lot2.log -Tail 1" | tr -d '\r')"
    log "ASR : $fin"
    [[ "$fin" =~ restants\ 0 ]] && return 0
    [[ "$fin" =~ FIN\ ASR ]] || { log "ERREUR ASR : sortie inattendue : $fin"; return 1; }
  done
  log "ERREUR ASR : trop de lots"; return 1
}
refuses() {  # ecrit dans $2 les cles KO (parmi $1) du rapport ASR
  scp -q "${OPTS[@]}" "$WIN:$OUT_WIN_FWD/asr_parole_v2.json" "$TMP/asr.json" || { echo "rapport ASR introuvable"; return 1; }
  python3 - "$1" "$TMP/asr.json" "$2" <<'EOF'
import json, sys
keys = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
r = json.load(open(sys.argv[2], encoding="utf-8"))
ko = [k for k in keys if not r.get(k, {}).get("ok")]
open(sys.argv[3], "w", encoding="utf-8").write("".join(k + "\n" for k in ko))
print(f"{len(keys) - len(ko)}/{len(keys)} OK, {len(ko)} refuses")
EOF
}

cd "$REPO" || return 1
if [ "$ESSAI" -eq 1 ]; then
  # ------------------------------------------------ essai : 5 premiers clips
  log "=== essai questions-plus lot 2 (pid $$) : 5 premiers clips + ASR ==="
  grep -v '^#' "$TMP/cles.txt" | head -5 > "$TMP/cles_essai.txt"
  scp -q "${OPTS[@]}" "$TMP/cles_essai.txt" "$WIN:$CODE_WIN_FWD/data/cles_essai.txt" || { log "copie cles_essai"; return 1; }
  phase "essai : generation des 5 premiers clips"
  caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c $CODE_WIN\\gen_questions_plus_lot2.cmd --keys-file data\\cles_essai.txt" >> "$LOG" 2>&1
  phase "essai : ASR des 5 premiers clips"
  asr "data\\cles_essai.txt" || return 1
  log "essai ASR : $(refuses "$TMP/cles_essai.txt" "$TMP/ko_essai.txt")"
  cp "$TMP/asr.json" "$DOSSIER/asr_essai.json" 2>/dev/null
  phase "ESSAI TERMINE (5 clips) : verifier, puis lancer la chaine complete"
  log "=== essai termine ==="
  return 0
fi

log "=== chaine questions-plus lot 2 (pid $$) : generation puis controle, SANS mise en ligne ==="
# ------------------------------------------------ 1. generation (boucle reprenable)
for essai in $(seq 1 "$MAX_ESSAIS"); do
  log "essai $essai : ssh $WIN gen_questions_plus_lot2.cmd"
  caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c $CODE_WIN\\gen_questions_plus_lot2.cmd" >> "$LOG" 2>&1
  rc=$?
  AV="$(avancement)"
  log "ssh termine (rc=$rc) : ${AV:-avancement illisible}"
  fini "$AV" && [[ "$AV" =~ /([0-9]+)\ \| ]] && [ "${BASH_REMATCH[1]}" = "$(grep -vc '^#' "$TMP/cles.txt")" ] && break
  sleep 60
done
AV="$(avancement)"
if ! fini "$AV" || ! [[ "$AV" =~ /([0-9]+)\ \| ]] || [ "${BASH_REMATCH[1]}" != "$(grep -vc '^#' "$TMP/cles.txt")" ]; then
  phase "ARRET : generation non finie ($AV) - relancer : nohup bash tools/tts/chaine_questions_plus_lot2.sh >/dev/null 2>&1 &"
  return 1
fi
log "generation : $AV"

# ------------------------------------------------ 2. ASR + nouvelles graines
phase "controle ASR"
asr "data\\cles_questions_plus_lot2.txt" || { phase "ARRET pendant l'ASR (reprenable : relancer la chaine)"; return 1; }
log "ASR : $(refuses "$TMP/cles.txt" "$TMP/ko.txt")"
GRAINES_FAITES="$DOSSIER/graines_faites.txt"
for graine in 4321 2025 777; do
  [ -s "$TMP/ko.txt" ] || break
  if grep -qx "$graine" "$GRAINES_FAITES" 2>/dev/null; then log "graine $graine deja passee (reprise) : sautee"; continue; fi
  phase "nouvelle graine $graine pour $(wc -l < "$TMP/ko.txt" | tr -d ' ') clip(s)"
  scp -q "${OPTS[@]}" "$TMP/ko.txt" "$WIN:$CODE_WIN_FWD/data/cles_regen.txt" || { phase "ARRET : copie cles_regen"; return 1; }
  win "cmd /c \"cd /d $CODE_WIN && $ENV_GEN&& C:\\Audiobooks\\venv\\Scripts\\python.exe -u gen_kerskol.py --out $OUT_WIN --voice c1s33-v1 --ref C:\\Audiobooks\\references\\ref_c1s33.json --wait-gpu --force --sans-regen-suspect --seeds $graine --keys-file data\\cles_regen.txt >> C:\\kerskol-tts\\gen_questions_plus_lot2.log 2>&1\"" \
    || { phase "ARRET : regeneration graine $graine (reprenable)"; return 1; }
  asr "data\\cles_questions_plus_lot2.txt" || { phase "ARRET pendant l'ASR (reprenable)"; return 1; }
  log "ASR apres graine $graine : $(refuses "$TMP/cles.txt" "$TMP/ko.txt")"
  echo "$graine" >> "$GRAINES_FAITES"
done

# ------------------------------------------------ 3. liste finale des refus (non commitee)
mkdir -p "$DOSSIER"
{
  echo "# Questions-plus lot 2 : cles refusees par l'ASR apres 3 nouvelles graines ($(date '+%Y-%m-%d %H:%M'))."
  echo "# Detail : $OUT_WIN\\asr_parole_v2.json"
  cat "$TMP/ko.txt"
} > "$REFUS"
cp "$TMP/asr.json" "$DOSSIER/asr_parole_v2.json" 2>/dev/null
NB="$(grep -vc '^#' "$REFUS" || true)"
phase "TERMINE : sons faits et controles ($NB refus ASR). A ECOUTER avant mise en ligne."
log "=== FIN : $NB refus. Les veilleurs d'images reprennent seuls. ==="
return 0
}

main "$@"
exit $?
