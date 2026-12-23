$ErrorActionPreference = 'SilentlyContinue'
$m = 'C:\Users\OG-Ai\AppData\Local\Madium'

Write-Output '=== Madium root files ==='
Get-ChildItem $m -File | Select-Object Name,Length | Format-Table -AutoSize | Out-String -Width 200

Write-Output '=== Madium dirs ==='
Get-ChildItem $m -Directory | Select-Object Name | Format-Table -AutoSize | Out-String -Width 200

Write-Output '=== Default/Local Storage ==='
Get-ChildItem "$m\WebView\EBWebView\Default\Local Storage\leveldb" -File | Select-Object Name,Length | Format-Table -AutoSize | Out-String -Width 200

Write-Output '=== Search exe for frontend strings ==='
$exe = "$m\Bin\Madium.exe"
$bytes = [System.IO.File]::ReadAllBytes($exe)
$text = [System.Text.Encoding]::ASCII.GetString($bytes)
foreach ($needle in @('Sign in to Madium','Quick Actions','Attach to Process','Open File','Unfettered Performance','Welcome','guest','Guest')) {
  $idx = $text.IndexOf($needle)
  Write-Output ("{0,-28} idx={1}" -f $needle, $idx)
}

Write-Output '=== Search all Madium small files for token/auth ==='
Get-ChildItem $m -Recurse -File -Depth 2 | Where-Object { $_.Length -lt 5MB -and $_.FullName -notmatch '\\WebView\\' } | ForEach-Object {
  $t = [System.Text.Encoding]::UTF8.GetString([System.IO.File]::ReadAllBytes($_.FullName))
  if ($t -match 'token|auth|logged|session' ) { Write-Output ("HIT: " + $_.FullName) }
}