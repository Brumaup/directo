# Voz de Windows para las alertas (la arranca server.js y la deja abierta: así cada frase tarda ~0,2 s).
# Usa las voces de Windows (Configuración > Hora e idioma > Voz). No usa internet.
# Protocolo, una línea por orden (texto en base64 UTF-8 para que no se rompan las tildes):
#   voces                         -> voces<TAB>Nombre1|Nombre2|...
#   decir<TAB>voz<TAB>b64<TAB>ruta  -> ok<TAB>ruta   |   error<TAB>mensaje
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; $task.Result }
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$todas = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices

while ($true) {
  $linea = [Console]::In.ReadLine()
  if ($null -eq $linea) { break }
  $p = $linea.Split("`t")
  try {
    if ($p[0] -eq 'voces') {
      $es = $todas | Where-Object { $_.Language -like 'es*' }
      $resto = $todas | Where-Object { $_.Language -notlike 'es*' }
      [Console]::Out.WriteLine('voces' + "`t" + ((@($es) + @($resto) | ForEach-Object { $_.DisplayName }) -join '|'))
    } elseif ($p[0] -eq 'decir') {
      $v = $todas | Where-Object { $_.DisplayName -eq $p[1] } | Select-Object -First 1
      if (-not $v) { $v = $todas | Where-Object { $_.Language -like 'es*' } | Select-Object -First 1 }
      if ($v) { $synth.Voice = $v }
      $texto = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($p[2]))
      $st = Wait-Op ($synth.SynthesizeTextToStreamAsync($texto)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
      $r = New-Object Windows.Storage.Streams.DataReader($st.GetInputStreamAt(0))
      $n = Wait-Op ($r.LoadAsync([uint32]$st.Size)) ([uint32])
      $b = New-Object byte[] $n; $r.ReadBytes($b); $r.Dispose(); $st.Dispose()
      [IO.File]::WriteAllBytes($p[3], $b)
      [Console]::Out.WriteLine('ok' + "`t" + $p[3])
    }
  } catch {
    [Console]::Out.WriteLine('error' + "`t" + ($_.Exception.Message -replace "[`r`n`t]", ' '))
  }
  [Console]::Out.Flush()
}
