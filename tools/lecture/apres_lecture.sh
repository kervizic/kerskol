#!/bin/bash
# apres_lecture.sh - voix de lecture des textes de la Bibliotheque (C1_s33).
#
# A lancer depuis le Mac (n'importe ou), autant de fois que necessaire :
#   bash tools/lecture/apres_lecture.sh              # avancement + relance + deploie le pret
#   bash tools/lecture/apres_lecture.sh --statut     # avancement seulement (rien n'est modifie)
#   bash tools/lecture/apres_lecture.sh --min 5      # ne deploie que si >= 5 textes prets
#   bash tools/lecture/apres_lecture.sh --realigner  # realigne AUSSI les textes deja servis
# Journal : ~/Library/Logs/kerskol_apres_lecture.log
#
# Etapes :
#   1. avancement : textes servis / assembles sur manu-win / KO (une phrase
#      n'a passe le controle ASR avec AUCUNE graine) / restants ;
#   2. si gen_lecture ne tourne plus et qu'il reste des textes non KO : RELANCE
#      detachee (nohup caffeinate ssh manu-win gen_lecture.cmd, reprenable) ;
#   3. textes assembles (donc 100 % des phrases validees par ASR whisper small
#      + langue) et pas encore servis : copie des wav sur le VPS dans
#      ~/kerskol_align (HORS checkout), alignement aeneas en Docker CPU (nice) ;
#      un texte dont l'alignement echoue au QC est rejete (non servi) ;
#   4. copie des <id>.{opus,m4a,json} + manifest dans frontend/public/voix/lecture,
#      commit + push ; backup.sh puis deploy.sh sur le VPS ;
#   5. verifs : version.json = HEAD, tests lecture (vitest en Docker sur le VPS),
#      manifest lecture local = checkout VPS = servi, audio servi (200),
#      verif_fichiers.py (voix), kertec.fr / www / map / api (200).
set -uo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO" || exit 1
LOG=~/Library/Logs/kerskol_apres_lecture.log
exec > >(tee -a "$LOG") 2>&1

STATUT_SEUL=0
MIN=1
REALIGNER=0
while [ $# -gt 0 ]; do
  case "$1" in
    --statut) STATUT_SEUL=1 ;;
    --min) MIN="$2"; shift ;;
    --realigner) REALIGNER=1 ;;
    *) echo "option inconnue : $1"; exit 2 ;;
  esac
  shift
done

WIN="manu-win"
WIN_OPTS=(-o BatchMode=yes -o ConnectTimeout=12)
VPS_OPTS=(-i ~/.ssh/dict_project -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=10)
VPS_HOSTS=(ubuntu@100.118.107.122 ubuntu@51.38.178.151)
LEC="frontend/public/voix/lecture"
TMP="$(mktemp -d /tmp/apres_lecture.XXXXXX)"
log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1"; }
win() { ssh "${WIN_OPTS[@]}" "$WIN" "$1"; }

log "=== apres_lecture ==="
if [ "$STATUT_SEUL" -eq 0 ]; then
  if [ -n "$(git status --porcelain --untracked-files=no -- "$LEC" tools/lecture)" ]; then
    log "ERREUR : modifications locales non commitees dans $LEC ou tools/lecture ; arret."
    exit 1
  fi
  git pull -q --rebase origin main || { log "ERREUR : git pull a echoue"; exit 1; }
fi

# ---------------------------------------------------------------- 1. avancement
win "Get-ChildItem C:\\kerskol-tts\\lecture_src -Filter *.wav | %{ \$_.BaseName }" | tr -d '\r' > "$TMP/assembles.txt" \
  || { log "ERREUR : manu-win injoignable"; exit 1; }
win "Get-ChildItem C:\\kerskol-tts\\lecture_etat -Filter *.json -ErrorAction SilentlyContinue | %{ \$_.BaseName + ' ' + (Get-Content \$_.FullName -Raw -Encoding UTF8 | ConvertFrom-Json).ok }" \
  | tr -d '\r' | awk '$2 == "False" { print $1 }' > "$TMP/ko.txt"
win "(Get-ChildItem C:\\kerskol-tts\\lecture_phr -Recurse -Filter *.json -ErrorAction SilentlyContinue | Measure-Object).Count" | tr -d '\r' > "$TMP/nphr.txt"
python3 - "$TMP" "$REALIGNER" <<'EOF' > "$TMP/etat.txt"
import json, sys
tmp = sys.argv[1]
ext = json.load(open("tools/lecture/extraits.json", encoding="utf-8"))
servis = set(json.load(open("frontend/public/voix/lecture/manifest.json", encoding="utf-8"))["textes"])
lire = lambda n: {l.strip() for l in open(f"{tmp}/{n}", encoding="utf-8") if l.strip()}
asm, ko = lire("assembles.txt"), lire("ko.txt") - lire("assembles.txt")
nphr = int((open(f"{tmp}/nphr.txt").read().strip() or "0"))
sys.path.insert(0, "tools/lecture")
from extraire_bibliotheque import lire_bibliotheque
CLASSE = {t["id"]: t["classe"] for t in lire_bibliotheque()}
classe = CLASSE.get
tous = [e["id"] for e in ext]
prets = [i for i in tous if i in asm and i not in servis]
restants = [i for i in tous if i not in asm and i not in servis and i not in ko]
for c in ("CE2", "CE1", "CM1"):
    ids = [i for i in tous if classe(i) == c]
    print(f"AV {c} : servis {sum(i in servis for i in ids)}/{len(ids)}, prets {sum(i in prets for i in ids)}, "
          f"KO {sum(i in ko for i in ids)}, restants {sum(i in restants for i in ids)}")
print(f"AV phrases traitees (validees ou KO) : {nphr}")
if sys.argv[2] == "1":
    prets = [i for i in tous if i in asm]
print("PRETS " + " ".join(prets))
print("RESTANTS " + " ".join(restants))
print("KO " + " ".join(sorted(ko)))
EOF
grep '^AV' "$TMP/etat.txt" | sed 's/^AV /  /'
PRETS="$(grep '^PRETS' "$TMP/etat.txt" | cut -d' ' -f2-)"
RESTANTS="$(grep '^RESTANTS' "$TMP/etat.txt" | cut -d' ' -f2-)"
KO="$(grep '^KO' "$TMP/etat.txt" | cut -d' ' -f2-)"
log "prets a deployer : ${PRETS:-aucun}"
log "restants : ${RESTANTS:-aucun}"
[ -n "$KO" ] && log "KO (phrase refusee par l'ASR avec toutes les graines, NON servis) : $KO ; detail : C:\\kerskol-tts\\lecture_etat\\<id>.json"
log "dernieres lignes du journal manu-win :"
win "Get-Content C:\\kerskol-tts\\gen_lecture.log -Tail 3" | tr -d '\r' | sed 's/^/    /'

# ---------------------------------------------------------------- 2. relance
EN_COURS=0
pgrep -f "gen_lecture.cmd" >/dev/null && EN_COURS=1
if [ "$EN_COURS" -eq 1 ]; then
  log "generation EN COURS sur manu-win"
elif [ -n "$RESTANTS" ]; then
  if [ "$STATUT_SEUL" -eq 1 ]; then
    log "generation ARRETEE alors qu'il reste des textes (relancer sans --statut)"
  else
    log "generation arretee : RELANCE detachee (reprenable)"
    nohup caffeinate -i ssh -o BatchMode=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=10 \
      "$WIN" "cmd /c C:\\kerskol-tts\\gen_lecture.cmd" > ~/Library/Logs/kerskol_gen_lecture.log 2>&1 &
  fi
else
  log "generation terminee (plus rien a generer)"
fi

[ "$STATUT_SEUL" -eq 1 ] && exit 0
NPRETS=$(echo $PRETS | wc -w | tr -d ' ')
if [ "$NPRETS" -lt "$MIN" ]; then
  log "$NPRETS texte(s) pret(s) < --min $MIN : rien a deployer pour l'instant."
  exit 0
fi

# ---------------------------------------------------------------- 3. alignement
VPS=""
for h in "${VPS_HOSTS[@]}"; do
  if ssh "${VPS_OPTS[@]}" "$h" true 2>/dev/null; then VPS="$h"; break; fi
done
[ -n "$VPS" ] || { log "ERREUR : VPS injoignable"; exit 1; }
vps() { ssh "${VPS_OPTS[@]}" "$VPS" "$1"; }

mkdir -p "$TMP/src"
for id in $PRETS; do
  scp -q "${WIN_OPTS[@]}" "$WIN:C:/kerskol-tts/lecture_src/$id.wav" "$TMP/src/" || { log "ERREUR : copie $id.wav"; exit 1; }
done
W=kerskol_align
vps "mkdir -p ~/$W/tools ~/$W/sources ~/$W/out && rm -f ~/$W/out/*" || exit 1
scp -q "${VPS_OPTS[@]}" tools/lecture/aligner.py tools/lecture/tokenize_fr.py tools/lecture/extraits.json "$VPS:~/$W/tools/"
scp -q "${VPS_OPTS[@]}" "$LEC/manifest.json" "$VPS:~/$W/out/"
scp -q "${VPS_OPTS[@]}" "$TMP"/src/*.wav "$VPS:~/$W/sources/"
vps "docker image inspect kerskol-aligner >/dev/null 2>&1 || (cd /opt/kerskol && nice -n 10 docker build -q -t kerskol-aligner tools/lecture)" || { log "ERREUR : image kerskol-aligner"; exit 1; }
ALIGNES=""
REJETES=""
for id in $PRETS; do
  if vps "docker run --rm -v ~/$W:/work -w /work/tools --cpus 2 kerskol-aligner nice -n 10 python3 aligner.py --id $id --sources /work/sources --out /work/out" > "$TMP/al_$id.txt" 2>&1 \
     && grep -q "^\[$id\] OK" "$TMP/al_$id.txt"; then
    ALIGNES="$ALIGNES $id"; log "aligne : $(grep "^\[$id\] OK" "$TMP/al_$id.txt")"
  else
    REJETES="$REJETES $id"
    log "REJETE a l'alignement : $id ($(grep -A2 -m1 "\[$id\]" "$TMP/al_$id.txt" | tr '\n' ' '))"
  fi
done
[ -n "$ALIGNES" ] || { log "aucun texte aligne : rien a deployer"; exit 1; }

# ---------------------------------------------------------------- 4. commit + deploy
for id in $ALIGNES; do
  scp -q "${VPS_OPTS[@]}" "$VPS:~/$W/out/$id.opus" "$VPS:~/$W/out/$id.m4a" "$VPS:~/$W/out/$id.json" "$LEC/" || exit 1
done
scp -q "${VPS_OPTS[@]}" "$VPS:~/$W/out/manifest.json" "$LEC/manifest.json" || exit 1
if [ -n "$REJETES" ]; then
  # un texte deja servi mais rejete au realignement n'est PLUS servi (jamais de
  # lecture partielle ou desynchronisee)
  python3 - "$LEC/manifest.json" $REJETES <<'EOF'
import json, sys
p, rej = sys.argv[1], set(sys.argv[2:])
m = json.load(open(p, encoding="utf-8"))
m["textes"] = [t for t in m["textes"] if t not in rej]
json.dump(m, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
EOF
  log "retires du manifeste (rejetes) :$REJETES"
fi
N=$(echo $ALIGNES | wc -w | tr -d ' ')
TOTAL=$(python3 -c "import json;print(len(json.load(open('$LEC/manifest.json'))['textes']))")
FILES=("$LEC/manifest.json")
for id in $ALIGNES; do FILES+=("$LEC/$id.opus" "$LEC/$id.m4a" "$LEC/$id.json"); done
git add "${FILES[@]}"
git commit -q -m "feat(lecture): voix C1_s33 alignee pour $N texte(s) de la Bibliotheque ($TOTAL/60)

Textes :$ALIGNES
Chaque phrase validee par ASR whisper small (WER + langue fr), alignement aeneas.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" || { log "ERREUR commit"; exit 1; }
git pull -q --rebase origin main && git push -q origin main || { log "ERREUR push"; exit 1; }
HEAD_SHA="$(git rev-parse HEAD)"
log "commit $(git log -1 --oneline)"

vps "cd /opt/kerskol && ./deploy/backup.sh" > "$TMP/backup.txt" 2>&1 || { log "ERREUR backup.sh (deploy annule)"; tail -5 "$TMP/backup.txt"; exit 1; }
vps "cd /opt/kerskol && ./deploy/deploy.sh" > "$TMP/deploy.txt" 2>&1 || { log "ERREUR deploy.sh"; tail -20 "$TMP/deploy.txt"; exit 1; }
log "deploy.sh OK"

# ---------------------------------------------------------------- 5. verifications
vf=0
VJ="$(curl -s --max-time 20 "https://kerskol.fr/version.json?t=$(date +%s)")"
echo "$VJ" | grep -q "${HEAD_SHA:0:7}" && log "version.json = HEAD (${HEAD_SHA:0:7})" || { log "ERREUR version.json : $VJ"; vf=1; }
H_LOCAL="$(shasum "$LEC/manifest.json" | cut -d' ' -f1)"
H_VPS="$(vps "sha1sum /opt/kerskol/$LEC/manifest.json" | cut -d' ' -f1)"
H_SERVI="$(curl -s --max-time 20 "https://kerskol.fr/voix/lecture/manifest.json?t=$(date +%s)" | shasum | cut -d' ' -f1)"
[ "$H_LOCAL" = "$H_VPS" ] && [ "$H_VPS" = "$H_SERVI" ] && log "manifest lecture : local = checkout VPS = servi" \
  || { log "ERREUR manifest lecture : local=$H_LOCAL vps=$H_VPS servi=$H_SERVI"; vf=1; }
for id in $ALIGNES; do
  for ext in opus m4a json; do
    c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "https://kerskol.fr/voix/lecture/$id.$ext")
    [ "$c" = "200" ] || { log "ERREUR $id.$ext servi en $c"; vf=1; }
  done
done
vps "cd /opt/kerskol && python3 tools/tts/verif_fichiers.py --manifest frontend/public/voix/manifest.json --audio-dir /opt/kerskol/audio | tail -1"
vps "cd /opt/kerskol/frontend && docker run --rm -v \"\$PWD\":/app -w /app node:22-alpine npx vitest run src/domain/francais/lecture" > "$TMP/vitest.txt" 2>&1 \
  && log "tests lecture OK ($(grep -E 'Tests ' "$TMP/vitest.txt" | tr -s ' '))" \
  || { log "ERREUR tests lecture"; grep -E "FAIL|Tests " "$TMP/vitest.txt" | head; vf=1; }
for u in https://kertec.fr https://www.kertec.fr https://map.kertec.fr https://api.kertec.fr; do
  c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$u")
  log "  $u -> $c"
  [ "$c" = "200" ] || vf=1
done
[ "$vf" -eq 0 ] && log "=== OK : $N texte(s) deployes ($TOTAL/60 avec voix) ===" || log "=== TERMINE AVEC ALERTES (voir ci-dessus) ==="
exit $vf
