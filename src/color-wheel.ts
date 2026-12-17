// color-wheel —— 色轮：SV 方块 + 色相条 + 一行（预览色块、HEX / 色名输入框、可选的吸管钮）。0.7.0 起（取色面板那一批）。
// added 2026-12-12 by Claude Fable 5.2（CatsUp 绘制工单第 24 刀；user 12-12「取色面板进界面零件库」）。
// 来历：WeebPaint v0.14.94 `src/ui/color-wheel.ts`（Vue 外壳，2026-07 起）→ 这里。语义不改，外壳从 Vue 改写成普通 DOM（这个库不带 Vue；同 select-field 的先例），
//   画画软件自己的三样摘掉、改成宿主递：界面上的字（text）、色名的数据源（names）、吸管钮点了做什么（onPickRequest；不给 = 不画那颗钮）。
//
// 对外只有一个颜色值，照 value-control 的写法（0.9.8 起）：宿主推进来（update），人改了吐出去（emit）。颜色 = "#rrggbb"。浮窗的壳、这一份颜色指着谁，都归宿主。
// el = 三个子节点竖着排（方块、色相条、那一行）。手还按着时来的值：和刚吐出去的一样 = 不动，别的 = 当场照它画。
//
// 照抄过来的几条规矩：
//   · round-trip 不变式：方块 / 色相条拖出来的 hex 回灌（update 收到的正是刚吐出去的那个值）不重新算 HSV——低饱和、低明度处色相在数学上没有定义，重算会让色相条跳回 0。
//     只有外面来的颜色（吸色、换了指着的东西、输入框）才重算。
//   · 输入框：只有回车才定；失焦、Esc 一律弹回现在的颜色（打到一半的字不生效）。双击 = 全选。
//     解析 = names.parseInput（带 `#` 恒 hex；裸串先色名再试 hex）；没给 names = 只认 hex（三位、六位）。认不出 = 静默弹回。
//   · 输入联想：选中色词 = 换色；选中词库 = 回填「词库:」接着浏览整板，不换色。
//   · 拖动：方块、色相条都走 drag-value（pointer capture、buttons 兜底、Shift 细调）。色相条的键盘：左右 / 上下 = ±1，按着 Shift = ±10。
// 样式：`workbench-elements.css` 的 `.wbe-cw-*`、`.wbe-color-chip`；输入联想的弹层 = `.wbe-input-sense`。token：--ink --line --bg-soft。
import { hsvToHex, hexToHsv, normalizeHex, sameHex } from "./color-model.ts";
import { attachDragValue, type DragValueHandle } from "./drag-value.ts";
import { attachInputSense, type InputSenseHandle } from "./input-sense.ts";
import type { ColorNameHit } from "./color-names.ts";
import type { ControlKeys, ValueControl, ValueControlOpts } from "./value-control.ts";

/** 色轮上给人看的字（纯文字，库里不带默认的）。pick 只在给了 onPickRequest 时用。 */
export interface ColorWheelText { svPad: string; hue: string; hex: string; pick?: string }
/** 色名的数据源（createColorNames 交回的那一份就合这个形状）。 */
export interface ColorWheelNames {
  parseInput(text: string): string | null;
  search(query: string): ColorNameHit[];
}
/** 值 = "#rrggbb"。拖方块、色相条 = changing，松手定了；键盘、输入框、色词每一下都是定了。 */
export interface ColorWheelOpts extends ValueControlOpts<string> {
  /** 点了吸管钮（宿主进一次性取样）。不给 = 不画吸管钮。 */
  onPickRequest?: () => void;
  text: ColorWheelText;
  names?: ColorWheelNames;
  /** 吸管钮的图标：sprite 的 symbol id（缺 = "eyedropper"）。 */
  pickIcon?: string;
}

export function mountColorWheel(opts: ColorWheelOpts): ValueControl<string> {
  const hsv = hexToHsv(opts.value);
  let hexText = opts.value;
  const hosted = opts.keyboard === "host";
  let lastEmitted: string | null = null;

  const el = document.createElement("div");
  el.className = "wbe-color-wheel";
  const pad = document.createElement("canvas");
  pad.className = "wbe-cw-pad"; pad.width = 240; pad.height = 180; pad.setAttribute("aria-label", opts.text.svPad);
  const hue = document.createElement("div");
  hue.className = "wbe-cw-hue"; if (!hosted) hue.tabIndex = 0;
  hue.setAttribute("role", "slider"); hue.setAttribute("aria-label", opts.text.hue); hue.setAttribute("aria-valuemin", "0"); hue.setAttribute("aria-valuemax", "360");
  const thumb = document.createElement("div"); thumb.className = "wbe-cw-thumb"; hue.appendChild(thumb);
  const row = document.createElement("div"); row.className = "wbe-cw-row";
  const preview = document.createElement("span"); preview.className = "wbe-cw-preview";
  const input = document.createElement("input");
  input.type = "text"; input.className = "wbe-cw-input"; input.maxLength = 24; input.autocomplete = "off"; input.spellcheck = false; input.setAttribute("aria-label", opts.text.hex);
  row.append(preview, input);
  let pickBtn: HTMLButtonElement | null = null;
  if (opts.onPickRequest) {
    pickBtn = document.createElement("button");
    pickBtn.type = "button"; pickBtn.className = "wbe-cw-pick";
    const label = opts.text.pick ?? "";
    if (label) { pickBtn.title = label; pickBtn.setAttribute("aria-label", label); }
    pickBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${(opts.pickIcon ?? "eyedropper").replace(/[^\w-]/g, "")}"/></svg>`;
    pickBtn.addEventListener("click", () => opts.onPickRequest?.());
    row.appendChild(pickBtn);
  }
  el.append(pad, hue, row);

  const hex = (): string => hsvToHex(hsv.h, hsv.s, hsv.v);

  function draw(): void {
    const ctx = pad.getContext("2d");
    if (ctx) {
      const w = pad.width, h = pad.height;
      // 横向 = saturation，纵向 = 1 - value：色相的底色 + 水平的白渐变 + 垂直的黑渐变
      ctx.fillStyle = `hsl(${hsv.h} 100% 50%)`;
      ctx.fillRect(0, 0, w, h);
      const gx = ctx.createLinearGradient(0, 0, w, 0);
      gx.addColorStop(0, "rgba(255,255,255,1)");
      gx.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gx;
      ctx.fillRect(0, 0, w, h);
      const gy = ctx.createLinearGradient(0, 0, 0, h);
      gy.addColorStop(0, "rgba(0,0,0,0)");
      gy.addColorStop(1, "rgba(0,0,0,1)");
      ctx.fillStyle = gy;
      ctx.fillRect(0, 0, w, h);
      const mx = hsv.s * w, my = (1 - hsv.v) * h;
      ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.stroke();
    }
    thumb.style.left = (hsv.h / 360 * 100) + "%";
    hue.setAttribute("aria-valuenow", String(Math.round(hsv.h)));
    preview.style.background = hex();
  }
  /** 输入框里的字拉回现在的颜色（正在里面打字时不动：打到一半的字留着，失焦 / Esc 再弹回）。 */
  function showText(): void { if (document.activeElement !== input) input.value = hexText; }

  // 里面产生了新的颜色：更新预览和输入框、记下刚吐出去的、吐出去。changing = 手还没松（拖着）
  function commit(changing = false): void {
    const out = hex();
    hexText = out;
    lastEmitted = out;
    draw();
    input.value = out;
    opts.emit(out, changing);
  }
  function adopt(next: string): void { const d = hexToHsv(next); hsv.h = d.h; hsv.s = d.s; hsv.v = d.v; }

  const drags: DragValueHandle[] = [
    attachDragValue(pad, {
      getValue: () => ({ x: hsv.s, y: 1 - hsv.v }),
      onDrag: (x, y) => { hsv.s = x; hsv.v = 1 - y; commit(true); },
      onCommit: () => commit(),
    }),
    attachDragValue(hue, {
      getValue: () => ({ x: hsv.h / 360, y: 0 }),
      onDrag: (x) => { hsv.h = Math.round(x * 360); commit(true); },
      onCommit: () => commit(),
    }),
  ];
  let sense: InputSenseHandle | null = null;
  const names = opts.names;
  if (names) {
    sense = attachInputSense<ColorNameHit>(input, {
      search: (q) => names.search(q).map((it) => {
        if (it.category) return { label: it.name, value: it };
        const chip = document.createElement("i");
        chip.className = "wbe-color-chip";
        chip.style.background = it.hex;
        return { label: it.name, value: it, media: chip };
      }),
      onPick: (it) => {
        if (it.value.category) {
          input.value = it.value.category + ":";
          input.dispatchEvent(new Event("input", { bubbles: true }));
          return;
        }
        adopt(it.value.hex);
        commit();
      },
    });
  }

  const hueKey = (key: string, shift: boolean): boolean => {
    const d = key === "ArrowLeft" || key === "ArrowDown" ? -1 : key === "ArrowRight" || key === "ArrowUp" ? 1 : 0;
    if (!d) return false;
    hsv.h = Math.max(0, Math.min(360, hsv.h + d * (shift ? 10 : 1)));
    commit();
    return true;
  };
  const onHueKey = (e: KeyboardEvent): void => { if (hueKey(e.key, e.shiftKey)) e.preventDefault(); };
  // 键由宿主送时：方向键只在最后按的是色相条时动它（和它自己拿着焦点时一样）
  let onHue = false;
  const onPart = (e: PointerEvent): void => { onHue = e.target === hue || e.target === thumb; };
  const keyboard: ControlKeys = { keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"], key: (e) => { if (e.kind === "down" && onHue) hueKey(e.key, e.shift); } };
  const onHexKey = (e: KeyboardEvent): void => {
    if (e.key === "Enter") {
      e.preventDefault();
      const norm = names ? names.parseInput(input.value) : normalizeHex(input.value);
      if (!norm) { input.value = hexText; return; }   // 认不出：静默弹回
      adopt(norm);
      commit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      input.value = hexText;
      input.blur();
    }
  };
  const onHexBlur = (): void => { input.value = hexText; };
  const onHexDblClick = (): void => { input.select(); };
  if (hosted) el.addEventListener("pointerdown", onPart, true); else hue.addEventListener("keydown", onHueKey);
  input.addEventListener("keydown", onHexKey);
  input.addEventListener("blur", onHexBlur);
  input.addEventListener("dblclick", onHexDblClick);

  input.value = hexText;
  draw();

  return {
    el, keyboard,
    update(next: string) {
      hexText = next;
      if (sameHex(next, lastEmitted)) { showText(); return; }   // 刚吐出去的回灌：不动色相
      adopt(next);
      lastEmitted = next;
      draw();
      showText();
    },
    dispose() {
      for (const d of drags) d.dispose();
      sense?.dispose();
      el.removeEventListener("pointerdown", onPart, true); hue.removeEventListener("keydown", onHueKey);
      input.removeEventListener("keydown", onHexKey);
      input.removeEventListener("blur", onHexBlur);
      input.removeEventListener("dblclick", onHexDblClick);
      el.remove();
    },
  };
}
