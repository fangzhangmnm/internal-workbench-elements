// 弹出菜单深模块——「锚定 + 挂 body + z band + 关闭纪律」一站式。created 2026-09-02 by Claude Fable 5.1.
//
// 为什么要它（user 2026-07-25 点名「与组槽下拉/⋯菜单/tile 菜单一起收成 popover 深模块（open/close/锚定/z 一站式）」；
//   2026-09-02「reference 的目录被窗口裁剪…老错误又犯…一锤子买卖顺手把 menu 的深模块做了」）：
//   菜单只要是**某个容器的子节点**，就会撞上两类结构性 bug——① 容器 overflow:hidden 把它裁掉
//   （参考窗 shadow 内 .menu 复发的正是这个）；② 容器自成 stacking context，菜单困在容器的 z 里，
//   被别的浮窗盖住（surfaces 深模块治的那一族）。根治只有一条路：菜单节点**挂 document.body**，
//   z 走 band 表（styles.css --z-*），坐标走 anchored-popup（全仓唯一定位入口）。本模块把这条路封装死，
//   消费者只描述「锚在谁下面、有哪些项、选了怎么办」，不碰 DOM/坐标/z。
//
// 两个 adapter = 真 seam（UI 纪元 C1，2026-09-02）：
//   · **现建**（openPopupMenu）：items 函数现算 → module 建节点（参考窗 ＋ 菜单、主题/语言/词库下拉）；
//   · **收养**（openAdoptedPopup）：内容仍是 index.html 里的静态节点（汉堡主菜单 / 图库三 popup / 调整 popup /
//     图层 ＋ / 套索·形状组槽 ×13），生命周期归 module——外点关 / Escape / 定位 / 栈 / 显隐一处，消费者的
//     15 份外点关手抄与 _transientMenus 由此退役。
//
// 关闭纪律（内建）：点外面关（capture 相，可选吞掉那一击）、Escape 关最上层、**栈**（开新的会关掉所有
//   「不包含新锚」的旧菜单——主菜单里再弹主题下拉，主菜单留着；点别处两层一起关）、视口 resize 重定位、
//   **菜单外的滚动让锚移了位 = 关**（0.1.1 加、0.1.2 收紧，2026-09-30：菜单是 fixed 的，锚在滚动容器里一滚菜单就漂在半空；
//   菜单自己内部的滚动不算；锚没动的 scroll 事件也不算——iOS 上 tap 会伴随幽灵 scroll，若见 scroll 就关，菜单项的 click 还没到就被收掉）、
//   锚按钮再点一下 = toggle。shadow DOM 友好：外点判定用 composedPath（锚可以在 shadow 里，如参考窗的 ＋）。
//
// 形态：list（.menu-item 行，带前缀图标，与汉堡菜单同款）/ compact（药丸行，主题/语言下拉旧观感）。
// 图标 = sprite id（<use>，菜单在 light DOM 所以直接引用得到）。
// 二段确认之类「选了但别关」：onPick 返回 "keep"，随后 handle.refresh() 重绘（items 是函数，开/刷新时现算）。
//
// 子菜单（0.6.0，2026-12-11 Claude Opus 5.5；user 12-11 批：「我们确实是手机和ipad」→ 原地展开；三维的旁边另开一层也收进来，参数选）：
//   · 现建菜单：一项带 children = 这一行「名字 ›」，只一层。submenu: "in-place"（缺省）= 点进去整个菜单换成下一级，顶上「‹ 名字」回上一级；
//     "beside" = 在这一行旁边另开一层（先往右、放不下往左；鼠标悬停也开；来历 = 三维 src/app/ui/popup-menu.ts + choice-layer.ts 10-27 那份）。
//   · 收养的静态菜单：openMenuPage(el, page) = 把开着的菜单原地翻到下一页（顶上「‹ 标题」），内容给项目表或宿主自己画；回上一页 / 菜单关掉 = 原样换回。
//   · 原地展开时 Esc 先回上一级，再按一下才关。父菜单关掉 = 从它里面开出来的子菜单一起关。

import { noteOutsideTap } from "./outside-tap.ts";
import { positionPopup } from "./anchored-popup.ts";
import { iconHtml } from "./icon.ts";

export type PopupBand = "menu" | "popover" | "modal";
export type PopupVariant = "list" | "compact";

export interface PopupMenuItem<Id extends string = string> {
  id: Id;
  label: string;
  icon?: string;            // sprite symbol id
  hidden?: boolean;
  disabled?: boolean;
  danger?: boolean;         // 红字（删除 / 二段确认 armed）
  checked?: boolean;        // 单选态（compact 用 aria-pressed；list 用 aria-checked）
  separatorBefore?: boolean;
  header?: boolean;         // 分组标题行（不可点；select-field 的 optgroup）
  /** 子菜单（0.6.0）：这一行 = 名字 + ›，点开下一级（怎么开看 PopupMenuOpts.submenu）；只一层，子项的 children 不看。选了子项 = onPick(子项的 id, 子项)。 */
  children?: PopupMenuItem<Id>[];
}

/** 子菜单怎么开（0.6.0）：in-place = 原地换成下一级、顶上「‹ 名字」返回（手机 / iPad）；beside = 这一行旁边另开一层（桌面、鼠标）。 */
export type SubmenuMode = "in-place" | "beside";

/** 现建 / 收养共用的锚定与关闭选项。 */
export interface PopupAnchorOpts {
  anchor: HTMLElement;
  align?: "left" | "right";          // 默认 right（对齐锚右缘）
  offsetY?: number;                  // 默认 4
  belowToolbars?: boolean;           // 让到所有可见顶栏条以下（调整 popup）
  /** 摆在锚的哪边（0.6.0）：缺省 below；beside = 贴在锚右边、顶和锚对齐，右边放不下摆左边（旁边另开一层的子菜单用）。 */
  side?: "below" | "beside";
  edgeMargin?: number;
  /** z band：现建默认 menu；收养默认 "css"（保留节点自己的 CSS z）。菜单内再弹 = popover；sheet(modal) 内 = modal。 */
  band?: PopupBand | "css";
  swallowOutsideTap?: boolean;       // 关菜单的那一击是否吞掉（默认透传）
  onClose?: () => void;
  ariaLabel?: string;
}

export interface PopupMenuOpts<Id extends string = string> extends PopupAnchorOpts {
  items: () => PopupMenuItem<Id>[];
  /** 返回 "keep" = 选了但菜单不关（随后请 refresh）。 */
  onPick: (id: Id, item: PopupMenuItem<Id>) => void | "keep";
  variant?: PopupVariant;            // 默认 list
  /** 带 children 的项怎么开（0.6.0）：缺省 in-place。 */
  submenu?: SubmenuMode;
  /** 原地展开时「‹ 名字」那一行的无障碍名前缀（库里不带默认文字；缺 = 只读名字）。 */
  backLabel?: string;
}

/** 收养的菜单原地翻到的那一页（0.6.0，openMenuPage）：items + onPick 由库画；或 render 由宿主往 box 里自己画（行里要放别的控件时）。 */
export interface MenuPage<Id extends string = string> {
  /** 顶上「‹ 标题」那一行的字（纯文字，库转义）。 */
  title: string;
  items?: () => PopupMenuItem<Id>[];
  /** 选了一项：缺省之后整个菜单关；返回 "keep" = 留在这一页并重画。 */
  onPick?: (id: Id, item: PopupMenuItem<Id>) => void | "keep";
  /** 宿主自己画这一页（每次翻进来调一次；box 是空的 div）。和 items 二选一。 */
  render?: (box: HTMLElement) => void;
  /** 「‹ 标题」的无障碍名前缀（缺 = 只读标题）。 */
  backLabel?: string;
}

export interface MenuPageHandle {
  /** 回上一页（菜单留着）。 */
  back(): void;
  /** 宿主自己画的那一页重画一遍（items 那种 = 重算项目表）。 */
  refresh(): void;
  readonly isOpen: boolean;
}

export interface AdoptedPopupOpts extends PopupAnchorOpts {
  /** 节点原本嵌在某容器里（backdrop-filter / overflow 会困住它）→ 收养时搬到 body（一次性）。 */
  mountToBody?: boolean;
  /** 不重定位（节点由 CSS 钉死）——只要外点关/Escape/栈。 */
  position?: "anchor" | "css";
  /** 0.9.9：上下键交给内容自己走（1 = 往下）。不给 = 照旧，在弹层里的按钮之间挪焦点。 */
  onArrow?: (dir: 1 | -1) => void;
  /** 0.9.9：弹层外面的滚动把锚带走了怎么办："close"（缺省，照旧）= 收；"follow" = 跟着锚重新摆。 */
  anchorScroll?: "close" | "follow";
}

export interface PopupMenuHandle {
  close(): void;
  /** 现建：重绘 items + 重定位；收养：重定位。 */
  refresh(): void;
  readonly isOpen: boolean;
  readonly el: HTMLElement;
  readonly anchor: HTMLElement;
}

// ---- 栈（末位最上）----
const _open: PopupMenuHandle[] = [];

/** 最上层的 popup（没有 = null）。 */
export function currentPopupMenu(): PopupMenuHandle | null { return _open[_open.length - 1] ?? null; }
/** 全关（下笔 / 切页等外部时机用）。 */
export function closePopupMenu(): void { for (const h of [..._open]) h.close(); }
export const closeAllPopupMenus = closePopupMenu;
/** 关某个节点的 popup（不在栈里 → 只确保它 hidden；老调用方「menu.classList.add("hidden")」的替身）。 */
export function closePopupMenuOf(el: HTMLElement | null): void {
  if (!el) return;
  const h = _open.find((x) => x.el === el);
  if (h) h.close(); else el.classList.add("hidden");
}
export function isPopupOpen(el: HTMLElement | null): boolean { return !!el && _open.some((x) => x.el === el); }

/** 锚按钮 toggle 语义：同一锚已开 → 关并返回 null；否则开。 */
export function togglePopupMenu<Id extends string>(opts: PopupMenuOpts<Id>): PopupMenuHandle | null {
  const cur = _open.find((x) => x.anchor === opts.anchor);
  if (cur) { cur.close(); return null; }
  return openPopupMenu(opts);
}
export function toggleAdoptedPopup(el: HTMLElement, opts: AdoptedPopupOpts): PopupMenuHandle | null {
  const cur = _open.find((x) => x.el === el);
  if (cur) { cur.close(); return null; }
  return openAdoptedPopup(el, opts);
}

export function openPopupMenu<Id extends string>(opts: PopupMenuOpts<Id>): PopupMenuHandle {
  const variant: PopupVariant = opts.variant ?? "list";
  const band = opts.band ?? "menu";
  const el = document.createElement("div");
  el.className = (variant === "compact" ? "lasso-icon-menu lasso-icon-list " : "menu-panel ")
    + `popup-menu popup-menu--${variant}` + (band === "css" ? "" : ` band-${band}`);
  el.setAttribute("role", "menu");
  const mode: SubmenuMode = opts.submenu ?? "in-place";
  let page: Id | null = null;   // 原地展开：现在在哪一项的下一级（null = 顶层）
  let beside: PopupMenuHandle | null = null;   // 旁边另开的那一层
  const pageParent = (): PopupMenuItem<Id> | undefined => (page == null ? undefined : opts.items().find((it) => it.id === page && it.children));
  const shown = (): PopupMenuItem<Id>[] => {
    const parent = pageParent();
    if (page != null && !parent) page = null;   // 那一项没了（items 现算）= 回顶层
    return (parent ? parent.children! : opts.items()).filter((it) => !it.hidden);
  };
  const render = () => {
    const parent = pageParent();
    const items = shown();
    // 2026-09-09：compact 变体也画 icon（原只 list 画——select-field / 上下文条「…」传的图标一直被静默丢掉；
    //   .lasso-icon-list 的皮本就是「竖排 图标+简短解说」v0.5.17）。有任一项带图标 → 无图标项占 18px 空位对齐。
    const anyIcon = items.some((it) => !!it.icon);
    let html = "";
    if (parent) html += backRowHtml(parent.label, opts.backLabel, anyIcon || !!parent.icon);
    for (const it of items) {
      if (it.separatorBefore) html += `<hr class="popup-menu-sep">`;
      if (it.header) { html += `<div class="popup-menu-group">${escapeHtml(it.label)}</div>`; continue; }
      const cls = variant === "compact"
        ? "lasso-tool-btn popup-menu-item"
        : "menu-item popup-menu-item" + (anyIcon ? " menu-item-with-icon" : "") + (it.danger ? " danger" : "");
      const role = it.checked != null ? "menuitemradio" : "menuitem";
      const checkAttr = it.checked != null
        ? (variant === "compact" ? ` aria-pressed="${it.checked}"` : ` aria-checked="${it.checked}"`)
        : "";
      const icon = anyIcon
        ? (it.icon ? iconHtml(it.icon) : `<span class="menu-item-icon-blank"></span>`)
        : "";
      const kids = !parent && it.children ? it.children.filter((k) => !k.hidden) : null;
      const subAttr = kids ? ` aria-haspopup="menu" data-sub="1"` : "";
      const subMark = kids ? `<span class="popup-menu-sub-mark" aria-hidden="true">›</span>` : "";
      const off = it.disabled || (kids && !kids.length);
      html += `<button type="button" class="${cls}${kids ? " popup-menu-sub" : ""}" role="${role}" data-id="${escapeHtml(it.id)}"${checkAttr}${subAttr}${off ? " disabled" : ""}>`
        + icon + `<span class="menu-item-label">${escapeHtml(it.label)}</span>${subMark}</button>`;
    }
    el.innerHTML = html;
  };
  const openBeside = (row: HTMLElement, it: PopupMenuItem<Id>) => {
    if (beside?.isOpen && beside.anchor === row) return;
    beside?.close();
    beside = openPopupMenu<Id>({
      anchor: row, side: "beside", band: band === "css" ? "popover" : (band === "modal" ? "modal" : "popover"),
      variant, ariaLabel: it.label,
      items: () => (opts.items().find((x) => x.id === it.id)?.children ?? []).map((k) => ({ ...k, children: undefined })),
      onPick: (id, kid) => { const r = opts.onPick(id, kid); if (r !== "keep") handle.close(); return r; },
    });
  };
  render();
  document.body.appendChild(el);
  const handle = _mount(el, opts, {
    reposition: true,
    onRefresh: render,
    onClosed: () => el.remove(),
    onEscape: () => { if (page == null) return false; page = null; handle.refresh(); focusFirst(el); return true; },
  });
  if (mode === "beside") {
    // 鼠标悬停也开（桌面子菜单的习惯）；悬停到别的普通行 = 收起旁边那层
    el.addEventListener("pointerover", (e) => {
      if ((e as PointerEvent).pointerType !== "mouse") return;
      const b = (e.target as Element).closest("[data-id]") as HTMLButtonElement | null;
      if (!b) return;
      const item = shown().find((it) => it.id === b.dataset.id);
      if (item?.children && !b.disabled) openBeside(b, item);
      else if (beside?.isOpen && beside.anchor !== b) { beside.close(); beside = null; }
    });
  }
  el.addEventListener("click", (e) => {
    const t = e.target as Element;
    if (t.closest("[data-back]")) { e.stopPropagation(); page = null; handle.refresh(); focusFirst(el); return; }
    const b = t.closest("[data-id]") as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    e.stopPropagation();
    const id = b.dataset.id as Id;
    const item = shown().find((it) => it.id === id);
    if (!item) return;
    if (page == null && item.children) {
      if (mode === "beside") openBeside(b, item);
      else { page = id; handle.refresh(); focusFirst(el); }
      return;
    }
    const r = opts.onPick(id, item);
    if (r === "keep") { if (handle.isOpen) handle.refresh(); return; }
    handle.close();
  });
  return handle;
}

/** 收养静态节点：显示 + 锚定 + 栈 + 外点关/Escape；关 = 加 hidden（节点留在 DOM，内容仍是 index.html 的）。 */
export function openAdoptedPopup(el: HTMLElement, opts: AdoptedPopupOpts): PopupMenuHandle {
  const cur = _open.find((x) => x.el === el);
  if (cur) { cur.refresh(); return cur; }
  if (opts.mountToBody && el.parentElement !== document.body) document.body.appendChild(el);
  const band = opts.band ?? "css";
  if (band !== "css") el.classList.add("popup-menu", `band-${band}`);
  el.classList.remove("hidden");
  return _mount(el, opts, {
    reposition: (opts.position ?? "anchor") === "anchor", onArrow: opts.onArrow, follow: opts.anchorScroll === "follow",
    onClosed: () => { el.classList.add("hidden"); },
  });
}

/** 收养的菜单原地翻页（0.6.0）：el 必须是开着的弹层（openAdoptedPopup / openPopupMenu 开的）；没开着 = 什么也不做、返回关着的句柄。
 *  翻页 = 原来的内容整个收进一个藏起来的格子（节点不删，事件和宿主的引用都还在），换上「‹ 标题」+ 这一页；回上一页 / 菜单关掉 = 原样换回。
 *  已经在一页里再翻 = 先回上一页再翻（只一层）。 */
export function openMenuPage<Id extends string>(el: HTMLElement, pg: MenuPage<Id>): MenuPageHandle {
  const h = _open.find((x) => x.el === el);
  if (!h) return { back() {}, refresh() {}, get isOpen() { return false; } };
  _pages.get(h)?.back();
  const stash = document.createElement("div");
  stash.className = "popup-menu-stash";
  stash.hidden = true;
  while (el.firstChild) stash.appendChild(el.firstChild);
  const view = document.createElement("div");
  view.className = "popup-menu-page";
  el.append(stash, view);
  let open = true;
  const items = () => (pg.items ? pg.items().filter((it) => !it.hidden) : []);
  const draw = () => {
    if (!open) return;
    view.innerHTML = backRowHtml(pg.title, pg.backLabel, false);
    const box = document.createElement("div");
    box.className = "popup-menu-page-body";
    view.appendChild(box);
    if (pg.render) { pg.render(box); return; }
    const list = items();
    const anyIcon = list.some((it) => !!it.icon);
    let html = "";
    for (const it of list) {
      if (it.separatorBefore) html += `<hr class="popup-menu-sep">`;
      if (it.header) { html += `<div class="popup-menu-group">${escapeHtml(it.label)}</div>`; continue; }
      const icon = anyIcon ? (it.icon ? iconHtml(it.icon) : `<span class="menu-item-icon-blank"></span>`) : "";
      html += `<button type="button" class="menu-item popup-menu-item${anyIcon ? " menu-item-with-icon" : ""}${it.danger ? " danger" : ""}" role="menuitem" data-id="${escapeHtml(it.id)}"${it.disabled ? " disabled" : ""}>`
        + icon + `<span class="menu-item-label">${escapeHtml(it.label)}</span></button>`;
    }
    box.innerHTML = html;
  };
  const back = () => {
    if (!open) return;
    open = false;
    _pages.delete(h);
    view.remove();
    while (stash.firstChild) el.insertBefore(stash.firstChild, stash);
    stash.remove();
    if (h.isOpen) h.refresh();
  };
  view.addEventListener("click", (e) => {
    const t = e.target as Element;
    if (t.closest("[data-back]")) { e.stopPropagation(); back(); focusFirst(el); return; }
    if (pg.render) return;   // 宿主自己画的：点了什么归宿主
    const b = t.closest("[data-id]") as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    e.stopPropagation();
    const item = items().find((it) => it.id === b.dataset.id);
    if (!item) return;
    const r = pg.onPick?.(item.id, item);
    if (r === "keep") { draw(); return; }
    h.close();
  });
  const ph: MenuPageHandle = { back, refresh: () => { draw(); if (h.isOpen) h.refresh(); }, get isOpen() { return open; } };
  _pages.set(h, ph);
  draw();
  h.refresh();
  focusFirst(el);
  return ph;
}
const _pages = new Map<PopupMenuHandle, MenuPageHandle>();

function backRowHtml(title: string, prefix: string | undefined, withIconGap: boolean): string {
  const aria = prefix ? ` aria-label="${escapeHtml(prefix + " " + title)}"` : "";
  return `<button type="button" class="menu-item popup-menu-back${withIconGap ? " menu-item-with-icon" : ""}" data-back="1"${aria}>`
    + `<span class="popup-menu-back-mark" aria-hidden="true">‹</span><span class="menu-item-label">${escapeHtml(title)}</span></button>`;
}
function focusFirst(el: HTMLElement): void {
  try { (el.querySelector("button:not([disabled])") as HTMLButtonElement | null)?.focus({ preventScroll: true }); } catch { /* 假 DOM */ }
}

interface MountHooks { reposition: boolean; onRefresh?: () => void; onClosed: () => void; /** Esc：返回 true = 收下了（回上一级），不关。 */ onEscape?: () => boolean; onArrow?: (dir: 1 | -1) => void; follow?: boolean }

function _mount(el: HTMLElement, opts: PopupAnchorOpts, hooks: MountHooks): PopupMenuHandle {
  // 栈纪律：关掉所有「不包含新锚」的旧菜单（父菜单留着；同级换菜单）。
  for (const h of [..._open]) if (!h.el.contains(opts.anchor) && h.el !== el) h.close();
  if (opts.ariaLabel) el.setAttribute("aria-label", opts.ariaLabel);
  let open = true;
  const position = () => {
    if (!hooks.reposition) return;
    positionPopup(el, {
      anchor: opts.anchor, align: opts.align ?? "right", offsetY: opts.offsetY ?? 4,
      belowToolbars: opts.belowToolbars, edgeMargin: opts.edgeMargin, clampViewport: true, side: opts.side,
    });
  };
  const onDocPointerDown = (e: PointerEvent) => {
    const path = e.composedPath();
    if (path.includes(el) || path.includes(opts.anchor)) return;
    // 落在**子弹层**（锚在本弹层里的 popup，如弹层内 select-field 的下拉）上的那一击不算外面——父留着
    //   （WeebPaint 2026-09-11：图层调整弹层里选混合模式不许把弹层关掉；0.1.3 自 WeebPaint src/ui/popup-menu.ts 原样搬进来，道 2 2026-10-21 交接）
    if (_open.some((h) => h !== handle && el.contains(h.anchor) && path.includes(h.el))) return;
    handle.close();
    noteOutsideTap(e);   // 记下这一击是我收的：面板外壳看到它就不当成「点遮罩」（0.4.0；原有行为不变）
    if (opts.swallowOutsideTap) { e.stopPropagation(); e.preventDefault(); }
  };
  const onKey = (e: KeyboardEvent) => {
    if (currentPopupMenu() !== handle) return;   // 只有最上层响应键盘
    if (e.key === "Escape") {
      e.preventDefault();
      const pg = _pages.get(handle);
      if (pg) { pg.back(); focusFirst(el); return; }   // 收养的菜单翻在下一页：先回上一页
      if (hooks.onEscape?.()) return;                    // 现建菜单原地展开着：先回上一级
      handle.close(); return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (hooks.onArrow) { e.preventDefault(); e.stopPropagation(); hooks.onArrow(e.key === "ArrowDown" ? 1 : -1); return; }
      const btns = [...el.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
      if (!btns.length) return;
      const i = btns.indexOf(document.activeElement as HTMLButtonElement);
      const next = e.key === "ArrowDown" ? (i + 1) % btns.length : (i - 1 + btns.length) % btns.length;
      btns[next].focus();
      e.preventDefault();
    }
  };
  const onResize = () => { if (open) position(); };
  let anchorAt = anchorPos();
  function anchorPos(): { x: number; y: number } { const r = opts.anchor.getBoundingClientRect(); return { x: r.left, y: r.top }; }
  const onScroll = (e: Event) => {   // 菜单外滚动且锚真的移了位 = 关（菜单内部滚自己的项不算；锚没动的 scroll 事件不算——iOS tap 的幽灵 scroll）
    if (!open) return;
    const t = e.target as Node | null; if (t && el.contains(t)) return;
    const now = anchorPos(); if (Math.abs(now.x - anchorAt.x) < 0.5 && Math.abs(now.y - anchorAt.y) < 0.5) return;
    if (hooks.follow) { position(); anchorAt = now; return; }
    handle.close();
  };
  const handle: PopupMenuHandle = {
    get isOpen() { return open; },
    el, anchor: opts.anchor,
    refresh() { if (!open) return; hooks.onRefresh?.(); position(); anchorAt = anchorPos(); },
    close() {
      if (!open) return;
      open = false;
      // 从这个弹层里开出来的子弹层（锚在本弹层里）一起关（0.6.0：旁边另开的子菜单不许在父菜单关掉后留在半空）
      for (const c of [..._open]) if (c !== handle && el.contains(c.anchor)) c.close();
      _pages.get(handle)?.back();   // 收养的菜单翻在下一页 = 换回原样再关（下次打开从第一页开始）
      document.removeEventListener("pointerdown", onDocPointerDown, true);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      const i = _open.indexOf(handle);
      if (i >= 0) _open.splice(i, 1);
      hooks.onClosed();
      opts.onClose?.();
    },
  };
  position();
  // 监听延后到本轮事件之后挂：打开菜单的那一击（pointerdown→click）不能反过来把它关掉。
  setTimeout(() => {
    if (!open) return;
    document.addEventListener("pointerdown", onDocPointerDown, true);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
  }, 0);
  _open.push(handle);
  return handle;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
