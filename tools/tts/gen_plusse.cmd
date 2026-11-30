@echo off
rem Lot « plusse » (30/11) : signe + verbalise « plusse » dans la prose lue d'un
rem bloc + fragments du catalogue absents du manifest. Reprenable (saute les mp3
rem deja encodes), attend le GPU libre (--wait-gpu, ne tue jamais rien).
rem Copie sur manu-win : C:\kerskol-tts\gen_plusse.cmd ; code dans plusse_code\.
rem Usage : gen_plusse.cmd [fichier_cles]   (defaut : data\cles_plusse.txt)
cd /d C:\kerskol-tts\plusse_code
set HF_HOME=C:\Audiobooks\hf-cache
set HF_HUB_OFFLINE=1
set TRANSFORMERS_OFFLINE=1
set KERSKOL_MIGRATIONS=C:\kerskol-tts\migrations
set PYTHONIOENCODING=utf-8
set KEYS=%1
if "%KEYS%"=="" set KEYS=data\cles_plusse.txt
echo === START %DATE% %TIME% %KEYS% >> C:\kerskol-tts\gen_plusse.log
C:\Audiobooks\venv\Scripts\python.exe -u gen_kerskol.py --out C:\kerskol-tts\sortie_plusse --voice c1s33-v1 --ref C:\Audiobooks\references\ref_c1s33.json --wait-gpu --sans-regen-suspect --keys-file %KEYS% >> C:\kerskol-tts\gen_plusse.log 2>&1
echo === END %DATE% %TIME% exit %errorlevel% >> C:\kerskol-tts\gen_plusse.log
