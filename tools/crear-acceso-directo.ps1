# Crea el icono de la app (tecla con ඕ) y el acceso directo en el escritorio.
# Uso: clic derecho > Ejecutar con PowerShell  (o: powershell -ExecutionPolicy Bypass -File crear-acceso-directo.ps1)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$app = Split-Path -Parent $PSScriptRoot
$ico = Join-Path $app 'icono.ico'

# --- dibujar el icono: una tecla de teclado vista de frente con el símbolo ඕ dentro
$size = 256
$bmp = New-Object System.Drawing.Bitmap $size, $size
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'
$g.Clear([System.Drawing.Color]::Transparent)
function New-Round($x, $y, $w, $h, $r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddArc($x, $y, $r*2, $r*2, 180, 90); $p.AddArc($x+$w-$r*2, $y, $r*2, $r*2, 270, 90)
  $p.AddArc($x+$w-$r*2, $y+$h-$r*2, $r*2, $r*2, 0, 90); $p.AddArc($x, $y+$h-$r*2, $r*2, $r*2, 90, 90)
  $p.CloseFigure(); return $p
}
function New-Grad($x, $y, $w, $h, $c1, $c2, $ang) { New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList (New-Object System.Drawing.Rectangle $x, $y, $w, $h), $c1, $c2, ([single]$ang) }
$C = { param($a,$r,$gr,$b) [System.Drawing.Color]::FromArgb($a,$r,$gr,$b) }
# sombra
$g.FillPath((New-Object System.Drawing.SolidBrush (& $C 70 0 0 0)), (New-Round 18 30 220 214 44))
# cuerpo de la tecla (lados, más oscuros)
$body = New-Round 14 14 228 222 44
$g.FillPath((New-Grad 0 14 256 222 (& $C 255 52 60 78) (& $C 255 22 26 34) 90), $body)
# cara superior (donde se pulsa), un poco hundida y más clara
$face = New-Round 38 26 180 170 30
$g.FillPath((New-Grad 0 26 256 170 (& $C 255 74 84 106) (& $C 255 44 51 66) 90), $face)
$g.DrawPath((New-Object System.Drawing.Pen (& $C 90 255 255 255), 2), $face)
# símbolo ඕ con degradado azul-violeta
$fontName = @('Nirmala UI', 'Iskoola Pota') | Where-Object { (New-Object System.Drawing.Text.InstalledFontCollection).Families.Name -contains $_ } | Select-Object -First 1
$font = New-Object System.Drawing.Font $fontName, 124, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$sf = New-Object System.Drawing.StringFormat; $sf.Alignment = 'Center'; $sf.LineAlignment = 'Center'
$txt = [string][char]0x0D95
$rect = New-Object System.Drawing.RectangleF 38, 26, 180, 170
$tp = New-Object System.Drawing.Drawing2D.GraphicsPath
$tp.AddString($txt, $font.FontFamily, [int]$font.Style, $font.Size, $rect, $sf)
$bb = $tp.GetBounds(); $m = New-Object System.Drawing.Drawing2D.Matrix
$m.Translate((128 - ($bb.X + $bb.Width / 2)), (111 - ($bb.Y + $bb.Height / 2))); $tp.Transform($m)
$g.FillPath((New-Grad 40 40 176 150 (& $C 255 150 180 255) (& $C 255 160 110 255) 60), $tp)
$g.Dispose()

# --- guardar como .ico (PNG dentro de ICO, válido en Windows Vista y posteriores)
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$png = $ms.ToArray()
$fs = [System.IO.File]::Create($ico)
$bw = New-Object System.IO.BinaryWriter $fs
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]1)
$bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0)
$bw.Write([UInt16]1); $bw.Write([UInt16]32); $bw.Write([UInt32]$png.Length); $bw.Write([UInt32]22)
$bw.Write($png)
$bw.Close()
# copia en PNG para el panel (icono de la pestaña y logo)
$bmp.Save((Join-Path $app 'public\icono.png'), [System.Drawing.Imaging.ImageFormat]::Png)

# --- acceso directo en el escritorio
$desk = [Environment]::GetFolderPath('Desktop')
$info = [IO.File]::ReadAllText((Join-Path $app 'app.json'), [Text.Encoding]::UTF8) | ConvertFrom-Json
$lnk = Join-Path $desk ($info.nombre + '.lnk')
# quitar el acceso directo con el nombre antiguo, si existe
$viejo = Join-Path $desk 'Chat del directo.lnk'; if (Test-Path $viejo) { Remove-Item $viejo }
$sh = New-Object -ComObject WScript.Shell
# (la herramienta de accesos directos de Windows no acepta símbolos como ඕ en el nombre:
#  se crea con un nombre simple y luego se renombra)
$tmpLnk = Join-Path $desk 'Directo-tmp.lnk'
$s = $sh.CreateShortcut($tmpLnk)
$s.TargetPath = "$env:WINDIR\System32\wscript.exe"
$s.Arguments = '"' + (Join-Path $app 'Abrir.vbs') + '"'
$s.WorkingDirectory = $app
$s.IconLocation = "$ico,0"
$s.Description = $info.nombre + ' — chat y música para directos de YouTube'
$s.Save()
if (Test-Path -LiteralPath $lnk) { Remove-Item -LiteralPath $lnk }
Move-Item -LiteralPath $tmpLnk -Destination $lnk
"Acceso directo creado: $lnk"
