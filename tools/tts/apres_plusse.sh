#!/bin/bash
# apres_plusse.sh - fin du lot « plusse » (30/11) : signe + verbalise « plusse »
# dans les corrections lues d'un bloc + fragments cL/dL.
#
# A lancer depuis le Mac, a la racine du depot ou n'importe ou (non bloquant) :
#   bash tools/tts/apres_plusse.sh
# Journal : ~/Library/Logs/kerskol_apres_plusse.log (en plus de la sortie).
#
# Etapes :
#   1. generation finie ? (cles de data/cles_plusse.txt presentes dans le
#      manifest de C:\kerskol-tts\sortie_plusse). Sinon : si gen_plusse ne tourne
#      plus (pas de ssh gen_plusse.cmd sur le Mac), la RELANCE detachee
#      (reprenable) ; dans tous les cas affiche x/N + vitesse + fin estimee, et
#      s'arrete (relancer ce script plus tard) ;
#   2. ASR whisper small (GPU si libre, sinon CPU sur un echantillon) : ecarte
#      MUET / TRONQUE / accent non fr ; 1 nouvel essai (graines 4321,2025) pour
#      les ecartes, puis re-ASR ; les cles encore mauvaises GARDENT leur ancien
#      clip (lu « pu » mais complet) et sont listees ;
#   3. deploy_lot.py en mode remplacement (mp3 AVANT manifest, commit + push) ;
#   4. verif_fichiers (manifest checkout VPS + dist), controle des 3 manifests
#      (local = checkout VPS = servi), tests voix (couverture.test.ts) ;
#   5. git push (deja fait par deploy_lot) + HEAD.
set -uo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO" || exit 1

LOG=~/Library/Logs/kerskol_apres_plusse.log
GEN_LOG_MAC=~/Library/Logs/kerskol_gen_plusse.log
exec > >(tee -a "$LOG") 2>&1

WIN="manu-win"
WIN_OPTS=(-o BatchMode=yes -o ConnectTimeout=12)
OUT_WIN='C:\kerskol-tts\sortie_plusse'
CODE_WIN='C:\kerskol-tts\plusse_code'
KEYS_FILE="tools/tts/data/cles_plusse.txt"
VPS_OPTS=(-i ~/.ssh/dict_project -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=10)
VPS_HOSTS=(ubuntu@100.118.107.122 ubuntu@51.38.178.151)
TMP="$(mktemp -d /tmp/apres_plusse.XXXXXX)"

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1"; }
win() { ssh "${WIN_OPTS[@]}" "$WIN" "$1"; }
fetch_gen_manifest() {
  scp -q "${WIN_OPTS[@]}" "$WIN:C:/kerskol-tts/sortie_plusse/manifest.json" "$TMP/gen.json"
}

log "=== apres_plusse ==="
if [ -n "$(git status --porcelain --untracked-files=no -- frontend/public/voix tools/tts)" ]; then
  log "ERREUR : modifications locales non commitees dans frontend/public/voix ou tools/tts ; arret."
  exit 1
fi
git pull -q --rebase origin main || { log "ERREUR : git pull a echoue"; exit 1; }

# ---------------------------------------------------------------- 1. avancement
fetch_gen_manifest || { log "ERREUR : manifest de generation introuvable sur manu-win"; exit 1; }
python3 - "$KEYS_FILE" "$TMP/gen.json" > "$TMP/etat.txt" <<'EOF'
import json, sys
keys = [l.strip() for l in open(sys.argv[1], encoding="utf-8")
        if l.strip() and not l.lstrip().startswith("#")]
gen = json.load(open(sys.argv[2], encoding="utf-8"))
faits = [k for k in keys if gen["keys"].get(k) in gen["clips"]]
print(len(faits), len(keys))
EOF
read -r FAITS TOTAL < "$TMP/etat.txt"
log "generation : ${FAITS}/${TOTAL} cles"

if [ "$FAITS" -lt "$TOTAL" ]; then
  # vitesse : horodatages des dernieres lignes de progression du journal manu-win
  win "Get-Content C:\\kerskol-tts\\gen_plusse.log -Tail 400 | Select-String '^\[\d\d:\d\d:\d\d\] +\d+/|=== START'" \
    > "$TMP/prog.txt" 2>/dev/null
  python3 - "$TMP/prog.txt" "$FAITS" "$TOTAL" <<'EOF'
import re, sys
from datetime import datetime, timedelta
lignes = [l.strip() for l in open(sys.argv[1], encoding="utf-8", errors="replace")]
starts = [i for i, l in enumerate(lignes) if "=== START" in l]
lignes = lignes[starts[-1] + 1:] if starts else lignes  # session en cours uniquement
t = [l for l in lignes if re.match(r"\[\d\d:", l)]
faits, total = int(sys.argv[2]), int(sys.argv[3])
if len(t) >= 2:
    h = [datetime.strptime(l.strip()[1:9], "%H:%M:%S") for l in t[-30:]]
    d = [(b - a).total_seconds() for a, b in zip(h, h[1:]) if (b - a).total_seconds() > 0]
    if d:
        s = sum(d) / len(d)
        fin = datetime.now() + timedelta(seconds=s * (total - faits))
        print(f"vitesse ~{s:.0f} s/clip ; restant {total - faits} ; fin estimee ~{fin:%d/%m %H:%M}")
print("dernier :", t[-1].strip() if t else "(aucune ligne de progression)")
EOF
  if pgrep -f "gen_plusse.cmd" > /dev/null; then
    log "gen_plusse tourne encore (ssh detache actif). Relancer ce script plus tard."
  else
    log "gen_plusse ne tourne plus et n'est pas fini : RELANCE detachee (reprenable)."
    nohup caffeinate -i ssh -o BatchMode=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=10 \
      "$WIN" "cmd /c C:\\kerskol-tts\\gen_plusse.cmd" >> "$GEN_LOG_MAC" 2>&1 &
    disown
    log "relancee (pid $!). Relancer ce script plus tard."
  fi
  exit 0
fi

# ---------------------------------------------------------------- 2. ASR
gpu_libre() {
  local u
  u="$(win "nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits" 2>/dev/null | tr -d '[:space:]')"
  [[ "$u" =~ ^[0-9]+$ ]] && [ "$u" -le 25 ]
}

# Lance relecture.py sur une liste de cles (fichier local) ; ecrit $TMP/relec.json
asr() {
  local liste="$1" device="cpu"
  gpu_libre && device="cuda"
  scp -q "${WIN_OPTS[@]}" "$liste" "$WIN:C:/kerskol-tts/plusse_code/data/asr_cles.txt"
  # relecture.json supprime avant : un echec ne laisse jamais un ancien rapport
  local ps="Remove-Item $OUT_WIN\\relecture.json -EA SilentlyContinue; cd $CODE_WIN; \$env:PYTHONIOENCODING='utf-8'; \$k=(Get-Content data\\asr_cles.txt) -join ','; \
& C:\\Audiobooks\\venv_asr\\Scripts\\python.exe -u relecture.py --out $OUT_WIN --keys \$k --model small \
--download-root C:\\kerskol-tts\\models_asr --device DEV --beam 5 2>&1 | Select -Last 1"
  log "ASR sur $(wc -l < "$liste" | tr -d ' ') clips (device=$device)"
  rm -f "$TMP/relec.json"
  win "${ps/DEV/$device}"
  if ! scp -q "${WIN_OPTS[@]}" "$WIN:C:/kerskol-tts/sortie_plusse/relecture.json" "$TMP/relec.json" \
     && [ "$device" = "cuda" ]; then
    log "ASR cuda en echec, repli CPU"
    win "${ps/DEV/cpu}"
  fi
  [ -s "$TMP/relec.json" ] || scp -q "${WIN_OPTS[@]}" "$WIN:C:/kerskol-tts/sortie_plusse/relecture.json" "$TMP/relec.json" \
    || { log "ERREUR : relecture.json introuvable"; exit 1; }
}

# echantillon : tout si GPU libre, sinon 60 cles regulierement espacees (+ les fragments)
python3 - "$KEYS_FILE" "$TMP/gen.json" "$(gpu_libre && echo all || echo 60)" > "$TMP/asr1.txt" <<'EOF'
import json, sys
keys = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
gen = json.load(open(sys.argv[2], encoding="utf-8"))
keys = [k for k in keys if k in gen["keys"]]
n = sys.argv[3]
if n != "all" and int(n) < len(keys):
    n = int(n); step = len(keys) / n
    keys = sorted({keys[int(i * step)] for i in range(n)} | {k for k in keys if k.startswith("frag:")})
print("\n".join(keys))
EOF
asr "$TMP/asr1.txt"

analyse() {  # ecrit les cles a ecarter dans $1, affiche la synthese
  python3 - "$TMP/relec.json" "$1" <<'EOF'
import json, sys
r = json.load(open(sys.argv[1], encoding="utf-8"))
rows = r["rapport"]
bad = [x for x in rows if x["niveau"] in ("MUET", "QUASI_MUET") or x["classe"] == "TRONQUE"
       or (x["lang"] != "fr" and x["key"].startswith("txt:"))]
prose = [x for x in rows if x["key"].startswith("txt:")]
plus_ok = sum(1 for x in prose if "plus" in x["entendu"].split())
print(f"  synthese : {json.dumps(r['synthese'], ensure_ascii=False)}")
print(f"  « plus » entendu dans {plus_ok}/{len(prose)} corrections sondees")
for x in bad:
    print(f"  ECARTE {x['key']} {x['classe']} {x['niveau']} {x['lang']} : {x['entendu']}")
open(sys.argv[2], "w").write("\n".join(x["key"] for x in bad) + ("\n" if bad else ""))
EOF
}
analyse "$TMP/bad1.txt"

if [ -s "$TMP/bad1.txt" ]; then
  log "nouvel essai (graines 4321,2025) pour $(wc -l < "$TMP/bad1.txt" | tr -d ' ') cle(s) ecartee(s)"
  scp -q "${WIN_OPTS[@]}" "$TMP/bad1.txt" "$WIN:C:/kerskol-tts/plusse_code/data/cles_regen.txt"
  win "cmd /c \"cd /d $CODE_WIN && set HF_HOME=C:\\Audiobooks\\hf-cache&& set HF_HUB_OFFLINE=1&& set TRANSFORMERS_OFFLINE=1&& set KERSKOL_MIGRATIONS=C:\\kerskol-tts\\migrations&& set PYTHONIOENCODING=utf-8&& C:\\Audiobooks\\venv\\Scripts\\python.exe -u gen_kerskol.py --out $OUT_WIN --voice c1s33-v1 --ref C:\\Audiobooks\\references\\ref_c1s33.json --force --sans-regen-suspect --seeds 4321,2025 --keys-file data\\cles_regen.txt >> C:\\kerskol-tts\\gen_plusse.log 2>&1\""
  fetch_gen_manifest
  asr "$TMP/bad1.txt"
  analyse "$TMP/bad2.txt"
else
  : > "$TMP/bad2.txt"
fi

# ---------------------------------------------------------------- 3. deploiement
DEPLOY="$(python3 - "$KEYS_FILE" "$TMP/gen.json" "$TMP/bad2.txt" <<'EOF'
import json, sys
keys = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
gen = json.load(open(sys.argv[2], encoding="utf-8"))
bad = {l.strip() for l in open(sys.argv[3], encoding="utf-8") if l.strip()}
print(",".join(k for k in keys if k in gen["keys"] and k not in bad))
EOF
)"
if [ -s "$TMP/bad2.txt" ]; then
  log "cles NON deployees (gardent l'ancien clip) : $(paste -sd' ' "$TMP/bad2.txt")"
fi
log "deploy_lot (remplacement) sur $(echo "$DEPLOY" | tr ',' '\n' | grep -c .) cles"
WIN_OUT="$OUT_WIN" DEPLOY_KEYS="$DEPLOY" SKIP_ASR=1 python3 tools/tts/deploy_lot.py
rc=$?
log "deploy_lot code retour=$rc"
[ "$rc" -eq 0 ] || exit "$rc"

# ---------------------------------------------------------------- 4. verifications
VPS=""
for h in "${VPS_HOSTS[@]}"; do
  if ssh "${VPS_OPTS[@]}" "$h" true 2>/dev/null; then VPS="$h"; break; fi
done
[ -n "$VPS" ] || { log "ERREUR : VPS injoignable"; exit 1; }
ssh "${VPS_OPTS[@]}" "$VPS" "cd /opt/kerskol && \
  python3 tools/tts/verif_fichiers.py --manifest frontend/public/voix/manifest.json --audio-dir /opt/kerskol/audio | tail -1 && \
  python3 tools/tts/verif_fichiers.py --manifest frontend/dist/voix/manifest.json --audio-dir /opt/kerskol/audio | tail -1"
vf=$?
H_LOCAL="$(shasum frontend/public/voix/manifest.json | cut -d' ' -f1)"
H_VPS="$(ssh "${VPS_OPTS[@]}" "$VPS" "sha1sum /opt/kerskol/frontend/public/voix/manifest.json" | cut -d' ' -f1)"
H_SERVI="$(curl -s --max-time 20 https://kerskol.fr/voix/manifest.json | shasum | cut -d' ' -f1)"
log "manifests : local=$H_LOCAL checkout_vps=$H_VPS servi=$H_SERVI"
if [ "$H_LOCAL" = "$H_VPS" ] && [ "$H_VPS" = "$H_SERVI" ]; then
  log "OK : 3 manifests identiques"
else
  log "ERREUR : manifests divergents"; vf=1
fi
(cd frontend && npx vitest run src/lib/voix/ > "$TMP/vitest.txt" 2>&1)
tests=$?
grep -E "GLOBAL|  MA |Test Files|Tests |FAIL" "$TMP/vitest.txt"
[ "$tests" -eq 0 ] || { log "ERREUR : tests voix en echec (voir $TMP/vitest.txt)"; vf=1; }

# ---------------------------------------------------------------- 5. git
git push -q origin main 2>/dev/null
log "HEAD $(git log -1 --oneline)"
if [ "$vf" -ne 0 ]; then log "=== apres_plusse : TERMINE AVEC ERREURS ==="; exit 1; fi
log "=== apres_plusse termine ==="
