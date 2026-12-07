// 自动检查：联系表 + 问题报告。每次改完 story.json 都跑一遍，按报告修改后再导出。
//   node scripts/check.mjs --html build/film.html --out build/check
// 产出 sheet.png（每个镜头的中段和收尾各一帧）和 report.md。有问题时退出码为 1。
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { withPlayer, decodePng } from './lib/browser.mjs';

const { values } = parseArgs({ options: {
  html: { type: 'string' }, out: { type: 'string', default: 'check' }, step: { type: 'string', default: '0.25' },
  times: { type: 'string' }, chrome: { type: 'string' }, 'no-sandbox': { type: 'boolean' },
} });
if (!values.html) {
  console.error('用法  node scripts/check.mjs --html film.html [--out check] [--times 3.2,7.5] [--no-sandbox]');
  process.exit(2);
}

// 阈值
const LIMIT = {
  red: .07,      // 单帧红色像素占比上限：红色是强调色，不是主色
  shotMin: 3,    // 镜头短于此秒数，观众读不完
  shotMax: 10.5, // 镜头长于此秒数，节奏拖沓
  total: [15, 90],
};

const out = resolve(values.out);
await mkdir(out, { recursive: true });

await withPlayer(values.html, { chrome: values.chrome, noSandbox: values['no-sandbox'] }, async ({ evaluate, duration }) => {
  const step = Number(values.step);
  const shots = await evaluate('window.__shots');
  const issues = [];
  const add = (time, kind, label, detail) => issues.push({ time, kind, label, detail });
  for (let time = 0; time <= duration + 1e-6; time += step) {
    const t = Math.min(time, duration - 1e-3);
    const r = await evaluate('window.__inspect(' + t + ')');
    for (const i of r.issues) add(t, i.kind, r.shot + ' · ' + i.label, i.detail);
    if (r.red > LIMIT.red) add(t, '红色过多', r.shot, '红色占画面 ' + Math.round(r.red * 100) + '%（上限 ' + LIMIT.red * 100 + '%）。减少 ** 强调、印章或红笔批注');
  }
  shots.forEach(s => {
    if (s.dur < LIMIT.shotMin) add(s.from, '镜头太短', s.name, s.dur.toFixed(1) + ' 秒。加 say 或 extra');
    if (s.dur > LIMIT.shotMax) add(s.from, '镜头太长', s.name, s.dur.toFixed(1) + ' 秒。删字，或拆成两个镜头');
  });
  if (duration < LIMIT.total[0] || duration > LIMIT.total[1]) add(0, '全片时长', '整体', duration.toFixed(1) + ' 秒，建议 ' + LIMIT.total.join('–') + ' 秒');

  // 合并连续时刻的同类问题
  const merged = [];
  issues.sort((a, b) => (a.kind + a.label).localeCompare(b.kind + b.label) || a.time - b.time);
  for (const issue of issues) {
    const last = merged[merged.length - 1];
    if (last && last.kind === issue.kind && last.label === issue.label && issue.time - last.to <= step * 1.5) last.to = issue.time;
    else merged.push({ ...issue, from: issue.time, to: issue.time });
  }
  merged.sort((a, b) => a.from - b.from);

  // 联系表：每个镜头的中段 + 收尾定格（收尾最重要：所有元素都该到齐、互不遮挡）
  let times = [];
  shots.forEach(s => times.push(s.from + s.dur * .45, s.from + s.dur - .3));
  if (values.times) times.push(...values.times.split(',').map(Number).filter(Number.isFinite));
  times = [...new Set(times.map(t => Math.min(duration - .01, Math.max(0, +t.toFixed(2)))))].sort((a, b) => a - b).slice(0, 28);
  const portrait = await evaluate('Scene.width < Scene.height');
  const columns = portrait ? 6 : 4;
  const sheet = await evaluate('window.__sheet(' + JSON.stringify(times) + ', ' + columns + ')');
  await writeFile(join(out, 'sheet.png'), decodePng(sheet));

  const lines = ['# 检查报告', '', '时长 ' + duration.toFixed(1) + ' 秒，镜头 ' + shots.length + ' 个，抽检间隔 ' + step + ' 秒。', ''];
  if (!merged.length) lines.push('没有发现问题。仍需打开 sheet.png 逐格看：每个镜头的收尾帧，文字都完整、没有被纸片或印章挡住吗？');
  for (const m of merged) {
    const span = m.from === m.to ? m.from.toFixed(2) : m.from.toFixed(2) + '–' + m.to.toFixed(2);
    lines.push('- [' + span + ' 秒] **' + m.kind + '** · ' + m.label + ' · ' + m.detail);
  }
  lines.push('', '联系表：sheet.png（每镜两帧：中段、收尾）');
  await writeFile(join(out, 'report.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  process.exitCode = merged.length ? 1 : 0;
});
