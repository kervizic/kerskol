@echo off
rem Corrections de maths « pourquoi » (03/12) : 1 518 clips parole V2 (une etape
rem par phrase + pause), voix c1s33-v1, memes reglages que le pilote V2.
rem Ordre : les 70 cles du pilote (1 par style) PUIS tout le reste.
rem Reprenable : saute les mp3 deja encodes ; les phrases deja synthetisees sont
rem reprises du cache (sortie_corrections_v2\phrases_cache).
rem Avancement lisible : C:\kerskol-tts\sortie_corrections_v2\avancement.txt
rem NE PAS lancer a la main dans une session ssh (meurt a la deconnexion) :
rem passer par lancer_corrections_v2.ps1 (processus detache, unique).
cd /d C:\kerskol-tts\corr_v2_code_20261203
set HF_HOME=C:\Audiobooks\hf-cache
set HF_HUB_OFFLINE=1
set TRANSFORMERS_OFFLINE=1
set KERSKOL_MIGRATIONS=C:\kerskol-tts\migrations
set KERSKOL_PAROLE_V2=C:\kerskol-tts\corr_v2_code_20261203\data\cles_corrections_v2.txt
set PYTHONIOENCODING=utf-8
echo === START %DATE% %TIME% %* >> C:\kerskol-tts\gen_corrections_v2.log
C:\Audiobooks\venv\Scripts\python.exe -u gen_kerskol.py --out C:\kerskol-tts\sortie_corrections_v2 --voice c1s33-v1 --ref C:\Audiobooks\references\ref_c1s33.json --wait-gpu --sans-regen-suspect --cache-phrases C:\kerskol-tts\sortie_corrections_v2\phrases_cache --keys-file data\cles_pilote_pourquoi_v2.txt,data\cles_corrections_v2.txt %* >> C:\kerskol-tts\gen_corrections_v2.log 2>&1
echo === END %DATE% %TIME% exit %errorlevel% >> C:\kerskol-tts\gen_corrections_v2.log
