// @internal/workbench-elements 门牌——出生 2026-09-09（Claude Fable 5.1；CatsUp 总账 A5，user 2026-09-06「也是近期要做的」）。
// 四个原子 = WeebPaint src/ui/{popup-menu,notice,icon}.ts + src/anchored-popup.ts 的 WET 拷贝，签名以 WeebPaint api/ 为准，不改语义。
// 0.2.0（2026-11-11，Claude Opus 5.5；CatsUp 施工单十七 / 家族周账 F-253）加第五件：浮窗的壳 float-window（WeebPaint → CatsUp 的 floating-window + panel-gizmo 搬进来，加可选的壳零件）。
// 0.3.0（2026-11-12，Claude Opus 5.5；MoonSinger 施工单 7-T，user「当然要抽库…可以跳一个小版本」）加第六件：下拉标准件 select-field（WeebPaint 的搬进来，摘掉 Vue 的包装和画画软件自己的小三角图标）。
// 0.4.0（2026-11-12，Claude Opus 5.5；MoonSinger 施工单 13-0 / 13-3）加第七、八、九件：页签条 tab-strip、面板外壳 panel-shell、一项一行 setting-row（设置 / 页面设置 / 这首歌三处共用）。
// 0.6.0（2026-12-11，Claude Opus 5.5；user 12-11 批）：弹出菜单加子菜单——项带 children（原地展开 / 旁边另开一层，参数选）+ 收养的菜单原地翻页 openMenuPage。
// 宿主布局知识（顶栏下缘 / 浮窗顶地板）经 configureFloors 注入；sprite 归宿主，包只拼 <use>；CSS 见 src/workbench-elements.css，token 由宿主 :root 提供。
export { configureFloors, floors, safeAreaTop, type HostFloors } from "./host-floors.ts";
export { topToolbarBottom, positionPopup } from "./anchored-popup.ts";
export { iconHtml, type IconName } from "./icon.ts";
export {
  currentPopupMenu, closePopupMenu, closeAllPopupMenus, closePopupMenuOf, isPopupOpen,
  togglePopupMenu, toggleAdoptedPopup, openPopupMenu, openAdoptedPopup, openMenuPage,
  type PopupBand, type PopupVariant, type PopupMenuItem, type PopupAnchorOpts, type PopupMenuOpts, type AdoptedPopupOpts, type PopupMenuHandle,
  type SubmenuMode, type MenuPage, type MenuPageHandle,
} from "./popup-menu.ts";
export {
  relayoutNotices, showNotice, closeNotice, noticeCount, isNoticeOpen,
  type NoticeLevel, type NoticeAction, type NoticeOpts, type NoticeHandle,
} from "./notice.ts";
export {
  configureFloatingWindows, registerFloatingWindow, floatingTopFloor, computeTopFloor, clampAllFloatingWindows,
  raiseFloatingWindow, joinFloatingWindowStack, floatingWindowStack,
  type FloatingWindowsConfig, type FloatingWindowSpec, type FloatingWindowHandle, type FloatingWindowGuest, type FloatingWindowShell, type PanelPos,
} from "./float-window.ts";
// 0.9.9（2026-12-16，Claude Opus 5.5；三维 UI 预制件工单第 6 刀）：带页签的分类列表 select-tree 从下拉里抽出来，能单独挂；下拉多「选了不关」stayOpen。
export { mountSelectTree, selectTreeRows, selectTreePath, selectTabPages, findSelectLeaf, type SelectItem, type SelectTree, type SelectTreeMemory, type SelectTreeOpts, type SelectTreeRow } from "./select-tree.ts";
export { mountSelectField, createSelectField, selectMenuItems, type SelectFace, type SelectFieldOpts, type SelectField } from "./select-field.ts";
// 0.4.0（2026-11-12，Claude Opus 5.5；MoonSinger 施工单 13-0 / 13-3，user 批的那一次小号）：第七件页签条、第八件面板外壳、第九件一项一行 + 小标记展开。
export { createTabStrip, tabsThatFit, type TabSpec, type TabStripOpts, type TabStrip } from "./tab-strip.ts";
export { openPanelShell, type PanelButton, type PanelShellOpts, type PanelShell } from "./panel-shell.ts";
export { settingRowHtml, wireSettingRows, type RowNote, type SettingRowOpts } from "./setting-row.ts";
// 0.5.0（2026-12-07，Claude Opus 5.5；CatsUp 层级窗口，user 11-11 批的那一次小号、12-07「搬」）：第十件树形列表（只画看得见的行、拖、右键、钉子）+ 它的拖拽。
export { mountTreeList, type TreeList, type TreeListCallbacks, type TreeListCell, type TreeListInput, type TreeListOpts, type TreeListRow, type TreeListText } from "./tree-list.ts";
export { attachTreeDrag, dropAt, rowAtY, subtreeEnd, type TreeDragOpts, type TreeDrop, type TreeRow } from "./tree-drag.ts";
// 0.7.0（2026-12-12，Claude Fable 5.2；CatsUp 绘制工单第 24 刀，user 12-12「取色面板进界面零件库」）：取色面板那一批——色轮 color-wheel（WeebPaint 的搬进来，Vue 外壳改写成普通 DOM）、
//   它用的三件（颜色换算 color-model、拖动取值核 drag-value、输入联想 input-sense）、色名 color-names（色表的数据由宿主递）。
export { mountColorWheel, type ColorWheelNames, type ColorWheelOpts, type ColorWheelText } from "./color-wheel.ts";
export { hsvToHex, hexToHsv, normalizeHex, sameHex, type Hsv } from "./color-model.ts";
export { attachDragValue, dragBegin, dragMove, type DragMoveEv, type DragRect, type DragState, type DragValueHandle, type DragValueOpts } from "./drag-value.ts";
export { attachInputSense, type InputSenseHandle, type InputSenseItem } from "./input-sense.ts";
export { createColorNames, kelvinToHex, type ColorCategory, type ColorNameHit, type ColorNames, type ColorWordRow, type ColorWords } from "./color-names.ts";
// 0.9.6（2026-12-15，Claude Opus 5.5；CatsUp 绘制工单第 76 刀）：曲线编辑器 curve-editor、色带编辑器 ramp-editor（WeebPaint 的搬进来），连同各自的数学 anim-curve（Unity 式关键帧曲线）、color-ramp（色标 + 插值 + 色彩空间）。
export { mountCurveEditor, DEFAULT_PLOT_SIZE, type CurveEditorHandle, type CurveEditorOpts, type CurveEditorText } from "./curve-editor.ts";
export { mountRampEditor, rampCssGradient, type RampEditorHandle, type RampEditorOpts, type RampEditorText } from "./ramp-editor.ts";
export { identityCurve, makeCurve, cloneCurve, curveEquals, evaluate as evaluateCurve, bakeLut8 as bakeCurveLut8, sanitizeCurve, TANGENT_MODES, type AnimCurve, type Keyframe, type TangentMode, type WrapMode } from "./anim-curve.ts";
export { grayRamp, makeRamp, cloneRamp, rampEquals, evaluateRamp, bakeRampLut, setStopColor, sanitizeRamp, hexToRgba8, RAMP_INTERPS, RAMP_SPACES, type ColorRamp, type RampInterp, type RampSpace, type RampStop, type Rgba8 } from "./color-ramp.ts";
// 0.9.8（2026-12-16，Claude Opus 5.5；三维 UI 预制件工单第 5 刀）：改一个值的零件的统一写法 value-control——挂上、更新、交值带「手还没松 / 定了」、收掉。色轮、曲线编辑器、色带编辑器照它改了。
// 0.9.10（2026-12-17，Claude Opus 5.5；三维输入模块施工单第 30 刀）：零件声明自己要的键（ValueControl.keyboard）；宿主写 keyboard: "host" = 键由宿主送，零件自己不听。
export type { ControlKeyEvent, ControlKeys, ValueControl, ValueControlOpts } from "./value-control.ts";
