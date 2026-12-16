@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem ==== wird von tools/package.py gesetzt ====
set LAST=599
set NAME=Demo
rem ===========================================
echo ===== Stickman-Render: Frames auf deiner Grafikkarte, dann Glow + Untertitel + Ton =====
where node >nul 2>nul || (echo Node.js fehlt. Installiere die LTS-Version von nodejs.org und starte diese Datei erneut. & pause & exit /b)
where ffmpeg >nul 2>nul || (echo ffmpeg fehlt. Eingabeaufforderung oeffnen: winget install ffmpeg   danach diese Datei erneut starten. & pause & exit /b)
if not exist node_modules\playwright (
  echo Installiere den Renderer, nur beim ersten Mal...
  call npm i playwright@1.49.1
)
echo Schritt 1/2: Frames 0-%LAST% rendern. Abbrechen und neu starten ist jederzeit moeglich, es geht dort weiter.
node render_pc.mjs frames 0-%LAST%
set /a LASTF=%LAST%
set "LF=00000%LAST%"
set "LF=%LF:~-5%"
if not exist frames\f%LF%.jpg (echo. & echo RENDER VORZEITIG GESTOPPT - Fehlermeldung oben abfotografieren. Erneut starten setzt fort. & pause & exit /b)
if not exist Rendered mkdir Rendered
set "OUT=Rendered\%NAME%.mp4"
set /a N=1
:find
if not exist "%OUT%" goto go
set /a N+=1
set "OUT=Rendered\%NAME%_v%N%.mp4"
goto find
:go
echo Schritt 2/2: Glow, Untertitel und Ton -^> %OUT%
ffmpeg -y -framerate 30 -i frames\f%%05d.jpg -i mix.wav -filter_complex "[0:v]format=gbrp,split[a][b];[b]curves=all='0/0 0.5/0 1/1',gblur=sigma=20[g];[a][g]blend=all_mode=screen:all_opacity=0.4,format=yuv420p,ass=captions.ass:fontsdir=fonts[v]" -map "[v]" -map 1:a -c:v libx264 -preset medium -crf 18 -c:a aac -b:a 192k -shortest -movflags +faststart "%OUT%"
echo.
echo Fertig: %OUT%
pause
