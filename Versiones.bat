@echo off
chcp 65001 >nul
cd /d "%~dp0"
set NODE=node
if exist "%~dp0node\node.exe" set NODE="%~dp0node\node.exe"
title Versiones de la app
%NODE% tools\versiones.js lista
echo.
echo  1 = Guardar una version ahora      2 = Volver a una version anterior      (Enter = salir)
set /p op=Elige:
if "%op%"=="1" (
  set /p nota=Que ha cambiado? (una frase):
  call %NODE% tools\versiones.js guardar "%%nota%%"
)
if "%op%"=="2" (
  set /p num=Numero de la version a la que volver:
  call %NODE% tools\versiones.js restaurar %%num%%
)
echo.
pause
