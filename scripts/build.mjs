// 构建：校验 story.json → 打印时间线 → 生成可离线播放的 HTML。
//   node scripts/build.mjs --story story.json --out build/film.html
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createContext, Script } from 'node:vm';

const { values } = parseArgs({ options: {
  story: { type: 'string' }, out: { type: 'string' }, 'check-only': { type: 'boolean' },
} });
if (!values.story || (!values.out && !values['check-only'])) {
  console.error('用法  node scripts/build.mjs --story story.json --out build/film.html');
  console.error('只校验  node scripts/build.mjs --story story.json --check-only');
  process.exit(2);
}

export const LIBS = ['core.js', 'paper.js', 'blueprint.js', 'schema.js', 'shots-dossier.js', 'shots-blueprint.js', 'director.js'];
const readAsset = name => readFile(new URL('../assets/' + name, import.meta.url), 'utf8');
const [template, raw, ...libs] = await Promise.all([readAsset('player.html'), readFile(values.story, 'utf8'), ...LIBS.map(readAsset)]);

let story;
try {
  story = JSON.parse(raw);
} catch (error) {
  const m = /position (\d+)/.exec(error.message);
  let where = '';
  if (m) {
    const before = raw.slice(0, Number(m[1]));
    where = '（第 ' + before.split('\n').length + ' 行附近）';
  }
  console.error('story.json 不是合法 JSON' + where + '：' + error.message);
  console.error('常见原因：中文引号“”当成了英文引号、最后一项后面多了逗号、字符串里有未转义的换行');
  process.exit(1);
}

const source = libs.join('\n\n');
const context = createContext({ console });
new Script(source + '\n;globalThis.__api = { validateStory, direct: DB.direct };', { filename: 'engine' }).runInContext(context);
const { errors, warnings } = context.__api.validateStory(story);
if (errors.length) {
  console.error('剧本有 ' + errors.length + ' 处错误，先改完再构建：\n');
  errors.forEach(e => console.error('  ✗ ' + e));
  process.exit(1);
}
const scene = context.__api.direct(story);
const pad = (s, n) => String(s) + ' '.repeat(Math.max(0, n - [...String(s)].reduce((w, c) => w + (/[^\x00-\xff]/.test(c) ? 2 : 1), 0)));
console.log('《' + story.title + '》 ' + (story.format || '16:9') + '  共 ' + scene.duration.toFixed(1) + ' 秒，' + scene.shots.length + ' 个镜头\n');
console.log('  ' + pad('镜头', 14) + pad('面', 6) + pad('开始', 8) + pad('时长', 7) + '字幕');
scene.shots.forEach((s, i) => {
  const say = story.shots[i].say || '—';
  console.log('  ' + pad(s.name, 14) + pad(s.world === 'blueprint' ? '蓝图' : '档案', 6) + pad(s.from.toFixed(1) + 's', 8) + pad(s.dur.toFixed(1) + 's', 7) + say);
});
if (warnings.length) {
  console.log('\n提醒（不阻止构建，但请认真看）：');
  warnings.forEach(w => console.log('  ! ' + w));
}
if (scene.duration > 90) console.log('  ! 全片超过 90 秒。短视频建议 30–60 秒，删镜头或删字');
if (values['check-only']) process.exit(0);

const inject = source + '\n\nconst STORY = ' + JSON.stringify(story) + ';\nconst Scene = DB.direct(STORY);';
const html = template.replace('/*__DB_SOURCE__*/', () => inject.replace(/<\/script/gi, '<\\/script'));
const out = resolve(values.out);
await mkdir(dirname(out), { recursive: true });
await writeFile(out, html, 'utf8');
console.log('\n已生成 ' + out);
