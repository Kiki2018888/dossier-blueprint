# 密档蓝图 · dossier-blueprint

让 Codex、Claude 等编程 agent 把一个谍战、密码、情报小故事做成短动画。画面在两种世界之间切换：

- **档案面**：深色桌面上的牛皮纸档案袋、人员卡片、电报纸、打字文件、红印章、涂黑、红线证据板；
- **蓝图面**：普鲁士蓝图纸上的凯撒密码盘、关系图、街区路线图、密码机与收发报机剖面。

两面之间用一道扫描线切换。输出可离线播放的 HTML 和 MP4，支持横屏 16:9 与竖屏 9:16。

![《夜莺行动》剧照](demo/nightingale-sheet.jpg)

## 为什么好用

agent 只写一份 `story.json` 剧本。配色、字体、版式、动效、转场和每个镜头的时长全部写死在引擎里，agent 没有入口把画面改丑。

- **十种镜头**：`cover` 档案袋、`profile` 人物卡、`document` 文件、`telegram` 电报、`evidence` 线索板、`close` 结案；`cipher` 密码盘、`diagram` 关系图、`map` 路线图、`device` 装置剖面。
- **严格校验**：字段、字数上限、枚举全部校验，报中文错误；字数上限就是版式承载量。
- **自动排版与计时**：关系图自动布局，街区按种子生成，打字速度、动画节拍、字幕阅读时间自动算出镜头时长。
- **自动检查**：联系表（每镜中段 + 收尾）和报告：文字放不下、文字被压缩、红色过多、镜头过长过短。
- **工作流有关卡**：拍点表 → 剧本 → 构建 → 检查并亲眼看 → 导出。

## 安装

下载 v1.0.0 的 ZIP，解压后将完整的 `dossier-blueprint` 文件夹放进 Codex 的用户技能目录（默认 `~/.codex/skills/`）。[下载发布包](https://github.com/Kiki2018888/dossier-blueprint/releases/tag/v1.0.0)

在 Codex 里试一句：

> 用 $dossier-blueprint 做一个竖屏谍战小故事：一名译电员在停电的夜里发出最后一封电报。

## 离线样片

《电梯请假一天》用物业收件、楼层图和访客登记讲一则原创日常童话。竖屏 44.6 秒，8 个镜头，带字幕。解压发布包后，双击 `demo/elevator-day-off.html` 即可离线播放。[样片 HTML](demo/elevator-day-off.html) · [剧本](examples/elevator-day-off.json)

包内另有横屏《夜莺行动》和竖屏《零点密电》的可复现剧本。[夜莺行动](examples/nightingale.json) · [零点密电](examples/midnight.json)

## 手动构建示例

构建使用 Node.js 22+，检查需要 Chrome 或 Chromium，导出 MP4 还需 FFmpeg。

~~~sh
node scripts/build.mjs --story examples/nightingale.json --out out/nightingale.html
node scripts/check.mjs --html out/nightingale.html --out out/check
node scripts/export.mjs --html out/nightingale.html --out out/nightingale.mp4
~~~

导出约为片长的 3–4 倍时间（逐帧渲染）。

[剧本字段](references/story.md) · [编剧手册](references/writing.md) · [检查清单](references/checklist.md) · [反例清单](references/anti-patterns.md)

## 字体

引擎按系统字体依次回退：打字机西文用 Courier，中文用仿宋 / 宋体；手写批注用楷体；蓝图标注用等宽字体 + 长仿宋（工程制图国标字体）。macOS 与 Windows 可使用系统字体。仓库按字体家族回退。

## 许可

代码与示例采用 MIT 许可。
