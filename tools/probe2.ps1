$ErrorActionPreference = 'SilentlyContinue'
$m = 'C:\Users\OG-Ai\AppData\Local\Madium'

Write-Output '=== Config dir ==='
Get-ChildItem "$m\Config" -File | Select-Object Name,Length | Format-Table -AutoSize | Out-String -Width 200

Write-Output '=== Installer dir ==='
Get-ChildItem "$m\Installer" -Recurse -File | Select-Object FullName,Length | Format-Table -AutoSize | Out-String -Width 260

Write-Output '=== Workspace / Scripts / AutoExecute / Tools top ==='
foreach ($d in @('Workspace','Scripts','AutoExecute','Tools')) {
  Write-Output ("--- " + $d + " ---")
  Get-ChildItem "$m\$d" | Select-Object Name,Length | Format-Table -AutoSize | Out-String -Width 200
}

Write-Output '=== IndexedDB ==='
Get-ChildItem "$m\WebView\EBWebView\Default\IndexedDB" -Recurse -File | Select-Object FullName,Length | Format-Table -AutoSize | Out-String -Width 260

Write-Output '=== Cookies ==='
Get-ChildItem "$m\WebView\EBWebView\Default\Network" -File | Select-Object Name,Length | Format-Table -AutoSize | Out-String -Width 200

Write-Output '=== exe: guest context ==='
$exe = "$m\Bin\Madium.exe"
$bytes = [System.IO.File]::ReadAllBytes($exe)
$text = [System.Text.Encoding]::ASCII.GetString($bytes)
foreach ($needle in @('guest','Guest')) {
  $i = 0
  while (($idx = $text.IndexOf($needle, $i)) -ge 0) {
    $s = [Math]::Max(0,$idx-60); $len = [Math]::Min(160, $text.Length-$s)
    $ctx = $text.Substring($s,$len) -replace '[^\x20-\x7E]','.'
    Write-Output ("[{0}@{1}] {2}" -f $needle,$idx,$ctx)
    $i = $idx + 1
    if ($i -gt 7300000) { break }
  }
}

Write-Output '=== exe: UTF16 search ==='
$utf16 = [System.Text.Encoding]::Unicode.GetString($bytes)
foreach ($needle in @('Sign in','Madium','Quick Actions','Welcome')) {
  $idx = $utf16.IndexOf($needle)
  Write-Output ("{0,-16} idx={1}" -f $needle,$idx)
}

Write-Output '=== exe: zip signature count ==='
$pk = 0
for ($i=0; $i -lt $bytes.Length-4; $i++) { if ($bytes[$i] -eq 0x50 -and $bytes[$i+1] -eq 0x4B) { $pk++ } }
Write-Output ("PK occurrences: " + $pk)