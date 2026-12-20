# W04-P03 printable review: turns every page of a PDF into a PNG, using the PDF
# renderer built into Windows (Windows.Data.Pdf). No installs. Prototype only.
# Usage: powershell -File rasterize.ps1 -List jobs.txt -Width 1000
#   jobs.txt: one "pdfPath|outputPrefix" per line -> outputPrefix-1.png, -2.png ...
param([Parameter(Mandatory = $true)][string]$List, [int]$Width = 1000)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]

$methods = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$asTaskOp = ($methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asTaskAct = ($methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
function Wait-Op($op, [Type]$type) { $t = $asTaskOp.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }
function Wait-Act($act) { $t = $asTaskAct.Invoke($null, @($act)); $t.Wait(-1) | Out-Null }

foreach ($line in Get-Content -LiteralPath $List -Encoding UTF8) {
  if (-not $line.Trim()) { continue }
  $pdf, $prefix = $line.Split('|')
  $file = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($pdf)) ([Windows.Storage.StorageFile])
  $doc = Wait-Op ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
  for ($i = 0; $i -lt $doc.PageCount; $i++) {
    $page = $doc.GetPage($i)
    $opts = New-Object Windows.Data.Pdf.PdfPageRenderOptions
    # keep the long edge comparable between portrait and landscape pages
    if ($page.Size.Width -gt $page.Size.Height) { $opts.DestinationWidth = [uint32][math]::Round($Width * 1.4142) } else { $opts.DestinationWidth = [uint32]$Width }
    $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
    Wait-Act ($page.RenderToStreamAsync($stream, $opts))
    $in = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream.GetInputStreamAt(0))
    $out = [System.IO.File]::Create("$prefix-$($i + 1).png")
    $in.CopyTo($out); $out.Close(); $in.Close(); $stream.Dispose(); $page.Dispose()
  }
  Write-Output "$([System.IO.Path]::GetFileName($pdf)): $($doc.PageCount) page(s)"
}
