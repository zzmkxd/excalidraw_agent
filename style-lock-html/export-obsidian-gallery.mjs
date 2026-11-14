#!/usr/bin/env node
/**
 * Export one demo scene per MCP template into Obsidian Excalidraw/新版.
 * Uses the same local element APIs as the MCP server (not smoke-as-product).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..', 'vendors', 'mcp_excalidraw');

const EXPORT_DIR = process.env.EXCALIDRAW_EXPORT_DIR || 'E:/Learn_zone/Mark_down';
process.env.EXCALIDRAW_EXPORT_DIR = EXPORT_DIR;

const OUT_REL = 'Ob_Responsity/Coding_Responsity/Excalidraw/新版';
const OUT_ABS = path.join(EXPORT_DIR, OUT_REL);

const distImport = (rel) => import(pathToFileURL(path.join(repoRoot, rel)).href);

const { buildServerElement, convertTextToLabel } = await distImport('dist/utils/element-conversion.js');
const { batchCreateElementsLocal, clearAllLocal } = await distImport('dist/tools/local-crud.js');
const { elements, generateId } = await distImport('dist/types.js');
const { sanitizeFilePath } = await distImport('dist/utils/file-path.js');
const { buildExcalidrawMd } = await distImport('dist/utils/lzstring-bridge.js');
const { resolveArrowBindings } = await distImport('dist/arrow-utils.js');

const CT = {
  surface: {
    light: { fill: '#FFFFFF', stroke: '#CCCCCC' },
    mid: { fill: '#F5F5F5', stroke: '#495057' },
    warm: { fill: '#F8F8F0', stroke: '#495057' },
  },
  node: {
    primary: { fill: '#FFFFFF', stroke: '#495057' },
    secondary: { fill: '#FFFFFF', stroke: '#ADB5BD' },
    accent: { fill: '#D6EAF8', stroke: '#1A5276' },
    muted: { fill: '#EBEBEB', stroke: '#6C757D' },
    highlight: { fill: '#FFF3CD', stroke: '#856404' },
    positive: { fill: '#D4EDDA', stroke: '#155724' },
    negative: { fill: '#F8D7DA', stroke: '#721C24' },
  },
  arrow: {
    primary: { strokeStyle: 'solid', strokeColor: '#495057' },
    muted: { strokeStyle: 'dashed', strokeColor: '#ADB5BD' },
    accent: { strokeStyle: 'dotted', strokeColor: '#1A5276' },
    negative: { strokeStyle: 'solid', strokeColor: '#721C24' },
  },
};

const FC = {
  start: { fill: '#D4EDDA', stroke: '#495057' },
  process: { fill: '#FFFFFF', stroke: '#495057' },
  decision: { fill: '#FFF3CD', stroke: '#495057' },
  end: { fill: '#D6EAF8', stroke: '#495057' },
  error: { fill: '#F8D7DA', stroke: '#495057' },
  flow: { strokeStyle: 'solid', strokeColor: '#495057' },
  reject: { strokeStyle: 'solid', strokeColor: '#721C24' },
  retry: { strokeStyle: 'dashed', strokeColor: '#ADB5BD' },
};

const SEQ = {
  client: { fill: '#F0F4FF', stroke: '#1e1e1e' },
  gateway: { fill: '#F4F4F4', stroke: '#1e1e1e' },
  service: { fill: '#FFFFFF', stroke: '#1e1e1e' },
  infra: { fill: '#FFF9F0', stroke: '#1e1e1e' },
  activation: { fill: '#E9ECEF', stroke: '#868E96' },
  sync: { strokeStyle: 'solid', strokeColor: '#495057' },
  ret: { strokeStyle: 'dashed', strokeColor: '#ADB5BD' },
};

const MM = {
  center: { fill: '#FFFFFF', stroke: '#495057' },
  b1: { fill: '#D6EAF8', stroke: '#1A5276' },
  b2: { fill: '#FFF3CD', stroke: '#856404' },
  b3: { fill: '#D4EDDA', stroke: '#155724' },
  b4: { fill: '#F8D7DA', stroke: '#721C24' },
};

function shape(data) {
  return buildServerElement(data, 2);
}

function title(id, text, x, y) {
  return shape({
    id,
    type: 'text',
    x,
    y,
    text,
    fontSize: 22,
    strokeColor: '#1e1e1e',
    fontFamily: 2,
  });
}

function rect(id, x, y, w, h, text, tok, opts = {}) {
  const el = {
    id,
    type: 'rectangle',
    x,
    y,
    width: w,
    height: h,
    backgroundColor: tok.fill,
    strokeColor: tok.stroke,
    strokeWidth: opts.strokeWidth ?? 2,
    roundness: opts.round ? { type: 3 } : { type: 1 },
    strokeStyle: opts.dashed ? 'dashed' : 'solid',
    fontSize: opts.fontSize ?? 16,
  };
  if (text) el.text = text;
  return shape(el);
}

function diamond(id, x, y, w, h, text, tok) {
  return shape({
    id,
    type: 'diamond',
    x,
    y,
    width: w,
    height: h,
    text,
    backgroundColor: tok.fill,
    strokeColor: tok.stroke,
    fontSize: 14,
  });
}

function ellipse(id, x, y, w, h, text, tok) {
  return shape({
    id,
    type: 'ellipse',
    x,
    y,
    width: w,
    height: h,
    text,
    backgroundColor: tok.fill,
    strokeColor: tok.stroke,
    fontSize: 14,
  });
}

function bindArrows(defs) {
  const arrows = defs.map((d) => {
    const id = d.id || generateId();
    const arrow = {
      id,
      type: 'arrow',
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      text: d.text,
      strokeColor: d.strokeColor ?? '#495057',
      strokeStyle: d.strokeStyle ?? 'solid',
      strokeWidth: d.strokeWidth ?? 2,
      roughness: 0,
      fontSize: 12,
      fontFamily: 2,
      endArrowhead: d.endArrowhead === undefined ? 'arrow' : d.endArrowhead,
      start: { id: d.startElementId },
      end: { id: d.endElementId },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };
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

const galleries = {
  '00-legend-tokens': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '令牌与线型图例 · clean-tech', 200, 20),
      rect('p', 40, 70, 140, 50, 'primary', CT.node.primary),
      rect('a', 200, 70, 140, 50, 'accent', CT.node.accent),
      rect('h', 360, 70, 140, 50, 'highlight', CT.node.highlight),
      rect('m', 520, 70, 140, 50, 'muted', CT.node.muted, { round: true }),
      rect('n', 680, 70, 140, 50, 'negative', CT.node.negative),
      rect('s1', 40, 160, 100, 40, '源', CT.node.primary),
      rect('e1', 280, 160, 100, 40, '同步', CT.node.primary),
      rect('s2', 40, 230, 100, 40, '源', CT.node.primary),
      rect('e2', 280, 230, 100, 40, '异步', CT.node.primary),
      rect('s3', 40, 300, 100, 40, '源', CT.node.primary),
      rect('e3', 280, 300, 100, 40, '数据', CT.node.accent),
    ]);
    bindArrows([
      { startElementId: 's1', endElementId: 'e1', text: 'solid', ...CT.arrow.primary },
      { startElementId: 's2', endElementId: 'e2', text: 'dashed', ...CT.arrow.muted },
      { startElementId: 's3', endElementId: 'e3', text: 'dotted', ...CT.arrow.accent },
    ]);
    return exportScene('00-legend-tokens.excalidraw.md', ['excalidraw', 'gallery', 'legend']);
  },

  '01-architecture-3tier': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '架构图 · 三层（architecture-diagram）', 180, 16),
      rect('z1', 40, 50, 640, 110, '', CT.surface.light),
      shape({ id: 'z1l', type: 'text', x: 56, y: 58, text: '用户接入层', fontSize: 14, strokeColor: '#495057' }),
      rect('client', 270, 80, 180, 56, '客户端 / 浏览器', CT.node.primary, { round: true }),

      rect('z2', 40, 180, 640, 130, '', CT.surface.mid),
      shape({ id: 'z2l', type: 'text', x: 56, y: 188, text: '应用服务层', fontSize: 14, strokeColor: '#495057' }),
      rect('gw', 120, 230, 180, 56, 'API 网关', CT.node.primary),
      rect('biz', 400, 230, 180, 56, '业务服务', CT.node.highlight),

      rect('z3', 40, 330, 640, 130, '', CT.surface.warm),
      shape({ id: 'z3l', type: 'text', x: 56, y: 338, text: '数据层', fontSize: 14, strokeColor: '#495057' }),
      rect('pg', 120, 380, 180, 56, 'PostgreSQL', CT.node.accent),
      rect('redis', 400, 380, 180, 56, 'Redis', CT.node.accent),
    ]);
    bindArrows([
      { startElementId: 'client', endElementId: 'gw', text: 'HTTPS', ...CT.arrow.primary },
      { startElementId: 'gw', endElementId: 'biz', text: '转发', ...CT.arrow.primary },
      { startElementId: 'gw', endElementId: 'pg', text: 'SQL', ...CT.arrow.accent },
      { startElementId: 'biz', endElementId: 'redis', text: '缓存', ...CT.arrow.muted },
    ]);
    return exportScene('01-architecture-3tier.excalidraw.md', ['excalidraw', 'gallery', 'architecture']);
  },

  '02-architecture-hub': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '架构图 · Hub-Spoke（architecture-diagram）', 160, 16),
      rect('hub', 250, 180, 180, 70, '消息总线', CT.node.highlight, { round: true }),
      rect('o', 260, 50, 160, 48, '订单服务', CT.node.primary),
      rect('i', 480, 190, 140, 48, '库存服务', CT.node.primary),
      rect('n', 260, 340, 160, 48, '通知服务', CT.node.primary),
      rect('w', 40, 190, 140, 48, '外部 Webhook', CT.node.muted, { round: true }),
    ]);
    bindArrows([
      { startElementId: 'o', endElementId: 'hub', text: '发布', ...CT.arrow.primary },
      { startElementId: 'hub', endElementId: 'i', text: '分发', ...CT.arrow.primary },
      { startElementId: 'hub', endElementId: 'n', text: '订阅', ...CT.arrow.muted },
      { startElementId: 'w', endElementId: 'hub', text: '回调', ...CT.arrow.muted },
    ]);
    return exportScene('02-architecture-hub.excalidraw.md', ['excalidraw', 'gallery', 'architecture', 'hub-spoke']);
  },

  '03-architecture-pipeline': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '架构图 · 水平管道（architecture-diagram）', 200, 16),
      rect('z1', 30, 60, 150, 160, '', CT.surface.light),
      shape({ id: 'z1l', type: 'text', x: 70, y: 72, text: '源码', fontSize: 13, strokeColor: '#495057' }),
      rect('git', 45, 110, 120, 56, 'Git 仓库', CT.node.primary, { round: true }),

      rect('z2', 200, 60, 150, 160, '', CT.surface.mid),
      shape({ id: 'z2l', type: 'text', x: 245, y: 72, text: '构建', fontSize: 13, strokeColor: '#495057' }),
      rect('ci', 215, 110, 120, 56, 'CI Runner', CT.node.primary),

      rect('z3', 370, 60, 150, 160, '', CT.surface.light),
      shape({ id: 'z3l', type: 'text', x: 415, y: 72, text: '制品', fontSize: 13, strokeColor: '#495057' }),
      rect('reg', 385, 110, 120, 56, '镜像仓库', CT.node.accent),

      rect('z4', 540, 60, 150, 160, '', CT.surface.mid),
      shape({ id: 'z4l', type: 'text', x: 585, y: 72, text: '部署', fontSize: 13, strokeColor: '#495057' }),
      rect('cd', 555, 110, 120, 56, 'CD 编排', CT.node.highlight),

      rect('z5', 710, 60, 140, 160, '', CT.surface.warm),
      shape({ id: 'z5l', type: 'text', x: 755, y: 72, text: '运行', fontSize: 13, strokeColor: '#495057' }),
      rect('k8s', 725, 110, 110, 56, 'K8s', CT.node.primary),
    ]);
    bindArrows([
      { startElementId: 'git', endElementId: 'ci', text: 'push', ...CT.arrow.primary },
      { startElementId: 'ci', endElementId: 'reg', text: 'build', ...CT.arrow.primary },
      { startElementId: 'reg', endElementId: 'cd', text: 'pull', ...CT.arrow.primary },
      { startElementId: 'cd', endElementId: 'k8s', text: 'apply', ...CT.arrow.primary },
    ]);
    return exportScene('03-architecture-pipeline.excalidraw.md', ['excalidraw', 'gallery', 'architecture', 'pipeline']);
  },

  '04-flowchart-approve': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '流程图 · 垂直审批（flowchart）', 160, 16),
      rect('s', 200, 50, 180, 48, '开始 · 提交', FC.start, { round: true }),
      rect('p1', 190, 130, 200, 48, '填写请假单', FC.process),
      diamond('d', 170, 210, 240, 100, '主管批准？', FC.decision),
      rect('p2', 190, 350, 200, 48, '写入假勤系统', FC.process),
      rect('e', 200, 440, 180, 48, '结束 · 已批准', FC.end, { round: true }),
      rect('err', 450, 236, 140, 48, '驳回通知', FC.error),
    ]);
    bindArrows([
      { startElementId: 's', endElementId: 'p1', ...FC.flow },
      { startElementId: 'p1', endElementId: 'd', ...FC.flow },
      { startElementId: 'd', endElementId: 'p2', text: '是', ...FC.flow },
      { startElementId: 'p2', endElementId: 'e', ...FC.flow },
      { startElementId: 'd', endElementId: 'err', text: '否', ...FC.reject },
      { startElementId: 'err', endElementId: 'p1', text: '重填', ...FC.retry },
    ]);
    return exportScene('04-flowchart-approve.excalidraw.md', ['excalidraw', 'gallery', 'flowchart']);
  },

  '05-flowchart-horizontal': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '流程图 · 水平发布（flowchart）', 240, 16),
      rect('s', 30, 100, 110, 48, '开始', FC.start, { round: true }),
      rect('p1', 180, 100, 130, 48, '跑测试', FC.process),
      diamond('d', 350, 70, 200, 100, '全部通过？', FC.decision),
      rect('p2', 590, 100, 130, 48, '部署生产', FC.process),
      rect('e', 760, 100, 120, 48, '结束', FC.end, { round: true }),
      rect('err', 400, 220, 140, 48, '回滚 / 修复', FC.error),
    ]);
    bindArrows([
      { startElementId: 's', endElementId: 'p1', ...FC.flow },
      { startElementId: 'p1', endElementId: 'd', ...FC.flow },
      { startElementId: 'd', endElementId: 'p2', text: '是', ...FC.flow },
      { startElementId: 'p2', endElementId: 'e', ...FC.flow },
      { startElementId: 'd', endElementId: 'err', text: '否', ...FC.reject },
      { startElementId: 'err', endElementId: 'p1', text: '重试', ...FC.retry },
    ]);
    return exportScene('05-flowchart-horizontal.excalidraw.md', ['excalidraw', 'gallery', 'flowchart']);
  },

  '06-sequence-order': () => {
    clearAllLocal();
    const xs = [60, 240, 420, 600];
    const labels = ['App', 'OrderSvc', 'Inventory', 'Payment'];
    const toks = [SEQ.client, SEQ.service, SEQ.service, SEQ.infra];
    const shapes = [title('t', '时序图 · 下单支付（sequence-diagram）', 200, 10)];
    for (let i = 0; i < 4; i++) {
      shapes.push(rect(`p${i}`, xs[i], 50, 130, 44, labels[i], toks[i]));
      shapes.push(
        shape({
          id: `ll${i}`,
          type: 'line',
          x: xs[i] + 65,
          y: 94,
          width: 0,
          height: 320,
          strokeColor: '#CED4DA',
          strokeStyle: 'dashed',
          strokeWidth: 2,
          roughness: 0,
          points: [
            [0, 0],
            [0, 320],
          ],
        }),
      );
      shapes.push(rect(`act${i}`, xs[i] + 58, 120, 14, 260, '', SEQ.activation, { fontSize: 10 }));
    }
    batchCreateElementsLocal(shapes);
    bindArrows([
      { startElementId: 'act0', endElementId: 'act1', text: 'createOrder()', ...SEQ.sync },
      { startElementId: 'act1', endElementId: 'act2', text: 'reserve()', ...SEQ.sync },
      { startElementId: 'act2', endElementId: 'act1', text: 'reserved', ...SEQ.ret },
      { startElementId: 'act1', endElementId: 'act3', text: 'charge()', ...SEQ.sync },
      { startElementId: 'act3', endElementId: 'act1', text: 'paid', ...SEQ.ret },
      { startElementId: 'act1', endElementId: 'act0', text: 'orderConfirmed', ...SEQ.ret },
    ]);
    return exportScene('06-sequence-order.excalidraw.md', ['excalidraw', 'gallery', 'sequence']);
  },

  '07-mind-map': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '思维导图 · 产品主题（mind-map）', 220, 16),
      rect('c', 310, 190, 180, 70, 'excalidraw-ai', MM.center, { round: true }),
      rect('b1', 40, 70, 140, 44, '模板定式', MM.b1, { round: true }),
      rect('b2', 620, 70, 140, 44, '风格令牌', MM.b2, { round: true }),
      rect('b3', 40, 340, 140, 44, 'MCP 工具', MM.b3, { round: true }),
      rect('b4', 620, 340, 140, 44, 'Obsidian 导出', MM.b4, { round: true }),
      rect('s1', 20, 20, 110, 36, '架构 / 流程', MM.b1, { round: true, fontSize: 12 }),
    ]);
    bindArrows([
      { startElementId: 'c', endElementId: 'b1', ...CT.arrow.primary },
      { startElementId: 'c', endElementId: 'b2', ...CT.arrow.primary },
      { startElementId: 'c', endElementId: 'b3', ...CT.arrow.primary },
      { startElementId: 'c', endElementId: 'b4', ...CT.arrow.primary },
      { startElementId: 'b1', endElementId: 's1', ...CT.arrow.muted },
    ]);
    return exportScene('07-mind-map.excalidraw.md', ['excalidraw', 'gallery', 'mind-map']);
  },

  '08-er-shop': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', 'ER 图 · 订单域（er-diagram）', 240, 16),
      rect('u', 40, 60, 180, 160, 'User\n────────\n*id (PK)\nname\nemail', CT.node.primary, { fontSize: 14 }),
      rect('o', 300, 60, 180, 180, 'Order\n────────\n*id (PK)\nuser_id (FK)\nstatus\ntotal', CT.node.primary, { fontSize: 14 }),
      rect('oi', 560, 60, 180, 160, 'OrderItem\n────────\n*id (PK)\norder_id (FK)\nsku / qty', CT.node.highlight, { fontSize: 14 }),
    ]);
    bindArrows([
      { startElementId: 'u', endElementId: 'o', text: '1 : N', ...CT.arrow.primary },
      { startElementId: 'o', endElementId: 'oi', text: '1 : N', ...CT.arrow.primary },
    ]);
    return exportScene('08-er-shop.excalidraw.md', ['excalidraw', 'gallery', 'er']);
  },

  '09-org-eng': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '组织架构 · 工程团队（org-chart）', 200, 16),
      rect('cto', 260, 50, 180, 52, 'CTO', CT.node.primary, { strokeWidth: 3, fontSize: 18 }),
      rect('be', 80, 160, 160, 48, '后端总监', CT.node.primary, { strokeWidth: 2.5 }),
      rect('fe', 460, 160, 160, 48, '前端总监', CT.node.primary, { strokeWidth: 2.5 }),
      rect('g1', 40, 280, 120, 42, '平台组', CT.node.primary, { strokeWidth: 1.5, fontSize: 14 }),
      rect('g2', 180, 280, 120, 42, '业务组', CT.node.primary, { strokeWidth: 1.5, fontSize: 14 }),
      rect('g3', 420, 280, 120, 42, '体验组', CT.node.primary, { strokeWidth: 1.5, fontSize: 14 }),
      rect('g4', 560, 280, 120, 42, '空缺', CT.node.muted, { strokeWidth: 1.5, fontSize: 14, dashed: true }),
    ]);
    bindArrows([
      { startElementId: 'cto', endElementId: 'be', endArrowhead: null, ...CT.arrow.muted },
      { startElementId: 'cto', endElementId: 'fe', endArrowhead: null, ...CT.arrow.muted },
      { startElementId: 'be', endElementId: 'g1', endArrowhead: null, ...CT.arrow.muted },
      { startElementId: 'be', endElementId: 'g2', endArrowhead: null, ...CT.arrow.muted },
      { startElementId: 'fe', endElementId: 'g3', endArrowhead: null, ...CT.arrow.muted },
      { startElementId: 'fe', endElementId: 'g4', endArrowhead: null, ...CT.arrow.muted },
    ]);
    return exportScene('09-org-eng.excalidraw.md', ['excalidraw', 'gallery', 'org-chart']);
  },

  '10-data-flow-ingest': () => {
    clearAllLocal();
    batchCreateElementsLocal([
      title('t', '数据流 · 入库流水线（data-flow-diagram）', 200, 16),
      rect('src', 40, 110, 120, 56, '外部源', CT.node.muted),
      ellipse('p1', 220, 100, 150, 76, '校验清洗', CT.node.primary),
      ellipse('p2', 430, 100, 150, 76, '转换装载', CT.node.primary),
      rect('store', 650, 110, 150, 56, '仓存储', CT.node.accent),
    ]);
    bindArrows([
      { startElementId: 'src', endElementId: 'p1', text: '原始事件', ...CT.arrow.primary },
      { startElementId: 'p1', endElementId: 'p2', text: '净数据', ...CT.arrow.primary },
      { startElementId: 'p2', endElementId: 'store', text: '写入', ...CT.arrow.accent },
    ]);
    return exportScene('10-data-flow-ingest.excalidraw.md', ['excalidraw', 'gallery', 'data-flow']);
  },
};

if (!fs.existsSync(path.join(repoRoot, 'dist/utils/element-conversion.js'))) {
  console.error('dist missing — run: cd vendors/mcp_excalidraw && npm run build');
  process.exit(1);
}

fs.mkdirSync(OUT_ABS, { recursive: true });

const names = Object.keys(galleries);
let failed = 0;
const results = [];
for (const name of names) {
  try {
    const r = galleries[name]();
    results.push({ name, ...r });
    console.log(`OK ${name} → ${path.basename(r.safePath)} (${r.count} els)`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${name}:`, err.message || err);
  }
}

const indexMd = [
  '# 新版模板效果图集',
  '',
  `生成时间：${new Date().toISOString()}`,
  '',
  '在 Obsidian 中打开下列文件，用 Excalidraw 视图查看。',
  '',
  '| 文件 | 模板 | 说明 |',
  '|------|------|------|',
  '| `00-legend-tokens` | guide / catalog | 令牌与线型 |',
  '| `01-architecture-3tier` | architecture-diagram | 垂直三层 |',
  '| `02-architecture-hub` | architecture-diagram | Hub-Spoke |',
  '| `03-architecture-pipeline` | architecture-diagram | 水平管道 |',
  '| `04-flowchart-approve` | flowchart | 垂直审批 |',
  '| `05-flowchart-horizontal` | flowchart | 水平发布 |',
  '| `06-sequence-order` | sequence-diagram | 下单支付 |',
  '| `07-mind-map` | mind-map | 产品主题 |',
  '| `08-er-shop` | er-diagram | 订单域 |',
  '| `09-org-eng` | org-chart | 工程组织 |',
  '| `10-data-flow-ingest` | data-flow-diagram | 入库 DFD |',
  '',
  'MCP 选型：`read_diagram_guide(template="template-catalog")`',
  '',
].join('\n');
fs.writeFileSync(path.join(OUT_ABS, 'README.md'), indexMd, 'utf-8');

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log(`\nAll ${names.length} galleries → ${OUT_ABS}`);
