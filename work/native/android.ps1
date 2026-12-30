$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$SDK=if ($env:ANDROID_HOME){$env:ANDROID_HOME}else{"$env:USERPROFILE\AppData\Local\Android\Sdk"}
$JDK=if ($env:JAVA_HOME){$env:JAVA_HOME}else{'C:\Program Files\Android\Android Studio\jbr'}
$bt="$SDK\build-tools\36.0.0"
$android="$SDK\platforms\android-37.0\android.jar"
$dest='..\..\outputs\Synqo.apk'
function Assert-CommandResult {if($LASTEXITCODE -ne 0){throw "Build failed with $LASTEXITCODE"}}
New-Item -ItemType Directory -Force ..\build\classes, ..\build\dex, ..\signing, ..\..\outputs | Out-Null
node pack.cjs
Assert-CommandResult
if(!(Test-Path ..\signing\synqo.p12)){
 $env:SYNQO_STORE=[Guid]::NewGuid().ToString('N')
 $env:SYNQO_STORE | Set-Content -Encoding ascii ..\signing\pass
 & "$JDK\bin\keytool.exe" -genkeypair -storetype PKCS12 -keystore ..\signing\synqo.p12 -storepass:env SYNQO_STORE -keyalg RSA -keysize 3072 -validity 10000 -alias synqo -dname 'CN=Synqo Local Development'
 Assert-CommandResult
}
$env:SYNQO_STORE=(Get-Content ..\signing\pass -Raw).Trim()
& "$bt\aapt2.exe" compile --dir ..\build\res -o ..\build\res.zip
Assert-CommandResult
& "$bt\aapt2.exe" link -o ..\build\app.zip -I $android --manifest AndroidManifest.xml -A ..\build\assets ..\build\res.zip
Assert-CommandResult
& "$JDK\bin\javac.exe" -encoding UTF-8 --release 11 -classpath "$android;..\deps\zxing.jar" -d ..\build\classes Main.java Link.java Scan.java TouchPad.java TouchDriver.java
Assert-CommandResult
& "$JDK\bin\jar.exe" cf ..\build\classes.jar -C ..\build\classes .
Assert-CommandResult
& "$JDK\bin\java.exe" -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $android --output ..\build\dex ..\build\classes.jar ..\deps\zxing.jar
Assert-CommandResult
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::Open((Resolve-Path '..\build\app.zip').Path,'Update')
try{[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Resolve-Path '..\build\dex\classes.dex').Path,'classes.dex')| Out-Null}finally{$zip.Dispose()}
& "$bt\zipalign.exe" -f 4 ..\build\app.zip ..\build\aligned.apk
Assert-CommandResult
& "$JDK\bin\java.exe" -jar "$bt\lib\apksigner.jar" sign --ks ..\signing\synqo.p12 --ks-pass env:SYNQO_STORE --v4-signing-enabled false --out $dest ..\build\aligned.apk
Assert-CommandResult
& "$JDK\bin\java.exe" -jar "$bt\lib\apksigner.jar" verify --verbose $dest
Assert-CommandResult
Remove-Item Env:\SYNQO_STORE
