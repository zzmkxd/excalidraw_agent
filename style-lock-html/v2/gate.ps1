# Quiet Spec v2 · structure + Hybrid Light palette
$ErrorActionPreference = 'Stop'
$base = $PSScriptRoot
$need = @(
  'index.html',
  'tokens.css',
  'layout.css',
  'nav.js',
  'README.md',
  'DIAGRAM-RULES.md',
  'diagrams/architecture-diagram.html',
  'diagrams/flowchart.html',
  'diagrams/sequence-diagram.html',
  'diagrams/mind-map.html',
  'diagrams/er-diagram.html',
  'diagrams/org-chart.html',
  'diagrams/data-flow-diagram.html'
)
foreach ($rel in $need) {
  $p = Join-Path $base $rel
  if (-not (Test-Path -LiteralPath $p)) { throw "missing $rel" }
}

$nav = Get-Content -LiteralPath (Join-Path $base 'nav.js') -Raw -Encoding UTF8
foreach ($slug in @(
  'architecture-diagram','flowchart','sequence-diagram','mind-map',
  'er-diagram','org-chart','data-flow-diagram'
)) {
  if ($nav -notmatch [regex]::Escape($slug)) { throw "nav.js missing slug $slug" }
  $html = Get-Content -LiteralPath (Join-Path $base "diagrams\$slug.html") -Raw -Encoding UTF8
  if ($html -notmatch 'data-qs-page="' + [regex]::Escape($slug) + '"') {
    throw "diagrams/$slug.html missing data-qs-page"
  }
  if ($html -notmatch '<svg\b') { throw "diagrams/$slug.html missing svg" }
}

$index = Get-Content -LiteralPath (Join-Path $base 'index.html') -Raw -Encoding UTF8
if ($index -notmatch 'data-qs-catalog') { throw 'index.html missing catalog host' }
if ($index -notmatch 'layout\.css') { throw 'index.html missing layout.css' }
if ($index -notmatch 'nav\.js') { throw 'index.html missing nav.js' }

$tokens = Get-Content -LiteralPath (Join-Path $base 'tokens.css') -Raw -Encoding UTF8
foreach ($hex in @(
  '#1d2430','#94a3b8','#5b9f9a','#eaf6f4','#8fa0b3','#f2f5f8',
  '#6fae8e','#f0f5f2','#9aa1a6','#f5f6f7','#d08080','#fbf2f2',
  '#d5dce3','#f4f7fa','#e4e6ea','#f8f8f6','#f6f7f9','#7a738c'
)) {
  if ($tokens -notmatch [regex]::Escape($hex)) { throw "tokens.css missing $hex" }
}

# reject deep mid-sat primary from failed chip pass
if ($tokens -match '#2f6f9f') { throw 'tokens.css still has deep primary #2F6F9F' }

$seq = Get-Content -LiteralPath (Join-Path $base 'diagrams\sequence-diagram.html') -Raw -Encoding UTF8
if ($seq -notmatch '同步请求') { throw 'sequence missing sync/return legend' }
if ($seq -match 'stroke="#1D2430"') { throw 'sequence still uses heavy ink strokes on wires' }

$flow = Get-Content -LiteralPath (Join-Path $base 'diagrams\flowchart.html') -Raw -Encoding UTF8
if ($flow -notmatch '结束 · 驳回') { throw 'flowchart missing right-column reject end' }
if ($flow -match 'V456 H280') { throw 'flowchart still crosses into main-column reject end' }

$dfd = Get-Content -LiteralPath (Join-Path $base 'diagrams\data-flow-diagram.html') -Raw -Encoding UTF8
if ($dfd -notmatch '数据流') { throw 'dfd missing shape/line legend' }

Write-Host 'GATE PASS · Quiet Spec v2 Hybrid Light + diagram self-check'
exit 0
