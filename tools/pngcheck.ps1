param()
Add-Type -AssemblyName System.Drawing
foreach ($f in (Get-ChildItem "C:\Users\OG-Ai\AppData\Local\Temp\madium_shots\*.png")) {
  $bmp = [System.Drawing.Bitmap]::FromFile($f.FullName)
  $hist = @{}
  for ($y = 0; $y -lt $bmp.Height; $y += 4) {
    for ($x = 0; $x -lt $bmp.Width; $x += 4) {
      $c = $bmp.GetPixel($x, $y)
      $key = "{0:X2}{1:X2}{2:X2}" -f $c.R, $c.G, $c.B
      if ($hist.ContainsKey($key)) { $hist[$key]++ } else { $hist[$key] = 1 }
    }
  }
  Write-Output "$($f.Name) $($bmp.Width)x$($bmp.Height) colors=$(($hist.Keys | Measure-Object).Count)"
  $hist.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 6 | ForEach-Object {
    Write-Output ("  {0} x{1}" -f $_.Key, $_.Value)
  }
  $bmp.Dispose()
}