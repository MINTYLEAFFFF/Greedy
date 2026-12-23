$ErrorActionPreference = 'SilentlyContinue'
$m = 'C:\Users\OG-Ai\AppData\Local\Madium'

Write-Output '=== IndexedDB ==='
Get-ChildItem "$m\WebView\EBWebView\Default\IndexedDB" -Recurse -File | Select-Object FullName,Length | Format-Table -AutoSize | Out-String -Width 260

Write-Output '=== Network (cookies) ==='
Get-ChildItem "$m\WebView\EBWebView\Default\Network" -File | Select-Object Name,Length | Format-Table -AutoSize | Out-String -Width 200

Write-Output '=== Session Storage ==='
Get-ChildItem "$m\WebView\EBWebView\Default\Session Storage" -Recurse -File | Select-Object FullName,Length | Format-Table -AutoSize | Out-String -Width 260

Write-Output '=== APPDATA / LOCALAPPDATA madium-ish dirs ==='
foreach ($root in @($env:APPDATA, $env:LOCALAPPDATA)) {
  Get-ChildItem $root -Directory | Where-Object { $_.Name -match 'madium|unfilterd' } | ForEach-Object {
    Write-Output ("DIR: " + $_.FullName)
    Get-ChildItem $_.FullName -Recurse -File | Select-Object FullName,Length | Format-Table -AutoSize | Out-String -Width 260
  }
}

Write-Output '=== Registry: madium ==='
$reg = Get-ChildItem 'HKCU:\Software' -Directory | Where-Object { $_.PSChildName -match 'madium' }
foreach ($r in $reg) {
  Write-Output ("KEY: " + $r.Name)
  Get-ChildItem $r.PSPath -Recurse | ForEach-Object { Write-Output ("  " + $_.Name) }
  Get-ItemProperty $r.PSPath | Format-List | Out-String -Width 260
}

Write-Output '=== exe: guest context (widened) ==='
$exe = "$m\Bin\Madium.exe"
$bytes = [IO.File]::ReadAllBytes($exe)
$text = [Text.Encoding]::ASCII.GetString($bytes)
foreach ($needle in @('guest','Guest')) {
  $i = 0
  $count = 0
  while (($idx = $text.IndexOf($needle, $i)) -ge 0 -and $count -lt 8) {
    $s = [Math]::Max(0,$idx-80); $len = [Math]::Min(200, $text.Length-$s)
    $ctx = $text.Substring($s,$len) -replace '[^\x20-\x7E]','.'
    Write-Output ("[{0}@{1}] {2}" -f $needle,$idx,$ctx)
    $i = $idx + 1; $count++
  }
}

Write-Output '=== exe: UTF16 frontend strings ==='
$utf16 = [Text.Encoding]::Unicode.GetString($bytes)
foreach ($needle in @('Sign in','Quick Actions','Welcome','Unfettered','Attach to Process','Open File','Continue')) {
  $idx = $utf16.IndexOf($needle)
  Write-Output ("{0,-20} idx={1}" -f $needle,$idx)
}

Write-Output '=== exe: compression magic scan ==='
# brotli has no magic; gzip = 1F 8B, zstd = 28 B5 2F FD
$gz = 0; $zst = 0
for ($i=0; $i -lt $bytes.Length-4; $i++) {
  if ($bytes[$i] -eq 0x1F -and $bytes[$i+1] -eq 0x8B) { $gz++ }
  if ($bytes[$i] -eq 0x28 -and $bytes[$i+1] -eq 0xB5 -and $bytes[$i+2] -eq 0x2F -and $bytes[$i+3] -eq 0xFD) { $zst++ }
}
Write-Output ("gzip streams: " + $gz + "  zstd frames: " + $zst)

Write-Output '=== exe: tauri asset path strings ==='
foreach ($needle in @('tauri://localhost','http://tauri.localhost','index.html','assets/','__TAURI__','asset://')) {
  $idx = $text.IndexOf($needle)
  Write-Output ("{0,-24} idx={1}" -f $needle,$idx)
}