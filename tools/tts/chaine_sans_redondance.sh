#!/bin/bash
# chaine_sans_redondance.sh - sons des corrections « sans redondance » (06/12),
# chaine AUTONOME pilotee depuis le Mac : preparation du code sur manu-win,
# generation (voix c1s33-v1, parole V2), controle ASR whisper + 2e avis medium,
# nouvelles graines (4321, 2025, 777) pour les refus, liste finale des refus.
# RIEN n'est mis en ligne (mise en ligne : deploy_lot.py, voir README).
#
#   nohup bash tools/tts/chaine_sans_redondance.sh >/dev/null 2>&1 & disown   # lancer
#   bash tools/tts/chaine_sans_redondance.sh --etat                           # etat lisible
#
# Cles   : tools/tts/data/cles_sans_redondance.txt (python3 sans_redondance.py --ecrire)
# Sortie : C:\kerskol-tts\sortie_sans_redondance (dossier A PART : sortie_corrections_v2
#          et sortie_textes_v3_lot1 ne sont que LUS, pour copier le cache de phrases)
# Refus  : tools/tts/data/cles_sans_redondance_refusees.txt
# Journal: ~/Library/Logs/kerskol_sans_redondance.log
# Etat   : ~/Library/Logs/kerskol_sans_redondance_ETAT.txt
# Reprenable : relancer la meme commande (saute les clips deja faits / controles).
# Le marqueur --priorite-gpu=gen_corrections_v2 met en pause les veilleurs
# d'images de manu-win pendant la chaine (aucun process n'est tue).
set -uo pipefail

MARQUEUR="--priorite-gpu=gen_corrections_v2"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SELF="$REPO/tools/tts/chaine_sans_redondance.sh"
LOG=~/Library/Logs/kerskol_sans_redondance.log
ETAT=~/Library/Logs/kerskol_sans_redondance_ETAT.txt
LOCK=/tmp/kerskol_chaine_sans_redondance.lock
WIN="manu-win"
OPTS=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ServerAliveCountMax=10)
CODE='C:\kerskol-tts\sans_redondance_code_20261206'
CODE_FWD='C:/kerskol-tts/sans_redondance_code_20261206'
OUT='C:\kerskol-tts\sortie_sans_redondance'
OUT_FWD='C:/kerskol-tts/sortie_sans_redondance'
CACHE_SRC='C:\kerskol-tts\sortie_textes_v3_lot1\phrases_cache'   # LECTURE seule
KEYS="$REPO/tools/tts/data/cles_sans_redondance.txt"
REFUS="$REPO/tools/tts/data/cles_sans_redondance_refusees.txt"
ENV_GEN="set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set TRANSFORMERS_OFFLINE=1&& set KERSKOL_MIGRATIONS=C:\\kerskol-tts\\migrations&& set KERSKOL_PAROLE_V2=$CODE\\data\\cles_sans_redondance.txt&& set PYTHONIOENCODING=utf-8"
ENV_ASR="set PATH=C:\\Audiobooks\\venv\\Lib\\site-packages\\torch\\lib;%PATH%&& set KERSKOL_ASR_AVIS2_DEVICE=cuda&& set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set PYTHONIOENCODING=utf-8"
GEN="C:\\Audiobooks\\venv\\Scripts\\python.exe -u gen_kerskol.py --out $OUT --voice c1s33-v1 --ref C:\\Audiobooks\\references\\ref_c1s33.json --wait-gpu --sans-regen-suspect"
TMP="$(mktemp -d /tmp/sans_redondance.XXXXXX)"

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >> "$LOG"; }
win() { ssh "${OPTS[@]}" "$WIN" "$1"; }
avancement() { win "Get-Content $OUT\\avancement.txt -ErrorAction SilentlyContinue" 2>/dev/null | tr -d '\r'; }
NB="$(grep -c '^txt:' "$KEYS" 2>/dev/null || echo '?')"
etat() {  # $1 = phase
  {
    echo "CORRECTIONS SANS REDONDANCE - sons ($NB clips) - $(date '+%d/%m/%Y %H:%M')"
    echo "Phase : $1"
    echo "Generation : $(avancement || true)"
    echo "Controle (ASR) : $(win "Get-Content C:\\kerskol-tts\\asr_sans_redondance.log -Tail 1 -ErrorAction SilentlyContinue" 2>/dev/null | tr -d '\r')"
    echo "Journal : $LOG"
    echo "Rien n'est mis en ligne par cette chaine."
  } > "$ETAT.tmp" && mv "$ETAT.tmp" "$ETAT"
}

if [ "${1:-}" = "--etat" ]; then
  cat "$ETAT" 2>/dev/null || echo "pas encore d'etat ($ETAT)"
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then echo "Chaine : EN COURS (pid $(cat "$LOCK/pid"))"; else echo "Chaine : ARRETEE"; fi
  exit 0
fi

case " $* " in *" $MARQUEUR "*) ;; *) exec bash "$SELF" "$@" "$MARQUEUR" ;; esac

if pgrep -f "gen_corrections_v2.sh|gen_textes_v3_lot1.sh|gen_plusse" > /dev/null; then echo "une autre generation tourne : rien lance."; exit 0; fi
if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then echo "deja en cours (pid $(cat "$LOCK/pid"))"; exit 0; fi
  rm -rf "$LOCK"; mkdir "$LOCK"
fi
echo $$ > "$LOCK/pid"
PHASE_FILE="$LOCK/phase"; echo "preparation" > "$PHASE_FILE"
( while [ -d "$LOCK" ]; do etat "$(cat "$PHASE_FILE" 2>/dev/null)"; sleep 120; done ) &
MAJ_PID=$!
phase() { echo "$1" > "$PHASE_FILE"; etat "$1"; log "phase : $1"; }
fin() { kill "$MAJ_PID" 2>/dev/null; rm -rf "$LOCK" "$TMP"; }
trap fin EXIT
die() { phase "ARRET : $1 (relancer : nohup bash tools/tts/chaine_sans_redondance.sh >/dev/null 2>&1 & disown)"; log "=== ARRET : $1 ==="; exit 1; }

log "=== chaine sans redondance (pid $$), $NB cles, SANS mise en ligne ==="
cd "$REPO" || exit 1

# ------------------------------------------------------------ 1. preparation
(cd tools/tts && python3 sans_redondance.py) >> "$LOG" 2>&1 || die "cles absentes du catalogue"
win "New-Item -ItemType Directory -Force -Path $CODE\\data | Out-Null; New-Item -ItemType Directory -Force -Path $OUT | Out-Null" || die "manu-win injoignable"
scp -q "${OPTS[@]}" tools/tts/*.py "$WIN:$CODE_FWD/" || die "copie du code"
scp -q "${OPTS[@]}" tools/tts/data/*.json tools/tts/data/*.txt "$WIN:$CODE_FWD/data/" || die "copie des donnees"
# copie (lecture seule de la source) du cache de phrases : n'ecrase rien chez nous
win "robocopy $CACHE_SRC $OUT\\phrases_cache /E /XC /XN /XO /R:1 /W:1 /NFL /NDL /NJH /NP | Out-Null; if (\$LASTEXITCODE -ge 8) { 'ECHEC robocopy' } else { 'cache : ' + (Get-ChildItem $OUT\\phrases_cache -File).Count + ' fichiers' }" 2>&1 | tr -d '\r' >> "$LOG"

# ------------------------------------------------------------ 2. generation
phase "generation"
fini() { [[ "$(avancement)" =~ fait\ ([0-9]+)/([0-9]+) ]] && [ "${BASH_REMATCH[1]}" = "${BASH_REMATCH[2]}" ]; }
for essai in $(seq 1 30); do
  fini && break
  log "generation, essai $essai"
  caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c \"cd /d $CODE && $ENV_GEN&& $GEN --cache-phrases $OUT\\phrases_cache --keys-file data\\cles_sans_redondance.txt >> C:\\kerskol-tts\\gen_sans_redondance.log 2>&1\"" >> "$LOG" 2>&1
  log "ssh termine (rc=$?) : $(avancement)"
  fini || sleep 60
done
fini || die "generation non finie : $(avancement)"
log "generation : $(avancement)"

# ------------------------------------------------------------ 3. controle ASR
asr_tout() {
  local f
  for _ in $(seq 1 40); do
    caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c \"cd /d $CODE && $ENV_ASR&& C:\\Audiobooks\\venv_asr\\Scripts\\python.exe -u asr_parole_v2.py --out $OUT --keys-file data\\cles_sans_redondance.txt --max 150 --avis2 medium >> C:\\kerskol-tts\\asr_sans_redondance.log 2>&1\"" \
      || die "ASR en echec (C:\\kerskol-tts\\asr_sans_redondance.log)"
    f="$(win "Get-Content C:\\kerskol-tts\\asr_sans_redondance.log -Tail 1" | tr -d '\r')"
    log "ASR : $f"
    [[ "$f" =~ restants\ 0 ]] && return 0
    [[ "$f" =~ FIN\ ASR ]] || die "ASR : sortie inattendue : $f"
  done
  die "ASR : trop de lots"
}
refuses() {
  scp -q "${OPTS[@]}" "$WIN:$OUT_FWD/asr_parole_v2.json" "$TMP/asr.json" || die "rapport ASR introuvable"
  python3 - "$KEYS" "$TMP/asr.json" "$TMP/ko.txt" <<'EOF'
import json, sys
keys = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.startswith("txt:")]
r = json.load(open(sys.argv[2], encoding="utf-8"))
ko = [k for k in keys if not r.get(k, {}).get("ok")]
open(sys.argv[3], "w", encoding="utf-8").write("".join(k + "\n" for k in ko))
print(f"{len(keys) - len(ko)}/{len(keys)} OK, {len(ko)} refuses")
EOF
}
phase "controle ASR (whisper + 2e avis)"
asr_tout
log "ASR : $(refuses)"
for graine in 4321 2025 777; do
  [ -s "$TMP/ko.txt" ] || break
  phase "nouvelle graine $graine pour $(wc -l < "$TMP/ko.txt" | tr -d ' ') clip(s)"
  scp -q "${OPTS[@]}" "$TMP/ko.txt" "$WIN:$CODE_FWD/data/cles_regen.txt" || die "copie cles_regen"
  caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c \"cd /d $CODE && $ENV_GEN&& $GEN --force --seeds $graine --keys-file data\\cles_regen.txt >> C:\\kerskol-tts\\gen_sans_redondance.log 2>&1\"" \
    || die "regeneration graine $graine"
  asr_tout
  log "ASR apres graine $graine : $(refuses)"
done

# ------------------------------------------------------------ 4. liste finale
{
  echo "# Corrections sans redondance : cles refusees par l'ASR apres 3 nouvelles graines (NE PAS mettre en ligne)."
  echo "# $(date '+%Y-%m-%d %H:%M'). Detail : $OUT\\asr_parole_v2.json"
  cat "$TMP/ko.txt"
} > "$REFUS"
NR="$(grep -c '^txt:' "$REFUS" || true)"
phase "TERMINE : $NB sons faits et controles, $NR refus ASR (liste : tools/tts/data/cles_sans_redondance_refusees.txt). Rien en ligne."
log "=== FIN : $NR refus ==="
exit 0
