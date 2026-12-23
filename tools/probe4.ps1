# probe4: hunt the Madium Tauri frontend.
# 1) UTF-16LE strings in Madium.exe (frontend UI text is often wide)
# 2) http(s) URLs in the exe (remote frontend load?)
# 3) gzip/zstd/deflate magic + tauri/asset path strings
# 4) Cookies DB domain scan (what origin the webview actually loaded)
$ErrorActionPreference = 'Continue'
$out = 'C:\Users\OG-Ai\AppData\Local\Temp\probe4_out.txt'
$lines = New-Object System.Collections.Generic.List[string]

$exe = 'C:\Users\OG-Ai\AppData\Local\Madium\Bin\Madium.exe'
$bytes = [System.IO.File]::ReadAllBytes($exe)
$lines.Add("EXE_SIZE=$($bytes.Length)")

# --- UTF-16LE strings ---
$text = [System.Text.Encoding]::Unicode.GetString($bytes)
$matches16 = [regex]::Matches($text, '[ -~ ]{6,}')
$wide = $matches16 | ForEach-Object { $_.Value } | Where-Object {
  $_ -match '(?i)(welcome|attach|process|script|editor|console|console|quick|action|open file|new file|idle|version|madium|unfilter|tab|window|button|settings|config|home|library|file|save|load|run|inject|detach|paste|clear|copy|log|status|title|nav|sidebar|menu)'
} | Select-Object -Unique -First 400
$lines.Add("--- UTF16 UI-ish strings ($($wide.Count)) ---")
$wide | ForEach-Object { $lines.Add("W: $_") }

# --- URLs ---
$urlm = [regex]::Matches($text, 'https?://[ -~]{4,120}') | ForEach-Object { $_.Value } | Select-Object -Unique
$lines.Add("--- URLs in UTF16 view ($($urlm.Count)) ---")
$urlm | ForEach-Object { $lines.Add("U: $_") }

$ascii = [System.Text.Encoding]::ASCII.GetString($bytes)
$urlm2 = [regex]::Matches($ascii, 'https?://[ -~]{4,120}') | ForEach-Object { $_.Value } | Select-Object -Unique
$lines.Add("--- URLs in ASCII view ($($urlm2.Count)) ---")
$urlm2 | ForEach-Object { $lines.Add("A: $_") }

# --- tauri / asset path strings ---
$tauri = [regex]::Matches($ascii, '(?i)(tauri|asset:|https://tauri|__TAURI|dist/|index\.html)[ -~]{0,80}') | ForEach-Object { $_.Value } | Select-Object -Unique -First 100
$lines.Add("--- tauri/asset strings ($($tauri.Count)) ---")
$tauri | ForEach-Object { $lines.Add("T: $_") }

# --- compression magic: gzip 1f 8b, zstd 28 b5 2f fd, brotli hard; scan first 4MB ---
$scan = [Math]::Min($bytes.Length, 4MB)
$gz = 0; $zs = 0
for ($i = 0; $i -lt $scan - 4; $i++) {
  if ($bytes[$i] -eq 0x1f -and $bytes[$i+1] -eq 0x8b) { $gz++ }
  if ($bytes[$i] -eq 0x28 -and $bytes[$i+1] -eq 0xb5 -and $bytes[$i+2] -eq 0x2f -and $bytes[$i+3] -eq 0xfd) { $zs++ }
}
$lines.Add("GZIP_MAGIC_HITS=$gz ZSTD_MAGIC_HITS=$zs")

# --- Cookies DB: domain names ---
$cookie = 'C:\Users\OG-Ai\AppData\Local\Madium\WebView\EBWebView\Network\Cookies'
if (Test-Path $cookie) {
  $cb = [System.IO.File]::ReadAllBytes($cookie)
  $ct = [System.Text.Encoding]::ASCII.GetString($cb)
  $doms = [regex]::Matches($ct, '(?i)\.?[a-z0-9][a-z0-9\-.]{2,60}\.(com|net|org|io|xyz|dev|app|gg|xyz|local|internal)(\.[a-z]{2})?') | ForEach-Object { $_.Value.ToLower() } | Select-Object -Unique
  $lines.Add("--- Cookie domains ($($doms.Count)) ---")
  $doms | ForEach-Object { $lines.Add("D: $_") }
  # also raw host_key style: look for 'localhost' or app:// or tauri.localhost
  foreach ($needle in @('tauri.localhost','localhost','app://','tauri://','madium')) {
    $idx = $ct.IndexOf($needle)
    $lines.Add("COOKIE_HAS[$needle]=$($idx -ge 0)")
  }
} else { $lines.Add('NO_COOKIES_DB') }

# --- WebView2: any 'Web Data' / history that records loaded URL ---
$hist = 'C:\Users\OG-Ai\AppData\Local\Madium\WebView\EBWebView\Default\History'
if (Test-Path $hist) {
  $hb = [System.IO.File]::ReadAllBytes($hist)
  $ht = [System.Text.Encoding]::UTF8.GetString($hb)
  $urls = [regex]::Matches($ht, 'https?://[^\x00\s"]{4,120}') | ForEach-Object { $_.Value } | Select-Object -Unique -First 60
  $lines.Add("--- WebView2 History URLs ($($urls.Count)) ---")
  $urls | ForEach-Object { $lines.Add("H: $_") }
} else { $lines.Add('NO_HISTORY_DB') }

[System.IO.File]::WriteAllLines($out, $lines)
"WROTE $out ($($lines.Count) lines)"