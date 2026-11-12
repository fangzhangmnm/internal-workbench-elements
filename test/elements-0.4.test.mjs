// 0.4.0 三件（页签条 / 面板外壳 / 一项一行）。created 2026-11-12 by Claude Opus 5.5（MoonSinger小弟；MoonSinger 施工单 13-0 / 13-3）。
//   一个够这三件用的小 DOM 假件：元素树（父子、contains、closest / querySelectorAll 只认 .类名）、属性、dataset、事件冒泡（带 defaultPrevented）、焦点。
//   守：页签条点了 / 左右键挪了才回调、宿主 set / update 不回调；面板外壳关的两条路（人关 = 拆掉再回一次、宿主关 = 不回、都能重复调）、
//   Esc 只在壳的根上听且「下拉先收了（preventDefault）= 壳不关」、换内容不换滚动层、关了焦点回去；一项一行的转义和展开。
import { test, eq, assert } from "./runner.mjs";

function makeDom() {
  let active = null;
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.attrs = {}; this.dataset = {}; this.style = {}; this.hidden = false; this.type = ""; this._text = ""; this.innerHTML = ""; this.ls = []; const c = new Set(); this._c = c;
      this.classList = { add: (...x) => x.forEach((y) => c.add(y)), remove: (...x) => x.forEach((y) => c.delete(y)), contains: (x) => c.has(x), toggle: (x, on) => { const v = on ?? !c.has(x); if (v) c.add(x); else c.delete(x); return v; } }; }
    get className() { return [...this._c].join(" "); } set className(v) { this._c.clear(); for (const x of String(v).split(/\s+/).filter(Boolean)) this._c.add(x); }
    get textContent() { return this._text; } set textContent(v) { this._text = String(v); }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === doc.body || n === doc; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
    appendChild(n) { n.remove(); this.children.push(n); n.parentNode = this; return n; }
    replaceChild(n, old) { const i = this.children.indexOf(old); n.remove(); this.children[i] = n; n.parentNode = this; old.parentNode = null; return old; }
    remove() { if (this.parentNode) { const a = this.parentNode.children; a.splice(a.indexOf(this), 1); this.parentNode = null; } }
    contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
    closest(sel) { const k = sel.replace(/^\./, ""); for (let x = this; x && x !== doc; x = x.parentNode) if (x._c?.has(k) || (sel.startsWith("[data-") && x.dataset[sel.slice(6, -1).replace(/-([a-z])/g, (_, l) => l.toUpperCase())] !== undefined)) return x; return null; }
    querySelectorAll(sel) { const k = sel.replace(/^\./, ""), out = []; const walk = (n) => { for (const c of n.children) { if (c._c.has(k)) out.push(c); walk(c); } }; walk(this); return out; }
    addEventListener(t, fn) { this.ls.push({ t, fn }); } removeEventListener(t, fn) { const i = this.ls.findIndex((l) => l.t === t && l.fn === fn); if (i >= 0) this.ls.splice(i, 1); }
    focus() { active = this; } listeners() { return this.ls.length; }
  }
  const doc = { createElement: (t) => new El(t), get activeElement() { return active; }, body: null };
  doc.body = new El("body"); doc.body.parentNode = doc;
  /** 从 target 往上冒泡（只在元素上；不经过 document）。 */
  const fire = (target, type, init = {}) => { const e = { type, target, defaultPrevented: !!init.defaultPrevented, key: init.key, preventDefault() { this.defaultPrevented = true; } }; for (let n = target; n && n !== doc; n = n.parentNode) for (const l of [...(n.ls ?? [])]) if (l.t === type) l.fn(e); return e; };
  return { doc, El, fire, setActive: (n) => { active = n; } };
}
async function withDom(fn) {
  const d = makeDom(), old = globalThis.document; globalThis.document = d.doc;
  try { await fn(d); } finally { globalThis.document = old; }
}
const { createTabStrip, openPanelShell, settingRowHtml, wireSettingRows } = await import("../src/index.ts");
const TABS = [{ id: "ui", label: "界面", icon: "theme" }, { id: "snd", label: "音源", title: "装在这台设备上的声音" }, { id: "dev", label: "开发者" }];

test("[tab-strip] 点一格 = 亮它、回调一次；点亮着的那格不回调；左右键 / Home / End 挪 = 回调；宿主 set / update 不回调", () => withDom(({ fire }) => {
  const got = []; const ts = createTabStrip({ tabs: TABS, current: "ui", onPick: (id) => got.push(id) });
  const btn = (id) => ts.el.children.find((b) => b.dataset.tab === id), on = () => ts.el.children.filter((b) => b.getAttribute("aria-selected") === "true").map((b) => b.dataset.tab);
  eq(ts.el.getAttribute("role"), "tablist"); eq(ts.el.children.length, 3);
  eq(btn("snd").getAttribute("aria-label"), "装在这台设备上的声音", "全名进读屏名"); eq(btn("ui").getAttribute("aria-label"), "界面", "没给全名 = 短名");
  eq(on().join(), "ui");
  fire(btn("snd").children.at(-1), "click"); eq(got.join(), "snd", "点格子里的字也算点这一格"); eq(on().join(), "snd");
  fire(btn("snd"), "click"); eq(got.length, 1, "点亮着的那格不回调");
  fire(ts.el, "keydown", { key: "ArrowRight" }); eq(got.at(-1), "dev");
  fire(ts.el, "keydown", { key: "ArrowRight" }); eq(got.at(-1), "ui", "转回头");
  fire(ts.el, "keydown", { key: "End" }); eq(got.at(-1), "dev");
  const n = got.length; ts.set("ui"); eq(on().join(), "ui"); eq(got.length, n, "set 不回调");
  ts.update(TABS.filter((t) => t.id !== "ui")); eq(on().join(), "snd", "现在那页没了 = 第一页"); eq(got.length, n, "update 不回调");
  ts.dispose(); eq(ts.el.listeners(), 0, "拆掉监听");
}));

test("[panel-shell] 人关（钮 / 遮罩 / Esc）= 拆掉再回 onClose 一次；宿主 close() 不回调；都能重复调；焦点回去", () => withDom(({ doc, El, fire, setActive }) => {
  for (const how of ["btn", "backdrop", "esc", "host"]) {
    const opener = new El("button"); doc.body.appendChild(opener); setActive(opener);
    let closed = 0, other = []; const content = new El("div");
    const sh = openPanelShell({ title: "设置", content, buttons: [{ id: "x", label: "别的" }, { id: "ok", label: "好", primary: true }], closeId: "ok", onClose: () => closed++, onButton: (id) => other.push(id) });
    assert(sh.el.isConnected && sh.isOpen, `${how}：开着挂在 body 上`);
    const btn = (id) => sh.el.querySelectorAll("wbe-panel-btn").find((b) => b.dataset.panelBtn === id);
    fire(btn("x"), "click"); eq(other.join(), "x", "closeId 以外的钮回 onButton"); assert(sh.isOpen, "点别的钮不关");
    if (how === "btn") fire(btn("ok"), "click");
    else if (how === "backdrop") fire(sh.el, "click");
    else if (how === "esc") fire(sh.content, "keydown", { key: "Escape" });
    else sh.close();
    assert(!sh.isOpen && !sh.el.isConnected, `${how}：拆掉了`);
    eq(closed, how === "host" ? 0 : 1, `${how}：回调次数`);
    sh.close(); fire(sh.el, "click"); eq(closed, how === "host" ? 0 : 1, `${how}：再关一次不出事、不多回调`);
    eq(doc.activeElement, opener, `${how}：焦点回到打开之前那个元素`);
    eq(sh.el.listeners(), 0, `${how}：监听拆了`);
  }
}));

test("[panel-shell] Esc：壳里开着的下拉先收了（preventDefault）= 壳不关；再按一下才关。监听只在壳的根上（不挂 document）", () => withDom(({ doc, El, fire }) => {
  let closed = 0; const content = new El("div"), dd = new El("button"); content.appendChild(dd);
  const sh = openPanelShell({ title: "设置", content, buttons: [{ id: "ok", label: "好" }], closeId: "ok", onClose: () => closed++ });
  eq(doc.body.listeners(), 0, "body 上没挂监听");
  fire(dd, "keydown", { key: "Escape", defaultPrevented: true });   // 库里的下拉在 document 捕获阶段先收了这一下（popup-menu onKey：preventDefault + 关自己）
  assert(sh.isOpen && closed === 0, "下拉收了这一下：壳不关");
  fire(dd, "keydown", { key: "Escape" });
  assert(!sh.isOpen && closed === 1, "再按一下：壳关");
}));

test("[panel-shell] 换内容只换宿主那一块，滚动层还是同一个节点；页签条在标题下面", () => withDom(({ El }) => {
  const a = new El("div"), b = new El("div"); let picked = null;
  const sh = openPanelShell({ title: "设置", tabs: { tabs: TABS, current: "ui", onPick: (id) => { picked = id; } }, content: a, buttons: [{ id: "ok", label: "好" }], closeId: "ok", onClose() {}, width: "wide" });
  const scroller = sh.scroller; eq(sh.content, a); assert(scroller.contains(a));
  sh.setContent(b); eq(sh.scroller, scroller, "滚动层没换"); eq(sh.content, b); assert(scroller.contains(b) && !scroller.contains(a), "里面换成了新的那一块");
  assert(!!sh.tabs && sh.el.contains(sh.tabs.el), "页签条在壳里"); sh.tabs.set("dev"); eq(picked, null, "宿主 set 不回调");
  sh.close();
}));

test("[setting-row] 转义：标记和读屏名库转义、名字和内容原样（宿主转义）；说明段收着；没有标记 = 不画", () => {
  const h = settingRowHtml({ label: "<b>音源</b>", control: "<button>删</button>", notes: [{ mark: "?", label: "这是\"什么\"", html: "<i>说明</i>" }, { mark: "©", label: "版权和使用规则", html: "条款" }], attrs: ' data-k="s"' });
  assert(h.includes("<b>音源</b>") && h.includes("<i>说明</i>") && h.includes("<button>删</button>"), "HTML 的几样原样");
  assert(h.includes('aria-label="这是&quot;什么&quot;"'), "读屏名转义"); assert(h.includes(">©</button>"), "标记是字");
  eq((h.match(/class="wbe-row-note"[^>]*hidden/g) ?? []).length, 2, "两段说明都收着"); assert(h.startsWith('<div class="wbe-row" data-k="s">'), "宿主属性拼在根上");
  assert(!settingRowHtml({ label: "x" }).includes("wbe-row-mark"), "没有标记 = 不画");
});

test("[setting-row] 点标记 = 展开那一段、同一行别的段收起；再点 = 收；解绑之后不响应", () => withDom(({ El, fire }) => {
  const root = new El("div"), row = new El("div"); row.className = "wbe-row"; root.appendChild(row);
  const head = new El("div"); head.className = "wbe-row-head"; row.appendChild(head);
  const marks = [0, 1].map((k) => { const m = new El("button"); m.className = "wbe-row-mark"; m.dataset.note = String(k); m.setAttribute("aria-expanded", "false"); head.appendChild(m); return m; });
  const notes = [0, 1].map((k) => { const n = new El("div"); n.className = "wbe-row-note"; n.dataset.note = String(k); n.hidden = true; row.appendChild(n); return n; });
  const off = wireSettingRows(root);
  fire(marks[0], "click"); eq(notes.map((n) => n.hidden).join(), "false,true"); eq(marks[0].getAttribute("aria-expanded"), "true");
  fire(marks[1], "click"); eq(notes.map((n) => n.hidden).join(), "true,false", "换一段 = 前一段收起");
  fire(marks[1], "click"); eq(notes.map((n) => n.hidden).join(), "true,true", "再点 = 收");
  off(); fire(marks[0], "click"); eq(notes[0].hidden, true, "解绑之后不响应");
}));
