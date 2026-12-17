// 0.9.6 起。added 2026-12-15 by Claude Opus 5.5（CatsUp 绘制工单第 76 刀「曲线编辑器、色带编辑器从画画仓搬进界面零件库」）。来历：WeebPaint v0.15.0 `src/ui/ramp-editor.ts` → 这里。手感、画法不改；改了的同 curve-editor（字由宿主递、wbe- 前缀、selected、is-dragging、下拉的皮）。
//   色标的颜色照旧不在这里改：宿主经 onSelect 知道选中了哪一个，自己接取色面板。下面是原来的文件头。
// ramp-editor —— color-ramp 的编辑器皮（Blender ColorRamp 形制：色带条 + 条下小旗色标 + ＋🗑 实体钮）。
// created 2026-09-05 by Claude Fable 5.1。提案 = ai-docs/20260830-curve-and-ramp-deep-module-proposal.md §2.5。
//
// · 色带条背景 = bakeRampLut 生成的 256 段硬边 CSS linear-gradient（任何色空间/插值都精确显示，constant 的硬边也对）。
// · 色标 = 条下小旗，tap 选中，1D 拖动（drag-value rel 状态机：抓取不跳变 + shift 细调），可越过邻居重排。
// · ＋/🗑 实体钮同曲线编辑器形制（28px 圆钮），但**不 overlay 在条上**——条只有 36px 高、渐变本身就是内容，盖住起点色
//   等于遮内容（截图实测）；放读数行右侧。＋ = 选中与右邻中点插入，颜色 = evaluateRamp。
// · 行：插值 select（Linear/Constant/Ease）· 色彩空间 select（sRGB/OKLab）· 翻转。
// · 色标颜色**不在这里编辑**：选中色标 → 宿主经 onSelect 把它挂成 color-panel 的 ColorTarget，色轮/吸管直接改它
//   （user 2026-09-05「use foreground color 不对……把 color window 抽象复用」；原「取前景色」钮撤）。
// · 数学全在 common/color-ramp.ts；本模块只调 verb。交值照 value-control（0.9.8 起，以前是原地改宿主的 ColorRamp + onInput / onCommit）；
//   手还按着时来的值、换了值之后点着谁 = 同 curve-editor。

import {
  type ColorRamp, type RampStop, type Rgba8, type RampInterp, type RampSpace, RAMP_INTERPS, RAMP_SPACES,
  bakeRampLut, evaluateRamp, insertStop, removeStop, moveStop, flipRamp, rgba8ToCss, cloneRamp, rampEquals,
} from "./color-ramp.ts";
import { dragMove, type DragState } from "./drag-value.ts";
import { createSelectField, type SelectField } from "./select-field.ts";
import type { PopupBand } from "./popup-menu.ts";
import { iconHtml } from "./icon.ts";
import { keyboardNudge } from "./curve-editor.ts";
import type { ControlKeys, ValueControl, ValueControlOpts } from "./value-control.ts";

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** 256 段硬边渐变：第 i 段覆盖 [i/256, (i+1)/256]（双位置色标语法）。 */
export function rampCssGradient(lut: Uint8ClampedArray): string {
  const parts: string[] = [];
  for (let i = 0; i < 256; i++) {
    const o = i * 4;
    const a = lut[o + 3];
    const col = a >= 255 ? `rgb(${lut[o]},${lut[o + 1]},${lut[o + 2]})` : `rgba(${lut[o]},${lut[o + 1]},${lut[o + 2]},${(a / 255).toFixed(3)})`;
    parts.push(`${col} ${((i / 256) * 100).toFixed(4)}% ${(((i + 1) / 256) * 100).toFixed(4)}%`);
  }
  return `linear-gradient(90deg,${parts.join(",")})`;
}

/** ＋ 钮插入位置：选中与右邻中点；选中末位 → 与左邻中点；无选中 → 最大间隔中点。 */
export function pickInsertStopT(stops: readonly { t: number }[], selected: number): number {
  const n = stops.length;
  if (n === 0) return 0.5;
  if (n === 1) return stops[0].t < 0.5 ? 1 : 0;
  if (selected >= 0 && selected < n - 1) return (stops[selected].t + stops[selected + 1].t) / 2;
  if (selected === n - 1) return (stops[n - 2].t + stops[n - 1].t) / 2;
  let bi = 0, bg = -1;
  for (let i = 0; i < n - 1; i++) { const g = stops[i + 1].t - stops[i].t; if (g > bg) { bg = g; bi = i; } }
  return (stops[bi].t + stops[bi + 1].t) / 2;
}

export function rgba8ToHex(c: Rgba8): string {
  const h = (v: number) => v.toString(16).padStart(2, "0");
  return `#${h(c[0])}${h(c[1])}${h(c[2])}${c[3] < 255 ? h(c[3]) : ""}`;
}

/** 界面上的字（库里不带默认的字）。 */
export interface RampEditorText {
  readonly interp: string; readonly interps: Readonly<Record<RampInterp, string>>;
  readonly space: string; readonly spaces: Readonly<Record<RampSpace, string>>;
  readonly flip: string; readonly addStop: string; readonly removeStop: string; readonly position: string;
}
export interface RampEditorOpts extends ValueControlOpts<ColorRamp> {
  text: RampEditorText;
  ariaLabel?: string;
  selected?: number;            // 一开始选中哪个色标（缺 = 没选中）
  selectClass?: string;         // 两个下拉的皮（宿主自己的类）
  selectBand?: PopupBand;       // 两个下拉的弹层压在哪一层（缺 = menu）
  onSelect?(i: number): void;   // 选中色标变了（-1 = 无；什么时候算变了同 curve-editor）；先说它、再交值。宿主接 color target / 刷色板显示
}
export interface RampEditorHandle extends ValueControl<ColorRamp> {
  selected(): number;
  /** 点着的那个色标现在的样子（拷贝）；没有 = null。宿主画它的颜色用。 */
  selectedStop(): RampStop | null;
  select(i: number): void;
}

export function mountRampEditor(o: RampEditorOpts): RampEditorHandle {
  let ramp = cloneRamp(o.value);
  let waiting: ColorRamp | null = null;   // 手还按着时外面来的
  const emit = (changing: boolean): void => o.emit(cloneRamp(ramp), changing);
  let sel = o.selected !== undefined && o.selected >= 0 && o.selected < ramp.stops.length ? o.selected : -1;
  const tx = o.text, hosted = o.keyboard === "host";
  let lastSel = sel;

  const el = document.createElement("div");
  el.className = "wbe-ramp-editor";
  if (!hosted) el.tabIndex = 0;
  if (o.ariaLabel) el.setAttribute("aria-label", o.ariaLabel);
  el.innerHTML =
    `<div class="wbe-re-bar-wrap"><div class="wbe-re-bar"></div></div>` +
    `<div class="wbe-re-stops"></div>` +
    `<div class="wbe-ce-row wbe-ce-row-readout"><span class="wbe-ce-readout"></span>` +
      `<span class="wbe-re-tools">` +
        `<button type="button" class="wbe-ce-gizmo" data-act="add">${iconHtml("new")}</button>` +
        `<button type="button" class="wbe-ce-gizmo" data-act="del">${iconHtml("trash-can")}</button>` +
      `</span>` +
    `</div>` +
    `<div class="wbe-ce-row"><span class="wbe-ce-label" data-k="interp"></span><span class="wbe-ce-select-slot" data-k="interp"></span>` +
      `<span class="wbe-ce-label" data-k="space"></span><span class="wbe-ce-select-slot" data-k="space"></span></div>` +
    `<div class="wbe-ce-row wbe-ce-row-end">` +
      `<button type="button" class="wbe-ce-btn" data-act="flip"></button>` +
    `</div>`;

  const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as T;
  const bar = q(".wbe-re-bar");
  const stopsEl = q(".wbe-re-stops");
  const addBtn = q<HTMLButtonElement>('.wbe-ce-gizmo[data-act="add"]');
  const delBtn = q<HTMLButtonElement>('.wbe-ce-gizmo[data-act="del"]');
  const readout = q(".wbe-ce-readout");
  const flipBtn = q<HTMLButtonElement>('.wbe-ce-btn[data-act="flip"]');

  q('.wbe-ce-label[data-k="interp"]').textContent = tx.interp;
  q('.wbe-ce-label[data-k="space"]').textContent = tx.space;
  flipBtn.textContent = tx.flip;
  addBtn.title = tx.addStop; addBtn.setAttribute("aria-label", tx.addStop);
  delBtn.title = tx.removeStop; delBtn.setAttribute("aria-label", tx.removeStop);

  const interpField: SelectField = createSelectField({
    ...(o.selectClass ? { className: o.selectClass } : {}), ...(o.selectBand ? { band: o.selectBand } : {}),
    items: () => RAMP_INTERPS.map((v) => ({ value: v, label: tx.interps[v] })),
    value: () => ramp.interp,
    onChange: (v) => { ramp.interp = v as RampInterp; redraw(); emit(false); },
  });
  const spaceField: SelectField = createSelectField({
    ...(o.selectClass ? { className: o.selectClass } : {}), ...(o.selectBand ? { band: o.selectBand } : {}),
    items: () => RAMP_SPACES.map((v) => ({ value: v, label: tx.spaces[v] })),
    value: () => ramp.space,
    onChange: (v) => { ramp.space = v as RampSpace; redraw(); emit(false); },
  });
  q('.wbe-ce-select-slot[data-k="interp"]').appendChild(interpField.el);
  q('.wbe-ce-select-slot[data-k="space"]').appendChild(spaceField.el);

  function redraw(): void {
    const stops = ramp.stops;
    if (sel >= stops.length) sel = -1;
    bar.style.background = rampCssGradient(bakeRampLut(ramp));
    while (stopsEl.children.length > stops.length) stopsEl.removeChild(stopsEl.lastChild!);
    while (stopsEl.children.length < stops.length) {
      const s = document.createElement("div");
      s.className = "wbe-re-stop";
      stopsEl.appendChild(s);
    }
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      const sel_ = stopsEl.children[i] as HTMLElement;
      sel_.dataset.i = String(i);
      sel_.dataset.t = s.t.toFixed(4);
      sel_.dataset.rgba = s.rgba.join(",");
      sel_.style.left = `${clamp01(s.t) * 100}%`;
      sel_.style.setProperty("--stop-color", rgba8ToCss(s.rgba));
      sel_.classList.toggle("selected", i === sel);
    }
    const k = sel >= 0 ? stops[sel] : null;
    readout.textContent = k ? `${tx.position} ${Math.round(k.t * 100)}% · ${rgba8ToHex(k.rgba)}` : "";
    delBtn.disabled = !k || stops.length <= 1;
    interpField.refresh(); spaceField.refresh();
    el.dataset.stopCount = String(stops.length);
    el.dataset.selected = String(sel);
    if (sel !== lastSel) { lastSel = sel; o.onSelect?.(sel); }
  }


  function select(i: number): void { sel = i >= 0 && i < ramp.stops.length ? i : -1; redraw(); }

  function update(r: ColorRamp): void {
    if (drag) { waiting = r; return; }
    if (rampEquals(r, ramp)) return;
    ramp = cloneRamp(r);
    redraw();   // 点着的号没有了 = 里面收成不点着、说一声
  }

  // ---- 手势（1D）----
  let drag: { id: number; st: DragState } | null = null;
  let changed = false;
  const onDown = (e: PointerEvent) => {
    const stopEl = (e.target as HTMLElement).closest?.(".wbe-re-stop") as HTMLElement | null;
    if (!stopEl) return;
    e.preventDefault();
    try { stopsEl.setPointerCapture(e.pointerId); } catch { /* 容忍 */ }
    const i = parseInt(stopEl.dataset.i || "-1", 10);
    if (i < 0 || !ramp.stops[i]) return;
    sel = i;
    changed = false; waiting = null;
    if (!hosted) el.focus?.({ preventScroll: true });
    el.classList.add("is-dragging");   // 只管样子（同 curve-editor）
    drag = { id: e.pointerId, st: { mode: "rel", x: clamp01(ramp.stops[i].t), y: 0, lastPx: e.clientX, lastPy: e.clientY } };
    redraw();
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.pointerType !== "touch" && e.buttons === 0) { onUp(e); return; }
    const s = ramp.stops[sel];
    if (!s) return;
    drag.st = dragMove(drag.st, e, bar.getBoundingClientRect(), 0.15);
    const nt = clamp01(drag.st.x);
    if (nt === s.t) return;
    sel = moveStop(ramp, sel, nt);
    changed = true;
    redraw(); emit(true);
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    try { stopsEl.releasePointerCapture(e.pointerId); } catch { /* 已释放 */ }
    drag = null;
    el.classList.remove("is-dragging");
    const late = waiting; waiting = null;
    if (changed) emit(false);
    else if (late) update(late);
    changed = false;
  };
  stopsEl.addEventListener("pointerdown", onDown);
  stopsEl.addEventListener("pointermove", onMove);
  stopsEl.addEventListener("pointerup", onUp);
  stopsEl.addEventListener("pointercancel", onUp);
  stopsEl.addEventListener("lostpointercapture", onUp);

  const commitChange = () => { redraw(); emit(false); };
  const onAdd = () => { sel = insertStop(ramp, clamp01(pickInsertStopT(ramp.stops, sel))); commitChange(); };
  const onDel = () => { if (sel < 0 || !removeStop(ramp, sel)) return; sel = -1; commitChange(); };
  const onFlip = () => { flipRamp(ramp); if (sel >= 0) sel = ramp.stops.length - 1 - sel; commitChange(); };
  addBtn.addEventListener("click", onAdd);
  delBtn.addEventListener("click", onDel);
  flipBtn.addEventListener("click", onFlip);

  const onEditKey = (key: string, shift: boolean): boolean => {
    if (sel < 0 || !ramp.stops[sel]) return false;
    if (key === "Delete" || key === "Backspace") { onDel(); return true; }
    const n = keyboardNudge(key, shift, 1 / 255);
    if (!n || n.dt === 0) return false;
    sel = moveStop(ramp, sel, clamp01(ramp.stops[sel].t + n.dt));
    commitChange();
    return true;
  };
  const onKey = (e: KeyboardEvent) => { if (onEditKey(e.key, e.shiftKey)) { e.preventDefault(); e.stopPropagation(); } };
  const keyboard: ControlKeys = { keys: ["ArrowLeft", "ArrowRight", "Delete", "Backspace"], key: (e) => { if (e.kind === "down") onEditKey(e.key, e.shift); } };
  if (!hosted) el.addEventListener("keydown", onKey);

  redraw();

  return {
    el, keyboard,
    update,
    selected: () => sel,
    selectedStop: () => (sel < 0 ? null : cloneRamp(ramp).stops[sel]),
    select,
    dispose() {
      stopsEl.removeEventListener("pointerdown", onDown);
      stopsEl.removeEventListener("pointermove", onMove);
      stopsEl.removeEventListener("pointerup", onUp);
      stopsEl.removeEventListener("pointercancel", onUp);
      stopsEl.removeEventListener("lostpointercapture", onUp);
      addBtn.removeEventListener("click", onAdd);
      delBtn.removeEventListener("click", onDel);
      flipBtn.removeEventListener("click", onFlip);
      el.removeEventListener("keydown", onKey);
      interpField.dispose(); spaceField.dispose();
      el.remove();
    },
  };
}
