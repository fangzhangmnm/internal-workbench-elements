// select-field（0.3.0 下拉标准件）：弹层的项（分组 / 打勾 / 灰着的）、钮面三档（全名 / 缩写 / 只图标）、受控刷新、同一个节点再 mount 不重复建、拆干净。
// created 2026-11-12 by Claude Opus 5.5（MoonSinger小弟；MoonSinger 施工单 7-T）。
// 全局 DOM 假件由 anchored-popup.test.mjs 先装；这里每条测试临时换 document.createElement（库建文字位 / 角标 / 图标位要的元素），测完还原。
import { test, eq, assert } from "./runner.mjs";

/** 够库用的一个元素：类名、属性、dataset、直系子节点（appendChild / insertBefore / remove）、文字、事件。不在页面里（isConnected = false：定宽不量）。 */
function node(tag = "span") {
  const classes = new Set(), attrs = {}, ls = [];
  const n = {
    tagName: tag.toUpperCase(), style: {}, dataset: {}, hidden: false, innerHTML: "", textContent: "", type: "", id: "", isConnected: false, childNodes: [], parent: null,
    get className() { return [...classes].join(" "); },
    set className(v) { classes.clear(); for (const c of String(v).split(/\s+/).filter(Boolean)) classes.add(c); },
    classList: {
      add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c),
      toggle: (c, on) => { const v = on ?? !classes.has(c); if (v) classes.add(c); else classes.delete(c); return v; },
    },
    setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return attrs[k] ?? null; },
    appendChild(c) { n.childNodes.push(c); c.parent = n; return c; },
    insertBefore(c, ref) { const i = n.childNodes.indexOf(ref); n.childNodes.splice(i < 0 ? n.childNodes.length : i, 0, c); c.parent = n; return c; },
    remove() { if (n.parent) { const a = n.parent.childNodes; a.splice(a.indexOf(n), 1); n.parent = null; } },
    addEventListener(type, fn) { ls.push({ type, fn }); }, removeEventListener(type, fn) { const i = ls.findIndex((l) => l.type === type && l.fn === fn); if (i >= 0) ls.splice(i, 1); },
    listenerCount: () => ls.length,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }),
  };
  return n;
}
async function withDom(fn) {
  const doc = globalThis.document, old = doc.createElement;
  doc.createElement = (tag) => node(tag);
  try { await fn(); } finally { doc.createElement = old; }
}
const { mountSelectField, createSelectField } = await import("../src/index.ts");
const { selectMenuItems } = await import("../src/select-field.ts");
const ITEMS = [
  { value: "treble", label: "高音谱号", short: "高", icon: "clef-treble", group: "常用" },
  { value: "bass", label: "低音谱号", short: "低", group: "常用" },
  { value: "perc", label: "打击乐", disabled: true, group: "别的" },
];

test("[select-field] 弹层的项：换组插一行组标题（不可点）、当前项打勾、灰着的项带着 disabled、图标照抄", () => {
  const m = selectMenuItems(ITEMS, "bass");
  eq(m.map((x) => x.id).join(" "), "__group:常用 treble bass __group:别的 perc");
  assert(m[0].header && m[3].header, "组标题");
  eq(m.filter((x) => x.checked).map((x) => x.id).join(), "bass", "只有当前项打勾");
  assert(m[4].disabled === true && m[1].icon === "clef-treble", "灰着的、图标");
  eq(selectMenuItems([{ value: "a", label: "A" }], "a").length, 1, "没分组 = 不插组标题");
});

test("[select-field] 钮面三档：全名 / 缩写（没缩写退回全名）/ 只图标（那一项没图标 = 退回缩写，钮面永不空白）；当前值落在 data-value", () => withDom(() => {
  let v = "treble";
  const mk = (face) => mountSelectField(node("button"), { items: () => ITEMS, value: () => v, onChange: (x) => { v = x; }, face });
  const label = (f) => f.el.childNodes.find((c) => c.className === "select-field-label");
  const full = mk(undefined), short = mk("short"), icon = mk("icon");
  eq(label(full).textContent, "高音谱号"); eq(label(short).textContent, "高"); eq(label(icon).textContent, ""); assert(label(icon).hidden, "只图标档有图标 = 不写字");
  assert(icon.el.childNodes.some((c) => c.className === "select-field-icon" && /clef-treble/.test(c.innerHTML)), "钮面图标 = 当前项的图标（sprite 的 use）");
  assert(full.el.classList.contains("select-field") && short.el.classList.contains("select-field--fixed") && icon.el.classList.contains("select-field--icon"), "类名");
  eq(full.el.dataset.value, "treble"); eq(full.el.getAttribute("aria-haspopup"), "listbox");
  v = "bass"; full.refresh(); icon.refresh();
  eq(label(full).textContent, "低音谱号", "值在外面改了 → refresh 重画");
  eq(label(icon).textContent, "低", "这一项没图标 = 退回缩写"); assert(!icon.el.childNodes.some((c) => c.className === "select-field-icon"), "图标位摘掉");
  eq(full.value, "bass");
}));

test("[select-field] 同一个节点再 mount = 复用文字位、不重复建角标；dispose 摘掉点击监听；createSelectField 建一颗 type=button 的按钮", () => withDom(() => {
  const el = node("button"), o = { items: () => ITEMS, value: () => "treble", onChange: () => {} };
  const a = mountSelectField(el, o); mountSelectField(el, o);
  eq(el.childNodes.filter((c) => c.className === "select-field-label").length, 1, "文字位只有一个");
  eq(el.childNodes.filter((c) => c.className === "select-field-caret").length, 1, "角标只有一个");
  assert(/<svg/.test(el.childNodes.find((c) => c.className === "select-field-caret").innerHTML), "角标 = 内联的小三角（不靠宿主的 sprite）");
  const before = el.listenerCount(); a.dispose(); eq(el.listenerCount(), before - 1, "dispose 摘掉一个点击监听");
  const b = createSelectField({ ...o, id: "x", className: "skin", ariaLabel: "谱号" });
  eq(b.el.type, "button"); eq(b.el.id, "x"); assert(b.el.classList.contains("skin") && b.el.classList.contains("select-field"), "宿主的皮 + 库的类");
  eq(b.el.getAttribute("aria-label"), "谱号");
}));

// 分类树（0.9.2，2026-12-14 Claude Opus 5.5；三维模拟屏幕工单第三节）
const { selectTreeRows, selectTreePath, findSelectLeaf } = await import("../src/select-field.ts");
const TREE = [
  { value: "none", label: "不模拟" },
  { value: "c:console", label: "游戏机和掌机", children: [
    { value: "c:handheld", label: "掌机", children: [
      { value: "gb", label: "GB" }, { value: "psp", label: "PSP", hint: "480×272" },
    ] },
    { value: "tv", label: "老电视游戏机" },
  ] },
  { value: "c:pc", label: "电脑", children: [{ value: "vga", label: "VGA 显示器", disabled: "要先开像素" }] },
  { value: "c:phone", label: "手机", children: [] },
  { value: "c:empty", label: "只有空分类", children: [{ value: "c:e2", label: "空", children: [] }] },
];

test("[select-field 分类树] 找叶子、找所在的分类：分类自己的 value 不当叶子；不在树里 = 空路径", () => {
  eq(findSelectLeaf(TREE, "psp")?.label, "PSP");
  eq(findSelectLeaf(TREE, "c:console"), undefined, "分类选不中");
  eq(selectTreePath(TREE, "psp").join(" "), "c:console c:handheld");
  eq(selectTreePath(TREE, "tv").join(" "), "c:console");
  eq(selectTreePath(TREE, "none").length, 0, "顶层的叶子没有分类");
  eq(selectTreePath(TREE, "nope").length, 0);
});

test("[select-field 分类树] 画出来的行：收起的不往下走；没有叶子的分类（一路往下都空）不画；勾在现在选着的；灰着的照样画", () => {
  const ids = (rows) => rows.map((r) => `${"  ".repeat(r.depth)}${r.item.value}${r.kind === "category" ? (r.open ? "▾" : "▸") : ""}${r.checked ? "✓" : ""}`).join("|");
  eq(ids(selectTreeRows(TREE, "psp", new Set())), "none|c:console▸|c:pc▸", "全收着；空分类不出现");
  eq(ids(selectTreeRows(TREE, "psp", new Set(selectTreePath(TREE, "psp")))), "none|c:console▾|  c:handheld▾|    gb|    psp✓|  tv|c:pc▸", "选着的那一项所在的分类展开");
  const pc = selectTreeRows(TREE, "none", new Set(["c:pc"]));
  eq(ids(pc), "none✓|c:console▸|c:pc▾|  vga");
  eq(pc[3].item.disabled, "要先开像素", "灰着 + 为什么原样带着");
  eq(ids(selectTreeRows(TREE, "x", new Set(["c:handheld"]))), "none|c:console▸|c:pc▸", "外层收着，里层记着展开也不画");
});

test("[select-field 分类树] 钮面 = 树里那一项的名字（分类的名字不会出现在钮面）", () => withDom(() => {
  let v = "psp";
  const f = mountSelectField(node("button"), { items: () => TREE, value: () => v, onChange: (x) => { v = x; } });
  const label = () => f.el.childNodes.find((c) => c.className === "select-field-label").textContent;
  eq(label(), "PSP");
  v = "vga"; f.refresh(); eq(label(), "VGA 显示器");
}));

// 第一级做成页签（0.9.3，2026-12-14 Claude Opus 5.5；三维屏幕和画风工单第 23 件）
const { selectTabPages } = await import("../src/select-field.ts");
test("[select-field 页签] 哪几页 = 第一级里有叶子的；打开时停在现在选着的那一项所在的那一页；不在树里 = 上次那一页，再不行 = 第一页", () => {
  const t = selectTabPages(TREE, "psp");
  eq(t.pages.map((p) => p.value).join(" "), "none c:console c:pc", "空分类不出页签；第一级的叶子也是一页");
  eq(t.page, "c:console", "PSP 在游戏机那一页");
  eq(selectTabPages(TREE, "none").page, "none", "第一级的叶子选着 = 停在它自己那一页");
  eq(selectTabPages(TREE, "nope", "c:pc").page, "c:pc", "不在树里 = 上次那一页");
  eq(selectTabPages(TREE, "nope", "c:phone").page, "none", "上次那一页现在不是一页了 = 第一页");
  eq(selectTabPages(TREE, "nope").page, "none");
});
