// select-tree —— 带页签、能展开收起的分类列表：改一个值（选着哪一项）的零件，能单独挂，也是下拉 select-field 弹层里的那一块。画法只有这一份。
// 0.9.9 从 select-field.ts 抽出来，2026-12-16 Claude Opus 5.5（三维 UI 预制件工单第 6 刀；user 12-16：滤镜库「不应该是页容器的tab而是列表容器的tab」「点一个，画面就跟着变」）。
//   画法、页签、展开收起的来历在 select-field.ts 文件头（0.9.2、0.9.3）。
//
// 写法照 value-control.ts：mountSelectTree({ value, emit, items, … }) 交回 { el, update, dispose }，多两样：step（上下键走一行）、focus。
//   · 一项带 children = 分类：点它 = 展开、收起，不交值。点一片叶子 = 交一次 emit(它的 value, false)（点已经选着的那一项也交）。灰着的点不动。
//   · update(值)：勾换过去；展开着哪些、停在哪一页、滚到哪、焦点在哪都不动。项（items）每次 update 也重新问一遍，变了才重搭这些行。
//   · 挂上时：选着的那一项所在的分类展开、停在它那一页；不抢焦点（要的话宿主叫 focus()）。
//   · 键盘：↑ ↓ 走行（到头不绕回去），→ 展开、← 收起（在叶子上 ← = 跳到它的分类），回车 / 空格 = 点。
//     walk（缺省 true）= 走到哪片叶子就交哪片（分类行不交）：按着的每一下 emit(值, true)，松开再交一次 emit(值, false)。
//     walk: false = 走行不交值，↑ ↓ 也不归这里管（选了就关的下拉：归弹层）。
//   · keyboard: "host"（0.9.10，value-control 的写法）= 键由宿主送：不用浏览器的焦点，走到哪一行自己记着，那一行带类 .wbe-tree-select-at（样子归宿主）；松开也由宿主送。
//   · 样子：根元素 .wbe-tree-select，高度由宿主定（不定 = 照内容），长了谁滚也由宿主定；行 = 宿主的 .menu-item。
import type { PopupBand } from "./popup-menu.ts";
import { createTabStrip, type TabStrip } from "./tab-strip.ts";
import type { ControlKeys, ValueControl, ValueControlOpts } from "./value-control.ts";

/** 一项：value = 宿主的值；label = 全名（弹层里写的）；short = 定宽钮面的缩写；icon = sprite 的 symbol id；group = 组名（换了就插组标题）。
 *  0.9.2 起：hint = 行尾的说明（纯文字，库转义；只在分类树里画）；disabled 可以是一句为什么（纯文字：灰着，那句话代替 hint 写在行尾）；
 *  children = 这一项是一个分类（分类树，见文件头），它自己的 value 只当分类的身份（记展开着哪些），选不中。 */
export interface SelectItem { value: string; label: string; short?: string; icon?: string; group?: string; hint?: string; disabled?: boolean | string; children?: SelectItem[] }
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

/** grouped = 平的一列（没有分类）：项的 group 换了就插一行组名。 */
function treeRowsHtml(rows: readonly SelectTreeRow[], grouped: boolean): string {
  let html = "", group: string | undefined;
  rows.forEach((r, i) => {
    const it = r.item;
    if (grouped && it.group !== group) { group = it.group; if (group) html += `<div class="popup-menu-group">${escapeHtml(group)}</div>`; }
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

/** 展开着哪些、停在哪一页：零件自己的状态。宿主给一份 = 收掉再挂时接着用（下拉每次打开就是这样）。 */
export interface SelectTreeMemory { readonly expanded: Set<string>; page?: string }
export interface SelectTreeOpts extends ValueControlOpts<string> {
  items: () => SelectItem[];
  /** 第一级画成顶上一排页签；{ moreTitle } = 放不下收进的「»」的悬停提示。树里没有分类时不起作用。 */
  topTabs?: boolean | { moreTitle: string };
  /** 上下键走到哪就交哪（见文件头）；缺省 true。 */
  walk?: boolean;
  /** 「»」列出来的弹层压在哪一层；缺省 menu。 */
  band?: PopupBand;
  memory?: SelectTreeMemory;
  /** 展开、收起、换页之后高度变了：弹层用来重新摆。 */
  onResize?: () => void;
}
export interface SelectTree extends ValueControl<string> {
  /** 走一行（1 = 往下，−1 = 往上），和按一下上下键一样。 */
  step(dir: 1 | -1): void;
  /** 焦点放到选着的那一行（不在这一页 = 放到根元素上；walk: false = 不动），页签照现在的宽度重排。刚放进页面时叫。 */
  focus(): void;
}

export function mountSelectTree(opts: SelectTreeOpts): SelectTree {
  const walk = opts.walk ?? true, hosted = opts.keyboard === "host", memory: SelectTreeMemory = opts.memory ?? { expanded: new Set<string>() };
  let cur = opts.value, loose = false, dead = false;   // loose = 交过「手还没松」，等松开
  let rows: SelectTreeRow[] = [], drawn = "";
  const el = document.createElement("div");
  el.className = "wbe-tree-select"; el.setAttribute("role", "menu");
  let list: HTMLElement = el, strip: TabStrip | null = null, stripKey = "";
  for (const id of selectTreePath(opts.items(), cur)) memory.expanded.add(id);

  const pagesOf = (items: readonly SelectItem[]): SelectItem[] => items.filter(hasLeaf);
  const pagesKey = (pages: readonly SelectItem[]): string => JSON.stringify(pages.map((p) => [p.value, p.short ?? p.label, p.label]));
  const tabsOf = (pages: readonly SelectItem[]) => pages.map((p) => ({ id: p.value, label: p.short ?? p.label, title: p.label }));
  if (opts.topTabs && opts.items().some((it) => it.children)) {
    const t = selectTabPages(opts.items(), cur, memory.page);
    memory.page = t.page;
    el.classList.add("wbe-tree-select--tabs");
    stripKey = pagesKey(t.pages);
    strip = createTabStrip({
      tabs: tabsOf(t.pages), current: t.page ?? "",
      onPick: (id) => { memory.page = id; draw(); focusRow(checkedRow(), true); holdFocus(); opts.onResize?.(); },
      more: { title: typeof opts.topTabs === "object" ? opts.topTabs.moreTitle : "", band: opts.band ?? "menu" },
    });
    list = document.createElement("div"); list.className = "wbe-tree-select-page"; list.setAttribute("role", "tabpanel");
    el.appendChild(strip.el); el.appendChild(list);
  }

  const buttonAt = (i: number): HTMLButtonElement | null => list.querySelector(`[data-row="${i}"]`) as HTMLButtonElement | null;
  const checkedRow = (): number => rows.findIndex((r) => r.checked);
  let at: string | undefined;   // 键由宿主送时：走到哪一行（那一项的 value）；不在这一页、收起来了 = 不作数
  const markAt = (): void => { rows.forEach((r, i) => buttonAt(i)?.classList.toggle("wbe-tree-select-at", r.item.value === at)); };
  const focusRow = (i: number, still = false): void => {
    if (i < 0) return;
    if (!hosted) { buttonAt(i)?.focus({ preventScroll: still }); return; }
    at = rows[i]?.item.value; markAt();
    if (!still) buttonAt(i)?.scrollIntoView({ block: "nearest" });
  };
  const rowIndexOf = (t: EventTarget | null): number => {
    const b = (t as Element | null)?.closest?.("[data-row]") as HTMLElement | null;
    return b && list.contains(b) ? Number(b.dataset.row) : -1;
  };
  const focusedRow = (): number => hosted ? rows.findIndex((r) => r.item.value === at) : rowIndexOf((el.getRootNode() as Document | ShadowRoot).activeElement ?? null);
  /** 键盘要接着走，焦点不能掉到外面（选着的不在这一页、焦点那一行没了、Safari 点页签不给焦点）：里面没有焦点 = 放到根元素上。 */
  const holdFocus = (): void => { if (walk && !hosted && !el.contains((el.getRootNode() as Document | ShadowRoot).activeElement)) { el.tabIndex = -1; el.focus({ preventScroll: true }); } };
  /** 照现在的项、值、展开着哪些画。样子没变 = 只换勾（元素、滚动、焦点都不动）；变了才重搭，滚动和焦点跟着那一项留住。 */
  function draw(): void {
    const all = opts.items();
    let shown: readonly SelectItem[] = all;
    if (strip) {
      const pages = pagesOf(all), key = pagesKey(pages);
      if (!pages.some((p) => p.value === memory.page)) memory.page = pages[0]?.value;
      if (key !== stripKey) { stripKey = key; strip.update(tabsOf(pages), memory.page); }
      shown = pageItems(pages.find((p) => p.value === memory.page));
    }
    const was = focusedRow(), had = was >= 0 ? rows[was]?.item.value : undefined;
    rows = selectTreeRows(shown, cur, memory.expanded);
    const html = treeRowsHtml(rows.map((r) => ({ ...r, checked: false })), !all.some((it) => it.children));
    if (html !== drawn) {
      const top = [el.scrollTop, list.scrollTop];
      drawn = html; list.innerHTML = html;
      el.scrollTop = top[0]!; list.scrollTop = top[1]!;
      if (had !== undefined) { focusRow(rows.findIndex((r) => r.item.value === had), true); holdFocus(); }
    }
    rows.forEach((r, i) => {
      if (r.kind !== "leaf") return;
      const b = buttonAt(i); if (!b) return;
      b.classList.toggle("on", r.checked); b.setAttribute("aria-checked", String(r.checked));
    });
    if (hosted) markAt();
  }
  const setOpen = (r: SelectTreeRow, open: boolean): void => {
    if (open) memory.expanded.add(r.item.value); else memory.expanded.delete(r.item.value);
    draw(); focusRow(rows.findIndex((x) => x.item.value === r.item.value)); opts.onResize?.();
  };
  /** 人选了一项：先把勾换过去再交值（宿主不认 = 它再 update 一次）。 */
  const pick = (v: string, changing: boolean): void => { loose = changing; cur = v; draw(); opts.emit(v, changing); };
  const settle = (): void => { if (loose && !dead) { loose = false; opts.emit(cur, false); } };
  const step = (dir: 1 | -1): void => {
    const at = focusedRow(), from = at >= 0 ? at : checkedRow();
    let i = from < 0 ? (dir > 0 ? 0 : rows.length - 1) : from + dir;
    while (rows[i] && rows[i]!.kind === "leaf" && rows[i]!.item.disabled) i += dir;
    const r = rows[i];
    if (!r) return;
    focusRow(i);
    if (walk && r.kind === "leaf" && r.item.value !== cur) pick(r.item.value, true);
  };

  list.addEventListener("click", (e) => {
    const i = rowIndexOf(e.target), r = rows[i];
    if (!r) return;
    e.stopPropagation();
    if (r.kind === "category") { setOpen(r, !r.open); return; }
    if (r.item.disabled) return;
    if (walk) focusRow(i, true);   // Safari 点按钮不给焦点：补上，接着按上下键从这一行走
    pick(r.item.value, false);
  });
  /** 一下键对着第 i 行做什么；交回做了没有。 */
  const rowKey = (key: string, i: number): boolean => {
    if (walk && (key === "ArrowDown" || key === "ArrowUp")) { step(key === "ArrowDown" ? 1 : -1); return true; }
    const r = rows[i];
    if (!r) return false;
    if (key === "ArrowRight" && r.kind === "category" && !r.open) { setOpen(r, true); return true; }
    if (key !== "ArrowLeft") return false;
    if (r.kind === "category" && r.open) { setOpen(r, false); return true; }
    for (let j = i - 1; j >= 0; j--) if (rows[j]!.depth < r.depth) { focusRow(j); break; }   // 往上找第一个浅一层的分类
    return true;
  };
  if (!hosted) el.addEventListener("keydown", (e) => { if (rowKey(e.key, rowIndexOf(e.target))) e.preventDefault(); });
  const isWalkKey = (key: string): boolean => key === "ArrowDown" || key === "ArrowUp";
  const keyboard: ControlKeys = {
    keys: walk ? ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"] : ["ArrowLeft", "ArrowRight"],   // 不要回车、空格：宿主那边回车多半是「确定」
    key: (e) => {
      if (e.kind === "up") { if (isWalkKey(e.key)) settle(); return; }
      const i = focusedRow();
      rowKey(e.key, i >= 0 ? i : checkedRow());
    },
  };
  // 松开上下键 = 定了。听在 window 上：按着时焦点可能被宿主挪走；窗口失焦收不到松开，也算定了
  const onKeyUp = (e: KeyboardEvent): void => { if (isWalkKey(e.key)) settle(); };
  if (walk && !hosted) { window.addEventListener("keyup", onKeyUp, true); window.addEventListener("blur", settle); }
  draw();
  return {
    el, step, keyboard,
    update(v) { cur = v; draw(); },
    focus() { focusRow(checkedRow(), true); holdFocus(); strip?.layout(); },
    dispose() {
      dead = true;
      if (walk && !hosted) { window.removeEventListener("keyup", onKeyUp, true); window.removeEventListener("blur", settle); }
      strip?.dispose(); el.remove();
    },
  };
}
