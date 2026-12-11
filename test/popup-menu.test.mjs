// popup-menu 收养 adapter 的关闭纪律：菜单外滚动 = 关、菜单内滚动不关、外点关。created 2026-09-30 by Claude Fable 5.1（0.1.1：滚动收菜单）。
// 事件假件：在 dom-mini 的元素之上加 addEventListener / dispatch（只装 _mount 摸到的：document capture 监听、window resize、classList、contains）。
import { test, eq, assert, tick } from "./runner.mjs";
// 全局 DOM 假件由 anchored-popup.test.mjs 先装（run.mjs 里在前；safeTop=20），这里只叠事件总线，不重装（重装会把它的 safeTop 冲掉）。
const mk = (over = {}) => ({ style: {}, offsetWidth: 0, offsetHeight: 0, remove() {}, getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }), ...over });
const listeners = new Map();   // "document:scroll" → Set<fn>
const bus = (name) => ({
  addEventListener(type, fn) { const k = `${name}:${type}`; if (!listeners.has(k)) listeners.set(k, new Set()); listeners.get(k).add(fn); },
  removeEventListener(type, fn) { listeners.get(`${name}:${type}`)?.delete(fn); },
});
const dispatch = (name, type, ev) => { for (const fn of [...(listeners.get(`${name}:${type}`) ?? [])]) fn(ev); };
Object.assign(globalThis.document, bus("document"));
Object.assign(globalThis.window, bus("window"));
const node = (over = {}) => {
  const classes = new Set(); const kids = [];
  return mk({
    classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c) },
    setAttribute() {}, querySelectorAll: () => [], parentElement: globalThis.document.body,
    contains(n) { return n === this || kids.includes(n); }, adopt(n) { kids.push(n); return n; },
    offsetWidth: 120, offsetHeight: 80, ...over,
  });
};
const { openAdoptedPopup, isPopupOpen } = await import("../src/index.ts");
const { wasOutsideTap } = await import("../src/outside-tap.ts");

test("[popup-menu] 菜单外滚动且锚移了位 → 关；锚没动的 scroll（iOS tap 的幽灵滚动）→ 不关；菜单内滚动 → 不关；外点 → 关", async () => {
  let aTop = 100;
  const anchor = node({ getBoundingClientRect: () => ({ top: aTop, left: 300, right: 340, bottom: aTop + 30, width: 40, height: 30 }) });
  const menu = node(); const inner = menu.adopt(node()); const elsewhere = node();
  let closed = 0;
  const h = openAdoptedPopup(menu, { anchor, band: "css", onClose: () => closed++ });
  assert(h.isOpen && isPopupOpen(menu) && !menu.classList.contains("hidden"), "打开后可见");
  await tick();   // 监听延后一拍才挂（打开菜单的那一击不能反过来关掉它）
  dispatch("document", "scroll", { target: inner });
  assert(h.isOpen, "菜单内部滚动不关");
  dispatch("document", "scroll", { target: elsewhere });
  assert(h.isOpen, "锚没动的 scroll 事件不关（iOS tap 的幽灵滚动）");
  aTop = 60;   // 网格真的滚了：锚上移 40
  dispatch("document", "scroll", { target: elsewhere });
  assert(!h.isOpen && menu.classList.contains("hidden") && closed === 1, "锚移了位 → 关 + hidden + onClose");
  eq(listeners.get("document:scroll")?.size ?? 0, 0, "关了之后 scroll 监听摘掉");
  const h2 = openAdoptedPopup(menu, { anchor, band: "css", onClose: () => closed++ });
  await tick();
  const tap = { composedPath: () => [elsewhere, globalThis.document.body], stopPropagation() {}, preventDefault() {} };
  dispatch("document", "pointerdown", tap);
  assert(!h2.isOpen && closed === 2, "外点 → 关");
  assert(wasOutsideTap(tap), "外点关掉自己的那一击记下来了（面板外壳看到它就不把它当成点遮罩；0.4.0）");
});

// 0.1.3（WeebPaint 2026-09-11「子弹层不算外面」；道 2 2026-10-21 交接）：父弹层里锚着一个子 popup（弹层内 select-field 的下拉），
//   点子 popup 那一击对父弹层不算外面——父留着；点真正的外面照样关。
test("[popup-menu] 点锚在父弹层里的子 popup → 父不关；点外面 → 父子都关", async () => {
  const anchor = node();
  const parent = node();
  const childAnchor = parent.adopt(node());     // 子 popup 的锚在父弹层里（select-field）
  const child = node();
  const elsewhere = node();
  let parentClosed = 0, childClosed = 0;
  const hp = openAdoptedPopup(parent, { anchor, band: "css", onClose: () => parentClosed++ });
  await tick();
  const hc = openAdoptedPopup(child, { anchor: childAnchor, band: "css", onClose: () => childClosed++ });
  await tick();
  dispatch("document", "pointerdown", { composedPath: () => [child, globalThis.document.body], stopPropagation() {}, preventDefault() {} });
  assert(hp.isOpen && parentClosed === 0, "★点子 popup：父弹层留着（以前这一击被当成外面、父关掉）");
  assert(hc.isOpen, "子 popup 自己也留着（点的就是它）");
  dispatch("document", "pointerdown", { composedPath: () => [elsewhere, globalThis.document.body], stopPropagation() {}, preventDefault() {} });
  assert(!hp.isOpen && !hc.isOpen && parentClosed === 1 && childClosed === 1, "点真正的外面：父子都关");
});

// 0.6.0（子菜单，2026-12-11 Claude Opus 5.5）：父弹层被代码关掉（选了一项 / 宿主 close）时，锚在它里面的子弹层（旁边另开的子菜单）一起关，不留在半空。
test("[popup-menu] 父弹层 close() → 锚在它里面的子弹层一起关", async () => {
  const { openMenuPage } = await import("../src/index.ts");
  const anchor = node();
  const parent = node();
  const childAnchor = parent.adopt(node());
  const child = node();
  let childClosed = 0;
  const hp = openAdoptedPopup(parent, { anchor, band: "css" });
  const hc = openAdoptedPopup(child, { anchor: childAnchor, band: "css", onClose: () => childClosed++ });
  await tick();
  hp.close();
  assert(!hc.isOpen && childClosed === 1 && child.classList.contains("hidden"), "★子弹层跟着关（以前留着）");
  const pg = openMenuPage(node(), { title: "x", items: () => [] });
  assert(!pg.isOpen, "对没开着的弹层翻页：什么也不做，返回关着的句柄");
});
