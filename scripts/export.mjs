import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { withPlayer } from './lib/browser.mjs';

const { values } = parseArgs({ options: {
  html: { type: 'string' }, out: { type: 'string' }, fps: { type: 'string', default: '30' },
  chrome: { type: 'string' }, ffmpeg: { type: 'string' }, times: { type: 'string' },
  'no-sandbox': { type: 'boolean' },
} });
if (!values.html || !values.out) {
  console.error('用法  node scripts/export.mjs --html film.html --out film.mp4 [--fps 30] [--chrome PATH] [--ffmpeg PATH]');
  console.error('关键帧  node scripts/export.mjs --html film.html --times 1,4,8 --out frames');
  process.exit(2);
}

const out = resolve(values.out);
const fps = Number(values.fps);
if (!Number.isInteger(fps) || fps < 1 || fps > 120) throw new Error('fps 应为 1 至 120 的整数');
if (values.times === undefined && !out.toLowerCase().endsWith('.mp4')) throw new Error('视频输出路径需以 .mp4 结尾');

// 视频帧用 JPEG 传输（颗粒纹理让 PNG 很大、很慢），单帧导出仍用 PNG
async function frameAt(evaluate, time, type = 'png') {
  const url = await evaluate('window.captureFrameAt(' + time + ', "' + type + '")');
  const head = 'data:image/' + type + ';base64,';
  if (typeof url !== 'string' || !url.startsWith(head)) throw new Error('截帧失败 ' + time);
  return Buffer.from(url.slice(head.length), 'base64');
}

async function stills(evaluate, duration) {
  const times = values.times.split(',').map(value => value.trim() === '' ? NaN : Number(value));
  if (times.some(t => !Number.isFinite(t) || t < 0 || t > duration)) {
    throw new Error('关键帧时间须在 0 到 ' + duration + ' 秒之间');
  }
  await mkdir(out, { recursive: true });
  for (const [i, t] of times.entries()) {
    const frame = await frameAt(evaluate, t);
    const name = String(i + 1).padStart(2, '0') + '_' + t.toFixed(3) + 's.png';
    await writeFile(join(out, name), frame);
    console.log(name + '  ' + createHash('sha256').update(frame).digest('hex'));
  }
}

async function movie(evaluate, duration) {
  await mkdir(dirname(out), { recursive: true });
  const staging = out + '.' + randomUUID() + '.partial.mp4';
  const encoder = spawn(values.ffmpeg || process.env.FFMPEG_BIN || 'ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg',
    '-i', 'pipe:0', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-an',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20',
    '-preset', 'veryfast', '-movflags', '+faststart', staging,
  ], { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  let failure;
  encoder.once('error', error => { failure = error; });
  encoder.stdin.on('error', error => { failure ||= error; });
  const done = new Promise(resolve => encoder.once('close', resolve));
  try {
    const count = Math.ceil(duration * fps - 1e-8);
    for (let i = 0; i < count; i++) {
      if (failure) throw failure;
      const frame = await frameAt(evaluate, i / fps, 'jpeg');
      await new Promise((resolve, reject) => {
        encoder.stdin.write(frame, error => error ? reject(error) : resolve());
      });
      if ((i + 1) % (fps * 5) === 0 || i + 1 === count) console.log((i + 1) + '/' + count + ' 帧');
    }
    encoder.stdin.end();
    const status = await done;
    if (status !== 0) throw failure || new Error('FFmpeg 退出状态 ' + status);
    await rm(out, { force: true });
    await rename(staging, out);
    console.log(out);
  } finally {
    if (encoder.exitCode === null) encoder.kill();
    await done;
    await rm(staging, { force: true });
  }
}

await withPlayer(values.html, {
  chrome: values.chrome, noSandbox: values['no-sandbox'],
}, async ({ evaluate, duration }) => {
  if (values.times === undefined) await movie(evaluate, duration);
  else await stills(evaluate, duration);
});
