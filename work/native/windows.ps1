$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$dest='..\..\outputs\Synqo-Windows'
$wv='..\deps\microsoft.web.webview2'
New-Item -ItemType Directory -Force $dest, ..\build | Out-Null
node pack.cjs
if($LASTEXITCODE -ne 0){throw 'UI build failed'}
Copy-Item "$wv\lib\net462\Microsoft.Web.WebView2.Core.dll","$wv\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$wv\runtimes\win-x64\native\WebView2Loader.dll","..\deps\qrcoder\lib\net40\QRCoder.dll" -Destination $dest -Force
Copy-Item "$wv\LICENSE.txt" "$dest\WebView2-LICENSE.txt" -Force
Copy-Item "$wv\NOTICE.txt" "$dest\WebView2-NOTICE.txt" -Force
$asm=[Reflection.Assembly]::LoadFrom((Resolve-Path '..\deps\nefarius.vigem.client\lib\netstandard2.0\Nefarius.ViGEm.Client.dll'))
$r=$asm.GetManifestResourceStream('costura64.vigemclient.dll')
$f=[IO.File]::Create((Join-Path $pwd "$dest\ViGEmClient.dll")); $r.CopyTo($f);$f.Close();$r.Close()
$exe=Join-Path $dest 'Synqo.exe'
& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' /nologo /target:winexe /platform:x64 /optimize+ /win32icon:Synqo.ico /out:$exe /reference:System.Web.Extensions.dll /reference:"$dest\Microsoft.Web.WebView2.Core.dll" /reference:"$dest\Microsoft.Web.WebView2.WinForms.dll" /reference:"$dest\QRCoder.dll" /resource:..\build\hub.html,hub.html Synqo.cs Hub.cs UsbBridge.cs
if($LASTEXITCODE -ne 0){throw 'Windows build failed'}
Copy-Item 'QRCoder-LICENSE.txt','ViGEmClient-LICENSE.txt' -Destination $dest -Force
