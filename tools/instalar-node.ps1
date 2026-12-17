# Descarga Node.js (el motor de la app) en la carpeta "node" de la app, si falta.
# Pasa cuando alguien baja de GitHub el «Source code (zip)» o el paquete de actualización en vez del «completo».
# Solo usa la web oficial nodejs.org y comprueba la huella (SHA-256) del archivo antes de dejarlo.
# Uso: powershell -NoProfile -ExecutionPolicy Bypass -File tools\instalar-node.ps1
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$app = Split-Path -Parent $PSScriptRoot
$destino = Join-Path $app 'node\node.exe'
if (Test-Path $destino) { Write-Host '  Node.js ya está en la app.'; exit 0 }

$arq = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'win-arm64' } else { 'win-x64' }
try {
  Write-Host '  Falta Node.js (el motor de la app). Descargándolo de nodejs.org (unos 100 MB, 1-2 minutos)...'
  $lista = Invoke-RestMethod 'https://nodejs.org/dist/index.json'
  $v = ($lista | Where-Object { $_.lts -and $_.files -contains "$arq-exe" } | Select-Object -First 1).version
  if (-not $v) { throw 'no se encontró una versión de Node.js para este PC' }
  $base = "https://nodejs.org/dist/$v"
  $sumas = (Invoke-WebRequest "$base/SHASUMS256.txt" -UseBasicParsing).Content
  $linea = ($sumas -split "`n") | Where-Object { $_ -match "\s$arq/node\.exe$" } | Select-Object -First 1
  if (-not $linea) { throw 'no se encontró la huella del archivo' }
  $huella = ($linea -split '\s+')[0].ToLower()
  New-Item -ItemType Directory -Force (Split-Path $destino) | Out-Null
  $tmp = "$destino.descarga"
  Invoke-WebRequest "$base/$arq/node.exe" -OutFile $tmp -UseBasicParsing
  $real = (Get-FileHash $tmp -Algorithm SHA256).Hash.ToLower()
  if ($real -ne $huella) { Remove-Item $tmp -Force; throw 'el archivo descargado no coincide con el oficial (descarga dañada)' }
  Move-Item $tmp $destino -Force
  Write-Host "  Node.js $v instalado en la app."
  exit 0
} catch {
  Write-Host ''
  Write-Host "  No se pudo descargar Node.js: $($_.Exception.Message)"
  Write-Host '  Solución: descarga de GitHub el archivo Directo-...-completo.zip (lleva Node dentro).'
  exit 1
}
