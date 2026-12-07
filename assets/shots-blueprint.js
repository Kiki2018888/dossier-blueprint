// 密档蓝图 · 蓝图面镜头：cipher 密码盘 / diagram 关系图 / map 路线图 / device 装置剖面
// 内容区 F.bp：横屏在标题下方、标题栏左上；竖屏在标题下方。

const bpFoot = (ctx, t, s, F, B, S) => {
  DB.bpHeading(ctx, F, S.fig, s.title, t);
};
const noteTime = s => (s.note ? s.note.length * .085 + .4 : 0);
// 红笔批注写在图名右侧（地图、密码盘用）
const headNote = (ctx, t, s, F, B) => {
  if (!s.note) return;
  const u = F.u;
  ctx.save();
  ctx.font = DB.font('tech', u * 4.6, 700);
  const hw = ctx.measureText(s.title).width;
  ctx.restore();
  const x = F.safe.x + Math.max(hw, u * 20) + u * 8;
  const right = F.P ? F.safe.x + F.safe.w : F.W - u * 50;
  const L = DB.Text.layout(ctx, s.note, { kind: 'hand', size: u * 4.4, maxW: right - x, maxLines: 2, lineH: 1.1, min: u * 3 });
  DB.bpNote(ctx, F, L, x, F.safe.y + u * 5.6, t, B.note);
};

// ───── 密码盘：凯撒移位 ─────────────────────────────────────
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const shiftChar = (c, k) => (ALPHA.includes(c) ? ALPHA[(ALPHA.indexOf(c) + k + 26 * 4) % 26] : c);
const cipherRows = (text, perRow) => {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  const rows = [[]];
  for (const w of words) {
    let row = rows[rows.length - 1];
    if (row.length && row.length + 1 + w.length > perRow) rows.push(row = []);
    if (row.length) row.push(' ');
    row.push(...w);
  }
  return rows;
};
DB.Shots.cipher = {
  world: 'blueprint',
  plan: s => {
    const B = { wheel: .5, letters: 1.3, turn: 1.9 };
    const n = s.text.replace(/\s/g, '').length;
    B.pairs = [];
    let at = 3.0;
    for (let i = 0; i < n; i++) {
      B.pairs.push(at);
      at += i < 3 ? .4 : .2;
    }
    B.note = at + .2;
    return DB.finish(B, s, B.note + noteTime(s));
  },
  draw: (ctx, t, s, F, B, S) => {
    bpFoot(ctx, t, s, F, B, S);
    const u = F.u;
    const R = F.P ? F.bp.w * .32 : F.bp.h * .45;
    const cx = F.P ? F.bp.x + F.bp.w / 2 : F.bp.x + R + u * 5;
    const cy = F.P ? F.bp.y + R + u * 3 : F.bp.y + F.bp.h / 2;
    const step = Math.PI * 2 / 26;
    const ang = i => -Math.PI / 2 + i * step;
    const decode = s.mode === 'decode';
    const k = decode ? -s.shift : s.shift;
    const turn = DB.E.inOut(DB.seg(t, B.turn, B.turn + 1));
    const rot = -s.shift * step * turn;
    const wp = DB.seg(t, B.wheel, B.wheel + 1.1);
    ctx.save();
    // 中心线
    DB.ink(ctx, 'center');
    DB.poly(ctx, [{ x: cx - R - u * 4, y: cy }, { x: cx + R + u * 4, y: cy }], DB.E.inOut(wp));
    DB.poly(ctx, [{ x: cx, y: cy - R - u * 4 }, { x: cx, y: cy + R + u * 4 }], DB.E.inOut(wp));
    DB.ink(ctx, 'main');
    for (const [r, kind, d] of [[R, 'main', 0], [R * .84, 'thin', .1], [R * .68, 'main', .2], [R * .52, 'thin', .3], [R * .14, 'main', .35], [R * .07, 'thin', .4]]) {
      DB.ink(ctx, kind);
      DB.arcP(ctx, cx, cy, r, -Math.PI / 2, Math.PI * 1.5, DB.E.inOut(DB.seg(wp, d, d + .65)));
    }
    // 刻度与字母
    const lp = DB.seg(t, B.letters, B.letters + .6);
    ctx.globalAlpha = lp;
    DB.ink(ctx, 'thin');
    for (let i = 0; i < 26; i++) {
      const a = ang(i) - step / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * .84, cy + Math.sin(a) * R * .84);
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      const b = a + rot;
      ctx.moveTo(cx + Math.cos(b) * R * .52, cy + Math.sin(b) * R * .52);
      ctx.lineTo(cx + Math.cos(b) * R * .68, cy + Math.sin(b) * R * .68);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 当前正在处理的字母
    const letters = s.text.toUpperCase().replace(/\s/g, '');
    let cur = -1;
    B.pairs.forEach((a, i) => { if (t >= a) cur = i; });
    const active = cur >= 0 && t < B.pairs[cur] + .5 ? cur : -1;
    const plainOf = c => (decode ? shiftChar(c, k) : c);
    const hot = active >= 0 ? ALPHA.indexOf(plainOf(letters[active])) : -1;
    for (let i = 0; i < 26; i++) {
      const a = ang(i);
      ctx.font = DB.font('tech', R * .085, 700);
      ctx.fillStyle = i === hot ? DB.C.bpRed : DB.C.bpLine;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * R * .92, cy + Math.sin(a) * R * .92);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(ALPHA[i], 0, 0);
      ctx.restore();
      const b = a + rot;
      ctx.font = DB.font('tech', R * .07, 400);
      ctx.fillStyle = i === (hot + s.shift) % 26 && hot >= 0 ? DB.C.bpRed : DB.C.bpDim;
      ctx.save();
      ctx.translate(cx + Math.cos(b) * R * .6, cy + Math.sin(b) * R * .6);
      ctx.rotate(b + Math.PI / 2);
      ctx.fillText(ALPHA[i], 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // 转角尺寸
    if (t > B.turn) {
      DB.ink(ctx, 'thin');
      const r = R * .3;
      DB.arcP(ctx, cx, cy, r, -Math.PI / 2, -Math.PI / 2 + rot, 1);
      ctx.globalAlpha = DB.seg(t, B.turn + .6, B.turn + 1);
      ctx.font = DB.font('tech', u * 2, 700);
      ctx.fillStyle = DB.C.bpLine;
      const deg = (s.shift * 360 / 26).toFixed(1);
      ctx.fillText((decode ? '−' : '+') + s.shift + '  ' + deg + '°', cx, cy + R * .3);
      ctx.globalAlpha = 1;
    }
    // 红色指针
    if (hot >= 0) {
      const a = ang(hot);
      DB.ink(ctx, 'main', DB.C.bpRed);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * .14, cy + Math.sin(a) * R * .14);
      ctx.lineTo(cx + Math.cos(a) * (R + u * 3), cy + Math.sin(a) * (R + u * 3));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (R + u * 3), cy + Math.sin(a) * (R + u * 3), u * .7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // 对照表
    const perRow = F.P ? 9 : 11;
    const rows = cipherRows(s.text, perRow);
    const gutter = u * 11;
    const tx0 = F.P ? F.bp.x : cx + R + u * 9;
    const tx = tx0 + gutter;
    const tw = F.P ? F.bp.w - gutter : F.bp.x + F.bp.w - tx;
    const cell = Math.min(F.P ? u * 6 : u * 6.4, tw / perRow * .88);
    const gap = cell * .14;
    const pairH = cell * 2 + u * 9;
    const ty = F.P ? cy + R + u * 8 : cy - (rows.length * pairH - u * 4) / 2;
    const labels = decode ? [['密文', 'CIPHER'], ['明文', 'PLAIN']] : [['明文', 'PLAIN'], ['密文', 'CIPHER']];
    const tp = DB.seg(t, B.pairs[0] - .6, B.pairs[0]);
    let n = 0;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    rows.forEach((row, ri) => {
      const y1 = ty + ri * pairH;
      const y2 = y1 + cell + u * 4.5;
      ctx.globalAlpha = tp;
      ctx.textAlign = 'left';
      [[y1, labels[0]], [y2, labels[1]]].forEach(([yy, [zh, en]]) => {
        ctx.font = DB.font('tech', u * 2.3, 700);
        ctx.fillStyle = DB.C.bpLine;
        ctx.fillText(zh, tx0, yy + cell * .38);
        ctx.font = DB.font('tech', u * 1.3, 400);
        ctx.fillStyle = DB.C.bpDim;
        ctx.fillText(en, tx0, yy + cell * .78);
      });
      ctx.textAlign = 'center';
      row.forEach((c, ci) => {
        const x = tx + ci * (cell + gap);
        if (c === ' ') return;
        const i = n++;
        const shown = t >= B.pairs[i];
        const isHot = i === active;
        DB.ink(ctx, 'thin', isHot ? DB.C.bpRed : DB.C.bpDim);
        ctx.globalAlpha = tp;
        ctx.strokeRect(x, y1, cell, cell);
        ctx.strokeRect(x, y2, cell, cell);
        ctx.globalAlpha = 1;
        ctx.font = DB.font('tech', cell * .58, 700);
        ctx.fillStyle = DB.C.bpLine;
        if (t >= B.pairs[i] - .1) ctx.fillText(c, x + cell / 2, y1 + cell / 2 + 1);
        if (shown) {
          const q = DB.E.out(DB.seg(t, B.pairs[i], B.pairs[i] + .25));
          ctx.globalAlpha = q;
          ctx.fillStyle = isHot ? DB.C.bpRed : DB.C.bpLine;
          ctx.fillText(shiftChar(c, k), x + cell / 2, y2 + cell / 2 + 1 - (1 - q) * u);
          DB.ink(ctx, 'thin', isHot ? DB.C.bpRed : DB.C.bpDim);
          ctx.beginPath();
          ctx.moveTo(x + cell / 2, y1 + cell + u * .8);
          ctx.lineTo(x + cell / 2, y2 - u * 1.2);
          ctx.stroke();
          DB.arrowHead(ctx, x + cell / 2, y2 - u * .8, Math.PI / 2, u * 1);
          ctx.globalAlpha = 1;
        }
      });
    });
    ctx.restore();
    headNote(ctx, t, s, F, B);
  },
};

// ───── 关系图 / 行动链 ─────────────────────────────────────
const diagramLayout = (s, F) => {
  const r = F.bp;
  const u = F.u;
  const nodes = s.nodes.map(nd => ({ ...nd }));
  const byId = Object.fromEntries(nodes.map(nd => [nd.id, nd]));
  let bw = F.P ? F.W * .34 : F.W * .14;
  let bh = F.P ? u * 12 : u * 12.5;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  if (s.layout === 'chain') {
    const n = nodes.length;
    nodes.forEach((nd, i) => {
      if (F.P) Object.assign(nd, { x: cx, y: r.y + r.h * (i + .5) / n });
      else Object.assign(nd, { x: r.x + r.w * (i + .5) / n, y: cy });
    });
    if (!F.P) bw = Math.min(bw, r.w / n - u * 7);
    else bh = Math.min(bh, r.h / n - u * 6);
  } else if (s.layout === 'hub') {
    const [hub, ...rest] = nodes;
    Object.assign(hub, { x: cx, y: cy });
    const rx = F.P ? r.w * .3 : r.w * .36;
    const ry = F.P ? r.h * .36 : r.h * .36;
    if (F.P) bw = F.W * .3;
    rest.forEach((nd, i) => {
      const a = -Math.PI / 2 + i * Math.PI * 2 / rest.length;
      Object.assign(nd, { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
    });
  } else {
    const root = nodes[0];
    const kids = s.edges.filter(e => e[0] === root.id).map(e => byId[e[1]]).filter(Boolean);
    const grand = kids.map(k => s.edges.filter(e => e[0] === k.id).map(e => byId[e[1]]).filter(Boolean));
    const levels = grand.some(g => g.length) ? 3 : 2;
    const ly = i => r.y + r.h * (i + .5) / levels;
    Object.assign(root, { x: cx, y: ly(0) });
    const placeRow = (list, y) => list.forEach((nd, i) => Object.assign(nd, { x: r.x + r.w * (i + .5) / list.length, y }));
    placeRow(kids, ly(1));
    const flat = grand.flat();
    if (flat.length) placeRow(flat, ly(2));
    const most = Math.max(kids.length, flat.length, 1);
    bw = Math.min(bw, r.w / most - u * 3);
    nodes.forEach(nd => { if (nd.x === undefined) Object.assign(nd, { x: cx, y: r.y + r.h - bh }); });
  }
  return { nodes, byId, bw, bh };
};
const rectEdge = (nd, bw, bh, tx, ty) => {
  const dx = tx - nd.x;
  const dy = ty - nd.y;
  const sx = Math.abs(dx) / (bw / 2 + 6);
  const sy = Math.abs(dy) / (bh / 2 + 6);
  const k = 1 / Math.max(sx, sy, 1e-6);
  return { x: nd.x + dx * k, y: nd.y + dy * k };
};
DB.Shots.diagram = {
  world: 'blueprint',
  plan: s => {
    const B = { nodes: s.nodes.map((_, i) => .55 + i * .3) };
    let at = B.nodes[B.nodes.length - 1] + .7;
    B.edges = s.edges.map(() => {
      const a = at;
      at += .38;
      return a;
    });
    B.focus = at + .15;
    if (s.focus) at = B.focus + .6;
    B.note = at;
    return DB.finish(B, s, at + noteTime(s));
  },
  draw: (ctx, t, s, F, B, S) => {
    bpFoot(ctx, t, s, F, B, S);
    const u = F.u;
    const { nodes, byId, bw, bh } = diagramLayout(s, F);
    const tree = s.layout === 'tree';
    // 连线
    s.edges.forEach(([a, b, label], i) => {
      const A = byId[a];
      const Bn = byId[b];
      if (!A || !Bn) return;
      const p = DB.E.inOut(DB.seg(t, B.edges[i], B.edges[i] + .5));
      if (p <= 0) return;
      const hotEdge = s.focus && (b === s.focus) && t > B.focus;
      ctx.save();
      DB.ink(ctx, 'main', hotEdge ? DB.C.bpRed : DB.C.bpLine);
      ctx.lineWidth = 2;
      let pts;
      if (tree && A.y < Bn.y - 2) {
        const my = (A.y + bh / 2 + Bn.y - bh / 2) / 2;
        pts = [{ x: A.x, y: A.y + bh / 2 + 4 }, { x: A.x, y: my }, { x: Bn.x, y: my }, { x: Bn.x, y: Bn.y - bh / 2 - 6 }];
      } else {
        const p1 = rectEdge(A, bw, bh, Bn.x, Bn.y);
        const p2 = rectEdge(Bn, bw, bh, A.x, A.y);
        pts = [p1, p2];
      }
      const tip = DB.poly(ctx, pts, p);
      if (p >= 1) {
        const l = pts[pts.length - 1];
        const m = pts[pts.length - 2];
        DB.arrowHead(ctx, l.x, l.y, Math.atan2(l.y - m.y, l.x - m.x), u * 1.6);
      }
      if (label && p > .5) {
        const mid = tree && pts.length === 4 ? { x: (pts[1].x + pts[2].x) / 2 || pts[2].x, y: pts[1].y } : { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        if (tree && pts.length === 4) mid.x = pts[2].x, mid.y = (pts[2].y + pts[3].y) / 2;
        ctx.globalAlpha = DB.seg(p, .5, 1);
        ctx.font = DB.font('tech', u * 1.75, 400);
        const w = ctx.measureText(label).width + u * 1.6;
        ctx.fillStyle = DB.C.bp;
        ctx.fillRect(mid.x - w / 2, mid.y - u * 1.5, w, u * 3);
        ctx.fillStyle = hotEdge ? DB.C.bpRed : DB.C.bpLine;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mid.x, mid.y + 1);
      }
      ctx.restore();
    });
    // 节点
    nodes.forEach((nd, i) => {
      const p = DB.seg(t, B.nodes[i], B.nodes[i] + .55);
      if (p <= 0) return;
      const hot = s.focus === nd.id && t > B.focus;
      const color = hot ? DB.C.bpRed : DB.C.bpLine;
      ctx.save();
      ctx.fillStyle = DB.C.bp;
      ctx.globalAlpha = DB.seg(p, 0, .3) * .92;
      ctx.fillRect(nd.x - bw / 2, nd.y - bh / 2, bw, bh);
      ctx.globalAlpha = 1;
      DB.techBox(ctx, nd.x - bw / 2, nd.y - bh / 2, bw, bh, p, color);
      if (hot) {
        const hp = DB.E.out(DB.seg(t, B.focus, B.focus + .5));
        DB.ink(ctx, 'thin', DB.C.bpRed);
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -t * 30;
        ctx.globalAlpha = hp;
        const g = u * 1.4 * hp;
        ctx.strokeRect(nd.x - bw / 2 - g, nd.y - bh / 2 - g, bw + g * 2, bh + g * 2);
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = DB.seg(p, .45, 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const L = DB.Text.layout(ctx, nd.label, { kind: 'tech', weight: 700, size: u * 3.1, maxW: bw * .88, maxLines: 1, min: u * 2.2 });
      ctx.textBaseline = 'alphabetic';
      DB.Text.draw(ctx, L, { kind: 'tech', weight: 700, x: nd.x, y: nd.y + (nd.sub ? -u * .2 : L.size * .36), align: 'center', color, alpha: ctx.globalAlpha });
      if (nd.sub) {
        const LS = DB.Text.layout(ctx, nd.sub, { kind: 'tech', size: u * 1.8, maxW: bw * .88, maxLines: 1, min: u * 1.4 });
        DB.Text.draw(ctx, LS, { kind: 'tech', x: nd.x, y: nd.y + u * 3.2, align: 'center', color: hot ? DB.C.bpRed : DB.C.bpDim, alpha: ctx.globalAlpha });
      }
      ctx.fillStyle = DB.C.bpDim;
      ctx.font = DB.font('tech', u * 1.3, 400);
      ctx.textAlign = 'left';
      ctx.fillText(String.fromCharCode(65 + i), nd.x - bw / 2 + u * .8, nd.y - bh / 2 + u * 1.9);
      ctx.restore();
    });
    if (s.note) {
      const fnode = byId[s.focus] || nodes[nodes.length - 1];
      const L = DB.Text.layout(ctx, s.note, { kind: 'hand', size: u * 4, maxW: F.P ? F.bp.w * .8 : u * 46, maxLines: 2, lineH: 1.2 });
      const below = fnode.y + bh / 2 + u * 6.5 + DB.Text.height(L) < F.bp.y + F.bp.h + u * 6;
      let x = DB.clamp(fnode.x, F.bp.x + L.lines[0].width / 2, F.bp.x + F.bp.w - L.lines[0].width / 2);
      const y = below ? fnode.y + bh / 2 + u * 6 : fnode.y - bh / 2 - u * 3 - DB.Text.height(L) + L.size;
      DB.bpNote(ctx, F, L, x, y, t, B.note, 'center');
    }
  },
};

// ───── 路线图：程序生成街区 + 红色虚线路线 ─────────────────
const mapModel = (s, F) => DB.cached('map' + JSON.stringify([s.stops.length, s.seed, F.W, F.H]), () => {
  const r = DB.rng((s.seed ?? 7) + 1);
  const box = { x: F.bp.x, y: F.bp.y + F.u * 1, w: F.bp.w, h: F.bp.h - F.u * 1 };
  const nV = F.P ? 6 : 9;
  const nH = F.P ? 9 : 6;
  const xs = [...Array(nV)].map((_, i) => box.x + box.w * (i + .5) / nV + (r() - .5) * box.w / nV * .45);
  const ys = [...Array(nH)].map((_, i) => box.y + box.h * (i + .5) / nH + (r() - .5) * box.h / nH * .45);
  const n = s.stops.length;
  const stops = [];
  for (let k = 0; k < n; k++) {
    const main = 1 + Math.round(k * ((F.P ? nH : nV) - 3) / Math.max(1, n - 1));
    let cross;
    do cross = 1 + Math.floor(r() * ((F.P ? nV : nH) - 2));
    while (stops.length && cross === (F.P ? stops[k - 1].c : stops[k - 1].r));
    stops.push(F.P ? { r: main, c: cross } : { c: main, r: cross });
  }
  const pt = st => ({ x: xs[st.c], y: ys[st.r] });
  const legs = [];
  for (let k = 0; k < n - 1; k++) {
    const a = stops[k];
    const b = stops[k + 1];
    const mid = F.P ? { x: xs[a.c], y: ys[b.r] } : { x: xs[b.c], y: ys[a.r] };
    legs.push([pt(a), mid, pt(b)]);
  }
  const riverY = box.y + box.h * (F.P ? .62 : .7) + (r() - .5) * box.h * .08;
  const river = [...Array(25)].map((_, i) => ({ x: box.x + box.w * i / 24, y: riverY + Math.sin(i / 24 * Math.PI * 2 * 1.2 + r()) * box.h * .035 }));
  const blocks = [];
  for (let i = 0; i < nV - 1; i++) for (let j = 0; j < nH - 1; j++) if (r() < .32) blocks.push([i, j, r() < .2 ? 'park' : 'hatch']);
  return { box, xs, ys, stops: stops.map(pt), legs, river, blocks, avenue: [Math.floor(nV / 2), Math.floor(nH / 3)] };
});
DB.Shots.map = {
  world: 'blueprint',
  plan: s => {
    const B = { streets: .45, stops: 1.6 };
    B.legs = [];
    let at = 2.2 + s.stops.length * .12;
    for (let i = 0; i < s.stops.length - 1; i++) {
      B.legs.push(at);
      at += .85;
    }
    B.arrive = at;
    B.labels = s.stops.map((_, i) => (i === 0 ? B.stops + .3 : B.legs[i - 1] + .7));
    B.note = at + .5;
    return DB.finish(B, s, B.note + noteTime(s));
  },
  draw: (ctx, t, s, F, B, S) => {
    bpFoot(ctx, t, s, F, B, S);
    const u = F.u;
    const M = mapModel(s, F);
    const { box, xs, ys } = M;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    // 河
    const rp = DB.seg(t, B.streets + .2, B.streets + 1);
    if (rp > 0) {
      ctx.globalAlpha = rp;
      const half = u * 2.6;
      ctx.fillStyle = 'rgba(10,30,60,.55)';
      ctx.beginPath();
      M.river.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y - half) : ctx.moveTo(q.x, q.y - half)));
      [...M.river].reverse().forEach(q => ctx.lineTo(q.x, q.y + half));
      ctx.fill();
      DB.ink(ctx, 'thin');
      for (const off of [-half, half]) DB.poly(ctx, M.river.map(q => ({ x: q.x, y: q.y + off })), DB.E.inOut(rp));
      ctx.lineWidth = 1;
      for (let i = 0; i < M.river.length - 1; i += 1) {
        const q = M.river[i];
        ctx.beginPath();
        ctx.moveTo(q.x + u, q.y - u * .6);
        ctx.lineTo(q.x + u * 3, q.y + u * .6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // 街区阴影线
    const bp = DB.seg(t, B.streets + .5, B.streets + 1.3);
    if (bp > 0) {
      ctx.globalAlpha = bp * .7;
      M.blocks.forEach(([i, j, kind]) => {
        const x0 = xs[i] + u * 1.4;
        const y0 = ys[j] + u * 1.4;
        const w = xs[i + 1] - xs[i] - u * 2.8;
        const h = ys[j + 1] - ys[j] - u * 2.8;
        if (w < 4 || h < 4) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0, w, h);
        ctx.clip();
        DB.ink(ctx, 'thin');
        ctx.lineWidth = 1;
        ctx.strokeStyle = DB.C.bpFaint;
        if (kind === 'park') {
          ctx.strokeStyle = DB.C.bpDim;
          for (let a = 0; a < 6; a++) {
            ctx.beginPath();
            ctx.arc(x0 + w * (.2 + .3 * (a % 3)), y0 + h * (a < 3 ? .32 : .7), u * .9, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          for (let d = -h; d < w; d += u * 1.3) {
            ctx.beginPath();
            ctx.moveTo(x0 + d, y0 + h);
            ctx.lineTo(x0 + d + h, y0);
            ctx.stroke();
          }
        }
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    }
    // 街道
    xs.forEach((x, i) => {
      DB.ink(ctx, i === M.avenue[0] ? 'bold' : 'thin', i === M.avenue[0] ? DB.C.bpLine : DB.C.bpDim);
      DB.poly(ctx, [{ x, y: box.y }, { x, y: box.y + box.h }], DB.E.inOut(DB.seg(t, B.streets + i * .05, B.streets + .6 + i * .05)));
    });
    ys.forEach((y, j) => {
      DB.ink(ctx, j === M.avenue[1] ? 'bold' : 'thin', j === M.avenue[1] ? DB.C.bpLine : DB.C.bpDim);
      DB.poly(ctx, [{ x: box.x, y }, { x: box.x + box.w, y }], DB.E.inOut(DB.seg(t, B.streets + .2 + j * .05, B.streets + .8 + j * .05)));
    });
    ctx.restore();
    DB.ink(ctx, 'thin');
    DB.poly(ctx, DB.rectPts(box.x, box.y, box.w, box.h), DB.E.inOut(DB.seg(t, B.streets, B.streets + .8)));
    // 指北针、比例尺
    const ap = DB.seg(t, B.streets + .6, B.streets + 1.2);
    if (ap > 0) {
      ctx.save();
      ctx.globalAlpha = ap;
      const nx = box.x + box.w - u * 5;
      const ny = box.y + u * 6;
      DB.ink(ctx, 'thin');
      ctx.fillStyle = DB.C.bp;
      ctx.beginPath();
      ctx.arc(nx, ny, u * 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = DB.C.bpLine;
      ctx.beginPath();
      ctx.moveTo(nx, ny - u * 2.6);
      ctx.lineTo(nx + u * 1.1, ny + u * 1.5);
      ctx.lineTo(nx, ny + u * .7);
      ctx.lineTo(nx - u * 1.1, ny + u * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.font = DB.font('tech', u * 1.7, 700);
      ctx.textAlign = 'center';
      ctx.fillText('N', nx, ny - u * 3.8);
      const sx = box.x + u * 3;
      const sy = box.y + box.h - u * 3;
      ctx.fillStyle = DB.C.bp;
      ctx.fillRect(sx - u, sy - u * 3.4, u * 22, u * 4.6);
      ctx.fillStyle = DB.C.bpLine;
      ctx.fillRect(sx, sy, u * 8, u * .7);
      ctx.strokeRect(sx + u * 8, sy, u * 8, u * .7);
      ctx.font = DB.font('tech', u * 1.4, 400);
      ctx.textAlign = 'left';
      ctx.fillText('0', sx - u * .3, sy - u * 1);
      ctx.fillText('200', sx + u * 7, sy - u * 1);
      ctx.fillText('400 M', sx + u * 15, sy - u * 1);
      ctx.restore();
    }
    // 路线
    let tip = null;
    M.legs.forEach((leg, i) => {
      const p = DB.E.inOut(DB.seg(t, B.legs[i], B.legs[i] + .75));
      if (p <= 0) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(15,42,77,.9)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      DB.poly(ctx, leg, p);
      ctx.strokeStyle = DB.C.bpRed;
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 9]);
      ctx.lineDashOffset = -t * 40;
      const tp = DB.poly(ctx, leg, p);
      ctx.restore();
      if (p < 1) tip = tp;
    });
    // 站点
    M.stops.forEach((q, i) => {
      const p = DB.seg(t, B.stops + i * .12, B.stops + i * .12 + .3);
      if (p <= 0) return;
      const last = i === M.stops.length - 1;
      const arrived = last && t > B.arrive;
      ctx.save();
      ctx.fillStyle = DB.C.bpDeep;
      ctx.strokeStyle = arrived ? DB.C.bpRed : DB.C.bpLine;
      ctx.lineWidth = 3;
      const rr = u * 2 * DB.E.back(p);
      ctx.beginPath();
      ctx.arc(q.x, q.y, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = arrived ? DB.C.bpRed : DB.C.bpLine;
      ctx.font = DB.font('tech', u * 2, 700);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), q.x, q.y + 1);
      if (arrived) {
        for (let k = 0; k < 2; k++) {
          const ph = ((t - B.arrive) * .9 + k * .5) % 1;
          ctx.globalAlpha = 1 - ph;
          ctx.beginPath();
          ctx.arc(q.x, q.y, u * (2.5 + ph * 5), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // 标签
      const lp = DB.seg(t, B.labels[i], B.labels[i] + .4);
      if (lp > 0) {
        const st = s.stops[i];
        ctx.save();
        ctx.globalAlpha = lp;
        ctx.font = DB.font('tech', u * 2.4, 700);
        const w1 = ctx.measureText(st.label).width;
        ctx.font = DB.font('tech', u * 1.7, 400);
        const w2 = st.note ? ctx.measureText(st.note).width : 0;
        const bw = Math.max(w1, w2) + u * 2.4;
        const bh = st.note ? u * 6.6 : u * 4;
        const right = q.x + u * 4 + bw < box.x + box.w - u * 2;
        const lx = right ? q.x + u * 3.5 : q.x - u * 3.5 - bw;
        const ly = q.y - u * 3 - bh;
        ctx.fillStyle = 'rgba(15,42,77,.92)';
        ctx.fillRect(lx, ly, bw, bh);
        DB.ink(ctx, 'thin', arrived ? DB.C.bpRed : DB.C.bpLine);
        ctx.strokeRect(lx, ly, bw, bh);
        ctx.beginPath();
        ctx.moveTo(right ? lx : lx + bw, ly + bh);
        ctx.lineTo(q.x + (right ? u * 1.4 : -u * 1.4), q.y - u * 1.4);
        ctx.stroke();
        ctx.fillStyle = arrived ? DB.C.bpRed : DB.C.bpLine;
        ctx.font = DB.font('tech', u * 2.4, 700);
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(st.label, lx + u * 1.2, ly + u * 2.9);
        if (st.note) {
          ctx.font = DB.font('tech', u * 1.7, 400);
          ctx.fillStyle = DB.C.bpDim;
          ctx.fillText(st.note, lx + u * 1.2, ly + u * 5.5);
        }
        ctx.restore();
      }
    });
    if (tip) {
      ctx.save();
      ctx.fillStyle = DB.C.bpRed;
      ctx.strokeStyle = DB.C.bpLine;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, u * 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    headNote(ctx, t, s, F, B);
  },
};

// ───── 装置剖面：rotor 转子组 / radio 发报机 ───────────────
const DEVICES = {
  rotor: (ctx, D, t, B, u) => {
    const n = 3;
    const ry = D.h * .4;
    const rx = ry * .3;
    const thick = D.w * .05;
    const gap = D.w * .22;
    const x0 = D.x + D.w * .2;
    const cy = D.y + D.h * .52;
    const draw = (k, delay) => DB.E.inOut(DB.seg(t, B.draw + delay, B.draw + delay + .9));
    DB.ink(ctx, 'center');
    DB.poly(ctx, [{ x: D.x, y: cy }, { x: D.x + D.w, y: cy }], draw(0, 0));
    const spin = Math.max(0, t - B.spin);
    const anchors = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + i * gap;
      const p = draw(i, .2 + i * .25);
      // 背面椭圆（虚线）、侧边、正面
      DB.ink(ctx, 'hidden');
      DB.arcP(ctx, x + thick, cy, 1, 0, 0, 0);
      ctx.save();
      ctx.translate(x + thick, cy);
      ctx.scale(rx / ry, 1);
      DB.arcP(ctx, 0, 0, ry, -Math.PI / 2, Math.PI / 2, p);
      ctx.restore();
      DB.ink(ctx, 'main');
      DB.poly(ctx, [{ x, y: cy - ry }, { x: x + thick, y: cy - ry }], p);
      DB.poly(ctx, [{ x, y: cy + ry }, { x: x + thick, y: cy + ry }], p);
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(rx / ry, 1);
      DB.ink(ctx, 'main');
      ctx.lineWidth = DB.LW.main * ry / rx * .5;
      DB.arcP(ctx, 0, 0, ry, -Math.PI / 2, Math.PI * 1.5, p);
      ctx.lineWidth = DB.LW.thin * ry / rx * .5;
      DB.ink(ctx, 'thin');
      ctx.lineWidth = 1.4 * ry / rx * .5;
      DB.arcP(ctx, 0, 0, ry * .82, -Math.PI / 2, Math.PI * 1.5, p);
      DB.arcP(ctx, 0, 0, ry * .2, -Math.PI / 2, Math.PI * 1.5, p);
      ctx.restore();
      // 齿与触点（转动）
      if (p >= 1) {
        const ph = spin * (i === 0 ? 1.4 : i === 1 ? .5 : .2);
        ctx.save();
        DB.ink(ctx, 'thin');
        for (let k = 0; k < 26; k++) {
          const a = k / 26 * Math.PI * 2 + ph;
          const cs = Math.cos(a);
          if (cs < -.1) continue;
          const yy = Math.sin(a);
          ctx.globalAlpha = .4 + .6 * cs;
          ctx.beginPath();
          ctx.moveTo(x - cs * rx * .82, cy + yy * ry * .82);
          ctx.lineTo(x - cs * rx * 1, cy + yy * ry * 1);
          ctx.stroke();
          if (k % 2 === 0) {
            ctx.beginPath();
            ctx.arc(x - cs * rx * .55, cy + yy * ry * .55, u * .45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      anchors.push({ x: x - rx * .7, y: cy - ry * .72 });
    }
    // 轴
    DB.ink(ctx, 'main');
    const ap = draw(0, .9);
    for (let i = 0; i <= n; i++) {
      const a = i === 0 ? D.x + D.w * .04 : x0 + (i - 1) * gap + thick;
      const b = i === n ? D.x + D.w * .96 : x0 + i * gap - rx * .2;
      if (b <= a) continue;
      DB.poly(ctx, [{ x: a, y: cy - ry * .12 }, { x: b, y: cy - ry * .12 }], ap);
      DB.poly(ctx, [{ x: a, y: cy + ry * .12 }, { x: b, y: cy + ry * .12 }], ap);
    }
    // 尺寸
    const dp = DB.seg(t, B.dims, B.dims + .8);
    DB.dim(ctx, x0, cy - ry, x0, cy + ry, -rx - u * 7, 'Ø 108', dp, u);
    DB.dim(ctx, x0, cy + ry, x0 + gap, cy + ry, u * 5, '42', dp, u);
    DB.dim(ctx, x0 + gap, cy + ry, x0 + gap * 2, cy + ry, u * 5, '42', dp, u);
    const top = cy - ry - u * 7;
    return [
      { x: x0 - rx * .5, y: cy - ry * .86, bx: x0 - rx - u * 4, by: top },
      { x: x0 + gap, y: cy - ry, bx: x0 + gap, by: top },
      { x: x0 + gap * 2 - rx * .5, y: cy - ry * .86, bx: x0 + gap * 2 + rx + u * 4, by: top },
      { x: D.x + D.w * .93, y: cy - ry * .12, bx: D.x + D.w * .93 + u * 3, by: cy - ry * .5 },
    ];
  },
  radio: (ctx, D, t, B, u) => {
    const w = D.w * .7;
    const h = D.h * .62;
    const x = D.x + D.w * .06;
    const y = D.y + D.h * .3;
    const p = DB.E.inOut(DB.seg(t, B.draw, B.draw + 1.1));
    const p2 = DB.E.inOut(DB.seg(t, B.draw + .6, B.draw + 1.6));
    const spin = Math.max(0, t - B.spin);
    DB.ink(ctx, 'main');
    DB.poly(ctx, DB.rectPts(x, y, w, h), p);
    DB.ink(ctx, 'thin');
    DB.poly(ctx, DB.rectPts(x + u * 2, y + u * 2, w - u * 4, h - u * 4), p2);
    // 提手
    DB.ink(ctx, 'main');
    DB.poly(ctx, [{ x: x + w * .35, y }, { x: x + w * .35, y: y - u * 4 }, { x: x + w * .65, y: y - u * 4 }, { x: x + w * .65, y }], p2);
    // 频率刻度带
    const fx = x + w * .08;
    const fy = y + h * .14;
    const fw = w * .84;
    const fh = h * .14;
    DB.poly(ctx, DB.rectPts(fx, fy, fw, fh), p2);
    if (p2 >= 1) {
      ctx.save();
      ctx.font = DB.font('tech', u * 1.4, 400);
      ctx.textAlign = 'center';
      DB.ink(ctx, 'thin');
      for (let k = 0; k <= 20; k++) {
        const xx = fx + fw * (k + .5) / 21;
        ctx.beginPath();
        ctx.moveTo(xx, fy + fh);
        ctx.lineTo(xx, fy + fh - (k % 5 ? u * 1 : u * 2));
        ctx.stroke();
        if (k % 5 === 0) ctx.fillText(String(3 + k / 5), xx, fy + u * 2.2);
      }
      const mx = fx + fw * (.3 + .25 * Math.sin(spin * .7));
      DB.ink(ctx, 'main', DB.C.bpRed);
      ctx.beginPath();
      ctx.moveTo(mx, fy + u * .5);
      ctx.lineTo(mx, fy + fh - u * .5);
      ctx.stroke();
      ctx.restore();
    }
    // 调谐旋钮
    const dx = x + w * .28;
    const dy = y + h * .6;
    const dr = h * .2;
    DB.ink(ctx, 'main');
    DB.arcP(ctx, dx, dy, dr, -Math.PI / 2, Math.PI * 1.5, p2);
    DB.ink(ctx, 'thin');
    DB.arcP(ctx, dx, dy, dr * .62, -Math.PI / 2, Math.PI * 1.5, p2);
    if (p2 >= 1) {
      ctx.save();
      DB.ink(ctx, 'thin');
      for (let k = 0; k < 36; k++) {
        const a = k / 36 * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(dx + Math.cos(a) * dr, dy + Math.sin(a) * dr);
        ctx.lineTo(dx + Math.cos(a) * dr * (k % 3 ? .93 : .86), dy + Math.sin(a) * dr * (k % 3 ? .93 : .86));
        ctx.stroke();
      }
      const a = -Math.PI / 2 + Math.sin(spin * .7) * 1.6;
      DB.ink(ctx, 'main');
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx + Math.cos(a) * dr * .6, dy + Math.sin(a) * dr * .6);
      ctx.stroke();
      ctx.restore();
    }
    // 电表
    const mx = x + w * .7;
    const my = y + h * .72;
    const mr = h * .22;
    DB.ink(ctx, 'main');
    DB.arcP(ctx, mx, my, mr, Math.PI * 1.15, Math.PI * 1.85, p2);
    DB.poly(ctx, [{ x: mx - mr * 1.05, y: my + u }, { x: mx + mr * 1.05, y: my + u }], p2);
    if (p2 >= 1) {
      ctx.save();
      DB.ink(ctx, 'thin');
      for (let k = 0; k <= 10; k++) {
        const a = Math.PI * (1.15 + .7 * k / 10);
        ctx.beginPath();
        ctx.moveTo(mx + Math.cos(a) * mr, my + Math.sin(a) * mr);
        ctx.lineTo(mx + Math.cos(a) * mr * .88, my + Math.sin(a) * mr * .88);
        ctx.stroke();
      }
      const a = Math.PI * (1.5 + .28 * Math.sin(spin * 3.1) * Math.sin(spin * 1.3));
      DB.ink(ctx, 'main', DB.C.bpRed);
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + Math.cos(a) * mr * .92, my + Math.sin(a) * mr * .92);
      ctx.stroke();
      ctx.restore();
    }
    // 电键（机外右侧）+ 电缆
    const kx = x + w + D.w * .08;
    const ky = y + h * .86;
    DB.ink(ctx, 'main');
    const press = Math.max(0, Math.sin(spin * 9)) > .6 && spin > 0 ? u * .8 : 0;
    DB.poly(ctx, DB.rectPts(kx, ky, D.w * .16, u * 2.6), p2);
    DB.poly(ctx, [{ x: kx + u * 1.5, y: ky - u * 1.4 + press * .3 }, { x: kx + D.w * .14, y: ky - u * 3.2 + press }], p2);
    DB.arcP(ctx, kx + D.w * .14, ky - u * 3.6 + press, u * 1.3, 0, Math.PI * 2, p2);
    DB.ink(ctx, 'thin');
    const cable = [];
    for (let k = 0; k <= 16; k++) {
      const q = k / 16;
      cable.push({ x: DB.lerp(x + w, kx + u * 2, q), y: y + h * .86 + Math.sin(q * Math.PI) * u * 5 + u });
    }
    DB.poly(ctx, cable, p2);
    // 天线 + 线圈
    const axp = x + w * .9;
    const ant = [{ x: axp, y }, { x: axp, y: y - D.h * .08 }];
    for (let k = 0; k < 8; k++) ant.push({ x: axp + (k % 2 ? u * 1.6 : -u * 1.6), y: y - D.h * .08 - u * (k + 1) * 1.1 });
    ant.push({ x: axp, y: y - D.h * .08 - u * 10 }, { x: axp, y: D.y + D.h * .02 });
    DB.ink(ctx, 'main');
    DB.poly(ctx, ant, p2);
    if (p2 >= 1) {
      ctx.save();
      DB.ink(ctx, 'thin');
      for (let k = 0; k < 3; k++) {
        const ph = ((spin * .8 + k / 3) % 1);
        ctx.globalAlpha = 1 - ph;
        ctx.beginPath();
        ctx.arc(axp, D.y + D.h * .02, u * (1.5 + ph * 7), -Math.PI * .85, -Math.PI * .15);
        ctx.stroke();
      }
      ctx.restore();
    }
    // 小旋钮
    for (let k = 0; k < 3; k++) {
      DB.ink(ctx, 'thin');
      DB.arcP(ctx, x + w * (.5 + k * .0) , y + h * (.48 + k * .14), u * 1.5, 0, Math.PI * 2, p2);
    }
    // 尺寸
    const dp = DB.seg(t, B.dims, B.dims + .8);
    DB.dim(ctx, x, y + h, x + w, y + h, u * 4.5, '420', dp, u);
    DB.dim(ctx, x, y, x, y + h, -u * 4.5, '260', dp, u);
    return [
      { x: dx - dr * .72, y: dy + dr * .72, bx: x - u * 5, by: y + h + u * 2 },
      { x: mx + mr * .6, y: my - mr * .5, bx: x + w + u * 5, by: y + h * .45 },
      { x: kx + D.w * .14, y: ky - u * 3.6, bx: kx + D.w * .14 + u * 6, by: ky - u * 10 },
      { x: axp + u * 1.6, y: y - D.h * .08 - u * 4, bx: axp + u * 9, by: y - D.h * .08 - u * 4 },
    ];
  },
};
DB.Shots.device = {
  world: 'blueprint',
  plan: s => {
    const B = { draw: .45, dims: 1.9, spin: 1.9 };
    B.labels = (s.labels || []).map((_, i) => 2.3 + i * .5);
    const at = 2.3 + (s.labels || []).length * .5 + .4;
    B.note = at;
    return DB.finish(B, s, at + noteTime(s));
  },
  draw: (ctx, t, s, F, B, S) => {
    bpFoot(ctx, t, s, F, B, S);
    const u = F.u;
    const D = F.P
      ? { x: F.bp.x + u * 6, y: F.bp.y + u * 1, w: F.bp.w - u * 8, h: F.bp.h * .5 }
      : { x: F.bp.x + u * 8, y: F.bp.y + u * 1, w: F.bp.w * .56, h: F.bp.h - u * 4 };
    ctx.save();
    const anchors = DEVICES[s.kind](ctx, D, t, B, u);
    ctx.restore();
    const labels = s.labels || [];
    // 零件编号气泡 + 明细栏（工程图纸的标准做法，避免长引线横穿图形）
    const T = F.P
      ? { x: F.bp.x, y: D.y + D.h + u * 6, w: F.bp.w }
      : { x: D.x + D.w + u * 12, y: F.bp.y + u * 4, w: F.bp.x + F.bp.w - (D.x + D.w + u * 12) };
    const rh = F.P ? u * 5 : u * 5.6;
    const tp = DB.seg(t, B.labels[0] - .5, B.labels[0]);
    if (labels.length && tp > 0) {
      ctx.save();
      DB.ink(ctx, 'main');
      DB.poly(ctx, DB.rectPts(T.x, T.y, T.w, rh * (labels.length + 1)), DB.E.inOut(tp));
      ctx.globalAlpha = tp;
      DB.ink(ctx, 'thin');
      for (let k = 1; k <= labels.length; k++) {
        ctx.beginPath();
        ctx.moveTo(T.x, T.y + rh * k);
        ctx.lineTo(T.x + T.w, T.y + rh * k);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(T.x + u * 9, T.y);
      ctx.lineTo(T.x + u * 9, T.y + rh * (labels.length + 1));
      ctx.stroke();
      ctx.font = DB.font('tech', u * 1.7, 400);
      ctx.fillStyle = DB.C.bpDim;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText('序号', T.x + u * 4.5, T.y + rh / 2);
      ctx.textAlign = 'left';
      ctx.fillText('名称 PART', T.x + u * 11, T.y + rh / 2);
      ctx.restore();
    }
    labels.forEach((label, i) => {
      const a = anchors[i];
      const p = DB.seg(t, B.labels[i], B.labels[i] + .6);
      if (p <= 0) return;
      ctx.save();
      DB.ink(ctx, 'thin', DB.C.bpLine);
      ctx.lineWidth = 1.6;
      const br = u * 1.9;
      ctx.beginPath();
      ctx.arc(a.x, a.y, u * .45, 0, Math.PI * 2);
      ctx.fill();
      const ang = Math.atan2(a.by - a.y, a.bx - a.x);
      const end = { x: a.bx - Math.cos(ang) * br, y: a.by - Math.sin(ang) * br };
      DB.poly(ctx, [a, end], DB.E.inOut(DB.seg(p, 0, .5)));
      const q = DB.E.back(DB.seg(p, .4, 1));
      if (q > 0) {
        ctx.fillStyle = DB.C.bp;
        ctx.beginPath();
        ctx.arc(a.bx, a.by, br * q, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = DB.C.bpLine;
        ctx.font = DB.font('tech', u * 2.1, 700);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = DB.clamp(q);
        ctx.fillText(String(i + 1), a.bx, a.by + 1);
        // 明细栏行
        const ry = T.y + rh * (i + 1.5);
        ctx.fillText(String(i + 1), T.x + u * 4.5, ry + 1);
        ctx.textAlign = 'left';
        ctx.font = DB.font('tech', u * 2.6, 700);
        ctx.fillText(label, T.x + u * 11, ry + 1);
      }
      ctx.restore();
    });
    if (s.note) {
      const L = DB.Text.layout(ctx, s.note, { kind: 'hand', size: u * 4.4, maxW: T.w, maxLines: 2, lineH: 1.2 });
      const x = T.x;
      const y = T.y + rh * (labels.length + 1) + u * 6;
      DB.bpNote(ctx, F, L, x, y, t, B.note);
    }
  },
};
