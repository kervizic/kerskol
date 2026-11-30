@echo off
rem Voix de lecture des textes de la Bibliotheque (C1_s33, controle ASR par phrase).
rem Copie sur manu-win : C:\kerskol-tts\gen_lecture.cmd (+ gen_lecture.py, lecture\extraits.json).
rem Reprenable : saute les textes assembles et les phrases deja validees.
cd /d C:\kerskol-tts
set HF_HOME=C:\Audiobooks\hf-cache
set HF_HUB_OFFLINE=1
set TRANSFORMERS_OFFLINE=1
set PYTHONIOENCODING=utf-8
echo === START %DATE% %TIME% >> C:\kerskol-tts\gen_lecture.log
C:\Audiobooks\venv\Scripts\python.exe -u gen_lecture.py --wait-gpu %* >> C:\kerskol-tts\gen_lecture.log 2>&1
echo === END %DATE% %TIME% exit %errorlevel% >> C:\kerskol-tts\gen_lecture.log
