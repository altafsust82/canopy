@echo off
start "" http://localhost:4321/
node "%~dp0canopy-v2-app\tools\serve.mjs"
pause
