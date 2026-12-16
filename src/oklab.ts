// oklab —— 8-bit sRGB ↔ OKLab（Björn Ottosson 2020）。0.9.6 起。added 2026-12-15 by Claude Opus 5.5（CatsUp 绘制工单第 76 刀「曲线编辑器、色带编辑器从画画仓搬进界面零件库」）。来历：WeebPaint v0.15.0 `src/common/color-dist.ts` 的两个换算 → 这里，逐字照抄；那个文件里的颜色距离没搬。
// 只给 color-ramp 的 OKLab 插值用，不从门牌转出。

// sRGB→linear 256 项 LUT：输入恒 8-bit → 查表**精确**（非近似）；flood/全图扫每像素一次，pow 太贵。
const LIN = new Float64Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** 8-bit sRGB → OKLab（标准系数）。色名/距离共用一份（原 color-name.ts 私有实现收拢至此）。 */
export function srgbToOklab(r8: number, g8: number, b8: number): [number, number, number] {
  const r = LIN[r8 & 255], g = LIN[g8 & 255], b = LIN[b8 & 255];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

/** OKLab → 8-bit sRGB（srgbToOklab 的逆；Ottosson 标准系数）。色带 OKLab 插值用（2026-09-05，color-ramp.ts）。
 *  出 gamut 的分量钳到 0..255；端点回归原色由 test/color-ramp.test.mjs 锁。edited by Claude Fable 5.1 */
export function oklabToSrgb(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  const rl = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gl = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  const enc = (c: number): number => {
    const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(c, 0), 1 / 2.4) - 0.055;
    const x = v * 255;
    return x < 0 ? 0 : x > 255 ? 255 : x;
  };
  return [enc(rl), enc(gl), enc(bl)];
}
