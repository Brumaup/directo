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
    MsgBox "Falta Node.js. Descarga la versión completa de la app (con la carpeta node) o instala Node desde https://nodejs.org", vbExclamation, titulo
    WScript.Quit
  End If
  sh.CurrentDirectory = dir
  sh.Run "cmd /c """ & node & " server.js > registro-servidor.txt 2>&1""", 0, False
  For i = 1 To 40
    WScript.Sleep 250
    If Funciona() Then Exit For
  Next
  If Not Funciona() Then
    MsgBox "La app no ha podido arrancar. Revisa el archivo registro-servidor.txt en la carpeta de la app.", vbExclamation, titulo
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