/**
 * Quiet Spec v2 验证集：把 MCP fixtures 回放到画布并导出中文命名 .excalidraw.md
 * 走与 MCP 相同的 local-crud / bind / lz-string 路径（非 smoke 代画）。
 *
 * Usage:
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

/** fixture id → 中文文件名（不含扩展名） */
const MANIFEST = [
  {
    file: '00-图例-令牌线型',
    kind: 'legend',
    template: 'template-catalog',
    title: 'Hybrid Light 令牌与线型',
  },
  {
    file: '01-架构-三层',
    fixture: 'arch-3tier.json',
    template: 'architecture-diagram',
  },
  {
    file: '02-流程-请假审批',
    fixture: 'flow-leave.json',
    template: 'flowchart',
  },
  {
    file: '03-时序-下单支付',
    fixture: 'seq-order.json',
    template: 'sequence-diagram',
  },
  {
    file: '04-导图-产品',
    fixture: 'mm-product.json',
    template: 'mind-map',
  },
  {
    file: '05-ER-订单域',
    fixture: 'er-shop.json',
    template: 'er-diagram',
  },
  {
    file: '06-组织-工程',
    fixture: 'org-eng.json',
    template: 'org-chart',
  },
  {
    file: '07-数据流-入库',
    fixture: 'dfd-ingest.json',
    template: 'data-flow-diagram',
  },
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
      strokeColor: d.strokeColor ?? '#94A3B8',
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
    if (d.path) arrow.path = d.path;
    if (d.absPoints) arrow.absPoints = d.absPoints;
    if (d.points) arrow.points = d.points;
    return convertTextToLabel(arrow);
  });
  resolveArrowBindings(arrows);
  return batchCreateElementsLocal(arrows);
}

function exportScene(fileName, tags) {
  fs.mkdirSync(OUT_ABS, { recursive: true });
  const rel = `${OUT_REL}/${fileName}`.replace(/\\/g, '/');
  const safePath = sanitizeFilePath(rel);
  const allElements = Array.from(elements.values());
  const elementIds = new Set(elements.keys());
  for (const el of allElements) {
    if (el.boundElements?.length) {
      el.boundElements = el.boundElements.filter((b) => elementIds.has(b.id));
      if (el.boundElements.length === 0) delete el.boundElements;
    }
  }
  const scene = {
    type: 'excalidraw',
    version: 2,
    elements: allElements,
    appState: { theme: 'light', viewBackgroundColor: '#ffffff' },
  };
  const md = buildExcalidrawMd(JSON.stringify(scene, null, 2), tags);
  fs.writeFileSync(safePath, md, 'utf-8');
  return { safePath, count: allElements.length };
}

function exportLegend() {
  clearAllLocal();
  const swatches = [
    { id: 'n-pri', label: 'node:primary', fill: '#FFFFFF', stroke: '#94A3B8' },
    { id: 'n-acc', label: 'node:accent', fill: '#F2F5F8', stroke: '#8FA0B3' },
    { id: 'n-hi', label: 'node:highlight', fill: '#EAF6F4', stroke: '#5B9F9A' },
    { id: 'n-pos', label: 'node:positive', fill: '#F0F5F2', stroke: '#6FAE8E' },
    { id: 'n-neg', label: 'node:negative', fill: '#F8F0F0', stroke: '#C47B7B' },
    { id: 'n-mut', label: 'node:muted', fill: '#F8F8F6', stroke: '#9AA1A6' },
  ];
  const shapes = [
    shape({
      id: 'title',
      type: 'text',
      x: 40,
      y: 24,
      text: 'Quiet Spec · Hybrid Light 令牌',
      fontSize: 18,
      strokeColor: '#1D2430',
    }),
  ];
  swatches.forEach((s, i) => {
    const x = 40 + (i % 3) * 200;
    const y = 80 + Math.floor(i / 3) * 100;
    shapes.push(
      shape({
        id: s.id,
        type: 'rectangle',
        x,
        y,
        width: 160,
        height: 48,
        text: s.label,
        backgroundColor: s.fill,
        strokeColor: s.stroke,
        fontSize: 12,
      }),
    );
  });
  shapes.push(
    shape({
      id: 'line-title',
      type: 'text',
      x: 40,
      y: 300,
      text: '线型',
      fontSize: 14,
      strokeColor: '#1D2430',
    }),
    shape({ id: 'a1', type: 'rectangle', x: 40, y: 340, width: 40, height: 24, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'b1', type: 'rectangle', x: 220, y: 340, width: 40, height: 24, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'a2', type: 'rectangle', x: 40, y: 400, width: 40, height: 24, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'b2', type: 'rectangle', x: 220, y: 400, width: 40, height: 24, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'a3', type: 'rectangle', x: 40, y: 460, width: 40, height: 24, backgroundColor: 'transparent', strokeColor: 'transparent' }),
    shape({ id: 'b3', type: 'rectangle', x: 220, y: 460, width: 40, height: 24, backgroundColor: 'transparent', strokeColor: 'transparent' }),
  );
  batchCreateElementsLocal(shapes);
  bindArrows([
    { id: 'l-solid', startElementId: 'a1', endElementId: 'b1', text: 'solid', strokeColor: '#94A3B8', strokeStyle: 'solid' },
    { id: 'l-dash', startElementId: 'a2', endElementId: 'b2', text: 'dashed', strokeColor: '#8B939C', strokeStyle: 'dashed' },
    { id: 'l-dot', startElementId: 'a3', endElementId: 'b3', text: 'dotted', strokeColor: '#8FA0B3', strokeStyle: 'dotted' },
  ]);
  return exportScene('00-图例-令牌线型.excalidraw.md', ['excalidraw', 'v2', 'legend']);
}

function exportFixture(entry) {
  const raw = fs.readFileSync(path.join(fixturesDir, entry.fixture), 'utf-8');
  const fx = JSON.parse(raw);
  clearAllLocal();
  const shapes = (fx.phase1_shapes || []).map((s) => shape({ ...s }));
  batchCreateElementsLocal(shapes);
  if (fx.phase2_arrows?.length) {
    bindArrows(fx.phase2_arrows);
  }
  const fileName = `${entry.file}.excalidraw.md`;
  return {
    ...exportScene(fileName, ['excalidraw', 'v2', 'fixture', fx.id || entry.template]),
    fixtureId: fx.id,
    title: fx.title,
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
        title: entry.title,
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
  }
}

const indexMd = [
  '# Excalidraw v2 · Quiet Spec 验证集',
  '',
  `生成时间：${new Date().toISOString()}`,
  '',
  '真源：`style-lock-html/v2` + MCP `templates/fixtures/*.json`（Hybrid Light）。',
  '在 Obsidian 中打开下列文件，切换到 **Excalidraw** 视图查验。',
  '',
  '| 文件 | 模板 | fixture | 说明 |',
  '|------|------|---------|------|',
  ...rows.map(
    (r) =>
      `| \`${r.file}\` | \`${r.template}\` | ${r.fixture} | ${r.title}（${r.count} 元素） |`,
  ),
  '',
  'MCP 选型：`read_diagram_guide(template="template-catalog")`',
  '出图剧本：`read_diagram_guide(template="draw-playbook")`',
  '',
  '## 对齐说明',
  '',
  '- MCP 入口应为 `E:\\Code_zone\\excalidraw_ai\\vendors\\mcp_excalidraw\\dist\\index.js`',
  '- 改源码后：`npm test -- src/__tests__/templates.test.ts` + `npm run build`，再重启 MCP',
  '- 本目录由 `style-lock-html/export-obsidian-v2-fixtures.mjs` 从 fixture 回放生成',
  '',
].join('\n');

fs.writeFileSync(path.join(OUT_ABS, 'README.md'), indexMd, 'utf-8');

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log(`\nAll ${MANIFEST.length} → ${OUT_ABS}`);
