// 0.4.0 三件（页签条 / 面板外壳 / 一项一行）。created 2026-11-12 by Claude Opus 5.5（MoonSinger小弟；MoonSinger 施工单 13-0 / 13-3）。
//   一个够这三件用的小 DOM 假件：元素树（父子、contains、closest / querySelectorAll 只认 .类名）、属性、dataset、事件冒泡（带 defaultPrevented）、焦点。
//   守：页签条点了 / 左右键挪了才回调、宿主 set / update 不回调；面板外壳关的两条路（人关 = 拆掉再回一次、宿主关 = 不回、都能重复调）、
//   Esc 只在壳的根上听且「下拉先收了（preventDefault）= 壳不关」、换内容不换滚动层、关了焦点回去；一项一行的转义和展开。
import { test, eq, assert } from "./runner.mjs";

function makeDom() {
  let active = null;
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.attrs = {}; this.dataset = {}; this.style = {}; this.hidden = false; this.disabled = false; this.scrollTop = 0; this.type = ""; this._text = ""; this.innerHTML = ""; this.ls = []; const c = new Set(); this._c = c;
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
  const fire = (target, type, init = {}) => {
    const e = init.ev ?? { type, target, defaultPrevented: !!init.defaultPrevented, key: init.key, isComposing: !!init.isComposing, keyCode: init.keyCode ?? 0, shiftKey: !!init.shiftKey, stopped: false,
      preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; } };
    for (let n = target; n && n !== doc && !e.stopped; n = n.parentNode) for (const l of [...(n.ls ?? [])]) if (l.t === type) l.fn(e);
    return e;
  };
  return { doc, El, fire, setActive: (n) => { active = n; } };
}
async function withDom(fn) {
  const d = makeDom(), old = globalThis.document; globalThis.document = d.doc;
  try { await fn(d); } finally { globalThis.document = old; }
}
const { createTabStrip, openPanelShell, settingRowHtml, wireSettingRows } = await import("../src/index.ts");
const { noteOutsideTap } = await import("../src/outside-tap.ts");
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
    else if (how === "backdrop") { fire(sh.el, "pointerdown"); fire(sh.el, "click"); }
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

test("[setting-row] 转义：成员名不以 Html 结尾 = 纯文字、库转义（名字、标记、读屏名、属性值）；以 Html 结尾的原样；说明段收着；没有标记 = 不画", () => {
  const h = settingRowHtml({ label: "<b>我的 .sf2</b> & \"x\"", controlHtml: "<button>删</button>", belowHtml: "<ul></ul>", notes: [{ mark: "?", label: "这是\"什么\"", html: "<i>说明</i>" }, { mark: "©", label: "版权和使用规则", html: "条款" }], attrs: { "data-k": 's"><img src=x>' } });
  assert(h.includes("&lt;b&gt;我的 .sf2&lt;/b&gt; &amp; &quot;x&quot;") && !h.includes("<b>我的"), "名字（纯文字）库转义：从 .sf2 读出来的外来名字不会变成标签");
  assert(h.includes("<i>说明</i>") && h.includes("<button>删</button>") && h.includes("<ul></ul>"), "以 Html 结尾的几样原样");
  assert(h.includes('aria-label="这是&quot;什么&quot;"'), "读屏名转义"); assert(h.includes(">©</button>"), "标记是字");
  eq((h.match(/class="wbe-row-note"[^>]*hidden/g) ?? []).length, 2, "两段说明都收着");
  assert(h.startsWith('<div class="wbe-row" data-k="s&quot;&gt;&lt;img src=x&gt;">'), "属性值库转义");
  assert(settingRowHtml({ labelHtml: "<b>音源</b>" }).includes("<b>音源</b>"), "要带标记的名字给 labelHtml");
  let threw = false; try { settingRowHtml({ label: "x", attrs: { 'onclick="x" data-a': "1" } }); } catch { threw = true; } assert(threw, "属性名只许字母数字和 -");
  for (const k of ["onclick", "OnMouseOver", "onfocus"]) { let t = false; try { settingRowHtml({ label: "x", attrs: { [k]: "alert(1)" } }); } catch { t = true; } assert(t, `属性名以 on 开头（不分大小写）= 抛错：${k}（值是外来的字时会被当脚本跑，转义救不了）`); }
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

test("[panel-shell] 点遮罩要按下和松手都在遮罩上：卡片里按下、拖到遮罩松手（click 落在根上）不关；输入法组字时的 Esc 不关", () => withDom(({ El, fire }) => {
  let closed = 0; const content = new El("div"), input = new El("input"); content.appendChild(input);
  const sh = openPanelShell({ title: "设置", content, buttons: [{ id: "ok", label: "好" }], closeId: "ok", onClose: () => closed++ });
  fire(input, "pointerdown"); fire(sh.el, "click");
  assert(sh.isOpen && closed === 0, "卡片里按下、遮罩上松手 = 不关");
  fire(input, "keydown", { key: "Escape", isComposing: true }); fire(input, "keydown", { key: "Escape", keyCode: 229 });
  assert(sh.isOpen && closed === 0, "组字时的 Esc（isComposing / 229）不关");
  fire(sh.el, "pointerdown"); fire(sh.el, "click");
  assert(!sh.isOpen && closed === 1, "按下和松手都在遮罩上 = 关");
}));

test("[panel-shell] 壳里开着下拉时点遮罩 = 只收下拉（下拉记下这一击）、壳不关；再点一下遮罩才关", () => withDom(({ El, fire }) => {
  let closed = 0; const sh = openPanelShell({ title: "设置", content: new El("div"), buttons: [{ id: "ok", label: "好" }], closeId: "ok", onClose: () => closed++ });
  const ev = { type: "pointerdown", target: sh.el, defaultPrevented: false, stopped: false, preventDefault() {}, stopPropagation() { this.stopped = true; } };
  noteOutsideTap(ev);   // 弹出菜单在 document 捕获阶段收了这一击（关掉自己）、记下它
  fire(sh.el, "pointerdown", { ev }); fire(sh.el, "click");
  assert(sh.isOpen && closed === 0, "这一击是下拉收的：壳不关");
  fire(sh.el, "pointerdown"); fire(sh.el, "click");
  assert(!sh.isOpen && closed === 1, "再点一下遮罩：壳关");
}));

test("[panel-shell / tab-strip] 新加的两件处理过的键不再往外冒（preventDefault + stopPropagation）：壳的 Esc、页签条的左右 / Home / End", () => withDom(({ El, fire }) => {
  const sh = openPanelShell({ title: "设置", tabs: { tabs: TABS, current: "ui", onPick() {} }, content: new El("div"), buttons: [{ id: "ok", label: "好" }], closeId: "ok", onClose() {} });
  const k = fire(sh.tabs.el, "keydown", { key: "ArrowRight" }); assert(k.defaultPrevented && k.stopped, "页签条的 ArrowRight");
  const h = fire(sh.tabs.el, "keydown", { key: "Home" }); assert(h.defaultPrevented && h.stopped, "页签条的 Home");
  const e = fire(sh.content, "keydown", { key: "Escape" }); assert(e.defaultPrevented && e.stopped && !sh.isOpen, "壳的 Esc");
}));

test("[panel-shell] 焦点不出壳：Tab 在最后一个可聚焦的上 = 回到第一个，Shift+Tab 在第一个上 = 到最后一个（藏着的、灰着的跳过）", () => withDom(({ doc, El, fire, setActive }) => {
  const content = new El("div"), a = new El("button"), hiddenBox = new El("div"), inHidden = new El("button"), off = new El("button");
  hiddenBox.hidden = true; hiddenBox.appendChild(inHidden); off.disabled = true; content.appendChild(a); content.appendChild(hiddenBox); content.appendChild(off);
  const sh = openPanelShell({ title: "设置", tabs: { tabs: TABS, current: "ui", onPick() {} }, content, buttons: [{ id: "x", label: "别的" }, { id: "ok", label: "好" }], closeId: "ok", onClose() {} });
  const okBtn = sh.el.querySelectorAll("wbe-panel-btn").find((b) => b.dataset.panelBtn === "ok"), first = sh.tabs.el.children.find((b) => b.getAttribute("tabindex") === "0");
  setActive(okBtn); const t = fire(okBtn, "keydown", { key: "Tab" });
  assert(t.defaultPrevented && doc.activeElement === first, "最后一个上按 Tab = 回到第一个（亮着的那一格页签）");
  setActive(first); const st = fire(first, "keydown", { key: "Tab", shiftKey: true });
  assert(st.defaultPrevented && doc.activeElement === okBtn, "第一个上按 Shift+Tab = 到最后一个");
  setActive(a); const mid = fire(a, "keydown", { key: "Tab" }); assert(!mid.defaultPrevented, "中间的 Tab 照浏览器的来");
  sh.close();
}));

test("[panel-shell] 人点页签换页 = 壳先把滚动层回顶、再回调；宿主自己 tabs.set / setContent 不动滚动", () => withDom(({ El, fire }) => {
  let seen = -1; const sh = openPanelShell({ title: "设置", tabs: { tabs: TABS, current: "ui", onPick: () => { seen = sh.scroller.scrollTop; } }, content: new El("div"), buttons: [{ id: "ok", label: "好" }], closeId: "ok", onClose() {} });
  sh.scroller.scrollTop = 120; fire(sh.tabs.el.children.find((b) => b.dataset.tab === "snd"), "click");
  eq(seen, 0, "回调的时候滚动层已经回顶了");
  sh.scroller.scrollTop = 80; sh.tabs.set("dev"); sh.setContent(new El("div")); eq(sh.scroller.scrollTop, 80, "宿主换页 / 换内容 = 滚动不动");
  sh.close();
}));

// 0.4.1（2026-11-13 Claude Opus 5.5，MoonSinger小弟）：窄宽度下名字不被控件盖住。这里的 DOM 假件不排版，所以守的是规则本身；
//   真排版的那一条在写歌软件 test/e2e/settings-libs.mjs（英文手机宽：每一行名字的右边不压到控件）。
test("[setting-row] 窄宽度：行能折、名字不缩到比自己的字还窄、控件能占满一整行（不再是最多 62%）", async () => {
  const fs = await import("node:fs"), css = fs.readFileSync(new URL("../src/workbench-elements.css", import.meta.url), "utf8");
  const rule = (sel) => { const m = new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`).exec(css); return m ? m[1] : ""; };
  assert(/flex-wrap:\s*wrap/.test(rule(".wbe-row-head")), "行头能折");
  assert(!/min-width:\s*0\b/.test(rule(".wbe-row-label")), "名字没有 min-width: 0（不许被挤到比自己的字还窄）");
  const ctl = rule(".wbe-row-ctl");
  assert(/max-width:\s*100%/.test(ctl) && !/62%/.test(ctl) && /margin-left:\s*auto/.test(ctl), "控件能占满一整行、换行后靠右");
});

// 0.9.5：页签条放不下收进「»」（2026-12-14 Claude Opus 5.5）
const { tabsThatFit } = await import("../src/tab-strip.ts");
test("[tab-strip »] 放得下全露；放不下从末尾往前藏、给「»」留地方；现在那一页永远露着", () => {
  const show = (r) => r.map((x) => (x ? "1" : "0")).join("");
  eq(show(tabsThatFit([40, 40, 40], 120, 20, 0)), "111", "刚好放得下");
  eq(show(tabsThatFit([40, 40, 40, 40], 120, 20, 0)), "1100", "四格放三格的地方，还要留「»」= 露两格");
  eq(show(tabsThatFit([40, 40, 40, 40], 120, 20, 3)), "1001", "现在那一页在末尾 = 不藏它，往前藏别的");
});
