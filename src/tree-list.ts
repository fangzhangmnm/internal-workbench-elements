// tree-list.ts —— 树形列表：一行一行带深度的东西，小三角、图标、名字、「×N」、行尾的格子、行内改名、拖、右键。结构件，不认识宿主。
// created 2026-12-06 by Claude Fable 5.2（CatsUp src/app/ui/tree-list.ts，层级窗口）。
// 0.5.0（2026-12-07，Claude Opus 5.5）搬进本库（user 11-11：「tree view 应该是个 UI element」「往界面零件库里加树形列表，会让那个库的版本号升中间那一位 approved」；12-07「搬」）。
//   搬的时候加了三样：只画看得见的行（user 12-07：「这里反而是希望有性能的。只要不会把架构弄得太复杂」「我其他更小的项目也会要做这个」）；
//   右键一行（context）；钉子 anchor(行)（给宿主弹出的窗钉在这一行上用：行元素会重画，钉子是一直在的那一个）。
// 输入 = 展开之后的每一行（照显示的先后；展开着哪些归宿主，这里不记）；回调 = 人在一行上做了什么，原样带着行的 id 交回。
// 这里自己拿着的只有：正在改名的那一行、拖到一半的样子、正在闪的几行（记号 fresh 第一次出现在一行上 = 闪一下、滚到看得见；
//   闪到一半整份重画了照样接着闪完，动画的时间由这里记）。
// 只画看得见的行：每一行一样高（rowHeight，行元素的高度由这里写死），第 i 行摆在列表顶上往下 i × rowHeight；列表的高度 = 行数 × rowHeight，
//   滚动的时候只换看得见的那一段（上下各多画几行）。正在改名的那一行滚出去了也照画（输入框不能没了）。（0.8.0 起有抽屉的行下面多抽屉的高度，见下。）
// 手势：点一行 = tap（clicks = 连着第几下）；点小三角 / 「×N」/ 行尾的格子各是各的回调；选着的那一行、现在在的这一层那一行上有一颗笔 = 在行上改名（回车 = 改，Esc、点到外面 = 不改）；
//   拖 = ./tree-drag.ts（鼠标挪 4 像素起拖、手指长按起拖；一行中间 = 放进去，两行之间的缝 = 插入）；右键、手指长按没挪 = context。
// 0.8.0（2026-12-14，Claude Opus 5.5；三维绘制工单第 33 刀之后，user：「不透明度之类的东西能不能是点开图层之后的抽屉」「抽屉的高度是不确定的哦」「抽屉里面是也许可以放各种奇怪的东西」）：
//   一行下面可以挂一个抽屉（行的 drawer）。抽屉里装什么归宿主：库建一个空元素交给 cb.drawer 去填，不认识里面的东西；高度由里面的东西撑开，库量（ResizeObserver），
//   变了就重新摆。行的位置因此不再是 i × 行高：每一行的顶照前面的行和抽屉累计（tops），看得见的那一段照它二分找。行本身照旧一样高（rowHeight）。
//   抽屉一直挂着（不随滚动换），开几个归宿主；点、拖、右键都不归抽屉里的东西（库只管行上的手势）。
// 没做的：键盘上下走。
import { iconHtml } from "./icon.ts";
import { attachTreeDrag, rowAtTops, type TreeDrop } from "./tree-drag.ts";

export interface TreeListCell { readonly id: string; readonly icon: string; readonly label: string; /** 开着的样子（锁着、锁定了选择……）：画实一点。不写 = 平常的样子。 */ readonly on?: boolean }
export interface TreeListRow {
  readonly id: string;
  readonly depth: number;
  readonly label: string;
  /** 没起名：淡色等宽。 */
  readonly unnamed?: boolean;
  readonly icon?: string;
  /** 小三角；没有孩子 = null。 */
  readonly caret: "open" | "closed" | null;
  /** 样子的记号：selected / here / hidden / band / fresh（刚出现的：闪一下、滚到看得见）。不认识的不画。 */
  readonly marks: readonly string[];
  /** 「×N」那颗钮：n = 几份、open = 摊开着。 */
  readonly count?: { readonly n: number; readonly open: boolean };
  readonly cells: readonly TreeListCell[];
  readonly rename: boolean;
  readonly drag: boolean;
  /** 抽屉开着（0.8.0）：这一行下面挂一个抽屉，里面由宿主填（cb.drawer）。值 = 里面的样子的记号：和上次不一样 = 库再叫一次 cb.drawer 让宿主重填；一样 = 不动（正在里面打字也不被打断）。
   *  不写 = 没有抽屉（开着的会被拿掉）。 */
  readonly drawer?: string;
}
export interface TreeListInput {
  readonly rows: readonly TreeListRow[];
  /** 拖的时候落点最浅到第几层。 */
  readonly minDragDepth: number;
}
export interface TreeListCallbacks {
  tap(row: string, how: { readonly clicks: number; readonly shift: boolean; readonly ctrl: boolean }): void;
  expand(row: string, open: boolean): void;
  count(row: string): void;
  cell(row: string, cell: string): void;
  rename(row: string, name: string): void;
  /** 拖到了 parent 那一行底下、before 那一行前面（null = 排最后）。 */
  drop(row: string, parent: string, before: string | null): void;
  /** 右键一行、手指长按一行没挪。不给 = 右键什么都不做。 */
  context?(row: string): void;
  /** 填 row 那一行的抽屉（0.8.0）：el 是库建的、挂在那一行下面的空元素，宿主往里放东西（每次叫之前库先清空）。行带着 drawer 才会叫；不给 = 抽屉是空的。 */
  drawer?(row: string, el: HTMLElement): void;
}
/** 列表上给人看的字（库里不带默认文字；都是纯文字，库转义）。 */
export interface TreeListText {
  readonly expand: string;
  readonly collapse: string;
  readonly rename: string;
  /** 改名的输入框的无障碍名字。 */
  readonly nameField: string;
  /** 「×N」摊开着 / 合着时的悬停提示。 */
  readonly mergeCopies: string;
  readonly spreadCopies: string;
  /** 没起名的那一行悬停提示里跟在名字后面的一句。 */
  readonly unnamedSuffix: string;
}
export interface TreeListOpts {
  readonly text: TreeListText;
  /** 行多了由谁滚（缺 = host）。host 要在它里面。 */
  readonly scroller?: HTMLElement;
  /** 一行多高（像素，缺 = 32）。 */
  readonly rowHeight?: number;
}
export interface TreeList {
  set(input: TreeListInput): void;
  /** 钉在 row 那一行上的元素（不画东西，跟着那一行的位置走；行没了 = 不显示）。同一个列表一直是同一个元素，给宿主弹出的窗当钉子。 */
  anchor(row: string): HTMLElement;
  close(): void;
}

const ROW_PAD = 4, INDENT = 14, CARET_W = 24;   // 行左边距 / 一层缩进 / 小三角宽（含间隙）：拖拽的插入线按它们画
const MARK_CLASS: Readonly<Record<string, string>> = { selected: "is-selected", here: "is-here", hidden: "is-hidden", band: "in-band" };
/** 闪一下多久（毫秒），和 workbench-elements.css 里 .wbe-tree-row.is-fresh 的动画一样长。 */
const FLASH_MS = 1200;
/** 看得见的那一段上下各多画几行（滚得快时不露白）。 */
const OVERSCAN = 8;

/** 装进 host（一个会被这里清空、重画的元素）。 */
export function mountTreeList(host: HTMLElement, cb: TreeListCallbacks, opts: TreeListOpts): TreeList {
  const T = opts.text, H = opts.rowHeight ?? 32, scroller = opts.scroller ?? host;
  host.classList.add("wbe-tree"); host.setAttribute("role", "tree");
  host.replaceChildren();
  const rowsEl = document.createElement("div"); rowsEl.className = "wbe-tree-rows";
  const drawersEl = document.createElement("div"); drawersEl.className = "wbe-tree-drawers";
  const pin = document.createElement("div"); pin.className = "wbe-tree-anchor"; pin.setAttribute("aria-hidden", "true"); pin.style.height = `${H}px`; pin.style.display = "none";
  host.append(rowsEl, drawersEl, pin);
  let input: TreeListInput = { rows: [], minDragDepth: 0 };
  let indexById = new Map<string, number>();
  /** 开着的抽屉：行的 id → 元素、上次填的时候的记号、量出来的高。 */
  const drawers = new Map<string, { readonly el: HTMLElement; key: string; h: number }>();
  /** 每一行的顶（像素，相对列表顶）；最后多一格 = 整个列表的底。 */
  let tops: Float64Array = new Float64Array(1);
  const relayout = (): void => {
    const n = input.rows.length;
    tops = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { const d = input.rows[i].drawer !== undefined ? drawers.get(input.rows[i].id) : undefined; tops[i + 1] = tops[i] + H + (d ? d.h : 0); }
  };
  /** 正在改名的那一行（改名当中行变了 = 先不重画，改完再画）。 */
  let renaming: string | null = null, pending = false;
  /** 正在闪的行 → 开始闪的时刻；上一份输入里带着 fresh 的行（只有新带上的才起闪）。 */
  const flashing = new Map<string, number>();
  let freshBefore = new Set<string>();
  /** 下一次画完要滚到看得见的那一行。 */
  let scrollTo: string | null = null;
  /** 钉子钉在哪一行。 */
  let pinned: string | null = null;
  /** 上次画的那一段 [from, to)。 */
  let drawn: [number, number] = [0, 0];
  const rowOf = (el: Element | null): TreeListRow | undefined => { const r = el?.closest<HTMLElement>(".wbe-tree-row"); const i = r ? Number(r.dataset.index) : -1; return Number.isInteger(i) ? input.rows[i] : undefined; };

  const detach = attachTreeDrag(host, {
    rowSelector: ".wbe-tree-row", rowHeight: H, indent: INDENT, lineLeft: ROW_PAD + CARET_W, scroller,
    rowTop: (i) => tops[i] ?? 0, rowSpan: (i) => (tops[i + 1] ?? 0) - (tops[i] ?? 0), rowAt: (y) => rowAtTops(y, tops),
    get minDepth() { return input.minDragDepth; },
    rows: () => input.rows,
    canDrag: (i) => renaming === null && input.rows[i]?.drag === true,
    onDrop: (i, d: TreeDrop) => {
      const row = input.rows[i], parent = input.rows[d.parent];
      if (!row || !parent) return;   // 最外层没有父亲的那一行 = 不收
      cb.drop(row.id, parent.id, d.kind === "insert" && d.before !== null ? input.rows[d.before]?.id ?? null : null);
    },
    onHold: (i) => { const row = input.rows[i]; if (row) cb.context?.(row.id); },
  });

  /** host 的顶在滚动层的内容里的位置（host 就是滚动层 = 0）。 */
  const hostTop = (): number => (scroller === host ? 0 : host.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop);
  /** 看得见的那一段（含上下多画的几行）。 */
  function visible(): [number, number] {
    const n = input.rows.length, top = scroller.scrollTop - hostTop(), h = scroller.clientHeight || H * 20;
    if (!n) return [0, 0];
    return [Math.max(0, rowAtTops(top, tops).row - OVERSCAN), Math.min(n, rowAtTops(top + h, tops).row + 1 + OVERSCAN)];
  }

  function startRename(row: TreeListRow, el: HTMLElement): void {
    const name = el.querySelector<HTMLElement>(".wbe-tree-name");
    if (!name || renaming !== null) return;
    renaming = row.id;
    const box = document.createElement("input");
    box.type = "text"; box.className = "wbe-tree-rename"; box.value = row.unnamed ? "" : row.label; box.setAttribute("aria-label", T.nameField);
    let done = false;
    const end = (commit: boolean): void => {
      if (done) return;
      done = true; renaming = null;
      const v = box.value;
      if (commit) cb.rename(row.id, v);
      if (pending || !commit) render();
    };
    box.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") end(true); else if (e.key === "Escape") end(false); });
    box.addEventListener("blur", () => end(false));
    for (const t of ["pointerdown", "click", "dblclick", "contextmenu"]) box.addEventListener(t, (e) => e.stopPropagation());
    name.replaceWith(box);
    box.focus(); box.select();
  }

  function rowElement(r: TreeListRow, i: number, now: number): HTMLElement {
    const row = document.createElement("div");
    row.className = "wbe-tree-row"; row.setAttribute("role", "treeitem"); row.dataset.key = r.id; row.dataset.index = String(i);
    row.style.top = `${tops[i]}px`; row.style.height = `${H}px`; row.style.paddingLeft = `${ROW_PAD + r.depth * INDENT}px`;
    for (const m of r.marks) { const c = MARK_CLASS[m]; if (c) row.classList.add(c); }
    if (r.drawer !== undefined) row.classList.add("has-drawer");
    const since = flashing.get(r.id);
    if (since !== undefined) { row.classList.add("is-fresh"); row.style.animationDelay = `${-(now - since)}ms`; }   // 重画了接着闪完，不从头闪
    const caret = document.createElement("button");
    caret.type = "button"; caret.className = "wbe-tree-caret"; caret.dataset.act = "caret"; caret.disabled = r.caret === null;
    caret.textContent = r.caret === "open" ? "▾" : r.caret === "closed" ? "▸" : ""; caret.setAttribute("aria-label", r.caret === "open" ? T.collapse : T.expand);
    row.append(caret);
    if (r.icon) { const k = document.createElement("span"); k.className = "wbe-tree-kind"; k.innerHTML = iconHtml(r.icon); row.append(k); }
    const name = document.createElement("span");
    name.className = `wbe-tree-name${r.unnamed ? " is-unnamed" : ""}`; name.textContent = r.label; name.title = r.unnamed ? `${r.label}${T.unnamedSuffix}` : r.label;
    row.append(name);
    if (r.count) {
      const c = document.createElement("button");
      c.type = "button"; c.className = "wbe-tree-count"; c.dataset.act = "count"; c.textContent = `×${r.count.n}`; c.setAttribute("aria-expanded", String(r.count.open)); c.title = r.count.open ? T.mergeCopies : T.spreadCopies;
      row.append(c);
    }
    if (r.rename && (r.marks.includes("selected") || r.marks.includes("here"))) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "wbe-tree-cell"; b.dataset.act = "rename"; b.title = T.rename; b.innerHTML = iconHtml("rename");
      row.append(b);
    }
    for (const cell of r.cells) {
      const b = document.createElement("button");
      b.type = "button"; b.className = `wbe-tree-cell${cell.on ? " is-on" : ""}`; b.dataset.act = "cell"; b.dataset.cell = cell.id; b.title = cell.label; b.setAttribute("aria-label", cell.label); b.innerHTML = iconHtml(cell.icon);
      if (cell.on !== undefined) b.setAttribute("aria-pressed", String(cell.on));
      row.append(b);
    }
    return row;
  }

  function placePin(): void {
    const i = pinned === null ? undefined : indexById.get(pinned);
    if (i === undefined) { pin.style.display = "none"; return; }
    pin.style.display = ""; pin.style.top = `${tops[i]}px`;
  }

  function render(): void {
    pending = false;
    const now = performance.now(), n = input.rows.length;
    for (const [id, t] of [...flashing]) if (now - t >= FLASH_MS) flashing.delete(id);
    relayout();
    host.style.height = `${tops[n]}px`;
    for (const [id, d] of drawers) { const i = indexById.get(id)!; d.el.style.top = `${tops[i] + H}px`; d.el.style.paddingLeft = `${ROW_PAD + (input.rows[i].depth + 1) * INDENT}px`; }
    if (scrollTo !== null) {   // 先滚，再按滚过的位置画
      const i = indexById.get(scrollTo);
      scrollTo = null;
      if (i !== undefined) {
        const top = hostTop() + tops[i], st = scroller.scrollTop, ch = scroller.clientHeight;
        if (top < st) scroller.scrollTop = top; else if (ch > 0 && top + H > st + ch) scroller.scrollTop = top + H - ch;
      }
    }
    const [from, to] = drawn = visible(), out: HTMLElement[] = [];
    for (let i = from; i < to; i++) out.push(rowElement(input.rows[i], i, now));
    const r = renaming === null ? undefined : indexById.get(renaming);
    if (r !== undefined && (r < from || r >= to)) out.push(rowElement(input.rows[r], r, now));
    rowsEl.replaceChildren(...out);
    placePin();
  }

  /** 抽屉的高变了（里面的东西撑开、收起）= 重新摆。 */
  const drawerRo = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
    let changed = false;
    for (const d of drawers.values()) { const h = d.el.offsetHeight; if (h !== d.h) { d.h = h; changed = true; } }
    if (changed && renaming === null) render();
  }) : null;
  /** 照这一份输入开、关、重填抽屉。 */
  function syncDrawers(): void {
    const want = new Map(input.rows.filter((r) => r.drawer !== undefined).map((r) => [r.id, r.drawer!]));
    for (const [id, d] of [...drawers]) if (!want.has(id)) { drawerRo?.unobserve(d.el); d.el.remove(); drawers.delete(id); }
    for (const [id, key] of want) {
      let d = drawers.get(id);
      if (!d) {
        const el = document.createElement("div"); el.className = "wbe-tree-drawer"; el.dataset.key = id;
        drawersEl.append(el); d = { el, key: "", h: 0 }; drawers.set(id, d); drawerRo?.observe(el);
        d.key = key; cb.drawer?.(id, el);
      } else if (d.key !== key) { d.key = key; d.el.replaceChildren(); cb.drawer?.(id, d.el); }
      d.h = d.el.offsetHeight;
    }
  }

  const onScroll = (): void => {
    if (renaming !== null) return;
    const [from, to] = visible();
    if (from !== drawn[0] || to !== drawn[1]) render();
  };
  scroller.addEventListener("scroll", onScroll, { passive: true });
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(onScroll) : null;
  ro?.observe(scroller);

  const onClick = (e: MouseEvent): void => {
    const target = e.target as Element | null, row = rowOf(target), el = target?.closest<HTMLElement>(".wbe-tree-row");
    if (!row || !el) return;
    const act = target!.closest<HTMLElement>("[data-act]")?.dataset.act;
    if (act === "caret") { if (row.caret) cb.expand(row.id, row.caret !== "open"); return; }
    if (act === "count") { cb.count(row.id); return; }
    if (act === "cell") { cb.cell(row.id, target!.closest<HTMLElement>("[data-cell]")!.dataset.cell!); return; }
    if (act === "rename") { startRename(row, el); return; }
    cb.tap(row.id, { clicks: e.detail || 1, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey });
  };
  const onMenu = (e: MouseEvent): void => {
    const row = rowOf(e.target as Element | null);
    if (!row || !cb.context) return;
    e.preventDefault();
    cb.context(row.id);
  };
  host.addEventListener("click", onClick);
  host.addEventListener("contextmenu", onMenu);

  return {
    set(next) {
      input = next;
      indexById = new Map(next.rows.map((r, i) => [r.id, i]));
      const fresh = new Set(next.rows.filter((r) => r.marks.includes("fresh")).map((r) => r.id)), now = performance.now();
      let first: string | null = null;
      for (const id of fresh) if (!freshBefore.has(id)) { flashing.set(id, now); first ??= id; }
      freshBefore = fresh;
      if (first !== null) scrollTo = first;
      syncDrawers();
      if (renaming !== null) { pending = true; relayout(); placePin(); return; }
      render();
    },
    anchor(row) { pinned = row; placePin(); return pin; },
    close() {
      flashing.clear(); detach(); ro?.disconnect(); drawerRo?.disconnect(); drawers.clear();
      scroller.removeEventListener("scroll", onScroll); host.removeEventListener("click", onClick); host.removeEventListener("contextmenu", onMenu);
      host.replaceChildren(); host.classList.remove("wbe-tree"); host.removeAttribute("role"); host.style.height = "";
    },
  };
}
