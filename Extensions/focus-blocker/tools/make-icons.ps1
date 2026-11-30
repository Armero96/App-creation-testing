# Draws the extension icons (a pale column on a dark rounded square).
# Run from the focus-blocker folder:  powershell -File tools\make-icons.ps1
Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $PSScriptRoot '..\icons'
New-Item -ItemType Directory -Force $outDir | Out-Null

$bg = [System.Drawing.Color]::FromArgb(255, 43, 38, 32)
$stone = [System.Drawing.Color]::FromArgb(255, 233, 223, 207)

foreach ($s in 16, 32, 48, 128) {
  $bmp = New-Object System.Drawing.Bitmap $s, $s
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::Transparent)

  # Rounded square background
  $d = [single]($s * 0.44)
  $e = [single]($s - $d - 0.5)
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddArc(0, 0, $d, $d, 180, 90)
  $path.AddArc($e, 0, $d, $d, 270, 90)
  $path.AddArc($e, $e, $d, $d, 0, 90)
  $path.AddArc(0, $e, $d, $d, 90, 90)
  $path.CloseFigure()
  $g.FillPath((New-Object System.Drawing.SolidBrush $bg), $path)

  # Column: capital, shaft, base
  $brush = New-Object System.Drawing.SolidBrush $stone
  $g.FillRectangle($brush, [single]($s * 0.22), [single]($s * 0.20), [single]($s * 0.56), [single]($s * 0.10))
  $g.FillRectangle($brush, [single]($s * 0.33), [single]($s * 0.30), [single]($s * 0.34), [single]($s * 0.42))
  $g.FillRectangle($brush, [single]($s * 0.20), [single]($s * 0.72), [single]($s * 0.60), [single]($s * 0.10))

  # Flutes on the shaft (only visible on larger sizes)
  if ($s -ge 32) {
    $pen = New-Object System.Drawing.Pen $bg, ([single][Math]::Max(1, $s * 0.03))
    foreach ($x in 0.44, 0.56) {
      $g.DrawLine($pen, [single]($s * $x), [single]($s * 0.34), [single]($s * $x), [single]($s * 0.68))
    }
  }

  $bmp.Save((Join-Path $outDir "icon$s.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}
Write-Output "Icons written to $outDir"
