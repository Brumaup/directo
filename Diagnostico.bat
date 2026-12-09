@echo off
chcp 65001 >nul
cd /d "%~dp0"
set NODE=node
if exist "%~dp0node\node.exe" set NODE="%~dp0node\node.exe"
title Diagnostico del chat
echo Comprobando el chat de YouTube... (unos 10 segundos)
echo Si quieres probar tu directo, arrastra aqui el enlace o escribe:  Diagnostico.bat @tucanal
%NODE% tools\diagnostico.js %1
echo.
pause
