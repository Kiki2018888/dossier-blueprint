---
name: dossier-blueprint
description: "制作谍战、密码、情报题材的「密档蓝图」风格短动画：牛皮纸档案袋、打字机、涂黑、红印章、红线证据板，与蓝图图纸上的密码盘、关系图、路线图、装置剖面交替出现，输出离线 HTML 和 MP4（横屏 16:9 / 竖屏 9:16）。用户要谍战小故事、密码破译、情报档案、间谍短视频、解密动画、档案风或蓝图风讲解视频时使用。"
metadata:
  version: "1.0.0"
---

# 密档蓝图

把一个谍战/解密小故事做成「档案 ↔ 蓝图」交替的短动画。

**你只写剧本，不做设计。** 配色、字体、版式、动效、转场、镜头时长全部写死在引擎里。你的工作是：把故事拆成镜头，每个镜头选一种类型、填好字段，然后用脚本构建、检查、导出。引擎能保证好看；剧本写得好不好，决定片子好不好看。

**环境**：Node.js 22+；检查和导出还需要 Chrome/Chromium 和 FFmpeg（用 `--chrome`、`--ffmpeg` 或 `CHROME_BIN`、`FFMPEG_BIN` 指定路径；受限的 Linux 环境加 `--no-sandbox`）。下文 `$SKILL` 指本技能根目录。

## 铁律

1. **不要修改 `$SKILL/assets/` 和 `$SKILL/scripts/` 里的任何文件。** 颜色、字号、位置、缓动、时长都不在你的职责里。剧本做不到用户要的效果时，如实告诉用户“这个风格没有这种镜头”，不要改引擎，也不要另写 HTML、CSS 或 canvas 代码。
2. **交付物只来自 `build.mjs` 和 `export.mjs`。** 不手写播放器，不截图拼视频。
3. **字数上限就是版式。** `build.mjs` 报“超出上限”时，删字或拆成两个镜头。不要用缩写、英文、省略号把字数压进去。
4. **不要用 `extra` 凑时长。** 时长由内容自动算出。片子太短就加镜头，太长就删镜头。
5. **检查报告有问题时不要导出。** 先改到 `check.mjs` 显示“没有发现问题”，再亲眼看联系表。

## 第 1 步 · 拍点表

先用中文写一张拍点表，每个镜头一行：**这一镜让观众知道什么 → 用哪种镜头 → 字幕一句话**。还没写 JSON。

- **画幅**：用户说短视频、抖音、竖屏，就用 `9:16`，否则用 `16:9`。
- **镜头数**：6–10 个，全片 40–75 秒。第一镜用 `cover`，最后一镜用 `close`。
- **交替**：档案镜头和蓝图镜头穿插出现，不要连续三个同面镜头。全片至少有 2 个蓝图镜头。
- 选哪种镜头，看 [编剧手册](references/writing.md) 的「按剧情功能选镜头」表。

## 第 2 步 · 写 `story.json`

复制 [templates/story.json](templates/story.json) 改写。各类镜头的字段、上限和写法见 [剧本字段](references/story.md)。完整范例：[examples/nightingale.json](examples/nightingale.json)（横屏，十种镜头全用到）、[examples/midnight.json](examples/midnight.json)（竖屏）。

- 每个镜头都写 `say`（底部纸条字幕，≤ 40 字）。字幕负责讲故事，画面负责给证据，两者不要重复同一句话。
- `[[文字]]` 涂黑，`**文字**` 红笔强调。每个镜头各用 0–1 处，最多 2 处。
- 写具体的东西：时间、地点、编号、人名、车次。这套风格靠精确细节显得可信。

## 第 3 步 · 构建并修剧本

~~~sh
node $SKILL/scripts/build.mjs --story story.json --out build/film.html
~~~

`build.mjs` 会校验剧本、打印每个镜头的开始时间和时长，再生成可双击播放的 HTML。报错就按提示改 `story.json`，直到构建成功。“提醒”不阻止构建，但每一条都要处理或能说出不处理的理由。

## 第 4 步 · 检查并亲眼看

~~~sh
node $SKILL/scripts/check.mjs --html build/film.html --out build/check
~~~

先读 `build/check/report.md`，按报告修改。然后**打开 `build/check/sheet.png` 看图**（每个镜头一张中段帧、一张收尾帧），逐条回答 [检查清单](references/checklist.md) 里的问题。哪一条答“否”，就回到第 2 步改剧本，再重新构建、检查。要细看某几刻，可以加 `--times 12.5,31`，或导出单帧：

~~~sh
node $SKILL/scripts/export.mjs --html build/film.html --times 12.5,31 --out build/frames
~~~

## 第 5 步 · 导出与交付

~~~sh
node $SKILL/scripts/export.mjs --html build/film.html --out film.mp4
~~~

默认导出 30 fps、静音 MP4（横屏 1920×1080，竖屏 1080×1920）。交付 `film.mp4`、`build/film.html`（空格键播放，左右方向键逐帧）和 `story.json`，并附一句话说明全片时长和镜头数。需要配乐或配音时告诉用户：视频是静音的，节奏按字幕阅读速度设计，可以直接在剪辑软件里叠加音轨。

## 常见错误

逐条见 [反例清单](references/anti-patterns.md)。最常见的四种：字幕写成段落；每个镜头都塞满红笔和涂黑；连续三四个档案镜头；为了“更酷”想改颜色或自己写动画。
