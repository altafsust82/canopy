@echo off
set CANOPY_PHONE=1
start "" cmd /c "timeout /t 3 >nul & start http://localhost:4321/phone"
node "%~dp0canopy-v2-app\tools\serve.mjs"
pause
