#!/bin/bash
# chaine_valeur_chiffre_court.sh - MORCEAUX de voix (frag:*) du chiffre d'un rang
# et du nombre a trous (10/12, Manu : « quelle est la valeur du chiffre » etait un
# piege). 5 morceaux : « quel est le chiffre des milliers/centaines/dizaines/
# unites ? » et « combien » (trou) ; enonces et corrections se lisent ensuite par
# morceaux pour n'importe quel nombre (plus de clip entier par tirage).
# Chaine AUTONOME pilotee depuis le Mac, calquee sur chaine_sans_redondance.sh :
#   0. ATTEND (toutes les 5 min) que la chaine questions-plus lot 2 (pid 62595,
#      chaine_questions_plus_lot2 / apres_questions_plus_lot2) et tout process
#      gen_* soient termines, sur le Mac PUIS sur manu-win (gen_kerskol / ASR) ;
#   1. preparation du code sur manu-win (instantane fige de tools/tts pris au
#      lancement : le checkout peut changer de branche pendant l'attente) ;
#   2. generation (voix c1s33-v1, parole V2) dans un dossier de sortie A PART ;
#   3. controle ASR whisper + 2e avis medium, nouvelles graines (4321, 2025, 777)
#      pour les refus ; liste finale des refus.
# RIEN n'est mis en ligne (mise en ligne : deploy_lot.py, voir README).
#
#   nohup bash tools/tts/chaine_valeur_chiffre_court.sh >/dev/null 2>&1 & disown   # lancer
#   bash tools/tts/chaine_valeur_chiffre_court.sh --etat                           # etat lisible
#
# Cles   : tools/tts/data/cles_valeur_chiffre_court.txt (= verbalize.BRIQUES_EN_ATTENTE)
# Sortie : C:\kerskol-tts\sortie_valeur_chiffre_court (sortie_textes_v3_lot1 n'est
#          que LUE, pour copier le cache de phrases)
# Refus  : ~/Library/Logs/kerskol_valeur_chiffre_court_refusees.txt
# Journal: ~/Library/Logs/kerskol_valeur_chiffre_court.log
# Etat   : ~/Library/Logs/kerskol_valeur_chiffre_court_ETAT.txt
# Reprenable : relancer la meme commande (saute les clips deja faits / controles).
# Clips figes (num:31, num:61, num:101, consigne:ecoute-bien) : jamais dans les
# cles (verifie), et gen_kerskol.py ne les regenere jamais.
set -uo pipefail

MARQUEUR="--priorite-gpu=gen_corrections_v2"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SELF="$REPO/tools/tts/chaine_valeur_chiffre_court.sh"
LOG=~/Library/Logs/kerskol_valeur_chiffre_court.log
ETAT=~/Library/Logs/kerskol_valeur_chiffre_court_ETAT.txt
REFUS=~/Library/Logs/kerskol_valeur_chiffre_court_refusees.txt
LOCK=/tmp/kerskol_chaine_valeur_chiffre_court.lock
SNAP=/tmp/kerskol_valeur_chiffre_court_tts   # instantane de tools/tts (pris au 1er lancement)
PID_AUTRE=62595                              # chaine_questions_plus_lot2.sh (autre session)
ATTENTE_MAX=$((48 * 3600))
WIN="manu-win"
OPTS=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ServerAliveCountMax=10)
CODE='C:\kerskol-tts\valeur_chiffre_court_code_20261210'
CODE_FWD='C:/kerskol-tts/valeur_chiffre_court_code_20261210'
OUT='C:\kerskol-tts\sortie_valeur_chiffre_court'
OUT_FWD='C:/kerskol-tts/sortie_valeur_chiffre_court'
CACHE_SRC='C:\kerskol-tts\sortie_textes_v3_lot1\phrases_cache'   # LECTURE seule
CLES_NOM="cles_valeur_chiffre_court.txt"
ENV_GEN="set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set TRANSFORMERS_OFFLINE=1&& set KERSKOL_MIGRATIONS=C:\\kerskol-tts\\migrations&& set KERSKOL_PAROLE_V2=$CODE\\data\\$CLES_NOM&& set PYTHONIOENCODING=utf-8"
ENV_ASR="set PATH=C:\\Audiobooks\\venv\\Lib\\site-packages\\torch\\lib;%PATH%&& set KERSKOL_ASR_AVIS2_DEVICE=cuda&& set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set PYTHONIOENCODING=utf-8"
GEN="C:\\Audiobooks\\venv\\Scripts\\python.exe -u gen_kerskol.py --out $OUT --voice c1s33-v1 --ref C:\\Audiobooks\\references\\ref_c1s33.json --wait-gpu --sans-regen-suspect"
ASR_LOG='C:\kerskol-tts\asr_valeur_chiffre_court.log'
GEN_LOG='C:\kerskol-tts\gen_valeur_chiffre_court.log'

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >> "$LOG"; }
win() { ssh "${OPTS[@]}" "$WIN" "$1"; }
avancement() { win "Get-Content $OUT\\avancement.txt -ErrorAction SilentlyContinue" 2>/dev/null | tr -d '\r'; }
KEYS_SRC="$REPO/tools/tts/data/$CLES_NOM"
RE_CLE='^(txt|frag):'
NB="$(grep -cE "$RE_CLE" "$SNAP/data/$CLES_NOM" 2>/dev/null || grep -cE "$RE_CLE" "$KEYS_SRC" 2>/dev/null || echo '?')"
etat() {  # $1 = phase ; $2 = "attente" : ne pas interroger manu-win
  {
    echo "CHIFFRE D'UN RANG + NOMBRE A TROUS - morceaux de voix ($NB clips) - $(date '+%d/%m/%Y %H:%M')"
    echo "Phase : $1"
    if [ "${2:-}" != "attente" ]; then
      echo "Generation : $(avancement || true)"
      echo "Controle (ASR) : $(win "Get-Content $ASR_LOG -Tail 1 -ErrorAction SilentlyContinue" 2>/dev/null | tr -d '\r')"
    fi
    echo "Journal : $LOG"
    echo "Rien n'est mis en ligne par cette chaine."
  } > "$ETAT.tmp" && mv "$ETAT.tmp" "$ETAT"
}

if [ "${1:-}" = "--etat" ]; then
  cat "$ETAT" 2>/dev/null || echo "pas encore d'etat ($ETAT)"
  if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then echo "Chaine : EN COURS (pid $(cat "$LOCK/pid"))"; else echo "Chaine : ARRETEE"; fi
  exit 0
fi

# Process locaux qui occupent manu-win (on ne se compte pas soi-meme ; les
# sessions claude, dont les arguments peuvent citer « gen_ », sont ignorees).
autres_locaux() {
  ps -axo pid=,command= | awk -v moi=$$ '$1 != moi' \
    | grep -E "chaine_questions_plus_lot2|apres_questions_plus_lot2|gen_[A-Za-z0-9_]+" \
    | grep -vE "chaine_valeur_chiffre_court|grep|/bin/claude |claude_runner|Claude\.app" || true
}
autre_pid_vivant() { ps -p "$PID_AUTRE" -o command= 2>/dev/null | grep -q "questions_plus_lot2"; }
# Generation / ASR kerskol encore actifs sur manu-win (lecture seule).
autres_win() {
  win "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | Where-Object { \$_.CommandLine -match 'gen_kerskol|asr_parole_v2|asr_check' } | ForEach-Object { \$_.ProcessId }" 2>/dev/null | tr -d '\r' | grep -E '^[0-9]+$' || true
}
attendre() {
  local debut; debut=$(date +%s)
  while :; do
    local occ=""
    autre_pid_vivant && occ="pid $PID_AUTRE (chaine questions-plus lot 2)"
    [ -z "$occ" ] && [ -n "$(autres_locaux)" ] && occ="process local : $(autres_locaux | head -1 | cut -c1-140)"
    if [ -z "$occ" ]; then
      local w; w="$(autres_win)"
      [ -n "$w" ] && occ="generation/ASR en cours sur manu-win (pid $(echo $w | tr '\n' ' '))"
    fi
    [ -z "$occ" ] && return 0
    [ $(( $(date +%s) - debut )) -gt $ATTENTE_MAX ] && return 1
    log "attente : $occ"
    echo "attente (depuis $(date -r "$debut" '+%d/%m %H:%M')) : $occ" > "$LOCK/phase"
    etat "$(cat "$LOCK/phase")" attente
    sleep 300
  done
}

# ------------------------------------------------------------ 0. attente (sans le marqueur GPU :
# les veilleurs d'images de manu-win ne sont pas mis en pause pendant l'attente)
case " $* " in
  *" $MARQUEUR "*)
    # instance relancee par exec (meme pid) : le verrou est deja a nous
    [ "$(cat "$LOCK/pid" 2>/dev/null)" = "$$" ] || { echo "verrou absent ou a un autre pid : lancer sans le marqueur."; exit 1; } ;;
  *)
    if ! mkdir "$LOCK" 2>/dev/null; then
      if [ -f "$LOCK/pid" ] && kill -0 "$(cat "$LOCK/pid")" 2>/dev/null; then echo "deja en cours (pid $(cat "$LOCK/pid"))"; exit 0; fi
      rm -rf "$LOCK"; mkdir "$LOCK"
    fi
    echo $$ > "$LOCK/pid"
    trap 'rm -rf "$LOCK"' EXIT
    # instantane fige du code + donnees (une seule fois : les relances le reutilisent)
    if [ ! -f "$SNAP/data/$CLES_NOM" ]; then
      rm -rf "$SNAP"; mkdir -p "$SNAP/data"
      cp "$REPO"/tools/tts/*.py "$REPO"/tools/tts/*.cmd "$SNAP/" 2>/dev/null
      cp "$REPO"/tools/tts/data/*.json "$REPO"/tools/tts/data/*.txt "$SNAP/data/" || { log "ARRET : instantane impossible"; exit 1; }
      git -C "$REPO" log -1 --format='%h %s (%D)' > "$SNAP/COMMIT"
    fi
    NB="$(grep -cE "$RE_CLE" "$SNAP/data/$CLES_NOM")"
    log "=== chaine valeur-chiffre-court (pid $$), $NB cles, instantane $(cat "$SNAP/COMMIT"), SANS mise en ligne ==="
    attendre || { echo "ARRET : attente > 48 h (relancer)" > "$LOCK/phase"; etat "ARRET : attente > 48 h, rien lance (relancer : nohup bash $SELF >/dev/null 2>&1 & disown)" attente; log "=== ARRET : attente > 48 h ==="; exit 1; }
    log "fin d'attente : chaine questions-plus lot 2 terminee, manu-win libre"
    trap - EXIT
    exec bash "$SELF" "$@" "$MARQUEUR" ;;
esac

TMP="$(mktemp -d /tmp/valeur_chiffre_court.XXXXXX)"
KEYS="$SNAP/data/$CLES_NOM"
PHASE_FILE="$LOCK/phase"; echo "preparation" > "$PHASE_FILE"
( while [ -d "$LOCK" ]; do etat "$(cat "$PHASE_FILE" 2>/dev/null)"; sleep 120; done ) &
MAJ_PID=$!
phase() { echo "$1" > "$PHASE_FILE"; etat "$1"; log "phase : $1"; }
fin() { kill "$MAJ_PID" 2>/dev/null; rm -rf "$LOCK" "$TMP"; }
trap fin EXIT
die() { phase "ARRET : $1 (relancer : nohup bash $SELF >/dev/null 2>&1 & disown)"; log "=== ARRET : $1 ==="; exit 1; }

# ------------------------------------------------------------ 1. preparation
grep -qE '^(num:31|num:61|num:101|consigne:ecoute-bien)$' "$KEYS" && die "clip fige dans les cles (interdit)"
# migrations lues DANS LE DEPOT (la copie /tmp n'a pas ../../supabase : arret du 11/12)
(cd "$SNAP" && KERSKOL_MIGRATIONS="$REPO/supabase/migrations" KERSKOL_PAROLE_V2="$KEYS" python3 - "$KEYS" <<'EOF'
import sys, catalogue
cles = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
presentes = {c["key"] for c in catalogue.construire()}
manque = [k for k in cles if k not in presentes]
print(f"catalogue de generation : {len(cles) - len(manque)}/{len(cles)} cles presentes {manque}")
sys.exit(1 if manque else 0)
EOF
) >> "$LOG" 2>&1 || die "cles absentes du catalogue"
win "New-Item -ItemType Directory -Force -Path $CODE\\data | Out-Null; New-Item -ItemType Directory -Force -Path $OUT | Out-Null" || die "manu-win injoignable"
scp -q "${OPTS[@]}" "$SNAP"/*.py "$WIN:$CODE_FWD/" || die "copie du code"
scp -q "${OPTS[@]}" "$SNAP"/data/*.json "$SNAP"/data/*.txt "$WIN:$CODE_FWD/data/" || die "copie des donnees"
# copie (lecture seule de la source) du cache de phrases : n'ecrase rien chez nous
win "robocopy $CACHE_SRC $OUT\\phrases_cache /E /XC /XN /XO /R:1 /W:1 /NFL /NDL /NJH /NP | Out-Null; if (\$LASTEXITCODE -ge 8) { 'ECHEC robocopy' } else { 'cache : ' + (Get-ChildItem $OUT\\phrases_cache -File).Count + ' fichiers' }" 2>&1 | tr -d '\r' >> "$LOG"

# ------------------------------------------------------------ 2. generation
phase "generation"
fini() { [[ "$(avancement)" =~ fait\ ([0-9]+)/([0-9]+) ]] && [ "${BASH_REMATCH[1]}" = "${BASH_REMATCH[2]}" ]; }
for essai in $(seq 1 30); do
  fini && break
  log "generation, essai $essai"
  caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c \"cd /d $CODE && $ENV_GEN&& $GEN --cache-phrases $OUT\\phrases_cache --keys-file data\\$CLES_NOM >> $GEN_LOG 2>&1\"" >> "$LOG" 2>&1
  log "ssh termine (rc=$?) : $(avancement)"
  fini || sleep 60
done
fini || die "generation non finie : $(avancement)"
log "generation : $(avancement)"

# ------------------------------------------------------------ 3. controle ASR
asr_tout() {
  local f
  for _ in $(seq 1 40); do
    caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c \"cd /d $CODE && $ENV_ASR&& C:\\Audiobooks\\venv_asr\\Scripts\\python.exe -u asr_parole_v2.py --out $OUT --keys-file data\\$CLES_NOM --max 150 --avis2 medium >> $ASR_LOG 2>&1\"" \
      || die "ASR en echec ($ASR_LOG)"
    f="$(win "Get-Content $ASR_LOG -Tail 1" | tr -d '\r')"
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
keys = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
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
  caffeinate -i ssh "${OPTS[@]}" "$WIN" "cmd /c \"cd /d $CODE && $ENV_GEN&& $GEN --force --seeds $graine --keys-file data\\cles_regen.txt >> $GEN_LOG 2>&1\"" \
    || die "regeneration graine $graine"
  asr_tout
  log "ASR apres graine $graine : $(refuses)"
done

# ------------------------------------------------------------ 4. liste finale
{
  echo "# Chiffre d'un rang + nombre a trous (morceaux) : cles refusees par l'ASR apres 3 nouvelles graines (NE PAS mettre en ligne)."
  echo "# $(date '+%Y-%m-%d %H:%M'). Detail : $OUT\\asr_parole_v2.json"
  cat "$TMP/ko.txt"
} > "$REFUS"
NR="$(grep -cE "$RE_CLE" "$REFUS" || true)"
phase "TERMINE : $NB morceaux faits et controles, $NR refus ASR (liste : $REFUS). Rien en ligne."
log "=== FIN : $NR refus ==="
exit 0
