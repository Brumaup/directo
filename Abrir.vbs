' Abre Directo sin ventanas negras.
' - Si la app ya está funcionando, solo abre el panel.
' - Si no, la arranca escondida y luego abre el panel.
' - Usa el Node que viene dentro de la carpeta "node" (si existe); si no, el instalado en Windows.
Option Explicit
Dim sh, fso, dir, url, i, node, titulo
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
url = "http://localhost:3000/"
titulo = "Directo"

Function Funciona()
  On Error Resume Next
  Dim http
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 1000, 1000, 1000, 1000
  http.Open "GET", url & "panel.html", False
  http.Send
  Funciona = (Err.Number = 0 And http.Status = 200)
  On Error GoTo 0
End Function

If Not Funciona() Then
  If fso.FileExists(dir & "\node\node.exe") Then
    node = """" & dir & "\node\node.exe"""
  ElseIf sh.Run("cmd /c where node >nul 2>nul", 0, True) = 0 Then
    node = "node"
  Else
    ' falta Node.js (se bajo el «Source code» de GitHub): se ofrece descargarlo solo de nodejs.org [082]
    If MsgBox("Falta Node.js, el motor de la app (pasa si se descargó de GitHub el «Source code» en vez del «completo»)." & vbCrLf & vbCrLf & _
      "¿Lo descargo ahora de la web oficial nodejs.org? Son unos 100 MB y tarda 1-2 minutos.", vbQuestion + vbYesNo, titulo) = vbNo Then WScript.Quit
    sh.Run "powershell -NoProfile -ExecutionPolicy Bypass -File """ & dir & "\tools\instalar-node.ps1""", 1, True
    If Not fso.FileExists(dir & "\node\node.exe") Then
      MsgBox "No se pudo descargar Node.js. Descarga de GitHub el archivo Directo-...-completo.zip (lleva Node dentro).", vbExclamation, titulo
      WScript.Quit
    End If
    node = """" & dir & "\node\node.exe"""
  End If
  sh.CurrentDirectory = dir
  sh.Run "cmd /c """ & node & " server.js > registro-servidor.txt 2>&1""", 0, False
  For i = 1 To 40
    WScript.Sleep 250
    If Funciona() Then Exit For
  Next
  If Not Funciona() Then
    ' ¿Fue el puerto? (server.js escribe «PUERTO_OCUPADO EACCES|EADDRINUSE» en registro-servidor.txt) [077]
    Dim reg, txt, quien, r
    reg = dir & "\registro-servidor.txt" : txt = ""
    WScript.Sleep 500
    If fso.FileExists(reg) Then
      On Error Resume Next
      txt = fso.OpenTextFile(reg, 1).ReadAll
      On Error GoTo 0
    End If
    If InStr(txt, "PUERTO_OCUPADO EACCES") > 0 Then
      r = MsgBox("Windows tiene reservado el puerto 3000 que usa Directo." & vbCrLf & _
        "Pasa a veces tras una actualización de Windows (lo reserva Hyper-V, WSL o Docker)." & vbCrLf & vbCrLf & _
        "¿Lo arreglo ahora? Windows te pedirá permiso de administrador; reinicia un servicio de red de Windows (unos segundos)." & vbCrLf & _
        "Después vuelve a abrir Directo.", vbExclamation + vbYesNo, titulo)
      If r = vbYes Then CreateObject("Shell.Application").ShellExecute "cmd.exe", "/c net stop winnat & net start winnat & timeout /t 3", "", "runas", 1
    ElseIf InStr(txt, "PUERTO_OCUPADO EADDRINUSE") > 0 Then
      quien = ""
      On Error Resume Next
      Dim ex
      Set ex = sh.Exec("powershell -NoProfile -WindowStyle Hidden -Command ""(Get-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess).ProcessName""")
      quien = Trim(Replace(ex.StdOut.ReadAll, vbCrLf, " "))
      On Error GoTo 0
      If quien <> "" Then quien = ": " & quien
      MsgBox "Otro programa está usando el puerto 3000 que necesita Directo" & quien & "." & vbCrLf & vbCrLf & _
        "Ciérralo (o quítalo del inicio de Windows) y vuelve a abrir Directo.", vbExclamation, titulo
    Else
      MsgBox "La app no ha podido arrancar. Revisa el archivo registro-servidor.txt en la carpeta de la app.", vbExclamation, titulo
    End If
    WScript.Quit
  End If
End If

' Abrir el panel como una ventana de aplicación (sin barra del navegador)
On Error Resume Next
sh.Run "msedge --app=" & url & " --window-size=1400,850", 1, False
If Err.Number <> 0 Then
  Err.Clear
  sh.Run url, 1, False
End If