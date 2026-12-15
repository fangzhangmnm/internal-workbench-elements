// 页签条（第七件，0.4.0）——一排平分的格子：图标在上、小字在下，没有边框，选中的那一格一块底色；永远一排，字放不下 = 省略号（全名在 title / 读屏名里）。
// created 2026-11-12 by Claude Opus 5.5（MoonSinger小弟；MoonSinger 施工单 13-0，user 2026-11-12「设置的页签换成 WeebPaint 和 CatsUp 那种…同意把它抽进界面零件库」）。
// 来历：WeebPaint `styles.css .menu-tabs / .menu-tab`（☰ 面板）和 CatsUp `src/app/ui/popup-menu.ts`（抄 WeebPaint）共同的那一件；两家都焊在弹出菜单里，这里单独成一件。
// 零内容知识：只认「哪几页、各自的图标和字、现在是哪一页、点了告诉宿主」。换页、记住上次停在哪页 = 宿主的事。不带徽标 / 禁用格（现在没人要）。
// 键盘：页签上左右键挪到旁边一格、Home / End 到头尾（标准的 tablist 行为），挪了 = onPick。
// 一格的点击高度不低于 44 px（CSS .wbe-tab min-height）。一格的字宜 ≤ 3 个汉字 / 6 个字母（写歌软件统筹 2026-11-12 的规矩：超过 6 页先并页或拆面板，不靠折行 / 横滚）。
// 放不下收进「»」（0.9.5，2026-12-14 Claude Opus 5.5；三维屏幕和画风工单第 23 件，user 12-14「tab的太多功能你忘了抄，以及是不是可以共享一些深模块」）：
//   opts.more 给了 = 页签不平分、照字的宽度排；放不下 = 从末尾往前藏（现在那一页永远露着），末尾一颗「»」，点开列出藏起来的几页（popup-menu），点一页 = 和点页签一样。
//   不横着滚。条的宽度变了自己重排（ResizeObserver）；宿主在条刚露出来时可以叫 layout()。来历 = 三维 src/app/ui/menu-window.ts 标题栏页签的「»」（2026-12-10），搬进来两处共用。
//   不给 more = 和以前一样（平分、字放不下省略号）。
import { iconHtml, type IconName } from "./icon.ts";
import { openPopupMenu, type PopupBand } from "./popup-menu.ts";

export interface TabSpec<Id extends string = string> {
  id: Id;
  /** 一格里的短名字（纯文字，库用 textContent 写，不当 HTML）。放不下 = 省略号。 */
  label: string;
  /** 宿主 sprite 里的图标 id；不给 = 只有字。 */
  icon?: IconName;
  /** 全名（纯文字）：悬停提示 + 读屏名；不给 = label。 */
  title?: string;
}
export interface TabStripOpts<Id extends string = string> {
  tabs: readonly TabSpec<Id>[];
  current: Id;
  /** 人点了一格（或用左右键挪到）= 告诉宿主；库先把那一格亮起来再回调。点已经亮着的那一格不回调。 */
  onPick(id: Id): void;
  /** 0.9.5：放不下收进「»」（见文件头）。title = 「»」的悬停提示和读屏名（纯文字）；band = 列出藏起来的几页的弹层压在哪一层（缺省 menu）。 */
  more?: { title: string; band?: PopupBand };
}
export interface TabStrip<Id extends string = string> {
  /** `<div class="wbe-tabs" role="tablist">`：宿主放到哪里由宿主定（面板外壳会放在标题下面）。 */
  readonly el: HTMLElement;
  /** 宿主换了页（比如从别处跳进来）= 亮那一格；不回调 onPick。 */
  set(id: Id): void;
  /** 页变了（多一页 / 少一页 / 换了界面语言）：整排重画；current 不给 = 留在原来那一页（不在了 = 第一页）。不回调。 */
  update(tabs: readonly TabSpec<Id>[], current?: Id): void;
  /** 0.9.5：照现在的宽度重排一次（给了 more 才有用；条刚露出来时叫）。 */
  layout(): void;
  /** 拆掉监听、从页面上拿掉。 */
  dispose(): void;
}

/** 放不下时藏哪几格：宽度（照先后）、条能放多宽、「»」多宽、现在那一页是第几格 → 每一格露不露。从末尾往前藏，现在那一页不藏。纯函数。 */
export function tabsThatFit(widths: readonly number[], room: number, moreWidth: number, current: number): boolean[] {
  const shown = widths.map(() => true);
  const sum = () => widths.reduce((a, w, i) => a + (shown[i] ? w : 0), 0);
  if (sum() <= room + 1) return shown;
  for (let i = widths.length - 1; i >= 0 && sum() + moreWidth > room + 1; i--) if (i !== current) shown[i] = false;
  return shown;
}

export function createTabStrip<Id extends string>(opts: TabStripOpts<Id>): TabStrip<Id> {
  let tabs = [...opts.tabs], cur: Id = opts.current;
  const el = document.createElement("div");
  el.className = opts.more ? "wbe-tabs wbe-tabs--more" : "wbe-tabs"; el.setAttribute("role", "tablist");
  let btns: HTMLButtonElement[] = [];   // 现在的那几格（按 tabs 的顺序）
  let more: HTMLButtonElement | null = null;
  if (opts.more) {
    more = document.createElement("button");
    more.type = "button"; more.className = "wbe-tabs-more"; more.textContent = "»"; more.hidden = true;
    more.setAttribute("title", opts.more.title); more.setAttribute("aria-label", opts.more.title);
    more.addEventListener("click", (e) => {
      e.stopPropagation();
      const hidden = btns.filter((b) => b.hidden).map((b) => b.dataset.tab as Id);
      openPopupMenu<Id>({ anchor: more!, align: "right", band: opts.more!.band ?? "menu",
        items: () => tabs.filter((t) => hidden.includes(t.id)).map((t) => ({ id: t.id, label: t.title ?? t.label })), onPick: (id) => { pick(id, false); } });
    });
    el.appendChild(more);
  }
  /** 放不下的收进「»」：先全露量宽度，再照 tabsThatFit 藏。 */
  const layout = (): void => {
    if (!more) return;
    for (const b of btns) b.hidden = false;
    more.hidden = true;
    const room = el.clientWidth;
    if (!(room > 0) || el.scrollWidth <= room + 1) return;   // 量不到（没进页面）或放得下
    more.hidden = false;
    const mw = more.getBoundingClientRect().width;
    const shown = tabsThatFit(btns.map((b) => b.getBoundingClientRect().width), room, mw, tabs.findIndex((t) => t.id === cur));
    btns.forEach((b, i) => { b.hidden = !shown[i]; });
    // 宽度没算进格子之间的空和内边距：还放不下就接着从末尾往前藏（现在那一页不藏）
    for (let i = btns.length - 1; i >= 0 && el.scrollWidth > el.clientWidth + 1; i--) if (!btns[i]!.hidden && btns[i]!.dataset.tab !== cur) btns[i]!.hidden = true;
  };
  const paint = (): void => {
    for (const b of btns) { const on = b.dataset.tab === cur; b.setAttribute("aria-selected", String(on)); b.setAttribute("tabindex", on ? "0" : "-1"); b.classList.toggle("on", on); }
  };
  const build = (): void => {
    for (const b of btns) b.remove();
    btns = [];
    for (const t of tabs) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "wbe-tab"; b.setAttribute("role", "tab"); b.dataset.tab = t.id;
      const full = t.title ?? t.label; b.setAttribute("title", full); b.setAttribute("aria-label", full);
      if (t.icon) { const i = document.createElement("span"); i.className = "wbe-tab-icon"; i.innerHTML = iconHtml(t.icon); b.appendChild(i); }
      const s = document.createElement("span"); s.className = "wbe-tab-label"; s.textContent = t.label; b.appendChild(s);
      if (more) el.insertBefore(b, more); else el.appendChild(b);
      btns.push(b);
    }
    paint(); layout();
  };
  const pick = (id: Id, focus: boolean): void => {
    if (id === cur) return;
    cur = id; paint(); layout();
    if (focus) btns.find((b) => b.dataset.tab === id)?.focus();
    opts.onPick(id);
  };
  const onClick = (e: Event): void => {
    const t = e.target as Node | null, b = btns.find((x) => x === t || x.contains(t)); if (!b) return;
    pick(b.dataset.tab as Id, false);
  };
  const onKey = (e: KeyboardEvent): void => {
    const i = tabs.findIndex((t) => t.id === cur); if (i < 0 || !tabs.length) return;
    const j = e.key === "ArrowRight" ? (i + 1) % tabs.length : e.key === "ArrowLeft" ? (i - 1 + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
    if (j < 0) return;
    e.preventDefault(); e.stopPropagation(); pick(tabs[j]!.id, true);   // 处理过的键不往外冒（外面的谱 / 键盘总闸不该再收到它）
  };
  el.addEventListener("click", onClick);
  el.addEventListener("keydown", onKey as EventListener);
  build();
  const ro = more && typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => layout()) : null;
  ro?.observe(el);
  return {
    el,
    layout,
    set(id) { if (tabs.some((t) => t.id === id)) { cur = id; paint(); layout(); } },
    update(next, current) { tabs = [...next]; const want = current ?? cur; cur = tabs.some((t) => t.id === want) ? want : (tabs[0]?.id ?? want); build(); },
    dispose() { ro?.disconnect(); el.removeEventListener("click", onClick); el.removeEventListener("keydown", onKey as EventListener); el.remove(); },
  };
}
