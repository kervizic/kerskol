@echo off
rem Questions-plus, lot 1 (09/12) : sons des 64 nouvelles questions DROITS +
rem CHAINES (enonces, choix, explications) + frag:virgule et frag:reste.
rem Voix c1s33-v1, memes reglages que les textes v3 (parole V2, graine 1234).
rem Reprenable : saute les mp3 deja encodes. Sortie et code DEDIES a ce lot
rem (aucun autre dossier de C:\kerskol-tts n'est ecrit ; C:\Audiobooks lu seulement :
rem modele, venv, voix de reference).
rem Avancement : C:\kerskol-tts\sortie_questions_plus_lot1\avancement.txt
rem NE PAS lancer a la main dans une session ssh (meurt a la deconnexion) :
rem passer par tools/tts/chaine_questions_plus_lot1.sh depuis le Mac.
cd /d C:\kerskol-tts\questions_plus_lot1_code
set HF_HOME=C:\Audiobooks\hf-cache
set HF_HUB_OFFLINE=1
set TRANSFORMERS_OFFLINE=1
set KERSKOL_MIGRATIONS=C:\kerskol-tts\migrations
set KERSKOL_PAROLE_V2=C:\kerskol-tts\questions_plus_lot1_code\data\cles_questions_plus_lot1.txt
set PYTHONIOENCODING=utf-8
echo === START %DATE% %TIME% %* >> C:\kerskol-tts\gen_questions_plus_lot1.log
C:\Audiobooks\venv\Scripts\python.exe -u gen_kerskol.py --out C:\kerskol-tts\sortie_questions_plus_lot1 --voice c1s33-v1 --ref C:\Audiobooks\references\ref_c1s33.json --wait-gpu --sans-regen-suspect --cache-phrases C:\kerskol-tts\sortie_questions_plus_lot1\phrases_cache --keys-file data\cles_questions_plus_lot1.txt %* >> C:\kerskol-tts\gen_questions_plus_lot1.log 2>&1
echo === END %DATE% %TIME% exit %errorlevel% >> C:\kerskol-tts\gen_questions_plus_lot1.log
