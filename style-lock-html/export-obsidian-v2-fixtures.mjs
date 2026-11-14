/**
 * Quiet Spec v2 验证集：fixture 回放 + 正交 path + 图外框/标题/注释 + 丰富图例
 *
 *   node style-lock-html/export-obsidian-v2-fixtures.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..', 'vendors', 'mcp_excalidraw');
const fixturesDir = path.join(repoRoot, 'src', 'templates', 'fixtures');

const EXPORT_DIR = process.env.EXCALIDRAW_EXPORT_DIR || 'E:/Learn_zone/Mark_down';
process.env.EXCALIDRAW_EXPORT_DIR = EXPORT_DIR;

const OUT_REL = 'Ob_Responsity/Coding_Responsity/Excalidraw/v2';
const OUT_ABS = path.join(EXPORT_DIR, OUT_REL);

const distImport = (rel) => import(pathToFileURL(path.join(repoRoot, rel)).href);

const { buildServerElement, convertTextToLabel } = await distImport('dist/utils/element-conversion.js');
const { batchCreateElementsLocal, clearAllLocal } = await distImport('dist/tools/local-crud.js');
const { elements, generateId } = await distImport('dist/types.js');
const { sanitizeFilePath } = await distImport('dist/utils/file-path.js');
const { buildExcalidrawMd } = await distImport('dist/utils/lzstring-bridge.js');
const { resolveArrowBindings } = await distImport('dist/arrow-utils.js');
const { buildDiagramChrome, computeSceneBounds } = await distImport('dist/utils/diagram-chrome.js');
const { QS, QS_ROUNDNESS } = await distImport('dist/utils/quiet-spec-defaults.js');

const MANIFEST = [
  { file: '00-图例-令牌线型', kind: 'legend', template: 'template-catalog' },
  { file: '01-架构-三层', fixture: 'arch-3tier.json', template: 'architecture-diagram' },
  { file: '02-流程-请假审批', fixture: 'flow-leave.json', template: 'flowchart' },
  { file: '03-时序-下单支付', fixture: 'seq-order.json', template: 'sequence-diagram' },
  { file: '04-导图-产品', fixture: 'mm-product.json', template: 'mind-map' },
  { file: '05-ER-订单域', fixture: 'er-shop.json', template: 'er-diagram' },
  { file: '06-组织-工程', fixture: 'org-eng.json', template: 'org-chart' },
  { file: '07-数据流-入库', fixture: 'dfd-ingest.json', template: 'data-flow-diagram' },
];

function shape(data) {
  return buildServerElement(
    {
      fontFamily: 2,
      roughness: 0,
      strokeWidth: data.strokeWidth ?? 1,
      ...data,
    },
    2,
  );
}

function bindArrows(defs) {
  const arrows = defs.map((d) => {
    const id = d.id || generateId();
    const endAH =
      d.endArrowhead === undefined
        ? d.type === 'line'
          ? null
          : 'arrow'
        : d.endArrowhead === 'none'
          ? null
          : d.endArrowhead;
    const arrow = {
      id,
      type: d.type === 'line' ? 'line' : 'arrow',
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      text: d.text,
      strokeColor: d.strokeColor ?? QS.primary,
      strokeStyle: d.strokeStyle ?? 'solid',
      strokeWidth: d.strokeWidth ?? 1,
      roughness: 0,
      fontSize: d.fontSize ?? 12,
      fontFamily: 2,
      endArrowhead: endAH,
      startArrowhead: d.startArrowhead ?? null,
      start: d.startElementId ? { id: d.startElementId } : undefined,
      end: d.endElementId ? { id: d.endElementId } : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };
    if (d.gap != null) arrow.gap = d.gap;
    if (d.labelOffset != null) arrow.labelOffset = d.labelOffset;
    if (d.labelPerp != null) arrow.labelPerp = d.labelPerp;
    if (d.path) arrow.path = d.path;
    if (d.absPoints) arrow.absPoints = d.absPoints;
    if (d.points) arrow.points = d.points;
    return convertTextToLabel(arrow);
  });
  resolveArrowBindings(arrows);
  return batchCreateElementsLocal(arrows);
}

function applyChrome(chrome) {
  if (!chrome?.title) return;
  const bounds = computeSceneBounds(elements.values());
  if (!bounds) return;
  const els = buildDiagramChrome(bounds, chrome);
  // Frame must sit behind: insert into map first by clearing+reordering is hard;
  // Excalidraw draws in array order — rebuild scene order at export.
  for (const el of els) elements.set(el.id, el);
  return els;
}

function exportScene(fileName, tags) {
  fs.mkdirSync(OUT_ABS, { recursive: true });
  const rel = `${OUT_REL}/${fileName}`.replace(/\\/g, '/');
  const safePath = sanitizeFilePath(rel);
  const all = Array.from(elements.values());
  // Stable z-order: chrome-frame first, then shapes, arrows, texts, chrome title/note last-ish
  const frame = all.filter((e) => e.id === 'chrome-frame');
  const rest = all.filter((e) => e.id !== 'chrome-frame');
  const ordered = [...frame, ...rest];
  const elementIds = new Set(ordered.map((e) => e.id));
  for (const el of ordered) {
    if (el.boundElements?.length) {
      el.boundElements = el.boundElements.filter((b) => elementIds.has(b.id));
      if (el.boundElements.length === 0) delete el.boundElements;
    }
  }
  const scene = {
    type: 'excalidraw',
    version: 2,
    elements: ordered,
    appState: { theme: 'light', viewBackgroundColor: QS.canvas },
  };
  const md = buildExcalidrawMd(JSON.stringify(scene, null, 2), tags);
  fs.writeFileSync(safePath, md, 'utf-8');
  return { safePath, count: ordered.length };
}

function exportLegend() {
  clearAllLocal();
  const rows = [
    { id: 'sw-pri', label: 'node:primary', fill: QS.canvas, stroke: QS.primary },
    { id: 'sw-acc', label: 'node:accent / data', fill: QS.dataFill, stroke: QS.data },
    { id: 'sw-hi', label: 'node:highlight', fill: QS.highlightFill, stroke: QS.highlight },
    { id: 'sw-dec', label: 'decision / start', fill: QS.decisionFill, stroke: QS.decision },
    { id: 'sw-err', label: 'node:error', fill: QS.dangerFill, stroke: QS.danger },
    { id: 'sw-mut', label: 'node:muted 空缺', fill: QS.mutedFill, stroke: QS.mutedStroke, dashed: true },
    { id: 'sw-zone', label: 'surface:zone', fill: QS.zone, stroke: QS.zoneStroke },
    { id: 'sw-zone2', label: 'surface:active', fill: QS.zoneActive, stroke: QS.zoneActiveStroke },
  ];

  const shapes = [
    shape({
      id: 'leg-ink',
      type: 'text',
      x: 48,
      y: 56,
      text: '字色 ink #1D2430 · 标签 ink-soft #5B6570 · 分区名 mute',
      fontSize: 12,
      strokeColor: QS.ink,
    }),
    shape({
      id: 'leg-palette-h',
      type: 'text',
      x: 48,
      y: 96,
      text: '色板（Hybrid Light）',
      fontSize: 13,
      strokeColor: QS.ink,
    }),
  ];

  rows.forEach((s, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 48 + col * 200;
    const y = 128 + row * 72;
    shapes.push(
      shape({
        id: s.id,
        type: 'rectangle',
        x,
        y,
        width: 168,
        height: 44,
        text: s.label,
        backgroundColor: s.fill,
        strokeColor: s.stroke,
        strokeStyle: s.dashed ? 'dashed' : 'solid',
        fontSize: 11,
        roundness: QS_ROUNDNESS,
      }),
    );
  });

  shapes.push(
    shape({
      id: 'leg-types-h',
      type: 'text',
      x: 48,
      y: 300,
      text: '元素类型',
      fontSize: 13,
      strokeColor: QS.ink,
    }),
    shape({
      id: 't-rect',
      type: 'rectangle',
      x: 48,
      y: 336,
      width: 120,
      height: 48,
      text: '矩形节点',
      backgroundColor: QS.canvas,
      strokeColor: QS.primary,
      fontSize: 12,
    }),
    shape({
      id: 't-dia',
      type: 'diamond',
      x: 200,
      y: 328,
      width: 140,
      height: 64,
      text: '判定菱形',
      backgroundColor: QS.decisionFill,
      strokeColor: QS.decision,
      fontSize: 12,
    }),
    shape({
      id: 't-ell',
      type: 'ellipse',
      x: 372,
      y: 336,
      width: 128,
      height: 56,
      text: '处理椭圆',
      backgroundColor: QS.canvas,
      strokeColor: QS.primary,
      fontSize: 12,
    }),
    shape({
      id: 't-cap',
      type: 'rectangle',
      x: 532,
      y: 336,
      width: 140,
      height: 48,
      text: '起止胶囊',
      backgroundColor: QS.startFill,
      strokeColor: QS.start,
      fontSize: 12,
      roundness: { type: 3 },
    }),
    shape({ id: 'la', type: 'rectangle', x: 48, y: 440, width: 24, height: 16, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'lb', type: 'rectangle', x: 200, y: 440, width: 24, height: 16, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'lc', type: 'rectangle', x: 48, y: 500, width: 24, height: 16, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'ld', type: 'rectangle', x: 200, y: 500, width: 24, height: 16, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'le', type: 'rectangle', x: 48, y: 560, width: 24, height: 16, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'lf', type: 'rectangle', x: 200, y: 560, width: 24, height: 16, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({
      id: 'leg-line-h',
      type: 'text',
      x: 48,
      y: 408,
      text: '线型 · 正交肘线（无斜穿）',
      fontSize: 13,
      strokeColor: QS.ink,
    }),
  );

  batchCreateElementsLocal(shapes);
  bindArrows([
    { id: 'l-solid', startElementId: 'la', endElementId: 'lb', text: 'solid 主路径', strokeColor: QS.primary, strokeStyle: 'solid', path: 'M60 448 H212' },
    { id: 'l-dash', startElementId: 'lc', endElementId: 'ld', text: 'dashed 返回/异步', strokeColor: QS.mute, strokeStyle: 'dashed', path: 'M60 508 H212' },
    { id: 'l-dot', startElementId: 'le', endElementId: 'lf', text: 'dotted 数据', strokeColor: QS.data, strokeStyle: 'dotted', path: 'M60 568 H212' },
  ]);

  applyChrome({
    title: 'Quiet Spec · 图例（色板 / 元素 / 线型）',
  });
  return exportScene('00-图例-令牌线型.excalidraw.md', ['excalidraw', 'v2', 'legend']);
}

function exportFixture(entry) {
  const fx = JSON.parse(fs.readFileSync(path.join(fixturesDir, entry.fixture), 'utf-8'));
  clearAllLocal();
  const shapes = (fx.phase1_shapes || []).map((s) => shape({ ...s }));
  batchCreateElementsLocal(shapes);
  if (fx.phase2_arrows?.length) bindArrows(fx.phase2_arrows);

  // Outer frame = title only. Element legends (外部/处理/…) live in phase1, not chrome.note.
  const chrome = fx.chrome || { title: fx.title || entry.file };
  applyChrome({ title: chrome.title, padding: chrome.padding, titleBand: chrome.titleBand });

  return {
    ...exportScene(`${entry.file}.excalidraw.md`, ['excalidraw', 'v2', 'fixture', fx.id || entry.template]),
    fixtureId: fx.id,
    title: chrome.title,
    preset: fx.preset,
  };
}

if (!fs.existsSync(path.join(repoRoot, 'dist/utils/element-conversion.js'))) {
  console.error('dist missing — run: cd vendors/mcp_excalidraw && npm run build');
  process.exit(1);
}

fs.mkdirSync(OUT_ABS, { recursive: true });

let failed = 0;
const rows = [];
for (const entry of MANIFEST) {
  try {
    if (entry.kind === 'legend') {
      const r = exportLegend();
      rows.push({
        file: entry.file,
        template: entry.template,
        title: '图例色板与元素类型',
        fixture: '—',
        count: r.count,
      });
      console.log(`OK ${entry.file} (${r.count} els)`);
    } else {
      const r = exportFixture(entry);
      rows.push({
        file: entry.file,
        template: entry.template,
        title: r.title || entry.file,
        fixture: entry.fixture,
        count: r.count,
      });
      console.log(`OK ${entry.file} ← ${entry.fixture} (${r.count} els)`);
    }
  } catch (err) {
    failed++;
    console.error(`FAIL ${entry.file}:`, err.message || err);
    console.error(err.stack);
  }
}

const indexMd = [
  '# Excalidraw v2 · Quiet Spec 验证集',
  '',
  `生成时间：${new Date().toISOString()}`,
  '',
  '真源：`style-lock-html/v2` + MCP fixtures（Hybrid Light）。',
  '定式：正交 `path` 肘线 · **字色 ink** · 节点圆角 · **图外圆角框 + 标题 + 注释**。',
  '在 Obsidian 中打开下列文件，切换到 **Excalidraw** 视图查验。',
  '',
  '| 文件 | 模板 | fixture | 说明 |',
  '|------|------|---------|------|',
  ...rows.map(
    (r) =>
      `| \`${r.file}\` | \`${r.template}\` | ${r.fixture} | ${r.title}（${r.count} 元素） |`,
  ),
  '',
  'MCP：`read_diagram_guide(template="template-catalog")` · `draw-playbook`',
  'Gate：`gate-fixture-geometry.mjs` + `gate-fixture-style.mjs`',
  '',
].join('\n');

fs.writeFileSync(path.join(OUT_ABS, 'README.md'), indexMd, 'utf-8');

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log(`\nAll ${MANIFEST.length} → ${OUT_ABS}`);
