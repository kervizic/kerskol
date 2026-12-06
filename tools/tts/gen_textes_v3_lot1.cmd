@echo off
rem Textes v3, lot 1 (06/12) : 257 textes reecrits + 117 sons manquants (374 clips
rem parole V2, une etape par phrase + pause), voix c1s33-v1, memes reglages que
rem les corrections « pourquoi » V2. Ordre : lot 1 (textes fixes puis maths),
rem puis les sons manquants.
rem Reprenable : saute les mp3 deja encodes ; les phrases deja synthetisees sont
rem reprises d'une COPIE du cache V2 (sortie_textes_v3_lot1\phrases_cache, copiee par
rem gen_textes_v3_lot1.sh --preparer : le cache de l'autre lot n'est jamais modifie).
rem Avancement lisible : C:\kerskol-tts\sortie_textes_v3_lot1\avancement.txt
rem NE PAS lancer a la main dans une session ssh (meurt a la deconnexion) :
rem passer par tools/tts/gen_textes_v3_lot1.sh depuis le Mac.
cd /d C:\kerskol-tts\textes_v3_code_20261206
set HF_HOME=C:\Audiobooks\hf-cache
set HF_HUB_OFFLINE=1
set TRANSFORMERS_OFFLINE=1
set KERSKOL_MIGRATIONS=C:\kerskol-tts\migrations
set KERSKOL_PAROLE_V2=C:\kerskol-tts\textes_v3_code_20261206\data\cles_v3_lot1_tout.txt
set PYTHONIOENCODING=utf-8
echo === START %DATE% %TIME% %* >> C:\kerskol-tts\gen_textes_v3_lot1.log
C:\Audiobooks\venv\Scripts\python.exe -u gen_kerskol.py --out C:\kerskol-tts\sortie_textes_v3_lot1 --voice c1s33-v1 --ref C:\Audiobooks\references\ref_c1s33.json --wait-gpu --sans-regen-suspect --cache-phrases C:\kerskol-tts\sortie_textes_v3_lot1\phrases_cache --keys-file data\cles_textes_v3_lot1.txt,data\cles_sons_manquants.txt %* >> C:\kerskol-tts\gen_textes_v3_lot1.log 2>&1
echo === END %DATE% %TIME% exit %errorlevel% >> C:\kerskol-tts\gen_textes_v3_lot1.log
