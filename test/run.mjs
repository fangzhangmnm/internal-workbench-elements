// @internal/workbench-elements 测试入口（runner 抄 internal-store）。
import { run } from "./runner.mjs";
import "./anchored-popup.test.mjs";
import "./icon.test.mjs";
import "./popup-menu.test.mjs";
import "./float-window.test.mjs";
import "./select-field.test.mjs";
import "./elements-0.4.test.mjs";   // 0.4.0 页签条 / 面板外壳 / 一项一行
import "./tree-drag.test.mjs";   // 0.5.0 树的拖拽：落点、按行高算第几行
import "./color-model.test.mjs";   // 0.7.0 取色面板那一批：颜色换算
import "./drag-value.test.mjs";   // 0.7.0 拖动取值核的状态机
import "./color-names.test.mjs";   // 0.7.0 色名：解析、联想、起名
import "./color-wheel.test.mjs";   // 0.7.0 色轮：往返不变式、输入框、吸管钮、拆干净
import "./anim-curve.test.mjs";   // 0.9.6 曲线、色带：数学（随代码从 WeebPaint 搬来）
import "./color-ramp.test.mjs";
import "./curve-editor.test.mjs";   // 0.9.6 两个编辑器：几何、插入位置、建和拆、选中
import "./ramp-editor.test.mjs";
run();
