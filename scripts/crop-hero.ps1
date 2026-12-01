Add-Type -AssemblyName System.Drawing

$root = 'F:\agent\落地页\香港pns'
$src = Join-Path $root 'site\assets\src\HB-Food-B1G1-20261203-C.png'
$out = Join-Path $root 'site\assets\src\hero-1212-noterms.png'

$img = [System.Drawing.Image]::FromFile($src)
$cropH = 606   # 去掉底部条款条（原 720，留 606）
$rect = New-Object System.Drawing.Rectangle(0, 0, $img.Width, $cropH)
$bmp = New-Object System.Drawing.Bitmap($img.Width, $cropH)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, $img.Width, $cropH)), $rect, [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()

$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
$img.Dispose()

Write-Output ("裁切完成: " + $out)
Write-Output ("尺寸: " + (Get-Item $out).Length + " bytes")

# 同时把 hero 里其它含 20261203 的图也复制一份无日期后缀名，便于替换
