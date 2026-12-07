// 密档蓝图 · 蓝图面部件：图纸底、图框、标题栏、可"画出来"的线、尺寸线、引线标注。
// 中文用长仿宋（工程制图标准字体），西文数字用等宽。

DB.LW = { main: 2.6, thin: 1.4, faint: 1 };

// 图纸底：普鲁士蓝 + 网格 + 双线图框 + 分区编号（缓存整帧）
DB.bpBg = (ctx, W, H) => {
  const bg = DB.cached('bp' + W + 'x' + H, () => {
    const c = DB.canvas(W, H);
    const g = c.getContext('2d');
    const base = g.createRadialGradient(W * .45, H * .4, 0, W * .5, H * .5, Math.hypot(W, H) * .6);
    base.addColorStop(0, '#1d4677');
    base.addColorStop(1, DB.C.bpDeep);
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);
    const m = Math.min(W, H);
    const step = m / 40;
    g.lineWidth = 1;
    for (let i = 0, x = 0; x <= W; i++, x += step) {
      g.strokeStyle = i % 5 ? DB.C.bpGhost : DB.C.bpFaint;
      g.beginPath();
      g.moveTo(Math.round(x) + .5, 0);
      g.lineTo(Math.round(x) + .5, H);
      g.stroke();
    }
    for (let i = 0, y = 0; y <= H; i++, y += step) {
      g.strokeStyle = i % 5 ? DB.C.bpGhost : DB.C.bpFaint;
      g.beginPath();
      g.moveTo(0, Math.round(y) + .5);
      g.lineTo(W, Math.round(y) + .5);
      g.stroke();
    }
    // 粉笔质感
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = .07;
    g.fillStyle = g.createPattern(DB.paperTile(), 'repeat');
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // 图框
    const inset = m * .028;
    g.strokeStyle = DB.C.bpDim;
    g.lineWidth = 1.2;
    g.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
    g.lineWidth = 2.4;
    g.strokeStyle = 'rgba(232,239,248,.7)';
    const i2 = inset + m * .012;
    g.strokeRect(i2, i2, W - i2 * 2, H - i2 * 2);
    // 分区编号
    g.fillStyle = DB.C.bpDim;
    g.font = DB.font('tech', m * .014, 400);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const cols = W > H ? 8 : 5;
    const rows = W > H ? 5 : 8;
    for (let i = 0; i < cols; i++) {
      const x = i2 + (W - i2 * 2) * (i + .5) / cols;
      g.fillText(String(i + 1), x, (inset + i2) / 2);
      g.fillText(String(i + 1), x, H - (inset + i2) / 2);
      if (i) {
        const bx = i2 + (W - i2 * 2) * i / cols;
        g.beginPath();
        g.moveTo(bx, inset);
        g.lineTo(bx, i2);
        g.moveTo(bx, H - inset);
        g.lineTo(bx, H - i2);
        g.lineWidth = 1;
        g.stroke();
      }
    }
    for (let i = 0; i < rows; i++) {
      const y = i2 + (H - i2 * 2) * (i + .5) / rows;
      const ch = String.fromCharCode(65 + i);
      g.fillText(ch, (inset + i2) / 2, y);
      g.fillText(ch, W - (inset + i2) / 2, y);
    }
    const v = g.createRadialGradient(W / 2, H / 2, m * .4, W / 2, H / 2, Math.hypot(W, H) * .62);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,10,30,.45)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    return c;
  });
  ctx.drawImage(bg, 0, 0);
};

// 按长度画出折线的前 p 部分
DB.poly = (ctx, pts, p = 1, closed = false) => {
  if (p <= 0 || pts.length < 2) return null;
  const list = closed ? [...pts, pts[0]] : pts;
  let total = 0;
  const lens = [];
  for (let i = 1; i < list.length; i++) {
    const l = Math.hypot(list[i].x - list[i - 1].x, list[i].y - list[i - 1].y);
    lens.push(l);
    total += l;
  }
  let left = total * DB.clamp(p);
  ctx.beginPath();
  ctx.moveTo(list[0].x, list[0].y);
  let tip = list[0];
  for (let i = 1; i < list.length; i++) {
    const l = lens[i - 1];
    if (left >= l) {
      ctx.lineTo(list[i].x, list[i].y);
      tip = list[i];
      left -= l;
    } else {
      const k = l ? left / l : 0;
      tip = { x: DB.lerp(list[i - 1].x, list[i].x, k), y: DB.lerp(list[i - 1].y, list[i].y, k) };
      ctx.lineTo(tip.x, tip.y);
      break;
    }
  }
  ctx.stroke();
  return tip;
};
DB.polyLen = pts => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - pts[i].x, q.y - pts[i].y), 0);
DB.arcP = (ctx, cx, cy, r, a0, a1, p = 1) => {
  if (p <= 0) return;
  ctx.beginPath();
  ctx.arc(cx, cy, r, a0, a0 + (a1 - a0) * DB.clamp(p), a1 < a0);
  ctx.stroke();
};
DB.rectPts = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }, { x, y }];

// 线型
DB.ink = (ctx, kind = 'main', color) => {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(kind === 'center' ? [18, 5, 3, 5] : kind === 'hidden' ? [7, 6] : []);
  ctx.lineWidth = kind === 'main' ? DB.LW.main : kind === 'bold' ? 3.6 : DB.LW.thin;
  ctx.strokeStyle = color || (kind === 'main' || kind === 'bold' ? DB.C.bpLine : DB.C.bpDim);
  ctx.fillStyle = ctx.strokeStyle;
};

// 箭头
DB.arrowHead = (ctx, x, y, ang, size) => {
  ctx.save();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - Math.cos(ang - .32) * size, y - Math.sin(ang - .32) * size);
  ctx.lineTo(x - Math.cos(ang + .32) * size, y - Math.sin(ang + .32) * size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

// 尺寸线：两端界线 + 箭头 + 居中数值
DB.dim = (ctx, x1, y1, x2, y2, off, label, p, size) => {
  if (p <= 0) return;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(ang) * off;
  const ny = Math.cos(ang) * off;
  ctx.save();
  DB.ink(ctx, 'thin');
  ctx.globalAlpha = DB.clamp(p * 2);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + nx * 1.15, y1 + ny * 1.15);
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 + nx * 1.15, y2 + ny * 1.15);
  ctx.stroke();
  const a = { x: x1 + nx, y: y1 + ny };
  const b = { x: x2 + nx, y: y2 + ny };
  const e = DB.E.inOut(p);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  DB.poly(ctx, [{ x: mx, y: my }, a], e);
  DB.poly(ctx, [{ x: mx, y: my }, b], e);
  if (e > .98) {
    DB.arrowHead(ctx, a.x, a.y, ang + Math.PI, size * .9);
    DB.arrowHead(ctx, b.x, b.y, ang, size * .9);
  }
  if (label) {
    ctx.globalAlpha = DB.seg(p, .6, 1);
    ctx.font = DB.font('tech', size * 1.5, 400);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.translate(mx, my);
    let rot = ang;
    if (rot > Math.PI / 2 || rot < -Math.PI / 2) rot += Math.PI;
    ctx.rotate(rot);
    ctx.fillStyle = DB.C.bpLine;
    ctx.fillText(label, 0, -size * .4);
  }
  ctx.restore();
};

// 引线标注：圆点 → 折线 → 文字（编号圈 + 文字）。side: 文字在折点的哪一侧
DB.callout = (ctx, ax, ay, ex, ey, n, text, p, size, red) => {
  if (p <= 0) return;
  const color = red ? DB.C.bpRed : DB.C.bpLine;
  ctx.save();
  DB.ink(ctx, 'thin', color);
  ctx.lineWidth = 1.8;
  const side = ex >= ax ? 1 : -1;
  const pts = [{ x: ax, y: ay }, { x: ex, y: ey }, { x: ex + side * size * 2.2, y: ey }];
  ctx.beginPath();
  ctx.arc(ax, ay, size * .32 * DB.E.back(DB.seg(p, 0, .3)), 0, Math.PI * 2);
  ctx.fill();
  const tip = DB.poly(ctx, pts, DB.E.inOut(DB.seg(p, .1, .6)));
  if (p > .55 && tip) {
    const q = DB.E.out(DB.seg(p, .55, 1));
    ctx.globalAlpha = q;
    const cx = pts[2].x + side * size * 1.05;
    ctx.beginPath();
    ctx.arc(cx, ey, size * .95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = DB.font('tech', size * 1.1, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), cx, ey + size * .05);
    ctx.font = DB.font('tech', size * 1.45, 400);
    ctx.textAlign = side > 0 ? 'left' : 'right';
    ctx.fillText(text, cx + side * size * 1.6, ey + size * .05);
  }
  ctx.restore();
};

// 图纸标题：左上角 "图 03 ─ 标题"，粗下划线
DB.bpHeading = (ctx, F, num, title, t) => {
  const { u, safe } = F;
  const x = safe.x;
  const y = safe.y + u * 4.2;
  const p = DB.E.out(DB.seg(t, .25, .85));
  ctx.save();
  ctx.globalAlpha = p;
  ctx.fillStyle = DB.C.bpDim;
  ctx.font = DB.font('tech', u * 2.1, 400);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('FIG. ' + String(num).padStart(2, '0'), x, y - u * 4.4);
  ctx.fillStyle = DB.C.bpLine;
  ctx.font = DB.font('tech', u * 4.6, 700);
  ctx.fillText(title, x, y + u * 1.2);
  const w = ctx.measureText(title).width;
  ctx.restore();
  ctx.save();
  DB.ink(ctx, 'bold');
  DB.poly(ctx, [{ x, y: y + u * 3.2 }, { x: x + Math.max(w, u * 20) + u * 3, y: y + u * 3.2 }], DB.E.inOut(DB.seg(t, .35, 1.05)));
  DB.ink(ctx, 'thin');
  DB.poly(ctx, [{ x, y: y + u * 4.2 }, { x: x + Math.max(w, u * 20) + u * 3, y: y + u * 4.2 }], DB.E.inOut(DB.seg(t, .45, 1.15)));
  ctx.restore();
  return y + u * 6;
};

// 标题栏：右上角（横竖屏一致，避开字幕区）
DB.titleBlock = (ctx, F, info, t) => {
  const { u, W, H, P } = F;
  const m = Math.min(W, H);
  const i2 = m * .04;
  const w = u * (P ? 38 : 44);
  const rh = u * 3.6;
  const rows = [
    [['图名', info.title, 2]],
    [['图号', info.no], ['密级', info.level]],
    [['日期', info.date], ['比例', '1 : 1']],
  ];
  const h = rh * rows.length;
  const x = W - i2 - w;
  const y = i2 + u * 2.2;
  const p = DB.seg(t, .2, 1.1);
  if (p <= 0) return;
  ctx.save();
  ctx.fillStyle = 'rgba(15,42,77,.85)';
  ctx.globalAlpha = DB.clamp(p * 3);
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  DB.ink(ctx, 'thin', DB.C.bpLine);
  DB.poly(ctx, DB.rectPts(x, y, w, h), DB.E.inOut(p));
  ctx.globalAlpha = DB.seg(p, .5, 1);
  rows.forEach((row, ri) => {
    const ry = y + rh * ri;
    if (ri) {
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x + w, ry);
      ctx.stroke();
    }
    const cw = w / row.length;
    row.forEach(([k, v], ci) => {
      const cx = x + cw * ci;
      if (ci) {
        ctx.beginPath();
        ctx.moveTo(cx, ry);
        ctx.lineTo(cx, ry + rh);
        ctx.stroke();
      }
      ctx.font = DB.font('tech', u * 1.35, 400);
      ctx.fillStyle = DB.C.bpDim;
      ctx.textBaseline = 'middle';
      ctx.fillText(k, cx + u * .9, ry + rh / 2);
      ctx.font = DB.font('tech', u * 1.6, 700);
      ctx.fillStyle = DB.C.bpLine;
      let text = String(v || '—');
      const max = cw - u * 6.2;
      while (ctx.measureText(text).width > max && text.length > 1) text = text.slice(0, -2) + '…';
      ctx.fillText(text, cx + u * 5.2, ry + rh / 2);
    });
  });
  ctx.restore();
};

// 蓝图上的红笔批注（楷体，红笔），带一个小箭头指向 (ax,ay)
DB.bpNote = (ctx, F, L, x, y, t, from, align = 'left') => {
  DB.hand(ctx, L, { x, y, t, from, color: DB.C.bpRed, align });
};

// 技术方框：四角有短刻线
DB.techBox = (ctx, x, y, w, h, p, color) => {
  ctx.save();
  DB.ink(ctx, 'main', color);
  DB.poly(ctx, DB.rectPts(x, y, w, h), DB.E.inOut(p));
  if (p > .9) {
    const k = Math.min(w, h) * .12;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = .6;
    for (const [cx, cy, sx, sy] of [[x, y, -1, -1], [x + w, y, 1, -1], [x + w, y + h, 1, 1], [x, y + h, -1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * k * .3, cy);
      ctx.lineTo(cx + sx * k, cy);
      ctx.moveTo(cx, cy + sy * k * .3);
      ctx.lineTo(cx, cy + sy * k);
      ctx.stroke();
    }
  }
  ctx.restore();
};
