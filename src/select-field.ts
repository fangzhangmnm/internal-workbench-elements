// select-field —— 下拉标准件：原生 <select> 的替身（一颗按钮 + popup-menu compact 弹层）。
// 0.3.0 起第六件。added 2026-11-12 by Claude Opus 5.5（MoonSinger小弟；MoonSinger 施工单 7-T，user 2026-11-12「当然要抽库…可以跳一个小版本」）。
// 来历：WeebPaint v0.14.86 `src/ui/select-field.ts`（created 2026-09-02 by Claude Fable 5.1，UI 纪元 C6）→ 这里。搬，不改语义、不改接口名字；
//   摘掉了画画软件自己的两样：Vue 的包装（SelectFieldVue，留在画画软件）、右下角小三角取自画画软件的 icon.ts（这里内联同一枚形状）。
//
// 为什么不用原生 <select>（WeebPaint 考古 T6）：它的打开态归浏览器——iPad 弹系统的层（系统字体、夜间白底白字、装不了 SVG 图标）。
// 用法：静态节点 = 页面里一个 <button>，mountSelectField(el, …)（这里补上文字和角标）；现建 = createSelectField(…)。
// 受控：当前值由宿主持有（value()），钮面永远从它算；值在外面改了 → refresh()。
// 钮面三档（face）：
//   "label"（默认；有地方，写全名）/ "short"（定宽：写 SelectItem.short 缩写，没缩写退回全名、放不下省略号）
//   / "icon"（只画当前项的图标；那一项没图标 = 退回缩写，钮面永不空白）。弹层里永远是全名（+ 图标）。
//   定宽的「宽」= 这个下拉自己量：所有项缩写里最宽的一条 + 自己的左右内边距 / 边框（+ 图标位）——换项不抖，也不为别的下拉留空；
//   量不到（还没进页面 / 没有布局环境）= 留 CSS 兜底宽 --select-fixed-w。
// 分组：SelectItem.group 换了就在弹层里插一行组名（不可点）；当前项打勾；disabled 的项灰着点不动。
// 键盘：弹层的上下键 / 回车 / Esc 归 popup-menu（项都是按钮）。层级：band 交给 popup-menu（面板里传 "modal" 压过面板）。
// 样式：`workbench-elements.css` 的 `.select-field*`（排版 + 角标）；按钮的皮（底色 / 边框 / 圆角 / 字号）归宿主自己的类。
//
// 分类树（0.9.2，2026-12-14 Claude Opus 5.5；三维模拟屏幕工单第三节，user 12-14「找一下我们应该有带分类和展开收起的下拉的，做一个深模块」）：
//   项带 children = 这一项是一个分类（不另立一种东西），点开的弹层换成一棵树：分类一行（▸ / ▾，点了展开、收起，弹层不关），
//   下面缩进一层是它的孩子；选一项（没有孩子的）= onChange(它的 value)、关掉。两三层都行（不限深）。
//   没有能选的孩子的分类不出现（一路往下都没有叶子 = 整枝不画）。钮面 = 现在选着的那一项（在树里找）的名字。
//   展开着哪些 = 这个下拉自己记着（一个 Set，跟着这个下拉活，不往外回调、不进文件）：每次打开把现在选着的那一项所在的分类都展开，别的照上次。
//   没有一项带 children = 和以前一模一样（popup-menu 的分组 / 打勾那一条路）。
//   键盘：上下键走行（popup-menu 的），→ 展开、← 收起（在叶子上 ← = 跳到它的分类），回车 / 空格 = 点。
//   弹层的生命周期（挂 body、band、点外面关、Esc、栈、钳视口）全交 popup-menu 的 openAdoptedPopup，这里只画行、管展开收起。
//
// 第一级做成页签（0.9.3，2026-12-14 Claude Opus 5.5；三维屏幕和画风工单第 23 件，user 12-14：「第一级还是tab，下面是可以下拉的列表，
//   也许这个小模块可以配置第一集是不是tab」）：opts.topTabs = true 时，树的第一级画成弹层顶上一排页签（tab-strip 那一件），
//   下面只画这一页的分类树（这一项的孩子，从第 0 层缩进起）。第一级里的叶子也是一页，页里只有它自己那一行（点页签不选东西，
//   选东西永远是点行；键盘在页签上左右挪也不会误选）。打开时停在现在选着的那一项所在的那一页；不在树里 = 上次停的那一页（没有 = 第一页）。
//   页签上的字用第一级那一项的 short（没有 = label），全名在悬停提示里。没有能选的叶子的第一级不出页签。
//   页签放不下 = 收进末尾一颗「»」（0.9.5，页签条的 more；现在那一页永远露着）。
//   topTabs 不写 / false = 和 0.9.2 一模一样；树里一项都不带 children 时 topTabs 不起作用（那是平的下拉）。

import { togglePopupMenu, openAdoptedPopup, type PopupBand, type PopupMenuHandle, type PopupMenuItem } from "./popup-menu.ts";
import { iconHtml } from "./icon.ts";
import { createTabStrip } from "./tab-strip.ts";

/** 一项：value = 宿主的值；label = 全名（弹层里写的）；short = 定宽钮面的缩写；icon = sprite 的 symbol id；group = 组名（换了就插组标题）。
 *  0.9.2 起：hint = 行尾的说明（纯文字，库转义；只在分类树里画）；disabled 可以是一句为什么（纯文字：灰着，那句话代替 hint 写在行尾）；
 *  children = 这一项是一个分类（分类树，见文件头），它自己的 value 只当分类的身份（记展开着哪些），选不中。 */
export interface SelectItem { value: string; label: string; short?: string; icon?: string; group?: string; hint?: string; disabled?: boolean | string; children?: SelectItem[] }
export type SelectFace = "label" | "short" | "icon";
export interface SelectFieldOpts {
  items: () => SelectItem[];
  /** 受控：当前值由宿主持有。 */
  value: () => string;
  onChange: (v: string) => void;
  /** 弹层压在哪一层（面板 / 弹窗里传 "modal"）；默认 menu。 */
  band?: PopupBand;
  align?: "left" | "right";
  ariaLabel?: string;
  /** 钮面档（见文件头）；默认 label。 */
  face?: SelectFace;
  /** 0.9.3：分类树的第一级画成弹层顶上的一排页签（见文件头）；默认 false。
   *  0.9.5：页签放不下收进末尾一颗「»」（页签条的 more）；写成 { moreTitle } = 「»」的悬停提示和读屏名（纯文字；true = 没有提示）。 */
  topTabs?: boolean | { moreTitle: string };
}
export interface SelectField {
  readonly el: HTMLElement;
  readonly value: string;
  /** 值在外面改了 → 重画钮面。 */
  refresh(): void;
  dispose(): void;
}

/** 右下角小三角（「有三角 = 有菜单」；和画画软件工具条变体槽同一颗形状）。 */
const CARET_SVG = `<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M7.2 2.8 V7.2 H2.8 Z" fill="currentColor" stroke="none"/></svg>`;
/** 组标题在弹层里的 id 前缀（点它 = 不做事、不收）。 */
const GROUP_PREFIX = "__group:";

/** 一组项 + 当前值 → 弹层的项（换组插一行组标题；当前项打勾）。纯函数。 */
export function selectMenuItems(items: readonly SelectItem[], cur: string): PopupMenuItem[] {
  const out: PopupMenuItem[] = [];
  let group: string | undefined;
  for (const it of items) {
    if (it.group !== group) { group = it.group; if (group) out.push({ id: `${GROUP_PREFIX}${group}`, label: group, header: true }); }
    out.push({ id: it.value, label: it.label, icon: it.icon, checked: it.value === cur, disabled: !!it.disabled });
  }
  return out;
}

// ---- 分类树（0.9.2）----

/** 分类树里画出来的一行。category = 有孩子的那种（open = 展开着）；leaf = 能选的。 */
export interface SelectTreeRow { item: SelectItem; depth: number; kind: "category" | "leaf"; open: boolean; checked: boolean }

/** 这一枝里有没有能选的项（叶子）。灰着的叶子也算（它要画出来说为什么）。 */
function hasLeaf(it: SelectItem): boolean { return it.children ? it.children.some(hasLeaf) : true; }

/** 树里第一个 value = v 的叶子（钮面用）。 */
export function findSelectLeaf(items: readonly SelectItem[], v: string): SelectItem | undefined {
  for (const it of items) {
    if (it.children) { const hit = findSelectLeaf(it.children, v); if (hit) return hit; }
    else if (it.value === v) return it;
  }
  return undefined;
}

/** value = v 的那一项所在的各级分类的 value（外层在前）；不在树里 = []。 */
export function selectTreePath(items: readonly SelectItem[], v: string): string[] {
  for (const it of items) {
    if (it.children) { const sub = selectTreePath(it.children, v); if (sub.length || findSelectLeaf(it.children, v)) return [it.value, ...sub]; }
  }
  return [];
}

/** 一棵树 + 现在选着的 + 展开着哪些 → 画出来的行（收起的分类不往下走；没有叶子的分类不画）。纯函数。 */
export function selectTreeRows(items: readonly SelectItem[], cur: string, expanded: ReadonlySet<string>, depth = 0): SelectTreeRow[] {
  const out: SelectTreeRow[] = [];
  for (const it of items) {
    if (!hasLeaf(it)) continue;
    if (it.children) {
      const open = expanded.has(it.value);
      out.push({ item: it, depth, kind: "category", open, checked: false });
      if (open) out.push(...selectTreeRows(it.children, cur, expanded, depth + 1));
    } else out.push({ item: it, depth, kind: "leaf", open: false, checked: it.value === cur });
  }
  return out;
}

/** 页签那一档：哪几页（第一级里有叶子的那几项）、打开时停在哪一页。cur 在哪一页就停哪一页；不在树里 = last（不是一页了 = 第一页）。纯函数。 */
export function selectTabPages(items: readonly SelectItem[], cur: string, last?: string): { pages: SelectItem[]; page: string | undefined } {
  const pages = items.filter(hasLeaf);
  const home = pages.find((p) => p.children ? !!findSelectLeaf(p.children, cur) : p.value === cur);
  const page = home?.value ?? (pages.some((p) => p.value === last) ? last : pages[0]?.value);
  return { pages, page };
}
/** 一页里画的那几项：分类 = 它的孩子；叶子 = 它自己一行。 */
function pageItems(page: SelectItem | undefined): readonly SelectItem[] { return !page ? [] : page.children ?? [page]; }

const TREE_CHEV = `<svg class="wbe-tree-select-chev" viewBox="0 0 8 8" aria-hidden="true"><path d="M2.5 1.2 L6 4 L2.5 6.8 Z" fill="currentColor" stroke="none"/></svg>`;
const TREE_CHECK = `<svg class="wbe-tree-select-check" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6.4 L4.9 9 L9.8 3.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function treeRowsHtml(rows: readonly SelectTreeRow[]): string {
  let html = "";
  rows.forEach((r, i) => {
    const it = r.item;
    const why = typeof it.disabled === "string" ? it.disabled : "";
    const note = why || it.hint || "";
    const cls = `menu-item popup-menu-item wbe-tree-select-row wbe-tree-select-${r.kind}` + (r.open ? " open" : "") + (r.checked ? " on" : "");
    const aria = r.kind === "category" ? ` aria-expanded="${r.open}"` : ` role="menuitemradio" aria-checked="${r.checked}"`;
    const title = why ? ` title="${escapeHtml(why)}"` : "";
    html += `<button type="button" class="${cls}" data-row="${i}" style="--wbe-depth:${r.depth}"${aria}${title}${it.disabled && r.kind === "leaf" ? " disabled" : ""}>`
      + (r.kind === "category" ? TREE_CHEV : TREE_CHECK)
      + `<span class="menu-item-label">${escapeHtml(it.label)}</span>`
      + (note ? `<span class="wbe-tree-select-hint">${escapeHtml(note)}</span>` : "")
      + `</button>`;
  });
  return html;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

// 量文字宽用的隐藏 span（全库一只，挂 body；只量缩写宽度）
let _measurerEl: HTMLElement | null = null;
function _measurer(): HTMLElement {
  if (!_measurerEl || !_measurerEl.isConnected) {
    _measurerEl = document.createElement("span");
    _measurerEl.setAttribute("aria-hidden", "true");
    _measurerEl.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;";
    document.body.appendChild(_measurerEl);
  }
  return _measurerEl;
}

export function mountSelectField(el: HTMLElement, opts: SelectFieldOpts): SelectField {
  const face: SelectFace = opts.face ?? "label";
  el.classList.add("select-field");
  el.classList.toggle("select-field--fixed", face === "short");
  el.classList.toggle("select-field--icon", face === "icon");
  el.dataset.face = face;
  el.setAttribute("aria-haspopup", "listbox");
  if (opts.ariaLabel) el.setAttribute("aria-label", opts.ariaLabel);
  // 已有文字位（同一个节点第二次 mount）就复用：扫直系子节点（不用 querySelector）
  let label = ([...el.childNodes] as HTMLElement[]).find((n) => (n.className || "").split(" ").includes("select-field-label")) ?? null;
  if (!label) {
    label = document.createElement("span");
    label.className = "select-field-label";
    el.appendChild(label);
    const caret = document.createElement("span");
    caret.className = "select-field-caret";
    caret.innerHTML = CARET_SVG;
    el.appendChild(caret);
  }
  let iconEl: HTMLElement | null = null;   // 钮面图标位
  let sizedKey = "";                        // 上次定宽量的是哪组缩写（项没变就不重量）
  const sizeFixed = (items: SelectItem[]) => {
    if (face !== "short" || !el.isConnected) return;
    const anyIcon = items.some((it) => !!it.icon);
    const key = items.map((it) => it.short ?? it.label).join("\u0001") + (anyIcon ? "\u0002" : "");
    if (key === sizedKey) return;
    const cs = getComputedStyle(el);
    const m = _measurer();
    m.style.fontFamily = cs.fontFamily; m.style.fontSize = cs.fontSize; m.style.fontWeight = cs.fontWeight; m.style.fontStyle = cs.fontStyle; m.style.letterSpacing = cs.letterSpacing;
    let maxW = 0;
    for (const it of items) { m.textContent = it.short ?? it.label; maxW = Math.max(maxW, m.getBoundingClientRect().width); }
    if (!(maxW > 0)) return;   // 量不到 → 留 CSS 兜底宽
    sizedKey = key;
    const px = (v: string) => parseFloat(v) || 0;
    const chrome = px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.borderLeftWidth) + px(cs.borderRightWidth);
    const iconW = anyIcon ? (iconEl?.getBoundingClientRect().width || 18) + px(cs.columnGap || cs.gap) : 0;
    el.style.width = `${Math.ceil(maxW + chrome + iconW)}px`;
  };
  const refresh = () => {
    const v = opts.value();
    const items = opts.items();
    const cur = findSelectLeaf(items, v);
    const full = cur?.label ?? v;
    const brief = cur?.short ?? full;
    el.dataset.value = v;   // 当前值落在节点上（测试 / 探针读；只图标档没文字可读）
    if (cur?.icon) {
      if (!iconEl) { iconEl = document.createElement("span"); iconEl.className = "select-field-icon"; el.insertBefore(iconEl, label); }
      iconEl.innerHTML = iconHtml(cur.icon);
    } else if (iconEl) { iconEl.remove(); iconEl = null; }
    // 文字：label 档全名；short 档缩写；icon 档只在没图标可画时退回缩写
    const text = face === "label" ? full : (face === "short" || !cur?.icon) ? brief : "";
    label!.textContent = text;
    label!.hidden = text === "";
    sizeFixed(items);
  };
  // 分类树：展开着哪些（跟着这个下拉活）、开着的那一个弹层
  const expanded = new Set<string>();
  let tree: PopupMenuHandle | null = null;
  let lastPage: string | undefined;   // 页签那一档：上次停在哪一页（跟着这个下拉活）
  const openTree = () => {
    for (const id of selectTreePath(opts.items(), opts.value())) expanded.add(id);
    const box = document.createElement("div");
    box.className = "menu-panel popup-menu popup-menu--list wbe-tree-select";
    box.setAttribute("role", "menu");
    // 页签那一档：顶上一排页签，下面一层装行；不是这一档 = 行直接画进 box
    let page: string | undefined;
    let list: HTMLElement = box;
    let layoutTabs = (): void => {};
    if (opts.topTabs) {
      const t = selectTabPages(opts.items(), opts.value(), lastPage);
      page = lastPage = t.page;
      box.classList.add("wbe-tree-select--tabs");
      const strip = createTabStrip({
        tabs: t.pages.map((p) => ({ id: p.value, label: p.short ?? p.label, title: p.label })), current: page ?? "",
        onPick: (id) => { page = lastPage = id; draw(); tree?.refresh(); },
        more: { title: typeof opts.topTabs === "object" ? opts.topTabs.moreTitle : "", band: opts.band ?? "menu" },
      });
      layoutTabs = () => strip.layout();
      list = document.createElement("div"); list.className = "wbe-tree-select-page"; list.setAttribute("role", "tabpanel");
      box.append(strip.el, list);
    }
    let rows: SelectTreeRow[] = [];
    const draw = (focusValue?: string) => {
      const all = opts.items();
      rows = selectTreeRows(opts.topTabs ? pageItems(all.find((p) => p.value === page)) : all, opts.value(), expanded);
      list.innerHTML = treeRowsHtml(rows);
      const at = focusValue != null ? rows.findIndex((r) => r.item.value === focusValue) : rows.findIndex((r) => r.checked);
      if (at >= 0) { try { (list.querySelector(`[data-row="${at}"]`) as HTMLButtonElement | null)?.focus({ preventScroll: focusValue == null }); } catch { /* 假 DOM */ } }
    };
    const setOpen = (r: SelectTreeRow, open: boolean) => {
      if (open) expanded.add(r.item.value); else expanded.delete(r.item.value);
      draw(r.item.value); h.refresh();
    };
    const rowOf = (t: EventTarget | null): SelectTreeRow | undefined => {
      const b = (t as Element | null)?.closest?.("[data-row]") as HTMLElement | null;
      return b ? rows[Number(b.dataset.row)] : undefined;
    };
    list.addEventListener("click", (e) => {
      const r = rowOf(e.target);
      if (!r) return;
      e.stopPropagation();
      if (r.kind === "category") { setOpen(r, !r.open); return; }
      if (r.item.disabled) return;
      h.close();
      opts.onChange(r.item.value);
      refresh();
    });
    list.addEventListener("keydown", (e) => {
      const r = rowOf(e.target);
      if (!r) return;
      if (e.key === "ArrowRight" && r.kind === "category" && !r.open) { e.preventDefault(); setOpen(r, true); }
      else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (r.kind === "category" && r.open) { setOpen(r, false); return; }
        const i = rows.indexOf(r);   // 往上找第一个浅一层的分类
        for (let j = i - 1; j >= 0; j--) if (rows[j].depth < r.depth) { try { (list.querySelector(`[data-row="${j}"]`) as HTMLButtonElement | null)?.focus(); } catch { /* 假 DOM */ } break; }
      }
    });
    document.body.appendChild(box);
    draw();
    const h = openAdoptedPopup(box, {
      anchor: el, band: opts.band ?? "menu", align: opts.align ?? "left", offsetY: 4, ariaLabel: opts.ariaLabel,
      onClose: () => { box.remove(); if (tree === h) tree = null; },
    });
    tree = h;
    draw();   // 挂上之后再聚焦一次（假 DOM / 刚进页面时第一次聚焦不到）
    layoutTabs();   // 露出来了才量得到宽度
  };
  const onClick = (e: Event) => {
    e.stopPropagation();
    if (opts.items().some((it) => it.children)) {
      if (tree?.isOpen) { tree.close(); return; }
      openTree();
      return;
    }
    togglePopupMenu<string>({
      anchor: el, variant: "compact", band: opts.band ?? "menu", align: opts.align ?? "left", offsetY: 4,
      items: () => selectMenuItems(opts.items(), opts.value()),
      onPick: (v) => { if (v.startsWith(GROUP_PREFIX)) return "keep"; opts.onChange(v); refresh(); },
    });
  };
  el.addEventListener("click", onClick);
  refresh();
  return {
    el,
    get value() { return opts.value(); },
    refresh,
    dispose() { el.removeEventListener("click", onClick); tree?.close(); },
  };
}

/** 现建一个下拉按钮。 */
export function createSelectField(opts: SelectFieldOpts & { id?: string; className?: string }): SelectField {
  const b = document.createElement("button");
  b.type = "button";
  if (opts.id) b.id = opts.id;
  if (opts.className) b.className = opts.className;
  return mountSelectField(b, opts);
}
