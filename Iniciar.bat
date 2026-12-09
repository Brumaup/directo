@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Directo - servidor (ventana visible, para ver errores)
set NODE=node
if exist "%~dp0node\node.exe" set NODE="%~dp0node\node.exe"
%NODE% -v >nul 2>nul || (echo Falta Node.js. Descarga la version completa de la app o instala Node desde https://nodejs.org & pause & exit /b)
start "" http://localhost:3000/
%NODE% server.js
pause
