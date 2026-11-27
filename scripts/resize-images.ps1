# Localize product images: raw/img/* -> img/<id>.jpg
# Square 700x700 on white, contain fit, JPEG ~82 quality.
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Continue'

$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'raw\img'
$dst = Join-Path $root 'img'
New-Item -ItemType Directory -Force -Path $dst | Out-Null

$SIZE = 700
$Q = 82

$enc = $null
$pars = $null
try {
  $enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  if ($enc) {
    $pars = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $pars.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Q)
  }
} catch { $enc = $null; $pars = $null }

$ok = 0; $fail = 0; $skip = 0; $bad = @()
$files = Get-ChildItem $src -File

foreach ($f in $files) {
  $id = [IO.Path]::GetFileNameWithoutExtension($f.Name)
  $out = Join-Path $dst ("$id.jpg")
  if ((Test-Path $out) -and ((Get-Item $out).Length -gt 4000)) { $skip++; continue }

  $img = $null
  try { $img = [System.Drawing.Image]::FromFile($f.FullName) } catch { $img = $null }
  if ($null -eq $img) { $fail++; $bad += $f.Name; continue }

  $bmp = $null
  try {
    $bmp = New-Object System.Drawing.Bitmap($SIZE, $SIZE)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear([System.Drawing.Color]::White)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

    $pad = 0.06
    $maxW = $SIZE * (1 - $pad * 2)
    $maxH = $SIZE * (1 - $pad * 2)
    $scale = [Math]::Min($maxW / $img.Width, $maxH / $img.Height)
    $w = [int]($img.Width * $scale)
    $h = [int]($img.Height * $scale)
    $x = [int](($SIZE - $w) / 2)
    $y = [int](($SIZE - $h) / 2)
    $g.DrawImage($img, $x, $y, $w, $h)
    $g.Dispose()

    if ($enc -and $pars) {
      $bmp.Save($out, $enc, $pars)
    } else {
      $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    }
    $ok++
  } catch {
    $fail++; $bad += $f.Name
  } finally {
    if ($bmp) { $bmp.Dispose() }
    if ($img) { $img.Dispose() }
  }
}

"resize: ok=$ok skip=$skip fail=$fail"
if ($bad.Count) {
  $bad -join "`n" | Set-Content (Join-Path $root 'raw\resize-failed.txt') -Encoding ascii
  "failed list: raw/resize-failed.txt"
}
$sum = Get-ChildItem $dst -File | Measure-Object -Property Length -Sum
"img: $($sum.Count) files, $([math]::Round($sum.Sum/1MB,1)) MB"
