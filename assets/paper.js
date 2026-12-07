// 密档蓝图 · 档案面部件：桌面、纸张、档案袋、照片、印章、回形针、图钉、红线、胶带。
// 每个部件都只接受内容和进度，形状、颜色、阴影由这里决定。

// 桌面：深色台面 + 左上台灯光斑 + 暗角（缓存整帧）
DB.desk = (ctx, W, H) => {
  const bg = DB.cached('desk' + W + 'x' + H, () => {
    const c = DB.canvas(W, H);
    const g = c.getContext('2d');
    g.fillStyle = DB.C.desk;
    g.fillRect(0, 0, W, H);
    // 木纹：极淡的长条
    const r = DB.rng(21);
    for (let i = 0; i < 90; i++) {
      const y = r() * H;
      g.strokeStyle = 'rgba(' + (r() < .5 ? '0,0,0' : '255,235,200') + ',' + (.025 + r() * .03) + ')';
      g.lineWidth = 1 + r() * 3;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= W; x += W / 8) g.lineTo(x, y + Math.sin(x / W * 6 + i) * 6 * r());
      g.stroke();
    }
    // 台灯光斑
    const lx = W * .34;
    const ly = H * .3;
    const lamp = g.createRadialGradient(lx, ly, 0, lx, ly, Math.max(W, H) * .78);
    lamp.addColorStop(0, 'rgba(255,214,150,.20)');
    lamp.addColorStop(.45, 'rgba(255,200,130,.07)');
    lamp.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lamp;
    g.fillRect(0, 0, W, H);
    // 暗角
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .6);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = .5;
    g.fillStyle = g.createPattern(DB.paperTile(), 'repeat');
    g.fillRect(0, 0, W, H);
    return c;
  });
  ctx.drawImage(bg, 0, 0);
};

// 阴影：纸张离桌面的高度 lift（0=贴桌，1=刚落下）
DB.shadow = (ctx, lift = 0) => {
  ctx.shadowColor = 'rgba(0,0,0,' + (.42 + lift * .1) + ')';
  ctx.shadowBlur = 18 + lift * 40;
  ctx.shadowOffsetX = 5 + lift * 14;
  ctx.shadowOffsetY = 9 + lift * 22;
};
DB.noShadow = ctx => {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
};

// 纸张（在局部坐标里调用）。opts: color, lift, fold, holes, seed
DB.sheet = (ctx, w, h, o = {}) => {
  ctx.save();
  DB.shadow(ctx, o.lift || 0);
  ctx.fillStyle = o.color || DB.C.paper;
  ctx.fillRect(0, 0, w, h);
  DB.noShadow(ctx);
  // 纤维纹理
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = .55;
  ctx.save();
  ctx.translate(-(o.seed || 0) * 37 % 384, -(o.seed || 0) * 53 % 384);
  ctx.fillStyle = ctx.createPattern(DB.paperTile(), 'repeat');
  ctx.fillRect((o.seed || 0) * 37 % 384, (o.seed || 0) * 53 % 384, w, h);
  ctx.restore();
  // 边缘泛黄
  ctx.globalAlpha = 1;
  const edge = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .62);
  edge.addColorStop(0, 'rgba(255,255,255,0)');
  edge.addColorStop(1, 'rgba(150,115,60,.22)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  if (o.fold) {
    const fy = h * o.fold;
    const gr = ctx.createLinearGradient(0, fy - 6, 0, fy + 6);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(.5, 'rgba(90,70,40,.16)');
    gr.addColorStop(.52, 'rgba(255,255,255,.25)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, fy - 6, w, 12);
  }
  if (o.holes) {
    ctx.fillStyle = DB.C.desk;
    for (const k of [.22, .5, .78]) {
      ctx.beginPath();
      ctx.arc(w * .045, h * k, Math.min(w, h) * .012, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
};

// 档案袋：牛皮纸、印刷表格、两颗纽扣和缠绕的棉线。label: 标签区 {x,y,w,h}（局部，0-1）
DB.envelope = (ctx, w, h, o = {}) => {
  const C = DB.C;
  ctx.save();
  DB.shadow(ctx, o.lift || 0);
  ctx.fillStyle = C.kraft;
  ctx.fillRect(0, 0, w, h);
  DB.noShadow(ctx);
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = .9;
  ctx.fillStyle = ctx.createPattern(DB.paperTile(), 'repeat');
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  // 斑驳
  const r = DB.rng(o.seed || 3);
  for (let i = 0; i < 26; i++) {
    const gx = r() * w;
    const gy = r() * h;
    const rad = 20 + r() * 90;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
    g.addColorStop(0, 'rgba(120,80,30,' + (.05 + r() * .08) + ')');
    g.addColorStop(1, 'rgba(120,80,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
  // 封口翻盖
  const flapH = h * .12;
  ctx.fillStyle = C.kraftLight;
  ctx.globalAlpha = .55;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, flapH * .7);
  ctx.quadraticCurveTo(w / 2, flapH * 1.25, 0, flapH * .7);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(90,60,25,.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, flapH * .7);
  ctx.quadraticCurveTo(w / 2, flapH * 1.25, w, flapH * .7);
  ctx.stroke();
  // 印刷的表头与表格
  const ink = 'rgba(80,45,20,.62)';
  const u = w / 100;
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.font = DB.font('serif', u * 7.2, 700);
  ctx.textAlign = 'center';
  ctx.fillText('档　案　袋', w / 2, h * .205);
  ctx.textAlign = 'left';
  const tx = u * 8;
  const tw = w - u * 16;
  const ty = h * .245;
  const rows = [['档号', o.no || ''], ['名称', ''], ['密级', o.level || ''], ['日期', o.date || '']];
  const rh = h * .056;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(tx, ty, tw, rh * rows.length);
  rows.forEach(([label], i) => {
    if (i) {
      ctx.beginPath();
      ctx.moveTo(tx, ty + rh * i);
      ctx.lineTo(tx + tw, ty + rh * i);
      ctx.stroke();
    }
    ctx.font = DB.font('serif', u * 3.6, 700);
    ctx.fillText(label, tx + u * 2.4, ty + rh * i + rh * .64);
  });
  ctx.beginPath();
  ctx.moveTo(tx + u * 13, ty);
  ctx.lineTo(tx + u * 13, ty + rh * rows.length);
  ctx.stroke();
  // 纽扣与棉线（右下）
  const b1 = { x: w * .5, y: h * .835 };
  const b2 = { x: w * .5, y: h * .93 };
  ctx.strokeStyle = '#efe6d2';
  ctx.lineWidth = u * .55;
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(b1.x + (k - 1) * u * .8, b1.y);
    ctx.bezierCurveTo(b1.x + u * 9, b1.y + u * 4, b2.x - u * 9, b2.y - u * 4, b2.x + (k - 1) * u * .6, b2.y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(b2.x, b2.y);
  ctx.bezierCurveTo(b2.x + u * 6, b2.y + u * 8, b2.x - u * 14, b2.y + u * 9, b2.x - u * 20, b2.y + u * 6);
  ctx.stroke();
  for (const b of [b1, b2]) {
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath();
    ctx.arc(b.x + 2, b.y + 3, u * 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b89463';
    ctx.beginPath();
    ctx.arc(b.x, b.y, u * 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,50,20,.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#6e4f26';
    ctx.beginPath();
    ctx.arc(b.x, b.y, u * .7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return { table: { x: tx + u * 15, y: ty, w: tw - u * 17, rh }, label: { x: tx, y: h * .52, w: tw, h: h * .23 }, u };
};

// 印章：双线方框、红色、斑驳。返回缓存画布。
DB.stampImage = (text, size) => DB.cached('stamp' + text + size, () => {
  const latin = !/[一-鿿]/.test(text);
  const fs = latin ? size * .62 : size * .78;
  const font = DB.font(latin ? 'head' : 'serif', fs, 900);
  const probe = DB.canvas(10, 10).getContext('2d');
  probe.font = font;
  const track = latin ? fs * .12 : fs * .22;
  const chars = [...text];
  const textW = chars.reduce((s, c) => s + probe.measureText(c).width, 0) + track * (chars.length - 1);
  const padX = size * .42;
  const w = textW + padX * 2;
  const h = size * 1.32;
  const c = DB.canvas(w + 20, h + 20);
  const g = c.getContext('2d');
  g.translate(10, 10);
  g.strokeStyle = g.fillStyle = DB.C.red;
  g.lineWidth = size * .085;
  g.strokeRect(0, 0, w, h);
  g.lineWidth = size * .03;
  g.strokeRect(size * .12, size * .12, w - size * .24, h - size * .24);
  g.font = font;
  g.textBaseline = 'middle';
  let x = padX;
  for (const ch of chars) {
    g.fillText(ch, x, h / 2 + fs * (latin ? .04 : .02));
    x += g.measureText(ch).width + track;
  }
  // 斑驳：打孔 + 边缘缺墨
  g.globalCompositeOperation = 'destination-out';
  const r = DB.rng(DB.strSeed(text) + size);
  for (let i = 0; i < 900; i++) {
    g.globalAlpha = .25 + r() * .75;
    const rr = r() < .9 ? r() * size * .02 + .4 : r() * size * .07;
    g.beginPath();
    g.arc(r() * w, r() * h, rr, 0, Math.PI * 2);
    g.fill();
  }
  const fade = g.createLinearGradient(0, 0, w, h);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(.7, 'rgba(0,0,0,.05)');
  fade.addColorStop(1, 'rgba(0,0,0,.45)');
  g.globalAlpha = 1;
  g.fillStyle = fade;
  g.fillRect(0, 0, w, h);
  return c;
});
// p: 0→1 盖章进度（前 0.25 秒砸下）。返回是否已落章（用来触发镜头抖动）
DB.stamp = (ctx, cx, cy, text, size, rot, p) => {
  if (p <= 0) return;
  const img = DB.stampImage(text, size);
  const s = DB.E.slam(DB.clamp(p));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot * Math.PI / 180);
  ctx.scale(s, s);
  ctx.globalAlpha = DB.clamp(p * 3) * .9;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();
};

// 照片：灰度、颗粒、白边。subject: man | woman | building | harbor | street | none
DB.photoImage = (w, h, subject, seed) => DB.cached('photo' + [w, h, subject, seed].join('/'), () => {
  const c = DB.canvas(w, h);
  const g = c.getContext('2d');
  const r = DB.rng(seed);
  const b = Math.round(Math.min(w, h) * .055);
  g.fillStyle = '#eee8da';
  g.fillRect(0, 0, w, h);
  const iw = w - b * 2;
  const ih = h - b * 2;
  g.save();
  g.translate(b, b);
  g.beginPath();
  g.rect(0, 0, iw, ih);
  g.clip();
  const sky = g.createLinearGradient(0, 0, 0, ih);
  sky.addColorStop(0, '#bdb6a7');
  sky.addColorStop(1, '#6f6a60');
  g.fillStyle = sky;
  g.fillRect(0, 0, iw, ih);
  const dark = '#24221f';
  const mid = '#4a4640';
  const U = Math.min(iw, ih) / 100;
  if (subject === 'man' || subject === 'woman') {
    // 背景：模糊的墙与窗
    g.filter = 'blur(' + U * 2.2 + 'px)';
    g.fillStyle = '#8f897d';
    g.fillRect(iw * .62, 0, iw * .3, ih * .55);
    g.fillStyle = '#5b574f';
    g.fillRect(0, ih * .7, iw, ih * .3);
    g.filter = 'none';
    const cx = iw * .46;
    g.fillStyle = dark;
    // 肩
    g.beginPath();
    g.moveTo(cx - U * 46, ih);
    g.bezierCurveTo(cx - U * 44, ih * .74, cx - U * 26, ih * .66, cx - U * 8, ih * .64);
    g.lineTo(cx + U * 12, ih * .64);
    g.bezierCurveTo(cx + U * 30, ih * .66, cx + U * 44, ih * .74, cx + U * 48, ih);
    g.fill();
    // 颈
    g.fillStyle = '#3a3733';
    g.fillRect(cx - U * 7, ih * .5, U * 14, ih * .18);
    // 头
    const hx = cx + U;
    const hy = ih * .4;
    const face = g.createLinearGradient(hx - U * 14, 0, hx + U * 14, 0);
    face.addColorStop(0, '#77716a');
    face.addColorStop(.55, '#4d4943');
    face.addColorStop(1, '#2a2825');
    g.fillStyle = face;
    g.beginPath();
    g.ellipse(hx, hy, U * 13.5, U * 17, 0, 0, Math.PI * 2);
    g.fill();
    if (subject === 'man') {
      // 礼帽
      g.fillStyle = '#1c1b19';
      g.beginPath();
      g.ellipse(hx, hy - U * 11, U * 25, U * 5.2, -.05, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(hx - U * 15, hy - U * 12);
      g.bezierCurveTo(hx - U * 15, hy - U * 33, hx + U * 15, hy - U * 33, hx + U * 15, hy - U * 12);
      g.fill();
      g.fillStyle = '#3d3a35';
      g.fillRect(hx - U * 15, hy - U * 16, U * 30, U * 3.4);
      // 风衣领
      g.fillStyle = '#34312d';
      g.beginPath();
      g.moveTo(cx - U * 10, ih * .64);
      g.lineTo(cx - U * 2, ih * .86);
      g.lineTo(cx - U * 18, ih * .78);
      g.fill();
      g.beginPath();
      g.moveTo(cx + U * 14, ih * .64);
      g.lineTo(cx + U * 4, ih * .86);
      g.lineTo(cx + U * 22, ih * .78);
      g.fill();
    } else {
      // 短发
      g.fillStyle = '#1d1c1a';
      g.beginPath();
      g.moveTo(hx - U * 16, hy + U * 8);
      g.bezierCurveTo(hx - U * 20, hy - U * 26, hx + U * 20, hy - U * 26, hx + U * 16, hy + U * 8);
      g.bezierCurveTo(hx + U * 12, hy - U * 6, hx - U * 4, hy - U * 12, hx - U * 12, hy - U * 2);
      g.lineTo(hx - U * 13, hy + U * 10);
      g.fill();
      g.fillStyle = '#d8d2c4';
      g.beginPath();
      g.arc(hx + U * 12.5, hy + U * 8, U * 1.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5f5a52';
      g.beginPath();
      g.moveTo(cx - U * 9, ih * .64);
      g.lineTo(cx + U, ih * .76);
      g.lineTo(cx + U * 12, ih * .64);
      g.fill();
    }
  } else if (subject === 'building') {
    g.fillStyle = '#9a9488';
    g.fillRect(0, 0, iw, ih);
    g.fillStyle = '#4c4842';
    g.fillRect(iw * .08, ih * .1, iw * .84, ih * .95);
    g.fillStyle = '#3a3733';
    g.fillRect(iw * .05, ih * .08, iw * .9, ih * .05);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const lit = row === 1 && col === 2;
        g.fillStyle = lit ? '#e4dccb' : '#26241f';
        g.fillRect(iw * (.16 + col * .19), ih * (.2 + row * .19), iw * .1, ih * .12);
        if (lit) {
          g.fillStyle = '#3a3733';
          g.fillRect(iw * (.16 + col * .19) + iw * .045, ih * (.2 + row * .19) + ih * .03, iw * .025, ih * .09);
        }
      }
    }
    g.fillStyle = '#1f1d1a';
    g.fillRect(iw * .44, ih * .82, iw * .12, ih * .2);
  } else if (subject === 'harbor') {
    g.fillStyle = '#a9a396';
    g.fillRect(0, 0, iw, ih * .6);
    g.fillStyle = '#5c584f';
    g.fillRect(0, ih * .6, iw, ih * .4);
    g.strokeStyle = 'rgba(220,214,200,.35)';
    g.lineWidth = U * .6;
    for (let i = 0; i < 9; i++) {
      const y = ih * (.64 + i * .04);
      g.beginPath();
      g.moveTo(r() * iw * .3, y);
      g.lineTo(iw * (.5 + r() * .5), y);
      g.stroke();
    }
    g.fillStyle = mid;
    g.filter = 'blur(' + U * .8 + 'px)';
    g.beginPath();
    g.moveTo(iw * .18, ih * .6);
    g.lineTo(iw * .86, ih * .6);
    g.lineTo(iw * .8, ih * .52);
    g.lineTo(iw * .58, ih * .52);
    g.lineTo(iw * .56, ih * .42);
    g.lineTo(iw * .44, ih * .42);
    g.lineTo(iw * .43, ih * .52);
    g.lineTo(iw * .22, ih * .52);
    g.fill();
    g.fillRect(iw * .48, ih * .3, iw * .03, ih * .12);
    g.filter = 'none';
    g.strokeStyle = dark;
    g.lineWidth = U * 1.2;
    g.beginPath();
    g.moveTo(iw * .9, ih * .62);
    g.lineTo(iw * .9, ih * .12);
    g.lineTo(iw * .55, ih * .18);
    g.moveTo(iw * .9, ih * .12);
    g.lineTo(iw * 1.02, ih * .16);
    g.stroke();
    g.lineWidth = U * .5;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.moveTo(iw * .9, ih * (.15 + i * .065));
      g.lineTo(iw * .86, ih * (.18 + i * .065));
      g.stroke();
    }
    g.beginPath();
    g.moveTo(iw * .62, ih * .17);
    g.lineTo(iw * .62, ih * .36);
    g.stroke();
  } else if (subject === 'street') {
    g.fillStyle = '#7f7a70';
    g.fillRect(0, 0, iw, ih);
    g.fillStyle = '#3c3934';
    g.fillRect(0, ih * .66, iw, ih * .34);
    const glow = g.createRadialGradient(iw * .3, ih * .2, 0, iw * .3, ih * .2, iw * .4);
    glow.addColorStop(0, 'rgba(240,234,220,.9)');
    glow.addColorStop(1, 'rgba(240,234,220,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, iw, ih);
    g.fillStyle = dark;
    g.fillRect(iw * .29, ih * .22, U * 2.2, ih * .5);
    g.fillRect(iw * .26, ih * .17, U * 8, U * 4);
    // 远处撑伞人
    g.fillStyle = '#1d1c1a';
    const px = iw * .66;
    g.beginPath();
    g.ellipse(px, ih * .44, U * 11, U * 5, 0, Math.PI, 0);
    g.fill();
    g.fillRect(px - U * 3.2, ih * .44, U * 6.4, ih * .24);
    g.fillRect(px - U * .4, ih * .38, U * .8, ih * .08);
    g.strokeStyle = 'rgba(200,195,185,.25)';
    g.lineWidth = U * .4;
    for (let i = 0; i < 30; i++) {
      const x = r() * iw;
      const y = r() * ih;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - U, y + U * 5);
      g.stroke();
    }
  } else {
    g.fillStyle = '#9c968a';
    g.fillRect(0, 0, iw, ih);
    g.strokeStyle = 'rgba(40,38,34,.25)';
    g.lineWidth = U * .6;
    for (let i = -10; i < 20; i++) {
      g.beginPath();
      g.moveTo(i * U * 9, 0);
      g.lineTo(i * U * 9 + ih, ih);
      g.stroke();
    }
  }
  // 颗粒、暗角、对比
  const img = g.getImageData(0, 0, iw, ih);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - .5) * 34;
    const v = Math.max(0, Math.min(255, (img.data[i] * .3 + img.data[i + 1] * .59 + img.data[i + 2] * .11 - 128) * 1.12 + 128 + n));
    img.data[i] = v + 6;
    img.data[i + 1] = v + 3;
    img.data[i + 2] = v - 4;
  }
  g.putImageData(img, 0, 0);
  const v = g.createRadialGradient(iw / 2, ih / 2, Math.min(iw, ih) * .3, iw / 2, ih / 2, Math.hypot(iw, ih) * .58);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,.42)');
  g.fillStyle = v;
  g.fillRect(0, 0, iw, ih);
  g.restore();
  return c;
});
DB.photo = (ctx, w, h, subject, seed, lift = 0) => {
  ctx.save();
  DB.shadow(ctx, lift);
  ctx.fillStyle = '#eee8da';
  ctx.fillRect(0, 0, w, h);
  DB.noShadow(ctx);
  ctx.drawImage(DB.photoImage(Math.round(w), Math.round(h), subject, seed), 0, 0, w, h);
  ctx.restore();
};

// 回形针（竖直，x,y 为顶端中心）
DB.paperclip = (ctx, x, y, len, rot = 0) => {
  const wd = len * .26;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot * Math.PI / 180);
  ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-wd * .25, len * .62);
    ctx.lineTo(-wd * .25, wd * .25);
    ctx.arc(0, wd * .25, wd * .25, Math.PI, 0);
    ctx.lineTo(wd * .25, len * .78);
    ctx.arc(-wd * .05, len * .78, wd * .3, 0, Math.PI);
    ctx.lineTo(-wd * .35, wd * .4);
    ctx.arc(0, wd * .4, wd * .35, Math.PI, 0);
    ctx.lineTo(wd * .35, len * .55);
  };
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 3;
  ctx.strokeStyle = '#7d8388';
  ctx.lineWidth = len * .045;
  path();
  ctx.stroke();
  DB.noShadow(ctx);
  ctx.strokeStyle = 'rgba(235,240,245,.7)';
  ctx.lineWidth = len * .014;
  ctx.translate(-len * .008, -len * .008);
  path();
  ctx.stroke();
  ctx.restore();
};

// 图钉
DB.pin = (ctx, x, y, r, p = 1) => {
  if (p <= 0) return;
  const s = DB.E.back(DB.clamp(p));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath();
  ctx.arc(r * .35, r * .5, r, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r);
  g.addColorStop(0, '#e2665a');
  g.addColorStop(1, DB.C.redDeep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

// 红线：经过若干点，带下垂；p 为画出进度（按段平均）
DB.thread = (ctx, pts, p, width) => {
  if (p <= 0 || pts.length < 2) return;
  const segs = pts.length - 1;
  const draw = (dx, dy, color, lw) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x + dx, pts[0].y + dy);
    for (let i = 0; i < segs; i++) {
      const k = DB.clamp(p * segs - i);
      if (k <= 0) break;
      const a = pts[i];
      const b = pts[i + 1];
      const sag = Math.hypot(b.x - a.x, b.y - a.y) * .06;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + sag;
      const n = 20;
      for (let j = 1; j <= n * k; j++) {
        const tt = j / n;
        const x = (1 - tt) ** 2 * a.x + 2 * (1 - tt) * tt * mx + tt * tt * b.x;
        const y = (1 - tt) ** 2 * a.y + 2 * (1 - tt) * tt * my + tt * tt * b.y;
        ctx.lineTo(x + dx, y + dy);
      }
    }
    ctx.stroke();
  };
  ctx.save();
  draw(3, 5, 'rgba(0,0,0,.35)', width);
  draw(0, 0, DB.C.red, width);
  ctx.restore();
};

// 半透明胶带
DB.tape = (ctx, cx, cy, w, h, rot) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot * Math.PI / 180);
  ctx.fillStyle = 'rgba(232,226,200,.62)';
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  for (let i = 0; i <= 6; i++) ctx.lineTo(-w / 2 + w * i / 6, -h / 2 + (i % 2 ? 2 : -1));
  ctx.lineTo(w / 2, h / 2);
  for (let i = 6; i >= 0; i--) ctx.lineTo(-w / 2 + w * i / 6, h / 2 + (i % 2 ? -2 : 1));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

// 纸张入场：从画外滑入并落定。返回 {dx, dy, rot, lift, alpha}
DB.enter = (t, at, dur = .7, from = 'bottom', dist = 900, rot0 = 6) => {
  const p = DB.seg(t, at, at + dur);
  const e = DB.E.out(p);
  const dirs = { bottom: [0, 1], right: [1, 0], left: [-1, 0], top: [0, -1] };
  const [ux, uy] = dirs[from];
  return {
    dx: ux * dist * (1 - e), dy: uy * dist * (1 - e),
    rot: rot0 * (1 - e), lift: 1 - DB.E.out(DB.seg(t, at + dur * .6, at + dur + .15)), alpha: p > 0 ? 1 : 0, p,
  };
};
