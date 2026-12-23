param(
  [string]$Src = "C:\Users\OG-Ai\AppData\Local\Temp\madium_shots\screen_1020x600.png",
  [int]$X = 0, [int]$Y = 0, [int]$W = 100, [int]$H = 100,
  [double]$Scale = 2.0,
  [string]$Out = "C:\Users\OG-Ai\AppData\Local\Temp\madium_shots\crop.png"
)
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap($Src)
$rect = New-Object System.Drawing.Rectangle($X, $Y, $W, $H)
$cropped = $bmp.Clone($rect, $bmp.PixelFormat)
$nw = [int]($W * $Scale); $nh = [int]($H * $Scale)
$scaled = New-Object System.Drawing.Bitmap($nw, $nh)
$g = [System.Drawing.Graphics]::FromImage($scaled)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$g.DrawImage($cropped, 0, 0, $nw, $nh)
$g.Dispose()
$scaled.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose(); $cropped.Dispose(); $scaled.Dispose()
Write-Output "saved $Out ($nw x $nh)"