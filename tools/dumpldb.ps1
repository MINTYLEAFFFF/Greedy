$ErrorActionPreference = 'SilentlyContinue'
$dir = 'C:\Users\OG-Ai\AppData\Local\Madium\WebView\EBWebView\Default\Local Storage\leveldb'
foreach ($f in Get-ChildItem $dir -File -Filter '*.ldb') {
  Write-Output ("=== " + $f.Name + " (" + $f.Length + " bytes) ===")
  $b = [IO.File]::ReadAllBytes($f.FullName)
  $ascii = [Text.Encoding]::ASCII.GetString($b) -replace '[^\x20-\x7E]','.'
  Write-Output $ascii
  Write-Output '--- UTF16 ---'
  Write-Output ([Text.Encoding]::Unicode.GetString($b) -replace '[^\x20-\x7E]','.')
}
$log = Join-Path $dir '000006.log'
if ((Test-Path $log) -and ((Get-Item $log).Length -gt 0)) {
  Write-Output '=== 000006.log ==='
  $b = [IO.File]::ReadAllBytes($log)
  Write-Output ([Text.Encoding]::ASCII.GetString($b) -replace '[^\x20-\x7E]','.')
}
Write-Output '=== LOG ==='
$b = [IO.File]::ReadAllBytes((Join-Path $dir 'LOG'))
if ($b) { Write-Output ([Text.Encoding]::ASCII.GetString($b) -replace '[^\x20-\x7E]','.') }