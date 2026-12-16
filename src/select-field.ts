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
//
// 画树、展开收起、页签、键盘在 select-tree.ts（0.9.9 起，能单独挂）；这里只有钮面和弹层：点开 = 把那个零件装进弹层。
//
// 选了不关（0.9.9，2026-12-16 Claude Opus 5.5；三维 UI 预制件工单第 6 刀，user 12-16「点一个，画面就跟着变 要」「但是不是每次都是这样。可以专门配置」）：
//   opts.stayOpen = true 时，点一项 = 交值、勾换过去、弹层留着；点外面、Esc、再点一次钮才收。上下键走到哪一项就交哪一项。
//   平的一列（没有一项带 children）也用 select-tree 画（分组的小标题照画；不画图标）。
//   弹层不因为选了一项挪位置；钮被滚动带走了 = 跟着钮走，不收。
//   外面换了值 = refresh()：钮面和弹层里的勾一起换，展开着哪些、停在哪一页、滚到哪、焦点不动。宿主不认选的那一项 = 也叫一次 refresh()。
//   onChange 的第二个参数 changing：按着上下键不放 = true，松开再交一次 false（规矩同 value-control）；别的都是 false。

import { togglePopupMenu, openAdoptedPopup, type PopupBand, type PopupMenuHandle, type PopupMenuItem } from "./popup-menu.ts";
import { iconHtml } from "./icon.ts";
import { findSelectLeaf, mountSelectTree, type SelectItem, type SelectTree, type SelectTreeMemory } from "./select-tree.ts";

export type SelectFace = "label" | "short" | "icon";
export interface SelectFieldOpts {
  items: () => SelectItem[];
  /** 受控：当前值由宿主持有。 */
  value: () => string;
  /** changing（0.9.9，只有 stayOpen 会交 true）= 按着上下键还没松；交过 true 的一定再交一次 false。 */
  onChange: (v: string, changing: boolean) => void;
  /** 弹层压在哪一层（面板 / 弹窗里传 "modal"）；默认 menu。 */
  band?: PopupBand;
  align?: "left" | "right";
  ariaLabel?: string;
  /** 钮面档（见文件头）；默认 label。 */
  face?: SelectFace;
  /** 0.9.3：分类树的第一级画成弹层顶上的一排页签（见文件头）；默认 false。
   *  0.9.5：页签放不下收进末尾一颗「»」（页签条的 more）；写成 { moreTitle } = 「»」的悬停提示和读屏名（纯文字；true = 没有提示）。 */
  topTabs?: boolean | { moreTitle: string };
  /** 0.9.9：选了不关（见文件头）；默认 false = 选了就关。 */
  stayOpen?: boolean;
  /** 0.9.9：分类树 / 选了不关的弹层开了（交它的根元素）、收了（null）。宿主自己管「点外面关菜单」「键盘归谁」的登记用；平的、选了就关的不通知。 */
  onOpenChange?: (popup: HTMLElement | null) => void;
}
export interface SelectField {
  readonly el: HTMLElement;
  readonly value: string;
  /** 值在外面改了 → 重画钮面（弹层开着 = 里面的勾也换）。 */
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
  const paintFace = () => {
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
  const refresh = () => { paintFace(); open?.tree.update(opts.value()); };
  // 分类树：展开着哪些、上次停在哪一页（跟着这个下拉活）、开着的那一个弹层
  const memory: SelectTreeMemory = { expanded: new Set<string>() };
  let open: { readonly popup: PopupMenuHandle; readonly tree: SelectTree } | null = null;
  const openTree = () => {
    const stay = !!opts.stayOpen;
    let loose: string | null = null;   // 交过「手还没松」、还没交「定了」的那个值
    const tree = mountSelectTree({
      items: opts.items, value: opts.value(), topTabs: opts.topTabs, band: opts.band, memory, walk: stay,
      emit: (v, changing) => {
        if (!stay) popup.close();   // 照旧：先关再交值
        loose = changing ? v : null;
        opts.onChange(v, changing);
        paintFace();
      },
      onResize: () => popup.refresh(),
    });
    tree.el.classList.add("menu-panel", "popup-menu", "popup-menu--list");
    document.body.appendChild(tree.el);
    const popup = openAdoptedPopup(tree.el, {
      anchor: el, band: opts.band ?? "menu", align: opts.align ?? "left", offsetY: 4, ariaLabel: opts.ariaLabel,
      ...(stay ? { onArrow: tree.step, anchorScroll: "follow" as const } : {}),
      onClose: () => {
        tree.dispose(); open = null; opts.onOpenChange?.(null);
        if (loose !== null) { const v = loose; loose = null; opts.onChange(v, false); paintFace(); }   // 按着上下键时收掉了：补那一次「定了」
      },
    });
    open = { popup, tree }; opts.onOpenChange?.(tree.el);
    tree.focus();   // 挂上、露出来之后：焦点放到选着的那一行、页签照真的宽度排
  };
  const onClick = (e: Event) => {
    e.stopPropagation();
    if (open) { open.popup.close(); return; }
    if (opts.stayOpen || opts.items().some((it) => it.children)) { openTree(); return; }
    togglePopupMenu<string>({
      anchor: el, variant: "compact", band: opts.band ?? "menu", align: opts.align ?? "left", offsetY: 4,
      items: () => selectMenuItems(opts.items(), opts.value()),
      onPick: (v) => { if (v.startsWith(GROUP_PREFIX)) return "keep"; opts.onChange(v, false); refresh(); },
    });
  };
  el.addEventListener("click", onClick);
  refresh();
  return {
    el,
    get value() { return opts.value(); },
    refresh,
    dispose() { el.removeEventListener("click", onClick); open?.popup.close(); },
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
