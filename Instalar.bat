@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Instalar
echo.
echo   Instalando... (crea el icono en el escritorio)
echo.
rem Windows marca los archivos descargados de internet; se desbloquean para que no pida permiso cada vez
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -LiteralPath '%~dp0' -Recurse | Unblock-File"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\crear-acceso-directo.ps1"
if errorlevel 1 ( echo. & echo   Algo fallo al crear el icono. & pause & exit /b )
echo.
echo   Listo. Abriendo la app...
start "" wscript.exe "%~dp0Abrir.vbs"
timeout /t 3 >nul