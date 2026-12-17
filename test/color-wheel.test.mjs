// color-wheel（0.7.0 色轮）：el 里三个子节点；拖方块 / 色相条吐颜色；往返不变式（刚吐出去的回灌不动色相）；输入框只有回车才定、认不出弹回、失焦弹回；
//   色相条的键盘；吸管钮给了回调才画；拆干净。created 2026-12-12 by Claude Fable 5.2（CatsUp 绘制工单第 24 刀）。
// 全局 DOM 假件由 anchored-popup.test.mjs 先装；这里每条测试临时换 document.createElement / addEventListener，测完还原。画布没有 2d 上下文（getContext = null）：只测值，不测画出来的像素。
import { test, eq, assert } from "./runner.mjs";

function node(tag = "div") {
  const classes = new Set(), attrs = {}, ls = [];
  const n = {
    tagName: tag.toUpperCase(), style: {}, value: "", innerHTML: "", title: "", childNodes: [], parent: null, width: 0, height: 0, tabIndex: -1,
    get className() { return [...classes].join(" "); },
    set className(v) { classes.clear(); for (const c of String(v).split(/\s+/).filter(Boolean)) classes.add(c); },
    classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c) },
    setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return attrs[k] ?? null; },
    append(...cs) { for (const c of cs) n.appendChild(c); },
    appendChild(c) { n.childNodes.push(c); c.parent = n; return c; },
    remove() { if (n.parent) { const a = n.parent.childNodes; a.splice(a.indexOf(n), 1); n.parent = null; } },
    addEventListener(type, fn) { ls.push({ type, fn }); },
    removeEventListener(type, fn) { const i = ls.findIndex((l) => l.type === type && l.fn === fn); if (i >= 0) ls.splice(i, 1); },
    listenerCount: () => ls.length,
    fire(type, ev = {}) { const e = { type, target: n, preventDefault() {}, stopPropagation() {}, ...ev }; for (const l of ls.filter((l) => l.type === type)) l.fn(e); return e; },
    getContext: () => null,
    setPointerCapture() {}, releasePointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100 }),
    focus() { globalThis.document.activeElement = n; }, blur() { if (globalThis.document.activeElement === n) globalThis.document.activeElement = null; n.fire("blur"); },
    select() { n.selected = true; }, dispatchEvent(e) { n.fire(e.type); return true; },
  };
  return n;
}
async function withDom(fn) {
  const doc = globalThis.document, old = { c: doc.createElement, a: doc.addEventListener, r: doc.removeEventListener, b: doc.body };
  let docListeners = 0;
  doc.createElement = (tag) => node(tag);
  doc.addEventListener = () => { docListeners++; }; doc.removeEventListener = () => { docListeners--; };
  doc.body = node("body"); doc.activeElement = null;
  try { await fn({ docListeners: () => docListeners, body: doc.body }); } finally { doc.createElement = old.c; doc.addEventListener = old.a; doc.removeEventListener = old.r; doc.body = old.b; delete doc.activeElement; }
}
const { mountColorWheel, createColorNames, hexToHsv } = await import("../src/index.ts");
const TEXT = { svPad: "饱和度 / 明度", hue: "色相", hex: "HEX", pick: "吸色" };
const mount = (host, o) => { const w = mountColorWheel(o); host.append(w.el); return w; };
const parts = (host) => { const [pad, hue, row] = host.childNodes[0].childNodes; return { pad, hue, row, preview: row.childNodes[0], input: row.childNodes[1] }; };
const down = (x, y, over = {}) => ({ clientX: x, clientY: y, shiftKey: false, pointerId: 1, buttons: 1, pointerType: "mouse", ...over });

test("[color-wheel] el = 三个子节点；预览、输入框、色相条照现在的颜色；没给吸管的回调 = 不画吸管钮", () => withDom(() => {
  const host = node(), picks = [];
  const w = mount(host, { value: "#ff0000", emit: (h) => picks.push(h), text: TEXT });
  const p = parts(host);
  eq(w.el.className, "wbe-color-wheel"); eq(w.el.childNodes.length, 3); eq(p.pad.className, "wbe-cw-pad"); eq(p.hue.className, "wbe-cw-hue"); eq(p.row.className, "wbe-cw-row");
  eq(p.pad.width, 240); eq(p.pad.height, 180); eq(p.pad.getAttribute("aria-label"), TEXT.svPad);
  eq(p.input.value, "#ff0000"); eq(p.preview.style.background, "#ff0000"); eq(p.hue.getAttribute("aria-valuenow"), "0");
  eq(p.row.childNodes.length, 2, "没有吸管钮"); eq(picks.length, 0, "挂上去不吐颜色");
  w.dispose();
}));

test("[color-wheel] 拖方块：横向 = 饱和度、纵向 = 1 − 明度；每挪一下吐一次；松手之后不再跟", () => withDom(() => {
  const host = node(), picks = [];
  const w = mount(host, { value: "#ff0000", emit: (h) => picks.push(h), text: TEXT });
  const p = parts(host);
  p.pad.fire("pointerdown", down(200, 0));   // 右上角 = 满饱和、满明度
  eq(picks.at(-1), "#ff0000");
  p.pad.fire("pointermove", down(0, 0));     // 左上角 = 白
  eq(picks.at(-1), "#ffffff"); eq(p.input.value, "#ffffff"); eq(p.preview.style.background, "#ffffff");
  p.pad.fire("pointermove", down(0, 100));   // 左下角 = 黑
  eq(picks.at(-1), "#000000");
  p.pad.fire("pointerup", down(0, 100));
  const n = picks.length;
  p.pad.fire("pointermove", down(200, 0));
  eq(picks.length, n, "松手之后的挪动不算");
  w.dispose();
}));

test("[color-wheel] 往返不变式：刚吐出去的颜色回灌不动色相；外面来的别的颜色才重算", () => withDom(() => {
  const host = node(), picks = [];
  const w = mount(host, { value: "#ff0000", emit: (h) => picks.push(h), text: TEXT });
  const p = parts(host);
  p.hue.fire("pointerdown", down(100, 5));   // 色相条正中 = 180°
  eq(p.hue.getAttribute("aria-valuenow"), "180"); eq(picks.at(-1), "#00ffff");
  p.hue.fire("pointerup", down(100, 5));
  p.pad.fire("pointerdown", down(0, 100));   // 拖到黑：hex 里已经没有色相
  p.pad.fire("pointerup", down(0, 100));
  eq(picks.at(-1), "#000000");
  w.update("#000000");                      // 宿主把刚吐出去的灌回来
  eq(p.hue.getAttribute("aria-valuenow"), "180", "色相条留在 180，不跳回 0");
  w.update("#00ff00");                      // 外面来的颜色（吸色、换了指着的东西）
  eq(p.hue.getAttribute("aria-valuenow"), "120"); eq(p.input.value, "#00ff00"); eq(p.preview.style.background, "#00ff00");
  eq(picks.at(-1), "#000000", "update 不往外吐");
  w.dispose();
}));

test("[color-wheel] 输入框：回车才定（带 # 恒 hex、裸串先色名）；认不出 = 弹回；失焦 = 弹回；Esc = 弹回并失焦；双击 = 全选", () => withDom(() => {
  const host = node(), picks = [];
  const names = createColorNames({ categories: [{ id: "css", label: "CSS", aliases: [], naming: true, default_for: [] }], words: [["css", "red", "#ff0000"]] });
  const w = mount(host, { value: "#000000", emit: (h) => picks.push(h), text: TEXT, names });
  const { input } = parts(host);
  input.focus(); input.value = "red"; input.fire("keydown", { key: "Enter" });
  eq(picks.at(-1), "#ff0000"); eq(input.value, "#ff0000");
  input.value = "#0f0"; input.fire("keydown", { key: "Enter" });
  eq(picks.at(-1), "#00ff00", "三位的 hex");
  const n = picks.length;
  input.value = "不是颜色"; input.fire("keydown", { key: "Enter" });
  eq(picks.length, n, "认不出不吐"); eq(input.value, "#00ff00", "弹回");
  input.value = "#12"; input.fire("blur");
  eq(input.value, "#00ff00", "打到一半失焦 = 弹回"); eq(picks.length, n);
  input.focus(); input.value = "#1"; input.fire("keydown", { key: "Escape" });
  eq(input.value, "#00ff00"); assert(globalThis.document.activeElement !== input, "Esc 之后失焦");
  input.fire("dblclick"); assert(input.selected, "双击全选");
  w.dispose();
}));

test("[color-wheel] 没给色名的数据源：输入框只认 hex", () => withDom(({ docListeners }) => {
  const host = node(), picks = [];
  const w = mount(host, { value: "#000000", emit: (h) => picks.push(h), text: TEXT });
  const { input } = parts(host);
  eq(docListeners(), 0, "不挂输入联想");
  input.value = "red"; input.fire("keydown", { key: "Enter" });
  eq(picks.length, 0); eq(input.value, "#000000");
  input.value = "abcdef"; input.fire("keydown", { key: "Enter" });
  eq(picks.at(-1), "#abcdef");
  w.dispose();
}));

test("[color-wheel] 色相条的键盘：左右 ±1，按着 Shift ±10，夹在 0–360", () => withDom(() => {
  const host = node(), picks = [];
  const w = mount(host, { value: "#ff0000", emit: (h) => picks.push(h), text: TEXT });
  const { hue } = parts(host);
  hue.fire("keydown", { key: "ArrowRight", shiftKey: true });
  eq(hue.getAttribute("aria-valuenow"), "10"); eq(Math.round(hexToHsv(picks.at(-1)).h), 10);
  hue.fire("keydown", { key: "ArrowLeft" });
  eq(hue.getAttribute("aria-valuenow"), "9");
  for (let i = 0; i < 3; i++) hue.fire("keydown", { key: "ArrowDown", shiftKey: true });
  eq(hue.getAttribute("aria-valuenow"), "0", "不往 0 下面走");
  const n = picks.length; hue.fire("keydown", { key: "a" }); eq(picks.length, n, "别的键不管");
  w.dispose();
}));

test("[color-wheel] keyboard: \"host\"：元素上不听键盘、不要焦点；最后按的是色相条，送来的方向键才动它", () => withDom(() => {
  const host = node(), picks = [];
  const w = mount(host, { value: "#ff0000", emit: (h) => picks.push(h), text: TEXT, keyboard: "host" });
  const { hue, pad } = parts(host), send = (kind, key, shift = false) => w.keyboard.key({ kind, key, shift });
  eq(hue.tabIndex, -1); hue.fire("keydown", { key: "ArrowRight" }); eq(picks.length, 0);
  assert(w.keyboard.keys.includes("ArrowRight"));
  w.el.fire("pointerdown", { target: pad }); send("down", "ArrowRight"); eq(picks.length, 0, "按的是方块");
  w.el.fire("pointerdown", { target: hue }); send("down", "ArrowRight", true); send("up", "ArrowRight", true);
  eq(hue.getAttribute("aria-valuenow"), "10"); eq(picks.length, 1);
  w.dispose(); eq(w.el.listenerCount(), 0);
}));

test("[color-wheel] 吸管钮：给了回调才画，点了叫回调；图标 = sprite 的 use，名字里的怪字符去掉", () => withDom(() => {
  const host = node(); let asked = 0;
  const w = mount(host, { value: "#000000", emit: () => {}, onPickRequest: () => { asked++; }, text: TEXT, pickIcon: "eye\"dropper" });
  const btn = parts(host).row.childNodes[2];
  eq(btn.className, "wbe-cw-pick"); eq(btn.title, "吸色"); assert(/href="#eyedropper"/.test(btn.innerHTML), "use 的 id");
  btn.fire("click"); eq(asked, 1);
  w.dispose();
}));

test("[color-wheel] 拆干净：el 拿走、监听摘掉、输入联想的弹层和 document 上的监听摘掉", () => withDom(({ docListeners, body }) => {
  const host = node();
  const w = mount(host, { value: "#000000", emit: () => {}, text: TEXT, names: createColorNames(null) });
  const p = parts(host);
  eq(docListeners(), 1, "输入联想在 document 上听键"); eq(body.childNodes.length, 1, "输入联想的弹层");
  w.dispose();
  eq(host.childNodes.length, 0); eq(docListeners(), 0); eq(body.childNodes.length, 0);
  eq(p.pad.listenerCount() + p.hue.listenerCount() + p.input.listenerCount(), 0, "方块、色相条、输入框上的监听");
}));

test("[color-wheel] 0.9.7：拖着 = 手还没松，松手（含系统打断）再交一次定了；键盘每一下都是定了", () => withDom(() => {
  const host = node(), picks = [];
  const w = mount(host, { value: "#ff0000", emit: (h, changing) => picks.push([h, changing]), text: TEXT });
  const p = parts(host), flags = () => picks.splice(0).map((x) => x[1]).join(",");
  p.pad.fire("pointerdown", down(0, 0)); p.pad.fire("pointermove", down(0, 100)); p.pad.fire("pointerup", down(0, 100));
  eq(flags(), "true,true,false");
  p.hue.fire("pointerdown", down(100, 5)); p.hue.fire("pointercancel", down(100, 5));
  eq(flags(), "true,false");
  p.hue.fire("keydown", { key: "ArrowRight" });
  eq(flags(), "false");
  w.dispose();
}));
