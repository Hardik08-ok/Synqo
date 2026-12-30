$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force ..\deps | Out-Null
function Get-VerifiedComponent([string]$URL,[string]$Path,[string]$SHA256){
 Invoke-WebRequest -Uri $URL -OutFile $Path
 if((Get-FileHash $Path).Hash -ne $SHA256){throw "Checksum mismatch for $Path"}
}
function Get-VerifiedPackage([string]$Name,[string]$Version,[string]$SHA256){
 $archive="..\deps\$Name.zip"
 Get-VerifiedComponent "https://api.nuget.org/v3-flatcontainer/$Name/$Version/$Name.$Version.nupkg" $archive $SHA256
 Expand-Archive -LiteralPath $archive -DestinationPath "..\deps\$Name" -Force
}
Get-VerifiedPackage 'microsoft.web.webview2' '1.0.4402.50' 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'
Get-VerifiedPackage 'qrcoder' '1.9.0' '555F647CF2CC5EE79D1AE9823EA559CB51E7AF6B8F2AA5FAF66CB15F55FD59E4'
Get-VerifiedPackage 'nefarius.vigem.client' '1.21.256' 'FF460031B33E0882CD1166FE2D072D0FE97578480C61ED85DCCFA6C930FDB55E'
Get-VerifiedComponent 'https://repo.maven.apache.org/maven2/com/google/zxing/core/3.5.3/core-3.5.3.jar' '..\deps\zxing.jar' '8D8064C1636FDAEF7189DD9055C7D59950A8940A12F2293956446EC3C109FD82'
