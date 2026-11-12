// 一项一行 + 小标记展开（第九件，0.4.0）——设置那种：左边名字（名字后面跟几个小标记「?」「©」）、右边控件；点一个小标记 = 这一行下面展开那一段，再点收。
// created 2026-11-12 by Claude Opus 5.5（MoonSinger小弟；MoonSinger 施工单 13-3 / 13 补：「?」= 这是什么，「©」= 版权和使用规则，user 2026-11-12「问号那么小的字的注释上标」）。
// 来历：写歌软件 `src/app/main.ts setItem` + `wireSetPages` 里的「?」那一段。**这一件是以后唯一的一份**（统筹 2026-11-12）：写歌软件混音台的参数行
//   （`src/keyboard/param-row.ts`）也有一个小问号，那一份这次不动，下一次碰它时改用这一件；出现第三份之前必须收。
// 拼字符串（同库里 iconHtml 的写法）；在根上挂一次 wireSettingRows 接点击。
// 转义（谁负责）：label / control / below / RowNote.html = HTML，**宿主负责**转义；RowNote.mark / RowNote.label = 纯文字，**库转义**。

export interface RowNote {
  /** 名字后面那个小标记上的字（纯文字，如 "?"、"©"；是字不是图标）。 */
  mark: string;
  /** 读屏 / 悬停的全名（纯文字，如「这是什么」「版权和使用规则」）。 */
  label: string;
  /** 点开后这一行下面展开的那一段（HTML，宿主转义）。 */
  html: string;
}
export interface SettingRowOpts {
  /** 左边名字（HTML，宿主转义）。 */
  label: string;
  /** 右边控件（HTML：下拉、钮…）；不给 = 没有。 */
  control?: string;
  /** 名字后面的小标记，按给的顺序；一个都没有 = 不画。同一行一次只展开一段。 */
  notes?: readonly RowNote[];
  /** 这一行下面常驻的一块（HTML：列表、状态行…）。 */
  below?: string;
  /** 宿主自己的属性，原样拼进这一行的根（如 ` data-k="x"`，前面带空格）。 */
  attrs?: string;
}

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** 一行的 HTML：`<div class="wbe-row">`（头 = 名字 + 小标记 + 控件；下面是各段说明（收着）和常驻的那一块）。 */
export function settingRowHtml(o: SettingRowOpts): string {
  const notes = o.notes ?? [];
  const marks = notes.map((n, k) => `<button type="button" class="wbe-row-mark" data-note="${k}" aria-expanded="false" aria-label="${esc(n.label)}" title="${esc(n.label)}">${esc(n.mark)}</button>`).join("");
  return `<div class="wbe-row"${o.attrs ?? ""}><div class="wbe-row-head"><span class="wbe-row-label">${o.label}${marks}</span>${o.control ? `<span class="wbe-row-ctl">${o.control}</span>` : ""}</div>` +
    notes.map((n, k) => `<div class="wbe-row-note" data-note="${k}" hidden>${n.html}</div>`).join("") + (o.below ?? "") + `</div>`;
}

/** 在根上挂一次：点某一行的小标记 = 这一行下面展开那一段（同一行别的段收起），再点收。回一个解绑。 */
export function wireSettingRows(root: HTMLElement): () => void {
  const onClick = (e: Event): void => {
    const m = (e.target as HTMLElement | null)?.closest?.<HTMLElement>(".wbe-row-mark"); if (!m || !root.contains(m)) return;
    const row = m.closest<HTMLElement>(".wbe-row"); if (!row) return;
    const k = m.dataset.note, opening = m.getAttribute("aria-expanded") !== "true";
    const mine = (sel: string) => [...row.querySelectorAll<HTMLElement>(sel)].filter((x) => x.closest(".wbe-row") === row);   // 只管这一行自己的（行里再套行时不碰里面那行）
    for (const x of mine(".wbe-row-mark")) x.setAttribute("aria-expanded", String(opening && x.dataset.note === k));
    for (const x of mine(".wbe-row-note")) x.hidden = !(opening && x.dataset.note === k);
  };
  root.addEventListener("click", onClick);
  return () => root.removeEventListener("click", onClick);
}
