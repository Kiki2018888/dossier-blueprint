// 密档蓝图 · 剧本规则：字段、字数上限、枚举。build.mjs 用它校验 story.json，报中文错误。
// 字数上限就是版式的承载量。超了不是"挤一挤"，而是拆成两个镜头。
const SCHEMA = {
  story: { title: 16, shotsMin: 2, shotsMax: 14, say: 40, caseNo: 14, caseLevel: 4, caseDate: 12 },
  types: {
    cover: { req: ['title'], str: { title: 10, subtitle: 20, stamp: 6 } },
    close: { req: [], str: { line: 20, stamp: 6 } },
    profile: {
      req: ['name'], str: { name: 8, code: 12, note: 36, mark: 10, stamp: 6 },
      enums: { photo: ['man', 'woman', 'building', 'harbor', 'street', 'none'] },
      fields: { max: 5, key: 4, value: 16 },
    },
    document: { req: ['heading', 'lines'], str: { heading: 16, mark: 12, stamp: 6 }, lines: { max: 5, each: 50, total: { '16:9': 130, '9:16': 110 } } },
    telegram: { req: ['code', 'plain'], str: { plain: 16, from: 10, to: 10, stamp: 6 }, groups: { min: 3, max: { '16:9': 16, '9:16': 12 } } },
    evidence: {
      req: ['items'], str: { conclusion: 14 },
      items: { min: 2, max: 4, kinds: ['photo', 'note', 'ticket', 'clip'], title: 8, text: 22 },
    },
    cipher: { req: ['title', 'text', 'shift'], str: { title: 10, note: 16 }, enums: { mode: ['encode', 'decode'] }, letters: { '16:9': 20, '9:16': 12 } },
    diagram: {
      req: ['title', 'layout', 'nodes', 'edges'], str: { title: 10, note: 16 },
      enums: { layout: ['chain', 'hub', 'tree'] },
      nodes: { min: 2, max: 7, chain: { '16:9': 5, '9:16': 6 }, label: 6, sub: 10 }, edges: { max: 8, label: 6 },
    },
    map: { req: ['title', 'stops'], str: { title: 10, note: 16 }, stops: { min: 2, max: 5, label: 6, note: 10 } },
    device: { req: ['title', 'kind'], str: { title: 10, note: 16 }, enums: { kind: ['rotor', 'radio'] }, labels: { max: 4, each: 8 } },
  },
  common: ['type', 'say', 'extra'],
  world: { cover: 'dossier', close: 'dossier', profile: 'dossier', document: 'dossier', telegram: 'dossier', evidence: 'dossier', cipher: 'blueprint', diagram: 'blueprint', map: 'blueprint', device: 'blueprint' },
};

// 字数：中文 1，西文/数字 0.5（向上取整），标记 [[ ]] ** 不计
const visLen = str => {
  let n = 0;
  for (const c of String(str).replace(/\[\[|\]\]|\*\*/g, '')) n += /[⺀-鿿豈-﫿＀-￯　-〿]/.test(c) ? 1 : .5;
  return Math.ceil(n);
};

// 返回 { errors: [], warnings: [] }
const validateStory = story => {
  const errors = [];
  const warnings = [];
  const E = (where, msg) => errors.push(where + '：' + msg);
  const W = (where, msg) => warnings.push(where + '：' + msg);
  const S = SCHEMA.story;
  if (!story || typeof story !== 'object') return { errors: ['story.json 必须是一个对象'], warnings };
  const known = ['title', 'format', 'case', 'shots'];
  Object.keys(story).forEach(k => known.includes(k) || E('顶层', '未知字段 "' + k + '"，可用字段：' + known.join(' / ')));
  if (!story.title) E('顶层', '缺少 title（片名）');
  else if (visLen(story.title) > S.title) E('title', '片名 ' + visLen(story.title) + ' 字，上限 ' + S.title);
  const fmt = story.format || '16:9';
  if (!['16:9', '9:16'].includes(fmt)) E('format', '只能是 "16:9" 或 "9:16"');
  const cs = story.case || {};
  Object.keys(cs).forEach(k => ['no', 'level', 'date'].includes(k) || E('case', '未知字段 "' + k + '"，可用：no / level / date'));
  if (cs.no && visLen(cs.no) > S.caseNo) E('case.no', '上限 ' + S.caseNo + ' 字');
  if (cs.level && visLen(cs.level) > S.caseLevel) E('case.level', '上限 ' + S.caseLevel + ' 字');
  if (cs.date && visLen(cs.date) > S.caseDate) E('case.date', '上限 ' + S.caseDate + ' 字');
  const shots = story.shots;
  if (!Array.isArray(shots)) return (E('shots', '必须是数组'), { errors, warnings });
  if (shots.length < S.shotsMin || shots.length > S.shotsMax) E('shots', '镜头数 ' + shots.length + '，应在 ' + S.shotsMin + '–' + S.shotsMax + ' 之间');
  shots.forEach((s, i) => {
    const at = '第 ' + (i + 1) + ' 镜（' + (s && s.type) + '）';
    const T = SCHEMA.types[s && s.type];
    if (!T) return E(at, 'type 必须是 ' + Object.keys(SCHEMA.types).join(' / '));
    const allowed = new Set([...SCHEMA.common, ...T.req, ...Object.keys(T.str || {}), ...Object.keys(T.enums || {}),
      ...({ profile: ['fields', 'photo'], document: ['lines'], telegram: ['code'], evidence: ['items', 'circle'], cipher: ['text', 'shift', 'mode'], diagram: ['nodes', 'edges', 'focus', 'layout'], map: ['stops', 'seed'], device: ['labels', 'kind'] }[s.type] || [])]);
    Object.keys(s).forEach(k => allowed.has(k) || E(at, '未知字段 "' + k + '"。可用字段：' + [...allowed].join(' / ')));
    T.req.forEach(k => (s[k] === undefined || s[k] === '') && E(at, '缺少必填字段 ' + k));
    Object.entries(T.str || {}).forEach(([k, max]) => {
      if (s[k] === undefined) return;
      if (typeof s[k] !== 'string') return E(at, k + ' 必须是字符串');
      if (visLen(s[k]) > max) E(at, k + ' "' + s[k] + '" ' + visLen(s[k]) + ' 字，上限 ' + max + '。删减，或拆成两个镜头');
    });
    Object.entries(T.enums || {}).forEach(([k, list]) => s[k] !== undefined && !list.includes(s[k]) && E(at, k + ' 只能是 ' + list.join(' / ')));
    if (s.say !== undefined) {
      if (typeof s.say !== 'string') E(at, 'say 必须是字符串');
      else if (visLen(s.say) > S.say) E(at, 'say 字幕 ' + visLen(s.say) + ' 字，上限 ' + S.say + '。字幕是旁白一句话，不是段落');
    }
    const marks = JSON.stringify(s);
    const reds = (marks.match(/\*\*/g) || []).length / 2;
    const bars = (marks.match(/\[\[/g) || []).length;
    if (reds > 2) W(at, '用了 ' + reds + ' 处 ** 红笔强调。一个镜头只强调最关键的 1 处，最多 2 处');
    if (bars > 2) W(at, '用了 ' + bars + ' 处 [[ ]] 涂黑。涂黑是悬念，1–2 处最有力');
    if (s.extra !== undefined && !(typeof s.extra === 'number' && s.extra >= 0 && s.extra <= 4)) E(at, 'extra（额外停留秒数）应为 0–4');
    if (s.type === 'profile' && s.fields) {
      const f = T.fields;
      if (!Array.isArray(s.fields) || s.fields.length > f.max) E(at, 'fields 是 [["标签","内容"], …]，最多 ' + f.max + ' 行');
      else s.fields.forEach((row, j) => {
        if (!Array.isArray(row) || row.length !== 2) return E(at, 'fields[' + j + '] 应为 ["标签","内容"]');
        if (visLen(row[0]) > f.key) E(at, 'fields[' + j + '] 标签 "' + row[0] + '" 上限 ' + f.key + ' 字');
        if (visLen(row[1]) > f.value) E(at, 'fields[' + j + '] 内容 "' + row[1] + '" 上限 ' + f.value + ' 字');
      });
    }
    if (s.type === 'document' && Array.isArray(s.lines)) {
      const L = T.lines;
      if (s.lines.length < 1 || s.lines.length > L.max) E(at, 'lines 1–' + L.max + ' 段');
      s.lines.forEach((l, j) => visLen(l) > L.each && E(at, 'lines[' + j + '] ' + visLen(l) + ' 字，每段上限 ' + L.each));
      const total = s.lines.reduce((n, l) => n + visLen(l), 0);
      if (total > L.total[fmt]) E(at, '正文共 ' + total + ' 字，' + fmt + ' 上限 ' + L.total[fmt] + '。拆成两张文件');
    } else if (s.type === 'document') E(at, 'lines 必须是字符串数组（每项一段）');
    if (s.type === 'telegram' && s.code !== undefined) {
      const groups = String(s.code).trim().split(/\s+/);
      if (!groups.every(g => /^\d{2,6}$/.test(g))) E(at, 'code 是空格分隔的数字组，如 "2494 3189 0022"');
      const G = T.groups;
      if (groups.length < G.min || groups.length > G.max[fmt]) E(at, '码组 ' + groups.length + ' 个，' + fmt + ' 应在 ' + G.min + '–' + G.max[fmt] + ' 之间');
      if (s.plain && [...s.plain].length !== groups.length) W(at, 'plain 字数（' + [...s.plain].length + '）≠ 码组数（' + groups.length + '），将不做逐组对译，只显示整句译文。想要逐字译出，请让二者相等');
    }
    if (s.type === 'evidence' && s.items !== undefined) {
      const I = T.items;
      if (!Array.isArray(s.items) || s.items.length < I.min || s.items.length > I.max) E(at, 'items ' + I.min + '–' + I.max + ' 件');
      else s.items.forEach((it, j) => {
        Object.keys(it).forEach(k => ['kind', 'title', 'text', 'subject'].includes(k) || E(at, 'items[' + j + '] 未知字段 "' + k + '"'));
        if (!I.kinds.includes(it.kind)) E(at, 'items[' + j + '].kind 只能是 ' + I.kinds.join(' / '));
        if (it.title && visLen(it.title) > I.title) E(at, 'items[' + j + '].title 上限 ' + I.title + ' 字');
        if (it.text && visLen(it.text) > I.text) E(at, 'items[' + j + '].text 上限 ' + I.text + ' 字');
        if (it.subject && !SCHEMA.types.profile.enums.photo.includes(it.subject)) E(at, 'items[' + j + '].subject 只能是 ' + SCHEMA.types.profile.enums.photo.join(' / '));
        if (it.kind === 'photo' && it.text) W(at, 'items[' + j + '] 照片不显示 text，只显示 title');
      });
      if (s.circle !== undefined && !(Number.isInteger(s.circle) && s.circle >= 0 && s.circle < (s.items || []).length)) E(at, 'circle 是要红笔圈出的物件序号（从 0 开始）');
    }
    if (s.type === 'cipher') {
      if (typeof s.text !== 'string' || !/^[A-Za-z ]+$/.test(s.text)) E(at, 'text 只能是英文字母和空格（凯撒移位只对 A–Z 有效）。中文密码请用 telegram 镜头');
      else if (s.text.trim().length > T.letters[fmt]) E(at, 'text 共 ' + s.text.trim().length + ' 个字符（含空格），' + fmt + ' 上限 ' + T.letters[fmt] + '。密码盘对照表最多两行');
      if (!(Number.isInteger(s.shift) && s.shift >= 1 && s.shift <= 25)) E(at, 'shift 是 1–25 的整数');
    }
    if (s.type === 'diagram' && Array.isArray(s.nodes)) {
      const N = T.nodes;
      if (s.nodes.length < N.min || s.nodes.length > N.max) E(at, 'nodes ' + N.min + '–' + N.max + ' 个');
      if (s.layout === 'chain' && s.nodes.length > N.chain[fmt]) E(at, 'chain 布局在 ' + fmt + ' 最多 ' + N.chain[fmt] + ' 个节点');
      const ids = new Set();
      s.nodes.forEach((nd, j) => {
        Object.keys(nd).forEach(k => ['id', 'label', 'sub'].includes(k) || E(at, 'nodes[' + j + '] 未知字段 "' + k + '"'));
        if (!nd.id) E(at, 'nodes[' + j + '] 缺少 id');
        if (ids.has(nd.id)) E(at, 'nodes id 重复：' + nd.id);
        ids.add(nd.id);
        if (!nd.label) E(at, 'nodes[' + j + '] 缺少 label');
        else if (visLen(nd.label) > N.label) E(at, 'nodes[' + j + '].label "' + nd.label + '" 上限 ' + N.label + ' 字');
        if (nd.sub && visLen(nd.sub) > N.sub) E(at, 'nodes[' + j + '].sub 上限 ' + N.sub + ' 字');
      });
      if (!Array.isArray(s.edges) || s.edges.length > T.edges.max) E(at, 'edges 是 [["起点id","终点id","标签"], …]，最多 ' + T.edges.max + ' 条');
      else s.edges.forEach((e, j) => {
        if (!Array.isArray(e) || e.length < 2) return E(at, 'edges[' + j + '] 应为 ["起点id","终点id","可选标签"]');
        if (!ids.has(e[0]) || !ids.has(e[1])) E(at, 'edges[' + j + '] 引用了不存在的节点 id');
        if (e[2] && visLen(e[2]) > T.edges.label) E(at, 'edges[' + j + '] 标签上限 ' + T.edges.label + ' 字');
      });
      if (s.focus !== undefined && !ids.has(s.focus)) E(at, 'focus 必须是某个节点的 id');
      if (s.layout === 'tree' && Array.isArray(s.edges)) {
        const root = s.nodes[0] && s.nodes[0].id;
        const kids = s.edges.filter(e => e[0] === root).map(e => e[1]);
        if (kids.length > 4) E(at, 'tree 布局：根节点（nodes 第一个）最多 4 个子节点');
        const placed = new Set([root, ...kids, ...s.edges.filter(e => kids.includes(e[0])).map(e => e[1])]);
        s.nodes.forEach(nd => placed.has(nd.id) || E(at, 'tree 布局：节点 ' + nd.id + ' 不在根→子→孙三层里。树只认 nodes[0] 为根'));
      }
      if (s.layout === 'hub' && s.nodes.length > 7) E(at, 'hub 布局最多 1 个中心 + 6 个外围');
    }
    if (s.type === 'map' && Array.isArray(s.stops)) {
      const M = T.stops;
      if (s.stops.length < M.min || s.stops.length > M.max) E(at, 'stops ' + M.min + '–' + M.max + ' 个');
      s.stops.forEach((st, j) => {
        Object.keys(st).forEach(k => ['label', 'note'].includes(k) || E(at, 'stops[' + j + '] 未知字段 "' + k + '"'));
        if (!st.label) E(at, 'stops[' + j + '] 缺少 label');
        else if (visLen(st.label) > M.label) E(at, 'stops[' + j + '].label 上限 ' + M.label + ' 字');
        if (st.note && visLen(st.note) > M.note) E(at, 'stops[' + j + '].note 上限 ' + M.note + ' 字');
      });
      if (s.seed !== undefined && !Number.isInteger(s.seed)) E(at, 'seed 是整数（换一个数就换一张街区图）');
    }
    if (s.type === 'device' && s.labels !== undefined) {
      if (!Array.isArray(s.labels) || s.labels.length > T.labels.max) E(at, 'labels 最多 ' + T.labels.max + ' 条');
      else s.labels.forEach((l, j) => visLen(l) > T.labels.each && E(at, 'labels[' + j + '] 上限 ' + T.labels.each + ' 字'));
    }
  });
  // 叙事提醒
  if (Array.isArray(shots) && shots.length) {
    if (shots[0].type !== 'cover') W('结构', '第一镜建议用 cover（档案袋封面）定调');
    if (shots[shots.length - 1].type !== 'close') W('结构', '最后一镜建议用 close（结案）收尾');
    const worlds = shots.map(s => SCHEMA.world[s.type]).filter(Boolean);
    if (!worlds.includes('blueprint')) W('结构', '全片没有蓝图镜头（cipher / diagram / map / device）。这套风格的看点是"档案 ↔ 蓝图"切换，至少放一个');
    if (!worlds.includes('dossier')) W('结构', '全片没有档案镜头');
    let run = 1;
    for (let i = 1; i < shots.length; i++) {
      run = shots[i].type === shots[i - 1].type ? run + 1 : 1;
      if (run === 3) W('结构', '第 ' + (i - 1) + '–' + (i + 1) + ' 镜连续三个 ' + shots[i].type + '，观众会疲劳。中间插一个别的镜头');
    }
    const missingSay = shots.filter(s => !s.say).length;
    if (missingSay > shots.length / 2) W('字幕', '超过一半镜头没有 say。短视频没有旁白字幕时很难看懂剧情');
  }
  return { errors, warnings };
};

if (typeof DB !== 'undefined') Object.assign(DB, { SCHEMA, validateStory, visLen });
