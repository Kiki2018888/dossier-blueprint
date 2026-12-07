// 密档蓝图 · 档案面镜头：cover 封面 / profile 人物档案 / document 文件 / telegram 电报 / evidence 线索板 / close 结案
// 每个镜头 = plan（只按字数算时间，node 端也能跑）+ draw（按时间画一帧）。版式按横竖屏分别写死。
DB.Shots = {};
DB.HOLD = 1.4;
DB.finish = (B, s, last) => {
  B.dur = Math.max(last + DB.HOLD, s.say ? DB.Text.readTime(s.say) + .7 : 0, 2.8) + (s.extra || 0);
  return B;
};
const tt = DB.Text.typeTime;

// ───── 档案袋（封面、结案共用）─────────────────────────────
const envGeo = F => {
  if (F.P) {
    const w = F.W * .7;
    const h = w * 1.42;
    return { x: F.cx - w / 2, y: F.cy - h / 2, w, h, rot: -1.5 };
  }
  const h = F.H * .82;
  const w = h * .7;
  return { x: F.W / 2 - w / 2, y: F.H * .455 - h / 2, w, h, rot: -2 };
};
const drawEnvelope = (ctx, t, s, F, B, S, closing) => {
  const g = envGeo(F);
  const en = DB.enter(t, B.in, .8, 'bottom', F.H * .9, 5);
  if (!en.alpha) return;
  DB.local(ctx, g.x + en.dx, g.y + en.dy, g.w, g.h, g.rot + en.rot, () => {
    const E = DB.envelope(ctx, g.w, g.h, { lift: en.lift, seed: 3 });
    const u = E.u;
    const values = [S.case.no, S.coverTitle || s.title, S.case.level, S.case.date];
    values.forEach((v, i) => {
      if (!v) return;
      const L = DB.Text.layout(ctx, v, { kind: 'type', size: u * 3.4, maxW: E.table.w, maxLines: 1, min: u * 2.4 });
      DB.Text.draw(ctx, L, { x: E.table.x, y: E.table.y + E.table.rh * i + E.table.rh * .66, t, typeFrom: closing ? -9 : B.table[i], typed: !closing, jitter: true });
    });
    // 贴上的白标签
    const lp = DB.seg(t, B.label, B.label + .35);
    if (lp > 0) {
      const lb = E.label;
      DB.local(ctx, lb.x, lb.y + (1 - DB.E.out(lp)) * -u * 4, lb.w, lb.h, -.8, () => {
        ctx.globalAlpha = DB.clamp(lp * 2);
        DB.sheet(ctx, lb.w, lb.h, { color: DB.C.card, lift: 1 - DB.E.out(lp), seed: 11 });
        ctx.globalAlpha = 1;
        const main = closing ? (s.line || '') : s.title;
        if (!closing) {
          const LT = DB.Text.layout(ctx, main, { kind: 'serif', weight: 900, size: u * 11, min: u * 6.5, maxW: lb.w * .86, maxLines: 1, track: .08 });
          const ty = s.subtitle ? lb.h * .52 : lb.h * .64;
          const tp = DB.seg(t, B.title, B.title + .5);
          ctx.save();
          ctx.globalAlpha = DB.E.out(tp);
          DB.Text.draw(ctx, LT, { kind: 'serif', weight: 900, x: lb.w / 2, y: ty, align: 'center', t });
          ctx.restore();
          if (s.subtitle) {
            const LS = DB.Text.layout(ctx, s.subtitle, { kind: 'type', size: u * 3.5, maxW: lb.w * .86, maxLines: 1, min: u * 2.6 });
            DB.Text.draw(ctx, LS, { x: lb.w / 2, y: lb.h * .8, align: 'center', t, typeFrom: B.sub, typed: true, jitter: true, color: DB.C.inkSoft });
          }
        } else if (main) {
          const LS = DB.Text.layout(ctx, main, { kind: 'type', weight: 700, size: u * 6.4, maxW: lb.w * .84, maxLines: 2, lineH: 1.3, min: u * 4.4 });
          const y0 = lb.h * .6 - DB.Text.height(LS) / 2 + LS.size * .8;
          DB.Text.draw(ctx, LS, { x: lb.w / 2, y: y0, align: 'center', t, typeFrom: B.sub, typed: true, jitter: true, weight: 700 });
        }
      });
    }
    const stampText = s.stamp || (closing ? '结案' : S.case.level);
    if (stampText) {
      if (closing) DB.stamp(ctx, g.w * .5, g.h * .47, stampText, u * 17, -9, DB.seg(t, B.stamp, B.stamp + .3));
      else DB.stamp(ctx, g.w * .77, g.h * .87, stampText, u * 9.5, -12, DB.seg(t, B.stamp, B.stamp + .3));
    }
  });
};
const planEnvelope = (s, S, closing) => {
  const B = { in: .15 };
  B.table = [];
  let at = closing ? .9 : .85;
  const values = [S.case.no, S.coverTitle || s.title, S.case.level, S.case.date];
  values.forEach(v => {
    B.table.push(at);
    if (!closing) at += tt(v || '') + .08;
  });
  if (closing) {
    B.stamp = 1.05;
    B.label = 1.6;
    B.sub = 2.0;
    B.shakes = [B.stamp + .14];
    return DB.finish(B, s, B.sub + tt(s.line || ''));
  }
  B.label = at + .1;
  B.title = B.label + .3;
  B.sub = B.title + .45;
  B.stamp = B.sub + tt(s.subtitle || '') + .35;
  B.shakes = [B.stamp + .14];
  return DB.finish(B, s, B.stamp + .3);
};
DB.Shots.cover = {
  world: 'dossier',
  plan: (s, F, S) => planEnvelope(s, S, false),
  draw: (ctx, t, s, F, B, S) => drawEnvelope(ctx, t, s, F, B, S, false),
};
DB.Shots.close = {
  world: 'dossier',
  plan: (s, F, S) => planEnvelope(s, S, true),
  draw: (ctx, t, s, F, B, S) => drawEnvelope(ctx, t, s, F, B, S, true),
};

// ───── 人物档案卡 ─────────────────────────────────────────
const profileGeo = F => {
  if (F.P) {
    const w = F.safe.w;
    const h = F.safe.h * .96;
    return { x: F.safe.x, y: F.cy - h / 2, w, h, rot: -1 };
  }
  const w = F.W * .68;
  const h = w * .6;
  return { x: F.W / 2 - w / 2, y: F.H * .5 - h / 2, w, h, rot: -1.2 };
};
DB.Shots.profile = {
  world: 'dossier',
  plan: (s, F, S) => {
    const B = { in: .15, photo: .55, name: 1.0 };
    B.code = B.name + .45;
    let at = B.code + tt(s.code || '') + .15;
    B.fields = (s.fields || []).map(([, v]) => {
      const a = at;
      at += tt(v, 1.6) + .1;
      return a;
    });
    B.note = at + .05;
    at = B.note + tt('备注：' + (s.note || ''), 2) + .1;
    B.redact = at;
    B.underline = at;
    if (/\[\[|\*\*/.test(JSON.stringify(s))) at += .8;
    B.mark = at;
    if (s.mark) at += s.mark.length * .085 + .3;
    B.stamp = s.stamp ? at + .1 : null;
    B.shakes = s.stamp ? [B.stamp + .14] : [];
    return DB.finish(B, s, s.stamp ? B.stamp + .3 : at);
  },
  draw: (ctx, t, s, F, B) => {
    const g = profileGeo(F);
    const en = DB.enter(t, B.in, .75, F.P ? 'bottom' : 'right', F.W, 4);
    if (!en.alpha) return;
    const u = F.u;
    DB.local(ctx, g.x + en.dx, g.y + en.dy, g.w, g.h, g.rot + en.rot, () => {
      const { w, h } = g;
      DB.sheet(ctx, w, h, { color: DB.C.card, lift: en.lift, seed: 4 });
      const pad = F.P ? w * .07 : w * .045;
      // 卡片横线
      ctx.strokeStyle = 'rgba(120,140,160,.22)';
      ctx.lineWidth = 1.2;
      const ruleTop = F.P ? h * .085 : h * .15;
      for (let y = ruleTop + u * 6; y < h - u * 2; y += u * 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(179,48,42,.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, ruleTop);
      ctx.lineTo(w, ruleTop);
      ctx.moveTo(0, ruleTop + 4);
      ctx.lineTo(w, ruleTop + 4);
      ctx.stroke();
      ctx.fillStyle = DB.C.inkSoft;
      ctx.font = DB.font('serif', u * 2, 700);
      ctx.fillText('人 员 档 案', pad, ruleTop - u * 2.2);
      ctx.font = DB.font('type', u * 1.9, 400);
      ctx.fillText('PERSONNEL FILE', pad + u * 15, ruleTop - u * 2.2);
      // 照片 + 回形针
      const ph = F.P
        ? { x: pad, y: ruleTop + u * 3.5, w: w * .42, h: w * .42 * 1.25 }
        : { x: pad, y: ruleTop + u * 4.5, w: w * .27, h: w * .27 * 1.25 };
      const pp = DB.enter(t, B.photo, .55, 'top', F.H * .5, 8);
      if (pp.alpha) {
        DB.local(ctx, ph.x + pp.dx, ph.y + pp.dy, ph.w, ph.h, -2.5 + pp.rot, () => {
          DB.photo(ctx, ph.w, ph.h, s.photo || 'man', DB.strSeed(s.name), pp.lift);
        });
        if (pp.p >= 1) DB.paperclip(ctx, ph.x + ph.w * .22, ph.y - u * 2.2, u * 10, -6);
      }
      // 姓名、代号
      const col = F.P
        ? { x: ph.x + ph.w + w * .06, y: ph.y + u * 5, w: w - ph.w - pad * 2 - w * .06 }
        : { x: ph.x + ph.w + w * .055, y: ph.y + u * 5.5, w: w - ph.w - pad * 2 - w * .055 };
      const LN = DB.Text.layout(ctx, s.name, { kind: 'serif', weight: 900, size: u * 5.6, min: u * 3.8, maxW: col.w, maxLines: F.P ? 2 : 1, track: .06, lineH: 1.2 });
      ctx.save();
      ctx.globalAlpha = DB.E.out(DB.seg(t, B.name, B.name + .4));
      DB.Text.draw(ctx, LN, { kind: 'serif', weight: 900, x: col.x, y: col.y, t });
      ctx.restore();
      let y = col.y + DB.Text.height(LN) - LN.size + u * 5;
      if (s.code) {
        const LC = DB.Text.layout(ctx, s.code, { kind: 'type', size: u * 3, maxW: col.w, maxLines: 1, min: u * 2.2 });
        DB.Text.draw(ctx, LC, { x: col.x, y, t, typeFrom: B.code, typed: true, jitter: true, color: DB.C.red });
        y += u * 3.5;
      }
      // 字段：横屏在右栏，竖屏在照片下方通栏
      const fx = F.P ? pad : col.x;
      const fw = F.P ? w - pad * 2 : col.w;
      let fy = F.P ? ph.y + ph.h + u * 7.5 : y + u * 3.6;
      const rowH = F.P ? u * 5.6 : u * 6;
      const labelW = u * 9.5;
      (s.fields || []).forEach(([k, v], i) => {
        const ap = DB.seg(t, B.fields[i] - .3, B.fields[i]);
        ctx.globalAlpha = ap;
        ctx.fillStyle = DB.C.inkSoft;
        ctx.font = DB.font('serif', u * 2.2, 700);
        ctx.fillText(k, fx, fy);
        ctx.strokeStyle = DB.C.rule;
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(fx + labelW, fy + u * 1.1);
        ctx.lineTo(fx + fw, fy + u * 1.1);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        const LV = DB.Text.layout(ctx, v, { kind: 'type', size: u * 2.9, maxW: fw - labelW, maxLines: 1, min: u * 2.2, speed: 1.6 });
        DB.Text.draw(ctx, LV, { x: fx + labelW, y: fy, t, typeFrom: B.fields[i], typed: true, jitter: true, redactAt: B.redact, underlineAt: B.underline });
        fy += rowH;
      });
      // 备注：照片下方通栏
      if (s.note) {
        const ny = F.P ? fy + u * 1.5 : Math.max(ph.y + ph.h + u * 7, fy + u * 1);
        const LNo = DB.Text.layout(ctx, '备注：' + s.note, { kind: 'type', size: u * 2.7, maxW: (w - pad * 2) * (s.mark && !F.P ? .66 : 1), maxLines: 3, lineH: 1.6, min: u * 2.1, speed: 2 });
        DB.Text.draw(ctx, LNo, { x: pad, y: ny, t, typeFrom: B.note, typed: true, jitter: true, redactAt: B.redact, underlineAt: B.underline });
      }
      if (s.mark) {
        const LM = DB.Text.layout(ctx, s.mark, { kind: 'hand', size: u * 3.8, maxW: F.P ? w * .5 : w * .3, maxLines: 2, lineH: 1.25 });
        ctx.save();
        if (F.P) ctx.translate(col.x, ph.y + ph.h - u * 4);
        else ctx.translate(w - pad - LM.lines[0].width, h - u * 5.5);
        ctx.rotate(-.06);
        DB.hand(ctx, LM, { x: 0, y: 0, t, from: B.mark });
        ctx.restore();
      }
      if (s.stamp) DB.stamp(ctx, F.P ? ph.x + ph.w * .74 : w * .82, F.P ? ph.y + ph.h * .14 : h * .2, s.stamp, u * 6.5, -10, DB.seg(t, B.stamp, B.stamp + .3));
    });
  },
};

// ───── 文件 / 密信 ─────────────────────────────────────────
const docGeo = F => {
  if (F.P) {
    const w = F.safe.w;
    const h = Math.min(F.safe.h * 1.02, w * 1.36);
    return { x: F.safe.x, y: F.cy - h / 2, w, h, rot: 1 };
  }
  const h = F.H * .86;
  const w = h * .78;
  return { x: F.W * .45 - w / 2, y: F.H * .45 - h / 2, w, h, rot: 1.2 };
};
const docBody = s => (s.lines || []).map(l => '　　' + l);
DB.DOC_SPEED = 2.4;
DB.Shots.document = {
  world: 'dossier',
  plan: (s, F, S) => {
    const B = { in: .15, heading: .75 };
    B.meta = B.heading + tt(s.heading, 1.6) + .1;
    let at = B.meta + .3;
    B.lines = docBody(s).map(l => {
      const a = at;
      at += tt(l, DB.DOC_SPEED) + .06;
      return a;
    });
    B.redact = at;
    B.underline = at;
    if (/\[\[|\*\*/.test(JSON.stringify(s.lines))) at += .8;
    B.mark = at;
    if (s.mark) at = B.mark + s.mark.length * .085 + .3;
    B.stamp = s.stamp ? at + .1 : null;
    B.shakes = s.stamp ? [B.stamp + .14] : [];
    return DB.finish(B, s, s.stamp ? B.stamp + .3 : at);
  },
  draw: (ctx, t, s, F, B, S) => {
    const g = docGeo(F);
    const u = F.u;
    const en = DB.enter(t, B.in, .75, 'bottom', F.H, 4);
    if (!en.alpha) return;
    DB.local(ctx, g.x + en.dx, g.y + en.dy, g.w, g.h, g.rot + en.rot, () => {
      const { w, h } = g;
      DB.sheet(ctx, w, h, { lift: en.lift, fold: .5, seed: 8 });
      const pad = w * .1;
      // 抬头
      const LH = DB.Text.layout(ctx, s.heading, { kind: 'type', weight: 700, size: u * 3.6, maxW: w - pad * 2, maxLines: 2, lineH: 1.35, min: u * 2.8, speed: 1.6 });
      DB.Text.draw(ctx, LH, { x: w / 2, y: h * .1, align: 'center', t, typeFrom: B.heading, typed: true, jitter: true, weight: 700 });
      const ry = h * .1 + DB.Text.height(LH) - LH.size + u * 2.6;
      ctx.globalAlpha = DB.seg(t, B.meta - .2, B.meta + .2);
      ctx.strokeStyle = DB.C.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pad, ry);
      ctx.lineTo(w - pad, ry);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, ry + 5);
      ctx.lineTo(w - pad, ry + 5);
      ctx.stroke();
      ctx.globalAlpha = 1;
      const meta = '编号 ' + (S.case.no || '—') + '　　' + (S.case.date || '');
      const LMt = DB.Text.layout(ctx, meta, { kind: 'type', size: u * 2, maxW: w - pad * 2, maxLines: 1 });
      DB.Text.draw(ctx, LMt, { x: w - pad, y: ry + u * 4, align: 'right', t, typeFrom: B.meta, typed: true, color: DB.C.inkSoft });
      // 正文：字号在上下限之间自动取最大能放下的
      let y = ry + u * 9.5;
      const bottom = h * (s.stamp ? .8 : .9);
      const paras = docBody(s);
      const budget = bottom - y;
      const maxS = F.P ? u * 4.6 : u * 4.1;
      const minS = F.P ? u * 2.8 : u * 2.4;
      let size = maxS;
      let Ls;
      for (;;) {
        Ls = paras.map(line => DB.Text.layout(ctx, line, { kind: 'type', size, min: size, maxW: w - pad * 2, maxLines: 99, lineH: 1.85, speed: DB.DOC_SPEED }));
        const total = Ls.reduce((n, L) => n + L.lines.length * L.lineH + size * .4, 0);
        if (total <= budget || size <= minS) break;
        size = Math.max(minS, size * .95);
      }
      Ls.forEach((L, i) => {
        DB.Text.draw(ctx, L, { x: pad, y, t, typeFrom: B.lines[i], typed: true, jitter: true, redactAt: B.redact, underlineAt: B.underline });
        y += L.lines.length * L.lineH + size * .4;
      });
      if (y - size > bottom + 2) DB.issue('文字放不下', '文件正文', '正文超出纸面。请删减 lines');
      if (s.mark && F.P) {
        const LM = DB.Text.layout(ctx, s.mark, { kind: 'hand', size: u * 4.2, maxW: w * .5, maxLines: 1, min: u * 3.2 });
        ctx.save();
        ctx.translate(pad, h * .9);
        ctx.rotate(-.05);
        DB.hand(ctx, LM, { x: 0, y: 0, t, from: B.mark });
        ctx.restore();
      }
      if (s.stamp) DB.stamp(ctx, w * .78, h * .87, s.stamp, u * 6, -8, DB.seg(t, B.stamp, B.stamp + .3));
    });
    // 横屏：红笔批注写在旁边的便条上
    if (s.mark && !F.P) {
      const nw = F.W * .17;
      const nh = F.H * .26;
      const ne = DB.enter(t, B.mark - .55, .5, 'right', F.W * .4, 10);
      if (ne.alpha) {
        DB.local(ctx, F.W * .74 + ne.dx, F.H * .2 + ne.dy, nw, nh, 5 + ne.rot, () => {
          DB.sheet(ctx, nw, nh, { color: DB.C.paperWarm, lift: ne.lift, seed: 9 });
          DB.tape(ctx, nw / 2, 0, nw * .45, u * 3, -3);
          const LM = DB.Text.layout(ctx, s.mark, { kind: 'hand', size: u * 4, maxW: nw * .8, maxLines: 3, lineH: 1.3 });
          DB.hand(ctx, LM, { x: nw * .1, y: nh * .3 + LM.size * .4, t, from: B.mark });
        });
      }
    }
  },
};

// ───── 电报：密码组 + 红笔逐字译出 ─────────────────────────
const groupsOf = s => String(s.code).trim().split(/\s+/);
const telGeo = F => {
  if (F.P) {
    const w = F.safe.w;
    const h = F.safe.h * .9;
    return { x: F.safe.x, y: F.cy - h / 2, w, h, rot: -1, cols: 4 };
  }
  const w = F.W * .8;
  const h = F.H * .62;
  return { x: F.W / 2 - w / 2, y: F.H * .45 - h / 2, w, h, rot: -.8, cols: 8 };
};
DB.Shots.telegram = {
  world: 'dossier',
  plan: (s, F, S) => {
    const B = { in: .15, meta: .8 };
    let at = B.meta + tt((s.from || '') + (s.to || '') + (S.case.date || '')) + .3;
    B.groups = groupsOf(s).map(gr => {
      const a = at;
      at += tt(gr) + .05;
      return a;
    });
    at += .35;
    const chars = [...(s.plain || '')];
    const paired = chars.length === B.groups.length;
    B.decode = B.groups.map((_, i) => at + i * .24);
    if (paired) at += B.groups.length * .24 + .3;
    B.summary = at;
    at += chars.length * .085 + .3;
    B.stamp = s.stamp ? at : null;
    B.shakes = s.stamp ? [B.stamp + .14] : [];
    return DB.finish(B, s, s.stamp ? B.stamp + .3 : at);
  },
  draw: (ctx, t, s, F, B, S) => {
    const g = telGeo(F);
    const u = F.u;
    const en = DB.enter(t, B.in, .75, 'right', F.W, 5);
    if (!en.alpha) return;
    const printed = 'rgba(95,62,40,.82)';
    DB.local(ctx, g.x + en.dx, g.y + en.dy, g.w, g.h, g.rot + en.rot, () => {
      const { w, h } = g;
      DB.sheet(ctx, w, h, { color: DB.C.telegram, lift: en.lift, seed: 12 });
      const pad = F.P ? w * .07 : w * .045;
      ctx.fillStyle = printed;
      ctx.strokeStyle = printed;
      ctx.font = DB.font('serif', u * 6, 900);
      ctx.fillText('电　报', pad, pad + u * 5);
      ctx.font = DB.font('type', u * 1.9, 700);
      ctx.fillText('TELEGRAM', pad + u * 0.3, pad + u * 8.6);
      // 发报 / 收报 / 日期
      const meta = [['发报', s.from], ['收报', s.to], ['日期', S.case.date]];
      const mx = F.P ? pad : pad + u * 30;
      const my = F.P ? pad + u * 14 : pad + u * 1.5;
      let typeAt = B.meta;
      meta.forEach(([k, v], i) => {
        const x = F.P ? mx : mx + i * (w - mx - pad) / 3;
        const y = F.P ? my + i * u * 5 : my + u * 4.2;
        ctx.fillStyle = printed;
        ctx.font = DB.font('serif', u * 2, 700);
        ctx.fillText(k, x, y);
        ctx.beginPath();
        ctx.lineWidth = 1.2;
        ctx.moveTo(x + u * 6, y + u * 1);
        ctx.lineTo(x + (F.P ? w - pad * 2 : (w - mx - pad) / 3 - u * 3), y + u * 1);
        ctx.stroke();
        if (v) {
          const L = DB.Text.layout(ctx, v, { kind: 'type', size: u * 2.7, maxW: F.P ? w - pad * 2 - u * 7 : (w - mx - pad) / 3 - u * 10, maxLines: 1, min: u * 2 });
          DB.Text.draw(ctx, L, { x: x + u * 7, y, t, typeFrom: typeAt, typed: true, jitter: true });
          typeAt += tt(v);
        }
      });
      const top = F.P ? my + u * 15 : pad + u * 13;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad, top);
      ctx.lineTo(w - pad, top);
      ctx.stroke();
      // 码组格
      const groups = groupsOf(s);
      const cols = g.cols;
      const rows = Math.ceil(groups.length / cols);
      const cw = (w - pad * 2) / cols;
      const ch = DB.clamp((h * (F.P ? .62 : .5) - top) / rows, u * 12, u * 17);
      const gy = top + u * 3;
      ctx.lineWidth = 1.1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) ctx.strokeRect(pad + c * cw, gy + r * ch, cw, ch);
      }
      const chars = [...(s.plain || '')];
      const paired = chars.length === groups.length;
      groups.forEach((gr, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const cx = pad + c * cw + cw / 2;
        const L = DB.Text.layout(ctx, gr, { kind: 'type', weight: 700, size: u * 3.7, maxW: cw * .9, maxLines: 1, track: .1 });
        DB.Text.draw(ctx, L, { x: cx, y: gy + r * ch + (paired ? ch * .4 : ch * .6), align: 'center', t, typeFrom: B.groups[i], typed: true, jitter: true, weight: 700 });
        if (paired) {
          const LD = DB.Text.layout(ctx, chars[i], { kind: 'hand', size: u * 4.6, maxW: cw, maxLines: 1 });
          DB.hand(ctx, LD, { x: cx, y: gy + r * ch + ch * .86, align: 'center', t, from: B.decode[i], per: .2 });
        }
      });
      // 译文
      if (s.plain) {
        const sy = gy + rows * ch + u * 7;
        ctx.fillStyle = printed;
        ctx.font = DB.font('serif', u * 2.2, 700);
        ctx.fillText('译文', pad, sy);
        const LS = DB.Text.layout(ctx, '→ ' + s.plain, { kind: 'hand', size: u * 4.6, maxW: w - pad * 2 - u * 8, maxLines: 2, lineH: 1.2 });
        DB.hand(ctx, LS, { x: pad + u * 7, y: sy + u * .6, t, from: B.summary });
      }
      // 印刷页脚
      ctx.fillStyle = printed;
      ctx.strokeStyle = printed;
      ctx.lineWidth = 1.2;
      const fy = h - pad * (F.P ? .8 : .9);
      ctx.beginPath();
      ctx.moveTo(pad, fy - u * 3.6);
      ctx.lineTo(w - pad, fy - u * 3.6);
      ctx.stroke();
      ctx.font = DB.font('serif', u * 1.7, 700);
      const foot = ['收到时间', '译电员', '页次　1 / 1'];
      foot.forEach((f, i) => ctx.fillText(f, pad + i * (w - pad * 2) / 3, fy));
      if (s.stamp) DB.stamp(ctx, w * .82, F.P ? pad + u * 5 : h * .82, s.stamp, u * 5.5, -9, DB.seg(t, B.stamp, B.stamp + .3));
    });
  },
};

// ───── 线索板：散落的照片、便条、车票、剪报，红线串起，落到结论 ─────
const EV = {
  L: {
    2: [[.3, .42, -4], [.62, .47, 3]],
    3: [[.21, .38, -5], [.47, .56, 2], [.72, .36, 4]],
    4: [[.16, .36, -5], [.38, .6, 3], [.58, .32, -2], [.78, .56, 4]],
    concl: { 2: [.83, .74], 3: [.8, .8], 4: [.6, .86] },
    size: .19,
  },
  P: {
    2: [[.3, .24, -4], [.64, .47, 3]],
    3: [[.29, .22, -4], [.65, .35, 3], [.32, .5, -2]],
    4: [[.27, .2, -4], [.67, .265, 3], [.29, .455, -2], [.67, .52, 4]],
    concl: { 2: [.48, .64], 3: [.62, .655], 4: [.46, .675] },
    size: { 2: .38, 3: .36, 4: .32 },
  },
};
const evSize = (kind, base) => ({
  photo: [base, base * 1.22], note: [base * 1.02, base * .86], ticket: [base * 1.15, base * .6], clip: [base * .98, base * 1.12],
}[kind]);
DB.Shots.evidence = {
  world: 'dossier',
  plan: (s, F, S) => {
    const n = s.items.length;
    const B = { items: s.items.map((_, i) => .2 + i * .38) };
    const landed = B.items[n - 1] + .6;
    B.text = s.items.map((it, i) => B.items[i] + .45);
    B.thread = landed + .2;
    B.threadDur = n * .45;
    B.concl = B.thread + B.threadDur - .2;
    B.conclText = B.concl + .5;
    let at = B.conclText + (s.conclusion || '').length * .085 + .2;
    B.circle = at;
    if (s.circle !== undefined) at += .7;
    return DB.finish(B, s, at);
  },
  draw: (ctx, t, s, F, B) => {
    const u = F.u;
    const lay = F.P ? EV.P : EV.L;
    const n = s.items.length;
    const slots = lay[n];
    const base = F.W * (typeof lay.size === 'number' ? lay.size : lay.size[n]);
    const pins = [];
    const rects = [];
    // 先算钉子位置，红线画在纸片下面（只在纸片之间露出），钉子压在最上层
    const pinAt = (i, lifted) => {
      const [sx, sy, rot] = slots[i];
      const [, h] = evSize(s.items[i].kind, base);
      return { x: F.W * sx + Math.sin(rot * Math.PI / 180) * h * .42, y: F.H * sy - Math.cos(rot * Math.PI / 180) * h * .42 };
    };
    {
      const [ccx0, ccy0] = lay.concl[n];
      const chh0 = F.P ? F.H * .085 : F.H * .15;
      const pts = s.items.map((_, i) => pinAt(i));
      if (s.conclusion) pts.push({ x: F.W * ccx0, y: F.H * ccy0 - chh0 * .3 });
      if (t > B.thread) DB.thread(ctx, pts, DB.E.inOut(DB.seg(t, B.thread, B.thread + B.threadDur)), Math.max(2.4, u * .32));
    }
    s.items.forEach((it, i) => {
      const [sx, sy, rot] = slots[i];
      const [w, h] = evSize(it.kind, base);
      const cx = F.W * sx;
      const cy = F.H * sy;
      rects.push({ cx, cy, w, h, rot });
      const en = DB.enter(t, B.items[i], .55, 'top', F.H * .9, rot * 3);
      if (!en.alpha) return;
      DB.local(ctx, cx - w / 2 + en.dx, cy - h / 2 + en.dy, w, h, rot + en.rot, () => {
        DB.Shots.evidence.item(ctx, it, w, h, u, t, B.text[i], en.lift, i);
      });
      const pinPos = { x: cx + Math.sin(rot * Math.PI / 180) * h * .42, y: cy - Math.cos(rot * Math.PI / 180) * h * .42 };
      if (en.p >= 1) pins.push(pinPos);
      else pins.push(null);
    });
    // 结论便条
    const [ccx, ccy] = lay.concl[n];
    const cw = F.P ? F.W * .44 : F.W * .2;
    const chh = F.P ? F.H * .085 : F.H * .15;
    const cen = { x: F.W * ccx, y: F.H * ccy };
    const conclPin = { x: cen.x, y: cen.y - chh * .3 };
    if (s.conclusion) {
      const en = DB.enter(t, B.concl, .45, 'bottom', F.H * .4, -6);
      if (en.alpha) {
        DB.local(ctx, cen.x - cw / 2 + en.dx, cen.y - chh / 2 + en.dy, cw, chh, -2 + en.rot, () => {
          DB.sheet(ctx, cw, chh, { color: DB.C.card, lift: en.lift, seed: 31 });
          const L = DB.Text.layout(ctx, s.conclusion, { kind: 'hand', size: u * 4.4, maxW: cw * .86, maxLines: 2, lineH: 1.2, min: u * 3.4 });
          const y0 = chh / 2 - DB.Text.height(L) / 2 + L.size * .85 + u * .8;
          DB.hand(ctx, L, { x: cw / 2, y: y0, align: 'center', t, from: B.conclText });
        });
      }
    }
    pins.forEach((pp, i) => pp && DB.pin(ctx, pp.x, pp.y, u * 1.2, DB.seg(t, B.items[i] + .5, B.items[i] + .75)));
    if (s.conclusion && t > B.concl + .4) DB.pin(ctx, conclPin.x, conclPin.y, u * 1.2, DB.seg(t, B.concl + .4, B.concl + .6));
    if (s.circle !== undefined && rects[s.circle]) {
      const r = rects[s.circle];
      DB.penCircle(ctx, r.cx, r.cy + u, r.w * .62, r.h * .6, DB.E.inOut(DB.seg(t, B.circle, B.circle + .6)), DB.C.red, Math.max(3, u * .45), s.circle + 5);
    }
  },
  item: (ctx, it, w, h, u, t, at, lift, i) => {
    if (it.kind === 'photo') {
      DB.photo(ctx, w, h, it.subject || 'man', 100 + i, lift);
      if (it.title) {
        const L = DB.Text.layout(ctx, it.title, { kind: 'type', size: u * 2.4, maxW: w * .8, maxLines: 1, min: u * 1.8 });
        const lw = L.lines[0].width + u * 3;
        ctx.save();
        ctx.translate(w / 2, h - u * 3.8);
        ctx.rotate(.03);
        ctx.fillStyle = '#f3efe4';
        ctx.fillRect(-lw / 2, -u * 2.2, lw, u * 4);
        DB.Text.draw(ctx, L, { x: 0, y: u * .8, align: 'center', t, typeFrom: at, typed: true, jitter: true });
        ctx.restore();
      }
      return;
    }
    const colors = { note: '#efe6c8', ticket: '#d8ceaa', clip: '#e3ded2' };
    DB.sheet(ctx, w, h, { color: colors[it.kind], lift, seed: 40 + i });
    const pad = w * .09;
    if (it.kind === 'note') {
      ctx.strokeStyle = 'rgba(110,130,150,.25)';
      ctx.lineWidth = 1;
      for (let y = h * .3; y < h - 4; y += u * 4.6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      if (it.title) {
        ctx.fillStyle = DB.C.inkSoft;
        ctx.font = DB.font('type', u * 2, 700);
        ctx.fillText(it.title, pad, h * .2);
      }
      const L = DB.Text.layout(ctx, it.text || '', { kind: 'hand', size: u * 3.6, maxW: w - pad * 2, maxLines: 3, lineH: 1.28, min: u * 2.8 });
      DB.hand(ctx, L, { x: pad, y: h * .3 + u * 3.6, t, from: at, color: DB.C.ink, per: .05 });
    } else if (it.kind === 'ticket') {
      ctx.fillStyle = DB.C.desk;
      for (let y = u * 1.2; y < h; y += u * 2.4) {
        ctx.beginPath();
        ctx.arc(w * .78, y, u * .45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(80,60,30,.5)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(u * 1.2, u * 1.2, w * .78 - u * 2.4, h - u * 2.4);
      const L = DB.Text.layout(ctx, it.title || '', { kind: 'serif', weight: 900, size: u * 4.2, maxW: w * .66, maxLines: 1, min: u * 2.8 });
      ctx.save();
      ctx.globalAlpha = DB.seg(t, at - .3, at);
      DB.Text.draw(ctx, L, { kind: 'serif', weight: 900, x: w * .39, y: h * .45, align: 'center', t });
      ctx.restore();
      const LT = DB.Text.layout(ctx, it.text || '', { kind: 'type', size: u * 2, maxW: w * .66, maxLines: 2, lineH: 1.3, min: u * 1.6 });
      DB.Text.draw(ctx, LT, { x: w * .39, y: h * .7, align: 'center', t, typeFrom: at, typed: true, jitter: true });
      ctx.save();
      ctx.translate(w * .89, h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = 'rgba(80,60,30,.6)';
      ctx.font = DB.font('type', u * 1.7, 700);
      ctx.textAlign = 'center';
      ctx.fillText('No.' + String(4000 + i * 731).padStart(5, '0'), 0, u * .6);
      ctx.restore();
    } else {
      const L = DB.Text.layout(ctx, it.title || '', { kind: 'serif', weight: 900, size: u * 3.6, maxW: w - pad * 2, maxLines: 2, lineH: 1.2, min: u * 2.6 });
      ctx.save();
      ctx.globalAlpha = DB.seg(t, at - .3, at);
      DB.Text.draw(ctx, L, { kind: 'serif', weight: 900, x: pad, y: pad + L.size, t });
      ctx.restore();
      let y = pad + DB.Text.height(L) + u * 3;
      const LT = DB.Text.layout(ctx, it.text || '', { kind: 'type', size: u * 2.1, maxW: w - pad * 2, maxLines: 3, lineH: 1.5, min: u * 1.7 });
      DB.Text.draw(ctx, LT, { x: pad, y: y + u, t, typeFrom: at, typed: true, jitter: true });
      y += DB.Text.height(LT) + u * 3;
      ctx.fillStyle = 'rgba(60,55,50,.18)';
      const r = DB.rng(i + 7);
      for (; y < h - pad; y += u * 2.3) ctx.fillRect(pad, y, (w - pad * 2) * (.55 + r() * .45), u * .9);
    }
  },
};
