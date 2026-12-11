Add-Type -AssemblyName System.Drawing
foreach ($s in 180,192,512) {
  $b = New-Object System.Drawing.Bitmap $s,$s
  $g = [System.Drawing.Graphics]::FromImage($b)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.ColorTranslator]::FromHtml('#0e1116'))
  $br = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#34d399'))
  $u = $s/12
  $g.FillRectangle($br, 2*$u, 5*$u, 1.5*$u, 2*$u)
  $g.FillRectangle($br, 3.5*$u, 3.5*$u, 1.5*$u, 5*$u)
  $g.FillRectangle($br, 5*$u, 5.5*$u, 2*$u, 1*$u)
  $g.FillRectangle($br, 7*$u, 3.5*$u, 1.5*$u, 5*$u)
  $g.FillRectangle($br, 8.5*$u, 5*$u, 1.5*$u, 2*$u)
  $n = switch ($s) { 180 {'apple-touch-icon.png'} 192 {'icon-192.png'} 512 {'icon-512.png'} }
  $b.Save("$PSScriptRoot\..\public\$n", [System.Drawing.Imaging.ImageFormat]::Png)
}
