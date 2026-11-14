# style-lock-html Gate: files + section ids + tokens.css mirrors preset JSON hex
$ErrorActionPreference = 'Stop'
$base = Split-Path -Parent $MyInvocation.MyCommand.Path
$presetDir = Join-Path $base '..\vendors\mcp_excalidraw\src\templates\presets'
if (-not (Test-Path $presetDir)) {
  $presetDir = Join-Path $base '..\..\excalidraw_ai\vendors\mcp_excalidraw\src\templates\presets'
}
$presetDir = (Resolve-Path $presetDir).Path

$needFiles = @('index.html', 'tokens.css', 'FORMULAS.md', 'README.md')
foreach ($f in $needFiles) {
  if (-not (Test-Path (Join-Path $base $f))) { throw "missing $f" }
}

$sections = @(
  'tokens', 'arch-3tier', 'arch-himes', 'arch-hub', 'arch-pipeline',
  'flow-approve', 'flow-horizontal', 'legend-lines',
  'seq-order', 'mm-product', 'er-shop', 'org-eng', 'dfd-ingest',
  'smoke-font', 'smoke-shape'
)
$html = Get-Content -LiteralPath (Join-Path $base 'index.html') -Raw -Encoding UTF8
foreach ($id in $sections) {
  if ($html -notmatch "id=`"$id`"") { throw "index.html missing section #$id" }
}

$css = Get-Content -LiteralPath (Join-Path $base 'tokens.css') -Raw -Encoding UTF8
$cssNorm = $css.ToLowerInvariant()

function Get-HexesFromJson([string]$path) {
  $raw = Get-Content -LiteralPath $path -Raw -Encoding UTF8
  [regex]::Matches($raw, '#[0-9A-Fa-f]{6}') | ForEach-Object { $_.Value.ToLowerInvariant() } | Select-Object -Unique
}

$presets = @('clean-tech.json', 'flowchart.json', 'mind-map.json', 'sequence-diagram.json')
$missing = @()
foreach ($p in $presets) {
  $path = Join-Path $presetDir $p
  if (-not (Test-Path $path)) { throw "preset missing: $path" }
  foreach ($hex in (Get-HexesFromJson $path)) {
    if ($cssNorm -notlike "*$hex*") {
      $missing += "$p::$hex"
    }
  }
}
if ($missing.Count -gt 0) {
  throw ("tokens.css missing hex: " + ($missing -join ', '))
}

Write-Output 'GATE PASS style-lock-html'
exit 0
