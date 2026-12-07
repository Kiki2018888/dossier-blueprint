// 密档蓝图 · 导演：画幅、时间线、镜头推移、盖章抖动、转场（同面翻页 / 跨面扫描）、纸条字幕、颗粒。
// Codex 不改这里。

DB.FPS = 30;
DB.TR = { page: .6, scan: .75, fade: .5 };

DB.frame = format => {
  const P = format === '9:16';
  const W = P ? 1080 : 1920;
  const H = P ? 1920 : 1080;
  const u = Math.min(W, H) / 100;
  // 竖屏安全区：避开短视频平台顶部标签、右侧按钮列、底部文案
  const safe = P ? { x: W * .07, y: H * .11, w: W * .81, h: H * .6 } : { x: W * .06, y: H * .08, w: W * .88, h: H * .78 };
  const F = { W, H, P, u, safe, cx: safe.x + safe.w / 2, cy: safe.y + safe.h / 2 };
  F.bp = P
    ? { x: safe.x, y: safe.y + u * 13, w: safe.w, h: safe.h - u * 13 }
    : { x: safe.x, y: safe.y + u * 12.5, w: safe.w, h: safe.h - u * 12.5 };
  F.sub = P ? { x: W * .475, y: H * .765, maxW: W * .8, size: u * 4 } : { x: W / 2, y: H * .935, maxW: W * .7, size: u * 3.3 };
  return F;
};

DB.direct = story => {
  const fmt = story.format || '16:9';
  const F = DB.frame(fmt);
  const cs = { no: '', level: '绝密', date: '', ...(story.case || {}) };
  const coverTitle = (story.shots.find(s => s.type === 'cover') || {}).title;
  let at = 0;
  let fig = 0;
  const timeline = story.shots.map((s, i) => {
    const kind = DB.Shots[s.type];
    const S = { case: cs, index: i + 1, fig: kind.world === 'blueprint' ? ++fig : 0, coverTitle, title: story.title };
    const B = kind.plan(s, F, S);
    const item = { s, S, B, kind, world: kind.world, from: at, dur: B.dur, name: (i + 1) + ' ' + s.type };
    at += B.dur;
    return item;
  });
  const duration = at;
  const find = time => {
    let i = timeline.findIndex(x => time < x.from + x.dur);
    if (i < 0) i = timeline.length - 1;
    return i;
  };

  const camera = (ctx, item, t) => {
    const k = DB.E.inOut(DB.clamp(t / item.dur));
    const s = 1 + .035 * k;
    let sx = 0;
    let sy = 0;
    for (const at of item.B.shakes || []) {
      const d = t - at;
      if (d >= 0 && d < .28) {
        const fall = 1 - d / .28;
        sx += Math.sin(d * 95) * F.u * .55 * fall;
        sy += Math.cos(d * 80) * F.u * .75 * fall;
      }
    }
    ctx.translate(F.W / 2 + sx, F.H / 2 + sy);
    ctx.scale(s, s);
    ctx.translate(-F.W / 2, -F.H / 2);
  };
  const background = (ctx, world) => (world === 'blueprint' ? DB.bpBg(ctx, F.W, F.H) : DB.desk(ctx, F.W, F.H));
  const content = (ctx, item, t) => {
    item.kind.draw(ctx, t, item.s, F, item.B, item.S);
    if (item.world === 'blueprint') {
      DB.titleBlock(ctx, F, { title: item.s.title, no: (cs.no || '—') + '-' + String(item.S.fig).padStart(2, '0'), level: cs.level, date: cs.date }, t);
    }
  };
  const full = (ctx, item, t) => {
    ctx.save();
    camera(ctx, item, t);
    background(ctx, item.world);
    content(ctx, item, t);
    ctx.restore();
  };

  // 纸条字幕
  const subtitle = (ctx, item, t) => {
    if (!item.s.say) return;
    const a = DB.seg(t, .3, .55) * (1 - DB.seg(t, item.dur - .2, item.dur - .02));
    if (a <= 0) return;
    const sub = F.sub;
    const L = DB.Text.layout(ctx, item.s.say, { kind: 'type', size: sub.size, maxW: sub.maxW, maxLines: 2, lineH: 1.45, min: sub.size * .8 });
    const w = Math.max(...L.lines.map(l => l.width)) + sub.size * 2.6;
    const h = DB.Text.height(L) + sub.size * 1.3;
    const x = sub.x - w / 2;
    const y = sub.y - h / 2 + (1 - DB.E.out(DB.seg(t, .3, .55))) * sub.size * .6;
    ctx.save();
    ctx.globalAlpha = a;
    DB.local(ctx, x, y, w, h, -.4, () => {
      DB.sheet(ctx, w, h, { color: DB.C.card, lift: .1, seed: 77 });
      ctx.fillStyle = DB.C.red;
      ctx.fillRect(sub.size * .6, h / 2 - sub.size * .22, sub.size * .44, sub.size * .44);
      L.lines.forEach((line, li) => {
        ctx.font = DB.font('type', L.size, 400);
        ctx.fillStyle = DB.C.ink;
        ctx.textBaseline = 'alphabetic';
        const lx = sub.size * 1.6 + (w - sub.size * 2.2 - line.width) / 2;
        line.glyphs.forEach(g => {
          ctx.fillStyle = g.red ? DB.C.red : DB.C.ink;
          ctx.fillText(g.c, lx + g.x, sub.size * .65 + L.size * .82 + li * L.lineH);
        });
      });
    });
    ctx.restore();
  };

  const draw = (ctx, time) => {
    const i = find(time);
    const item = timeline[i];
    const t = time - item.from;
    const prev = timeline[i - 1];
    const cross = prev && prev.world !== item.world;
    const span = !prev ? 0 : cross ? DB.TR.scan : item.world === 'dossier' ? DB.TR.page : DB.TR.fade;
    if (!prev || t >= span) {
      full(ctx, item, t);
    } else if (cross) {
      // 扫描线转场：一道亮线扫过，后面是另一面
      const e = DB.E.inOut(t / span);
      const n = DB.issues.length;
      full(ctx, prev, prev.dur);
      DB.issues.length = n;
      ctx.save();
      ctx.beginPath();
      if (F.P) ctx.rect(0, 0, F.W, F.H * e);
      else ctx.rect(0, 0, F.W * e, F.H);
      ctx.clip();
      full(ctx, item, t);
      ctx.restore();
      ctx.save();
      const glow = item.world === 'blueprint' ? DB.C.scan : '#fff2d6';
      const pos = (F.P ? F.H : F.W) * e;
      const g = F.P ? ctx.createLinearGradient(0, pos - 60, 0, pos + 12) : ctx.createLinearGradient(pos - 60, 0, pos + 12, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(.8, glow + '88');
      g.addColorStop(.92, '#ffffff');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.globalCompositeOperation = 'screen';
      if (F.P) ctx.fillRect(0, pos - 60, F.W, 72);
      else ctx.fillRect(pos - 60, 0, 72, F.H);
      ctx.restore();
    } else {
      // 同一面：旧内容滑走（档案）或淡出（蓝图），新内容按自己的入场动画进来
      const e = DB.E.in(t / span);
      ctx.save();
      camera(ctx, item, t);
      background(ctx, item.world);
      ctx.save();
      if (item.world === 'dossier') {
        ctx.translate(-F.W * .7 * e, F.H * .05 * e);
        ctx.globalAlpha = 1 - e * .3;
      } else ctx.globalAlpha = 1 - DB.E.out(t / span);
      const n = DB.issues.length;
      content(ctx, prev, prev.dur);
      DB.issues.length = n;
      ctx.restore();
      content(ctx, item, t);
      ctx.restore();
    }
    subtitle(ctx, item, t);
    DB.grain(ctx, F.W, F.H, Math.round(time * DB.FPS), item.world === 'blueprint' ? .035 : .05);
  };

  return {
    title: story.title, width: F.W, height: F.H, duration, fps: DB.FPS, F,
    shots: timeline.map(x => ({ from: x.from, name: x.name, dur: x.dur, world: x.world })),
    shotAt: time => timeline[find(time)].name,
    draw,
  };
};
