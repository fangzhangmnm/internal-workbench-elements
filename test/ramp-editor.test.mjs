// 随 ramp-editor 从 WeebPaint 搬来（2026-12-15，Claude Opus 5.5）。
// ramp-editor 编辑器皮：CSS 渐变串 / 插入位置 / hex + dom-shim 构造不抛。created 2026-09-05 by Claude Fable 5.1
import { describe, it, eq, assert } from "./runner.mjs";
import { rampCssGradient, pickInsertStopT, rgba8ToHex } from "../src/ramp-editor.ts";
import { makeRamp, bakeRampLut } from "../src/color-ramp.ts";

describe("ramp-editor · 渐变串", () => {
  it("256 段双位置色标；constant 阈值处硬边（相邻段颜色跳变）", () => {
    const r = makeRamp([{ t: 0, rgba: [200, 60, 50, 255] }, { t: 0.5, rgba: [245, 210, 180, 255] }], "constant");
    const css = rampCssGradient(bakeRampLut(r));
    assert(css.startsWith("linear-gradient(90deg,"));
    eq((css.match(/rgb/g) || []).length, 256);
    assert(css.includes("rgb(200,60,50) 49.6094% 50.0000%"), "第 127 段红");
    assert(css.includes("rgb(245,210,180) 50.0000% 50.3906%"), "第 128 段皮肤色");
  });
  it("alpha < 255 → rgba()", () => {
    const r = makeRamp([{ t: 0, rgba: [0, 0, 0, 0] }, { t: 1, rgba: [0, 0, 0, 0] }]);
    assert(rampCssGradient(bakeRampLut(r)).includes("rgba(0,0,0,0.000)"));
  });
  it("pickInsertStopT / rgba8ToHex", () => {
    const st = [{ t: 0 }, { t: 0.2 }, { t: 1 }];
    eq(pickInsertStopT(st, 0), 0.1); eq(pickInsertStopT(st, 2), 0.6); eq(pickInsertStopT(st, -1), 0.6);
    eq(rgba8ToHex([255, 128, 0, 255]), "#ff8000"); eq(rgba8ToHex([1, 2, 3, 128]), "#01020380");
  });
});

// 「建、选、拆」那一条没搬：这个库的最小 DOM 假件不认 innerHTML；三维的无头脚本 scripts/probe-paint-curves-shot.mjs 在真浏览器里走一遍。
