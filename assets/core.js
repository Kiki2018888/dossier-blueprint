// 密档蓝图 · 核心：色板、字体、缓动、随机、文字排版、纹理、问题探针。
// 所有审美决定都在这里写死。剧本（story.json）只能引用，不能改。
const DB = {};

// ───── 色板 ─────────────────────────────────────────────
// 档案面：深色桌面 + 牛皮纸 + 米白纸 + 墨黑；蓝图面：普鲁士蓝 + 粉笔白。
// 两面共用唯一强调色：红（档案面印泥红 / 蓝图面红笔）。
DB.C = {
  desk: '#24221d', deskLight: '#3b362c',
  kraft: '#c39a5d', kraftDark: '#9b7442', kraftLight: '#d4b27b', kraftEdge: '#86632f',
  paper: '#ece3cc', paperWarm: '#e8dcbf', telegram: '#e4dfc0', card: '#f0e9d8',
  ink: '#221f1b', inkSoft: '#5e574b', inkFaint: '#8d846f', rule: '#b9ad92',
  red: '#b3302a', redDeep: '#8f211c',
  redact: '#151311',
  bp: '#173c6a', bpDeep: '#0f2a4d', bpLine: '#e8eff8', bpDim: 'rgba(232,239,248,.55)',
  bpFaint: 'rgba(232,239,248,.13)', bpGhost: 'rgba(232,239,248,.06)', bpRed: '#ff6a55',
  scan: '#d6efff',
};

// ───── 字体 ─────────────────────────────────────────────
// 按系统依次回退。Codex 不要自己写 font 字符串，只用 DB.font(种类, 字号, 字重)。
DB.FAMILY = {
  type: '"Courier Prime","Courier New",Courier,"Liberation Mono","FangSong","STFangsong","仿宋","Noto Serif CJK SC","Source Han Serif SC","Songti SC","SimSun",serif',
  serif: '"Noto Serif CJK SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif',
  hand: '"KaiTi","STKaiti","Kaiti SC","楷体","AR PL UKai CN","Noto Serif CJK SC",serif',
  head: '"Bahnschrift","DIN Condensed","DIN Alternate","Arial Narrow","Liberation Sans Narrow","Noto Sans CJK SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",sans-serif',
  // 蓝图：西文等宽 + 中文长仿宋（工程制图国标字体）
  tech: '"JetBrains Mono","SF Mono",Consolas,Menlo,"DejaVu Sans Mono","FangSong","STFangsong","仿宋","Noto Serif CJK SC","Source Han Serif SC","Songti SC",monospace',
};
DB.font = (kind, size, weight = 400) => weight + ' ' + Math.round(size * 10) / 10 + 'px ' + DB.FAMILY[kind];

// ───── 数学与缓动 ───────────────────────────────────────
DB.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
DB.lerp = (a, b, t) => a + (b - a) * t;
DB.seg = (t, a, b) => DB.clamp((t - a) / (b - a));
DB.E = {
  lin: t => t,
  out: t => 1 - (1 - t) ** 3,
  in: t => t * t * t,
  inOut: t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  // 盖章：快速砸下，略压扁再回弹
  slam: t => (t < .55 ? 1.9 - .95 * DB.E.in(t / .55) : .95 + .05 * DB.E.out((t - .55) / .45)),
};
DB.hash = (a, b = 0) => {
  let h = (Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
DB.rng = seed => {
  let s = (seed | 0) * 7919 + 13;
  return () => DB.hash(s++, seed);
};
DB.strSeed = str => [...String(str)].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) | 0, 7);

// ───── 问题探针：引擎发现的问题交给 check.mjs ─────────────
DB.issues = [];
DB.issue = (kind, label, detail) => {
  if (!DB.issues.some(i => i.kind === kind && i.label === label)) DB.issues.push({ kind, label, detail });
};

// ───── 文字：标记、计时、排版 ──────────────────────────
// 标记：[[文字]] 涂黑；**文字** 红笔强调。
DB.Text = {};
DB.Text.parse = input => {
  let str = input;
  const runs = [];
  const re = /\[\[(.+?)\]\]|\*\*(.+?)\*\*/g;
  let last = 0;
  let m;
  str = String(str).replace(/\n/g, ' ');
  while ((m = re.exec(str))) {
    if (m.index > last) runs.push({ text: str.slice(last, m.index) });
    runs.push(m[1] !== undefined ? { text: m[1], redact: true } : { text: m[2], red: true });
    last = re.lastIndex;
  }
  if (last < str.length) runs.push({ text: str.slice(last) });
  return runs;
};
DB.Text.plain = str => DB.Text.parse(str).map(r => r.text).join('');
DB.Text.isWide = c => /[⺀-鿿豈-﫿＀-￯　-〿]/.test(c);
// 打字时长：中文 11 字/秒，西文数字 26 字/秒，标点稍停。纯函数，node 端也用。
DB.Text.typeTime = (str, speed = 1) => {
  let t = 0;
  for (const c of DB.Text.plain(str)) {
    if (/[，。；：！？、,.;:!?]/.test(c)) t += .14;
    else if (c === ' ') t += .03;
    else t += DB.Text.isWide(c) ? 1 / 11 : 1 / 26;
  }
  return t / speed;
};
DB.Text.readTime = str => {
  let n = 0;
  for (const c of DB.Text.plain(str)) n += DB.Text.isWide(c) ? 1 : .4;
  return n / 4.6 + .8;
};

const HANG = '，。、；：！？）」』”’》…,.;:!?)';
const measureCache = new Map();
DB.Text.adv = (ctx, font, c) => {
  const key = font + '\u0001' + c;
  let w = measureCache.get(key);
  if (w === undefined) {
    ctx.font = font;
    w = ctx.measureText(c).width;
    measureCache.set(key, w);
  }
  return w;
};

// 排版：返回 { lines:[{glyphs:[{c,x,w,red,redact,i,at}], width}], size, lineH, ok }
// opts: kind, size, min, weight, maxW, maxLines, lineH(倍数), track(字距, em), type(是否计算打字时刻)
const layoutCache = new Map();
DB.Text.layout = (ctx, str, opts) => {
  const key = JSON.stringify([str, opts]);
  if (layoutCache.has(key)) return layoutCache.get(key);
  const { kind = 'type', weight = 400, maxW = 1e9, maxLines = 99, lineH = 1.5, track = 0 } = opts;
  const min = opts.min ?? opts.size * .72;
  let result;
  for (let size = opts.size; ; size = Math.max(min, size * .94)) {
    result = DB.Text._wrap(ctx, str, DB.font(kind, size, weight), size, maxW, track);
    result.size = size;
    result.lineH = size * lineH;
    result.ok = result.lines.length <= maxLines;
    if (result.ok || size <= min) break;
  }
  if (!result.ok) {
    result.lines = result.lines.slice(0, maxLines);
    const lastLine = result.lines[maxLines - 1];
    if (lastLine?.glyphs.length) lastLine.glyphs[lastLine.glyphs.length - 1].c = '…';
    DB.issue('文字放不下', DB.Text.plain(str).slice(0, 14) + '…', '已缩到最小字号仍超出 ' + maxLines + ' 行。请删减这段文字');
  }
  if (result.size < opts.size * .86 && result.ok) {
    DB.issue('文字偏多', DB.Text.plain(str).slice(0, 14) + '…', '字号被压缩到 ' + Math.round(result.size / opts.size * 100) + '%。建议删减');
  }
  // 打字时刻（相对开始，秒）
  let t = 0;
  let i = 0;
  for (const line of result.lines) {
    for (const g of line.glyphs) {
      g.i = i++;
      g.at = t;
      t += (/[，。；：！？、,.;:!?]/.test(g.c) ? .14 : g.c === ' ' ? .03 : DB.Text.isWide(g.c) ? 1 / 11 : 1 / 26) / (opts.speed || 1);
    }
    t += .08 / (opts.speed || 1);
  }
  result.typeEnd = t;
  result.count = i;
  layoutCache.set(key, result);
  return result;
};
DB.Text._wrap = (ctx, str, font, size, maxW, track) => {
  const glyphs = [];
  for (const run of DB.Text.parse(str)) {
    for (const c of run.text) glyphs.push({ c, red: !!run.red, redact: !!run.redact, w: DB.Text.adv(ctx, font, c) + track * size });
  }
  // 分词：西文单词与数字串作为整体
  const tokens = [];
  for (const g of glyphs) {
    const prev = tokens[tokens.length - 1];
    const latin = /[A-Za-z0-9'’\-.#:/%]/.test(g.c) && !DB.Text.isWide(g.c);
    if (latin && prev && prev.latin) prev.items.push(g);
    else tokens.push({ latin, items: [g] });
  }
  const lines = [{ glyphs: [], width: 0 }];
  for (const token of tokens) {
    const w = token.items.reduce((s, g) => s + g.w, 0);
    let line = lines[lines.length - 1];
    const hang = token.items.length === 1 && HANG.includes(token.items[0].c);
    if (line.width + w > maxW && line.glyphs.length && !hang) {
      if (token.items.length === 1 && token.items[0].c === ' ') continue;
      line = { glyphs: [], width: 0 };
      lines.push(line);
    }
    for (const g of token.items) {
      if (!line.glyphs.length && g.c === ' ') continue;
      line.glyphs.push({ ...g, x: line.width });
      line.width += g.w;
    }
  }
  return { lines: lines.filter((l, i) => l.glyphs.length || i === 0), font };
};

// 画排好的文字。opts: x, y(首行基线), color, redColor, typeFrom(开始打字的时刻), t(当前时刻),
// typed(是否逐字打出), jitter(打字机抖动), redactAt(涂黑开始时刻), underlineAt, align('left'|'center'|'right'), alpha
DB.Text.draw = (ctx, L, o) => {
  const t = o.t ?? 1e9;
  const typeFrom = o.typeFrom ?? -1e9;
  const elapsed = t - typeFrom;
  const font = DB.font(o.kind || 'type', L.size, o.weight || 400);
  ctx.save();
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  let lastGlyph = null;
  L.lines.forEach((line, li) => {
    const y = o.y + li * L.lineH;
    const dx = o.align === 'center' ? -line.width / 2 : o.align === 'right' ? -line.width : 0;
    for (const g of line.glyphs) {
      if (o.typed && g.at > elapsed) continue;
      const x = o.x + dx + g.x;
      const r1 = DB.hash(g.i + 3, 17);
      const r2 = DB.hash(g.i + 5, 29);
      ctx.globalAlpha = (o.alpha ?? 1) * (o.jitter ? .8 + .2 * r1 : 1);
      ctx.fillStyle = g.red ? (o.redColor || DB.C.red) : (o.color || DB.C.ink);
      ctx.fillText(g.c, x, y + (o.jitter ? (r2 - .5) * L.size * .05 : 0));
      lastGlyph = { x: x + g.w, y };
    }
  });
  ctx.globalAlpha = o.alpha ?? 1;
  // 打字光标
  if (o.typed && elapsed >= 0 && elapsed < L.typeEnd + .5 && lastGlyph && Math.floor(t * 3.2) % 2 === 0) {
    ctx.fillStyle = o.color || DB.C.ink;
    ctx.fillRect(lastGlyph.x + 2, lastGlyph.y - L.size * .78, L.size * .5, L.size * .9);
  }
  // 涂黑与红笔下划线：按行合并成段
  const spans = DB.Text.spans(L, o);
  if (o.redactAt !== undefined) {
    spans.filter(s => s.redact).forEach((s, k) => {
      const p = DB.E.out(DB.seg(t, o.redactAt + k * .16, o.redactAt + k * .16 + .28));
      if (p <= 0) return;
      ctx.fillStyle = o.redactColor || DB.C.redact;
      const h = L.size * 1.02;
      const y0 = s.y - L.size * .84;
      ctx.beginPath();
      const w = (s.x2 - s.x1 + L.size * .2) * p;
      const x0 = s.x1 - L.size * .1;
      ctx.moveTo(x0, y0 + 1.5);
      ctx.lineTo(x0 + w, y0);
      ctx.lineTo(x0 + w + .5, y0 + h);
      ctx.lineTo(x0 - .5, y0 + h - 1);
      ctx.fill();
    });
  }
  if (o.underlineAt !== undefined) {
    spans.filter(s => s.red).forEach((s, k) => {
      const p = DB.E.inOut(DB.seg(t, o.underlineAt + k * .2, o.underlineAt + k * .2 + .45));
      if (p <= 0) return;
      DB.penLine(ctx, s.x1 - 3, s.y + L.size * .2, s.x2 + 3, s.y + L.size * .16, p, o.redColor || DB.C.red, Math.max(2.2, L.size * .08), g => g, k + 11);
    });
  }
  ctx.restore();
  return lastGlyph;
};
DB.Text.spans = (L, o) => {
  const out = [];
  L.lines.forEach((line, li) => {
    const y = o.y + li * L.lineH;
    const dx = o.align === 'center' ? -line.width / 2 : o.align === 'right' ? -line.width : 0;
    let cur = null;
    for (const g of line.glyphs) {
      const flag = g.redact ? 'redact' : g.red ? 'red' : '';
      if (cur && cur.flag === flag) cur.x2 = o.x + dx + g.x + g.w;
      else {
        cur = { flag, redact: g.redact, red: g.red, x1: o.x + dx + g.x, x2: o.x + dx + g.x + g.w, y };
        out.push(cur);
      }
    }
  });
  return out.filter(s => s.flag);
};
DB.Text.height = L => (L.lines.length - 1) * L.lineH + L.size;

// 红笔手写：楷体逐字从左向右显现
DB.hand = (ctx, L, o) => {
  const t = o.t ?? 1e9;
  const per = o.per ?? .085;
  ctx.save();
  ctx.font = DB.font('hand', L.size, o.weight || 400);
  ctx.fillStyle = o.color || DB.C.red;
  ctx.textBaseline = 'alphabetic';
  L.lines.forEach((line, li) => {
    const y = o.y + li * L.lineH;
    const dx = o.align === 'center' ? -line.width / 2 : o.align === 'right' ? -line.width : 0;
    for (const g of line.glyphs) {
      const p = DB.seg(t, o.from + g.i * per, o.from + g.i * per + per * 1.6);
      if (p <= 0) continue;
      const x = o.x + dx + g.x;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 2, y - L.size * 1.1, (g.w + 4) * p, L.size * 1.5);
      ctx.clip();
      ctx.globalAlpha = (o.alpha ?? 1) * .92;
      ctx.fillText(g.c, x, y + (DB.hash(g.i, 41) - .5) * L.size * .08);
      ctx.restore();
    }
  });
  ctx.restore();
};
DB.handTime = (L, per = .085) => L.count * per + .2;

// 红笔线：略带抖动的手绘线，p 为画出进度
DB.penLine = (ctx, x1, y1, x2, y2, p, color, width, _, seed = 1) => {
  if (p <= 0) return;
  const n = 16;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= n * p; i++) {
    const k = i / n;
    const wob = Math.sin(k * 7 + seed) * width * .25 + (DB.hash(i, seed) - .5) * width * .3;
    const x = DB.lerp(x1, x2, k);
    const y = DB.lerp(y1, y2, k) + wob;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
};

// 红笔圈：手绘椭圆，首尾略交叠
DB.penCircle = (ctx, cx, cy, rx, ry, p, color, width, seed = 3) => {
  if (p <= 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const n = 48;
  const a0 = -2.2 + DB.hash(seed, 2) * .6;
  for (let i = 0; i <= n * p; i++) {
    const k = i / n;
    const a = a0 + k * Math.PI * 2.18;
    const r = 1 + .05 * Math.sin(k * 5 + seed) + k * .06;
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
};

// ───── 纹理（离屏缓存）───────────────────────────────────
DB.cache = new Map();
DB.canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
DB.cached = (key, make) => {
  if (!DB.cache.has(key)) DB.cache.set(key, make());
  return DB.cache.get(key);
};
// 纸纤维噪点贴图（multiply 叠加）
DB.paperTile = () => DB.cached('paperTile', () => {
  const s = 384;
  const c = DB.canvas(s, s);
  const g = c.getContext('2d');
  const img = g.createImageData(s, s);
  const r = DB.rng(5);
  for (let i = 0; i < s * s; i++) {
    const v = 236 + r() * 19 - (r() < .012 ? 40 * r() : 0);
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v - 2;
    img.data[i * 4 + 2] = v - 6;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(120,100,70,.10)';
  g.lineWidth = .7;
  for (let i = 0; i < 160; i++) {
    const x = r() * s;
    const y = r() * s;
    const a = r() * Math.PI;
    const l = 4 + r() * 14;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * .5 + r() * 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return c;
});
// 全屏颗粒（逐帧偏移）
DB.grainTile = () => DB.cached('grain', () => {
  const s = 256;
  const c = DB.canvas(s, s);
  const g = c.getContext('2d');
  const img = g.createImageData(s, s);
  const r = DB.rng(9);
  for (let i = 0; i < s * s; i++) {
    const v = r() * 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
});
DB.grain = (ctx, W, H, frame, alpha = .05) => {
  const tile = DB.grainTile();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  const ox = Math.floor(DB.hash(frame, 1) * 256);
  const oy = Math.floor(DB.hash(frame, 2) * 256);
  ctx.translate(-ox, -oy);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W + 256, H + 256);
  ctx.restore();
};

// 在一张纸的局部坐标系里画：左上角 (0,0)，中心旋转
DB.local = (ctx, x, y, w, h, rot, fn) => {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rot * Math.PI / 180);
  ctx.translate(-w / 2, -h / 2);
  fn();
  ctx.restore();
};
