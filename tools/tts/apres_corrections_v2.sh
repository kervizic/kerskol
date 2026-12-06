#!/bin/bash
# apres_corrections_v2.sh - ETAPE 2 des corrections de maths « pourquoi »
# (parole V2, 1 518 clips) : controle ASR, nouvelles graines, puis (sur option
# explicite seulement) mise en prod.
#
# A lancer depuis le Mac, a la racine du depot, sur la branche
# voix-parole-v2-pilote, UNE FOIS la generation finie (gen_corrections_v2.sh).
# Long (ASR CPU) : le lancer en nohup :
#   nohup bash tools/tts/apres_corrections_v2.sh > /dev/null 2>&1 &            # controle seul
#   nohup bash tools/tts/apres_corrections_v2.sh --deployer > /dev/null 2>&1 &  # + mise en prod
# Journal : ~/Library/Logs/kerskol_apres_corrections_v2.log
# Reprenable : chaque etape repart de ce qui est deja fait (ASR par lots, clips
# deja controles sautes). Arret a la PREMIERE erreur.
#
# Etapes (toujours) :
#   1. garde-fous : branche, depot propre, generation finie (fait N/N), aucune
#      generation en cours ;
#   2. ASR whisper small CPU (venv_asr) sur tous les clips, par lots de 150 ;
#      refus : 2e avis whisper medium (GPU), « mille » doit etre entendu (05/12) ;
#   3. clips refuses : nouvelle graine (4321, puis 2025, puis 777 : 3 essais
#      max, SANS le cache de phrases), re-ASR des seuls clips regeneres ;
#   4. liste finale des cles refusees : tools/tts/data/cles_corrections_v2_refusees.txt
#      (commit + push sur la branche).
# Etapes (seulement avec --deployer) :
#   5. fusion de la branche dans main (tests front complets avant push) ;
#   6. deploy_lot.py (mode remplacement, mp3 AVANT manifest, Tailscale
#      uniquement) sur les cles ACCEPTEES ;
#   7. liste de tolerance « sans voix » du garde-fou (voix-corrections-v2.json)
#      reduite aux seules cles refusees (vide s'il n'y en a pas), tests voix,
#      commit + push main (AVANT le build : version.json = HEAD final) ;
#   8. backup.sh puis deploy.sh (build du front) sur le VPS ;
#   9. verif_fichiers (manifest checkout + dist), 3 manifests identiques
#      (local = checkout VPS = servi), version.json = HEAD.
#   Avec des cles refusees, --deployer s'arrete sauf si --malgre-refus est
#   aussi donne (ces corrections resteraient alors sans voix en prod).
set -euo pipefail

DEPLOYER=0; MALGRE_REFUS=0
for a in "$@"; do
  case "$a" in
    --deployer) DEPLOYER=1 ;;
    --malgre-refus) MALGRE_REFUS=1 ;;
    *) echo "option inconnue : $a" >&2; exit 2 ;;
  esac
done

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO"
LOG=~/Library/Logs/kerskol_apres_corrections_v2.log
exec > >(tee -a "$LOG") 2>&1

# branche de travail (05/12 : KERSKOL_BRANCHE_V2=voix-une-feminin pour l'accord « une »)
BRANCHE="${KERSKOL_BRANCHE_V2:-voix-parole-v2-pilote}"
WIN="manu-win"
WIN_OPTS=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ServerAliveCountMax=10)
CODE_WIN='C:\kerskol-tts\corr_v2_code_20261203'
OUT_WIN='C:\kerskol-tts\sortie_corrections_v2'
OUT_WIN_FWD='C:/kerskol-tts/sortie_corrections_v2'
CODE_WIN_FWD='C:/kerskol-tts/corr_v2_code_20261203'
KEYS="tools/tts/data/cles_corrections_v2.txt"
REFUS="tools/tts/data/cles_corrections_v2_refusees.txt"
TOLERANCE="tools/tts/data/voix-corrections-v2.json"
VPS_OPTS=(-i ~/.ssh/dict_project -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=10)
VPS="ubuntu@100.118.107.122"   # Tailscale uniquement (jamais l'IP publique)
TMP="$(mktemp -d /tmp/apres_corr_v2.XXXXXX)"
LOT=150

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1"; }
die() { log "ERREUR : $1"; log "=== apres_corrections_v2 : ARRET ==="; exit 1; }
win() { ssh "${WIN_OPTS[@]}" "$WIN" "$1"; }
vps() { ssh "${VPS_OPTS[@]}" "$VPS" "$1"; }
ENV_GEN="set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set TRANSFORMERS_OFFLINE=1&& set KERSKOL_MIGRATIONS=C:\\kerskol-tts\\migrations&& set KERSKOL_PAROLE_V2=$CODE_WIN\\data\\cles_corrections_v2.txt&& set PYTHONIOENCODING=utf-8"
# 2e avis whisper medium sur GPU (05/12) : cuBLAS/cuDNN pris dans le torch du venv de generation
ENV_ASR="set PATH=C:\\Audiobooks\\venv\\Lib\\site-packages\\torch\\lib;%PATH%&& set KERSKOL_ASR_AVIS2_DEVICE=cuda&& set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set PYTHONIOENCODING=utf-8"

log "=== apres_corrections_v2 (deployer=$DEPLOYER) ==="

# ---------------------------------------------------------------- 1. garde-fous
[ "$(git branch --show-current)" = "$BRANCHE" ] || die "pas sur la branche $BRANCHE"
[ -z "$(git status --porcelain --untracked-files=no)" ] || die "depot non propre"
git pull -q --rebase origin "$BRANCHE" || die "git pull $BRANCHE"
if pgrep -f "gen_corrections_v2.sh" > /dev/null; then die "generation encore en cours (gen_corrections_v2.sh)"; fi
AV="$(win "Get-Content $OUT_WIN\\avancement.txt" | tr -d '\r')" || die "avancement illisible sur manu-win"
[[ "$AV" =~ fait\ ([0-9]+)/([0-9]+) ]] || die "avancement illisible : $AV"
[ "${BASH_REMATCH[1]}" = "${BASH_REMATCH[2]}" ] || die "generation pas finie : $AV (relancer gen_corrections_v2.sh)"
log "generation : $AV"
# code ASR a jour (reprenable par lots) + liste de cles de la branche
scp -q "${WIN_OPTS[@]}" tools/tts/asr_parole_v2.py tools/tts/toks.py tools/tts/nombres_fr.py "$WIN:$CODE_WIN_FWD/" || die "copie du code ASR"
scp -q "${WIN_OPTS[@]}" "$KEYS" "$WIN:$CODE_WIN_FWD/data/" || die "copie des cles"

# ---------------------------------------------------------------- 2. ASR
asr_tout() {  # ASR par lots jusqu'a « restants 0 »
  local fin
  for _ in $(seq 1 40); do
    win "cmd /c \"cd /d $CODE_WIN && $ENV_ASR&& C:\\Audiobooks\\venv_asr\\Scripts\\python.exe -u asr_parole_v2.py --out $OUT_WIN --keys-file data\\cles_corrections_v2.txt --max $LOT --avis2 medium >> C:\\kerskol-tts\\asr_corrections_v2.log 2>&1\"" \
      || die "ASR en echec (voir C:\\kerskol-tts\\asr_corrections_v2.log)"
    fin="$(win "Get-Content C:\\kerskol-tts\\asr_corrections_v2.log -Tail 1" | tr -d '\r')"
    log "ASR : $fin"
    [[ "$fin" =~ restants\ 0 ]] && return 0
    [[ "$fin" =~ FIN\ ASR ]] || die "ASR : sortie inattendue : $fin"
  done
  die "ASR : trop de lots"
}
refuses() {  # ecrit dans $1 les cles KO du rapport ASR
  scp -q "${WIN_OPTS[@]}" "$WIN:$OUT_WIN_FWD/asr_parole_v2.json" "$TMP/asr.json" || die "rapport ASR introuvable"
  python3 - "$KEYS" "$TMP/asr.json" "$1" <<'EOF'
import json, sys
keys = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
r = json.load(open(sys.argv[2], encoding="utf-8"))
ko = [k for k in keys if not r.get(k, {}).get("ok")]
open(sys.argv[3], "w", encoding="utf-8").write("".join(k + "\n" for k in ko))
print(f"{len(keys) - len(ko)}/{len(keys)} OK, {len(ko)} refuses")
EOF
}
asr_tout
log "ASR : $(refuses "$TMP/ko.txt")"

# ---------------------------------------------------------------- 3. nouvelles graines
for graine in 4321 2025 777; do
  [ -s "$TMP/ko.txt" ] || break
  log "nouvelle graine $graine pour $(wc -l < "$TMP/ko.txt" | tr -d ' ') clip(s)"
  scp -q "${WIN_OPTS[@]}" "$TMP/ko.txt" "$WIN:$CODE_WIN_FWD/data/cles_regen.txt" || die "copie cles_regen"
  win "cmd /c \"cd /d $CODE_WIN && $ENV_GEN&& C:\\Audiobooks\\venv\\Scripts\\python.exe -u gen_kerskol.py --out $OUT_WIN --voice c1s33-v1 --ref C:\\Audiobooks\\references\\ref_c1s33.json --wait-gpu --force --sans-regen-suspect --seeds $graine --keys-file data\\cles_regen.txt >> C:\\kerskol-tts\\gen_corrections_v2.log 2>&1\"" \
    || die "regeneration graine $graine (voir C:\\kerskol-tts\\gen_corrections_v2.log)"
  asr_tout   # ne recontrole que les clips regeneres (date du wav changee)
  log "ASR apres graine $graine : $(refuses "$TMP/ko.txt")"
done

# ---------------------------------------------------------------- 4. liste finale
{
  echo "# Corrections « pourquoi » refusees par l'ASR apres 3 nouvelles graines."
  echo "# Genere par apres_corrections_v2.sh le $(date '+%Y-%m-%d %H:%M'). Detail : $OUT_WIN\\asr_parole_v2.json"
  cat "$TMP/ko.txt"
} > "$REFUS"
NB_REFUS="$(grep -vc '^#' "$REFUS" || true)"
log "cles refusees : $NB_REFUS (liste : $REFUS)"
git add -f "$REFUS"   # tools/tts/data/ est ignore par .gitignore (arret du 04/12 ici)
if ! git diff --cached --quiet; then
  git commit -q -m "chore(voix): corrections pourquoi, $NB_REFUS cle(s) refusee(s) par l'ASR" || die "commit liste refus"
  git push -q origin "$BRANCHE" || die "push $BRANCHE"
fi

if [ "$DEPLOYER" -ne 1 ]; then
  log "=== controle termine (sans --deployer : rien en prod) ==="
  exit 0
fi
if [ "$NB_REFUS" -gt 0 ] && [ "$MALGRE_REFUS" -ne 1 ]; then
  die "$NB_REFUS cle(s) refusee(s) : ecouter puis relancer avec --deployer --malgre-refus (ou corriger)"
fi

# ---------------------------------------------------------------- 5. fusion dans main
log "fusion de $BRANCHE dans main"
git checkout -q main || die "checkout main"
git pull -q --rebase origin main || die "pull main"
git merge -q --no-ff "$BRANCHE" -m "Merge $BRANCHE : corrections de maths « pourquoi » + parole V2" || die "fusion (conflit ?) : git merge --abort puis traiter a la main"
(cd frontend && npx vitest run > "$TMP/vitest_main.txt" 2>&1) || die "tests front en echec sur main fusionne ($TMP/vitest_main.txt) ; rien n'est pousse"
git push -q origin main || die "push main"
log "main : $(git log -1 --oneline)"

# ---------------------------------------------------------------- 6. sons (deploy_lot)
DEPLOY_KEYS="$(python3 - "$KEYS" "$REFUS" <<'EOF'
import sys
keys = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
bad = {l.strip() for l in open(sys.argv[2], encoding="utf-8") if l.strip() and not l.startswith("#")}
print(",".join(k for k in keys if k not in bad))
EOF
)"
log "deploy_lot (remplacement, mp3 avant manifest) sur $(echo "$DEPLOY_KEYS" | tr ',' '\n' | grep -c .) cles"
WIN_OUT="$OUT_WIN" DEPLOY_KEYS="$DEPLOY_KEYS" SKIP_ASR=1 python3 tools/tts/deploy_lot.py || die "deploy_lot"
git push -q origin main || die "push main apres deploy_lot"

# ---------------------------------------------------------------- 7. tolerance « sans voix »
python3 - "$TOLERANCE" "$REFUS" <<'EOF'
import json, sys
sys.path.insert(0, "tools/tts")
from catalogue import cle_texte
tol = json.load(open(sys.argv[1], encoding="utf-8"))
bad = {l.strip() for l in open(sys.argv[2], encoding="utf-8") if l.strip() and not l.startswith("#")}
reste = [e for e in tol if cle_texte(e["texte"]) in bad]
open(sys.argv[1], "w", encoding="utf-8").write(json.dumps(reste, ensure_ascii=False, indent=2) + "\n")
print(f"tolerance : {len(tol)} -> {len(reste)} texte(s)")
EOF
(cd frontend && npx vitest run src/lib/voix/ > "$TMP/vitest_voix.txt" 2>&1) || die "garde-fou voix en echec apres vidage ($TMP/vitest_voix.txt) : NE PAS committer, verifier le manifest"
git add -f "$TOLERANCE"   # tools/tts/data/ est ignore par .gitignore (arret du 05/12 ici)
if ! git diff --cached --quiet; then
  git commit -q -m "chore(voix): corrections pourquoi deployees, tolerance sans voix reduite aux $NB_REFUS refus" || die "commit tolerance"
  git push -q origin main || die "push main (tolerance)"
fi
# AVANT deploy.sh (05/12) : le front construit = ce HEAD, donc version.json = HEAD

# ---------------------------------------------------------------- 8. front
HEAD_SHA="$(git rev-parse HEAD)"
vps "cd /opt/kerskol && ./deploy/backup.sh" > "$TMP/backup.txt" 2>&1 || { tail -5 "$TMP/backup.txt"; die "backup.sh (deploy annule)"; }
vps "cd /opt/kerskol && ./deploy/deploy.sh" > "$TMP/deploy.txt" 2>&1 || { tail -20 "$TMP/deploy.txt"; die "deploy.sh"; }
log "deploy.sh OK"

# ---------------------------------------------------------------- 9. verifications
vps "cd /opt/kerskol && python3 tools/tts/verif_fichiers.py --manifest frontend/public/voix/manifest.json --audio-dir /opt/kerskol/audio --quiet && python3 tools/tts/verif_fichiers.py --manifest frontend/dist/voix/manifest.json --audio-dir /opt/kerskol/audio --quiet" \
  || die "verif_fichiers : mp3 manquant(s) sur le VPS"
H_LOCAL="$(shasum frontend/public/voix/manifest.json | cut -d' ' -f1)"
H_VPS="$(vps "sha1sum /opt/kerskol/frontend/public/voix/manifest.json" | cut -d' ' -f1)"
H_SERVI="$(curl -s --max-time 20 "https://kerskol.fr/voix/manifest.json?t=$(date +%s)" | shasum | cut -d' ' -f1)"
log "manifests : local=$H_LOCAL checkout_vps=$H_VPS servi=$H_SERVI"
[ "$H_LOCAL" = "$H_VPS" ] && [ "$H_VPS" = "$H_SERVI" ] || die "manifests divergents"
VJ="$(curl -s --max-time 20 "https://kerskol.fr/version.json?t=$(date +%s)")"
echo "$VJ" | grep -q "${HEAD_SHA:0:7}" || die "version.json ne correspond pas a HEAD (${HEAD_SHA:0:7}) : $VJ"
log "version.json = HEAD (${HEAD_SHA:0:7})"

log "HEAD $(git log -1 --oneline)"
log "=== apres_corrections_v2 : TERMINE (en prod) ==="
