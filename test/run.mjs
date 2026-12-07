// @internal/workbench-elements 测试入口（runner 抄 internal-store）。
import { run } from "./runner.mjs";
import "./anchored-popup.test.mjs";
import "./icon.test.mjs";
import "./popup-menu.test.mjs";
import "./float-window.test.mjs";
import "./select-field.test.mjs";
import "./elements-0.4.test.mjs";   // 0.4.0 页签条 / 面板外壳 / 一项一行
import "./tree-drag.test.mjs";   // 0.5.0 树的拖拽：落点、按行高算第几行
run();
