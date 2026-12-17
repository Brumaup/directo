@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Instalar
echo.
echo   Instalando... (crea el icono en el escritorio)
echo.
rem Windows marca los archivos descargados de internet; se desbloquean para que no pida permiso cada vez
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -LiteralPath '%~dp0' -Recurse | Unblock-File"
rem Desde dentro del zip no funciona: hay que descomprimirlo antes
echo "%~dp0" | findstr /i /c:"\AppData\Local\Temp\" >nul && ( echo   Primero descomprime el zip: clic derecho en el zip, "Extraer todo", y abre Instalar.bat desde la carpeta extraida. & echo. & pause & exit /b )
rem Node.js (el motor de la app): si no viene dentro (se bajo el "Source code" de GitHub), se descarga solo de nodejs.org
if not exist "%~dp0node\node.exe" ( where node >nul 2>nul || ( powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\instalar-node.ps1" || ( echo. & pause & exit /b ) ) )
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\crear-acceso-directo.ps1"
if errorlevel 1 ( echo. & echo   Algo fallo al crear el icono. & pause & exit /b )
echo.
echo   Listo. Abriendo la app...
start "" wscript.exe "%~dp0Abrir.vbs"
timeout /t 3 >nul