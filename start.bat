@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (echo Node.js 18 ou plus recent est requis. & pause & exit /b 1)
if not exist "node_modules\discord.js" (
    echo Installation de BotDeck...
    call npm install
    if errorlevel 1 (echo Echec de l'installation. & pause & exit /b 1)
)
start "" http://localhost:3000
node server.js
pause
