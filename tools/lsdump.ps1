$ErrorActionPreference = 'SilentlyContinue'
$db = 'C:\Users\OG-Ai\AppData\Local\Madium\WebView\EBWebView\Default\Local Storage\leveldb'
Get-ChildItem $db -File | ForEach-Object {
  Write-Output ("=== " + $_.Name + " (" + $_.Length + " bytes) ===")
  $bytes = [System.IO.File]::ReadAllBytes($_.FullName)
  $text = [System.Text.Encoding]::UTF8.GetString($bytes)
  # pull printable runs of 6+ chars
  $matches2 = [regex]::Matches($text, '[ -~]{6,}')
  foreach ($m in $matches2) {
    $v = $m.Value
    if ($v -match 'token|auth|user|login|session|discord|uuid|id|key|mail|name' ) {
      Write-Output $v.Substring(0, [Math]::Min(300, $v.Length))
    }
  }
}