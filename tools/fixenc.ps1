$src = "$env:TEMP\hexdump_out.txt"
$dst = "$env:TEMP\hexdump_out_u8.txt"
$bytes = [IO.File]::ReadAllBytes($src)
Write-Host ("size " + $bytes.Length)
# Detect BOM
if ($bytes.Length -ge 2 -and $bytes[0] -eq 0xFF -and $bytes[1] -eq 0xFE) {
    $t = [Text.Encoding]::Unicode.GetString($bytes, 2, $bytes.Length - 2)
} elseif ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
    $t = [Text.Encoding]::UTF8.GetString($bytes, 3, $bytes.Length - 3)
} else {
    $t = [Text.Encoding]::UTF8.GetString($bytes)
}
# Strip NULs if any (UTF-16 without BOM misread)
$nulls = ($t.ToCharArray() | Where-Object { $_ -eq [char]0 }).Count
Write-Host ("NUL count " + $nulls)
if ($nulls -gt $t.Length / 2) {
    # Probably UTF-16LE without BOM
    $t = [Text.Encoding]::Unicode.GetString($bytes)
    Write-Host "re-read as UTF-16LE"
}
[IO.File]::WriteAllText($dst, $t, [Text.UTF8Encoding]::new($false))
Write-Host ("wrote " + $dst + " len " + $t.Length)