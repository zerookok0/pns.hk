# 裁出 hero banner 底部条带，用于查看活动日期文字位置
Add-Type -AssemblyName System.Drawing

$root = 'F:\agent\落地页\香港pns'
$src = Join-Path $root 'site\assets\src\HB-Food-B1G1-20261203-C.png'
$img = [System.Drawing.Image]::FromFile($src)

$stripH = 150
$bmp = New-Object System.Drawing.Bitmap($img.Width, $stripH)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$srcRect = New-Object System.Drawing.Rectangle(0, ($img.Height - $stripH), $img.Width, $stripH)
$dstRect = New-Object System.Drawing.Rectangle(0, 0, $img.Width, $stripH)
$g.DrawImage($img, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()

$out = Join-Path $root 'preview\_hero-bottom.png'
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
$img.Dispose()

Write-Output ("strip -> " + $out)
