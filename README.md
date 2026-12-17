# @internal/workbench-elements

> created 2026-09-09 by Claude Fable 5.1 · as-of 0.3.0（2026-11-11 加浮窗的壳；2026-11-12 加下拉标准件） · 源 = WeebPaint v0.14.9 `src/ui/{popup-menu,notice,icon}.ts` + `src/anchored-popup.ts`（WET，不改语义）

```ts
import { configureFloors, togglePopupMenu, showNotice, iconHtml } from "@internal/workbench-elements";
configureFloors({ toolbarBottom: () => topBar.getBoundingClientRect().bottom });   // 宿主布局知识，一次注入；无顶栏的宿主不用配
```
- CSS：宿主把 `@internal/workbench-elements/workbench-elements.css` 内联进自己的样式（class 名与 WeebPaint 同）。需要宿主 `:root` 提供 `--bg --bg-soft --ink --ink-soft --line --shadow --accent --danger --z-menu --z-popover --z-modal --z-notice --z-toast`。
- 图标：`iconHtml(name)` 只拼 `<svg><use href="#name">`，sprite 由宿主内联（家族图标库 `extract-icons.py`）。
- 收货：在消费方仓根 `bash "../20260909 internal-workbench-elements/scripts/pull-package.sh" <ver>`。

## 浮窗的壳 `float-window`（0.2.0 起）

> added 2026-11-11 by Claude Opus 5.5 · CatsUp 施工单十七 / 家族周账 F-253 第一步。来历：WeebPaint `src/ui/floating-window.ts` + `panel-gizmo.ts` → CatsUp 拷贝 → 这里（搬，不重写，接口名字照旧）。

一扇常驻浮窗的整个一生只在这一处：z 序（点窗 = 置顶）、钳进视口（拖把不进顶边死区、不出屏、不被屏底占掉的那截盖住）、标题栏拖动、右下角改大小、恢复位置、转屏 / 拉窗重钳、临时藏窗。库不存东西、不认识 app：位置 / 大小 / 收没收起都用回调交给宿主。

```ts
import { configureFloatingWindows, registerFloatingWindow } from "@internal/workbench-elements";
configureFloatingWindows({ hudBottom: () => hudRow.getBoundingClientRect().bottom });   // 一次；不配 = host-floors 的 floatingTop()
// 0.5.1：顶地板整个由宿主给 = configureFloatingWindows({ topFloor: () => 0 })（0 = 整个视口都能拖到；给了它就不看安全区、24、hudBottom）
// 0.5.1：别的库的窗和浮窗排同一个前后 = joinFloatingWindowStack(el, id)（按在它上面 = 置顶，库只写它的 z-index；打开时宿主叫 raise()）
const win = registerFloatingWindow(el, {
  id: "layers", head: titleBar, onMove: (p) => remember(p),
  resize: { grip: null, min: { w: 200, h: 160 }, onResize: (s) => remember(s) },
  bottomFloor: () => drawerHeight(),                          // 可选：底部抽屉 / 软键盘占掉的高度
  shell: {                                                    // 可选：四样壳零件，全不开 = 没有壳
    knob: { icon: "layers", label: "图层", hint: "点一下收起，按住拖" },   // 左上圆钮（icon = sprite 的 symbol id）：点 = 收起 / 恢复，动过 4 px = 挪窗
    collapsible: { onCollapse: (c) => remember(c), restoreLabel: "打开图层" },   // 收成 44 px 的小图标（要 knob）
    corner: true,                                             // 库画右下 19 px 斜纹角当改大小的把手（要 resize，且 resize.grip = null）
    fade: true,                                               // 2.5 秒不动淡到 0.35；能悬停的设备上离窗全隐
  },
});
win.open(); win.restore({ left: 40, top: 80, width: 320 });
```

- 组合不对就抛、不悄悄挑一个：`corner` 没给 `resize` / `corner` 和 `resize.grip` 都给 / `collapsible` 没有 `knob`。
- 宿主两家的差别是参数：顶边地板量谁（`hudBottom`）；显隐用 `hidden` 属性还是类名（`hiddenClass`，画画仓 = `"hidden"`）；只改宽的窗（`resize.axis: "x"`）、自己落地尺寸的窗（`resize.getSize / apply`）。
- 壳零件的样子在 `workbench-elements.css` 的 `.wbe-float-*`（数照 `@internal/reference-window` 0.4.3 起）。窗本身的底色 / 边框 / 圆角 / 显隐归宿主；token `--bg --ink --line`，圆钮底色可另给 `--wbe-float-dot-bg`。宿主自己的小钮（关、菜单）加类名 `wbe-float-part` 就跟着淡；收起时窗里除了圆钮全藏。
- 视口用 `innerHeight` 不用 `visualViewport`（iOS 软键盘只改后者，跟着它钳会抖）；只有给了 `bottomFloor` 的窗跟 `visualViewport` 重钳。宿主布局变了（抽屉开合）可以调 `clampAllFloatingWindows()`。

## 下拉标准件 `select-field`（0.3.0 起）

> added 2026-11-12 by Claude Opus 5.5（MoonSinger小弟）· MoonSinger 施工单 7-T。来历：WeebPaint v0.14.86 `src/ui/select-field.ts`（Claude Fable 5.1，2026-09-02）→ 这里（搬，不改语义、不改接口名字）。

原生 `<select>` 的打开态归浏览器：iPad 弹系统的层（系统字体、夜间白底白字、装不了 SVG 图标）。这一件 = 一颗按钮 + popup-menu 的 compact 弹层。

```ts
import { mountSelectField, createSelectField } from "@internal/workbench-elements";
const f = mountSelectField(button, {                        // 页面里已有的 <button>；现建 = createSelectField({ ...同样的, id?, className? })
  items: () => [{ value: "treble", label: "高音谱号", short: "高", icon: "clef-treble", group: "常用" }, …],
  value: () => state.clef,                                  // 受控：当前值归宿主
  onChange: (v) => setClef(v),
  band: "modal",                                            // 面板 / 弹窗里传 modal（压过面板）；默认 menu
  face: "label",                                            // 钮面：label 全名（默认）/ short 定宽缩写 / icon 只图标（没图标的项退回缩写）
  ariaLabel: "谱号",
});
f.refresh();   // 值在外面改了
f.dispose();
```

- 弹层：`group` 换了插一行组标题（不可点）；当前项打勾；`disabled` 的灰着点不动；上下键 / 回车 / Esc 归 popup-menu。
- 钮面：当前项的图标（有才画）+ 文字 + 右下角小三角；当前值写在 `el.dataset.value`。定宽档的宽 = 这一个下拉自己量的「最宽的缩写 + 自己的内边距」，量不到就用 CSS 的 `--select-fixed-w`（默认 72px）。
- 样式在 `workbench-elements.css` 的 `.select-field*`，只管排版；按钮的皮（底色 / 边框 / 圆角 / 字号）用宿主自己的类。
- 纯函数 `selectMenuItems(items, cur)` = 项 → 弹层的项（测试用、宿主也可以拿去自己开弹层）。

### 分类树（0.9.2 起）

> added 2026-12-14 by Claude Opus 5.5 · 三维模拟屏幕工单第三节（user 12-14：「找一下我们应该有带分类和展开收起的下拉的，做一个深模块」）。

- **还是同一个下拉**：`SelectItem` 多三样可以不写的——`children`（有孩子 = 这一项是一个分类）、`hint`（行尾的说明）、`disabled` 可以写成一句为什么（灰着，那句话写在行尾）。有一项带 `children` = 点开的弹层是一棵树；一项都不带 = 和以前一模一样。
- **弹层**：分类一行（▸ / ▾，点了展开、收起，弹层不关），孩子缩进一层，两三层都行。选一项 = `onChange(value)`、关掉。没有能选的孩子的分类不画。键盘：上下走行，→ 展开、← 收起（叶子上 ← 跳到它的分类）。
- **展开着哪些归这个下拉自己**：每次打开把现在选着的那一项所在的分类都展开，别的照上次；不回调、不进文件。分类自己的 `value` 只当它的身份，钮面不会显示分类的名字。
- **不认识宿主的东西**：树是什么、灰着为什么全由宿主给。没有搜索框、多选、拖拽排序。
- 纯函数（测试、宿主要自己画的时候用）：`selectTreeRows(树, 现在的值, 展开着的)`、`selectTreePath(树, 值)`、`findSelectLeaf(树, 值)`。
- 样式 `.wbe-tree-select*`：行高、字号跟着宿主的 `.menu-item`，库只加缩进、三角、勾、行尾的说明。
- **第一级做成页签（0.9.3 起，`topTabs: true`）**：树的第一级画成弹层顶上一排页签（`tab-strip` 那一件），下面只画这一页的分类树。第一级里的叶子也是一页（页里只有它那一行）：点页签只换页、不选东西，选东西永远是点行。打开时停在现在选着的那一项所在的那一页；不在树里 = 上次那一页（没有了 = 第一页）。页签的字 = 第一级那一项的 `short`（没有 = `label`），全名在悬停提示里。不写 = 和 0.9.2 一样。纯函数 `selectTabPages(树, 现在的值, 上次那一页)`。added 2026-12-14 by Claude Opus 5.5（三维屏幕和画风工单第 23 件）

### 选了不关、单独铺着的分类列表 `select-tree`（0.9.9 起）

> added 2026-12-16 by Claude Opus 5.5 · 三维 UI 预制件工单第 6 刀（user 12-16：「点一个，画面就跟着变 要」「但是不是每次都是这样。可以专门配置」）。

- **`stayOpen: true`（下拉的一格，可以不写）**：点一项 = 交值、勾换过去、弹层留着；点外面、Esc、再点一次钮才收。↑ ↓ 走到哪一项就交哪一项，`onChange(值, changing)` 按着不放 = true、松开再交一次 false。钮被滚动带走 = 弹层跟着走。平的一列也这样画（分组小标题照画，图标不画）。不写 = 和以前一样。
- **外面换了值 = `refresh()`**：钮面和开着的弹层里的勾一起换；展开着哪些、停在哪一页、滚到哪、焦点都不动。宿主不认人选的那一项，也叫一次 `refresh()`。
- **`mountSelectTree({ value, emit, items, topTabs })`** = 弹层里那一块单独挂，照 `value-control` 的写法（`el` / `update` / `dispose`，多 `step`、`focus`）。宿主给 `el` 定高或最高，页签不动、下面自己滚。规矩全文在 `src/select-tree.ts` 文件头。
- `onOpenChange(弹层 | null)`：弹层开了、收了告诉宿主（宿主自己管「点外面关菜单」「键盘归谁」时登记用）。
- 弹层（`openAdoptedPopup`）为它多两格可以不写的：`onArrow`（上下键交给内容自己走）、`anchorScroll: "follow"`。

## 页签条 `tab-strip`、面板外壳 `panel-shell`、一项一行 `setting-row`（0.4.0 起）

> 0.4.1（2026-11-13 Claude Opus 5.5，MoonSinger小弟；写歌软件统筹「回库里修」）：一项一行在窄宽度下，名字和控件一行放不下 = 控件换到名字下面一行、靠右；名字不再被挤到比自己的字还窄（0.4.0 控件最多占 62%，长的下拉框从右往左盖住名字）。

> 2026-11-12 Claude Opus 5.5（MoonSinger小弟）。MoonSinger 施工单 13-0 / 13-3（user 批的那一次小号）；写歌软件的设置、页面设置、「这首歌」三处共用。
> WeebPaint、CatsUp 改用这几件不在这一刀里，等它们自己的会话碰到再换。

- **页签条放不下收进「»」（0.9.5 起，`more: { title, band? }`）**：给了 = 页签照字的宽度排（不平分、不截字），放不下从末尾往前藏、现在那一页永远露着，末尾一颗「»」点开列出藏起来的几页；不横着滚；条变宽变窄自己重排，刚露出来时宿主叫 `layout()`。纯函数 `tabsThatFit`。下拉第一级的页签（`topTabs`）一律开着它。来历 = 三维浮窗标题栏的「»」，搬进来两处共用。页签的皮（真的 tab 那种样子）归宿主。added 2026-12-14 by Claude Opus 5.5
- **页签条** `createTabStrip({ tabs, current, onPick })`：一排平分的格子，图标在上、小字在下，没有边框，选中的一块底色；永远一排（字放不下省略号，全名在 `title` / 读屏名里）；一格点击高度 ≥ 44 px；左右键 / Home / End 挪。只认「哪几页、图标和字、现在哪页、点了告诉宿主」——换页、记住停在哪页归宿主。`set` / `update` 不回调。
- **面板外壳** `openPanelShell({ title, tabs?, content, buttons, closeId?, onButton?, onClose, width?, mount? })`：遮罩 + 卡片（标题 / 页签条 / 能滚的一层 / 底下一排钮）。点遮罩 = 按下和松手都在遮罩上才关；输入法组字时的 Esc 不关；焦点不出壳（Tab 绕圈）；人点页签换页 = 先回顶再告诉宿主。开着的时候不能换标题和钮（换语言 = 宿主关了重开）。库里不带默认文字。滚动层 `scroller` 归壳，`setContent` 只换宿主那一块。关的两条路：人关（`closeId` 钮 / 点遮罩 / Esc）= 先拆掉再回 `onClose` 一次；宿主 `close()` = 拆掉不回调；都能重复调；关了焦点回到打开前那个元素。层级 = 宿主的 `--z-modal`；壳里的下拉宿主传 `band: "modal"`。
- **一项一行** `settingRowHtml({ label | labelHtml, controlHtml?, notes?, belowHtml?, attrs? })` + `wireSettingRows(root)`：名字后面几个小标记（`RowNote`，如「?」这是什么、「©」版权和使用规则；是字不是图标），点一个 = 这一行下面展开那一段，同一行一次只开一段。两个标记并排时各自的点击区不互相盖。`attrs` 是名字 → 值的表（值库转义，名字只许字母数字和 -）。

**库收到的字符串（全库一条规矩，0.4.0 起）：成员名不以 `Html` 结尾 = 纯文字，库转义；以 `Html` 结尾（还有 `RowNote.html`）= HTML，宿主负责转义。**

**面板外壳和库里已有几件怎么配合**（壳自己做什么、留给宿主什么）：

| 那一件 | 壳开 / 关的时候 | 谁做 |
|---|---|---|
| 下拉 / 弹出菜单（select-field / popup-menu） | 壳里开着的下拉先收 Esc（它在 document 捕获阶段 preventDefault）→ 壳看到 `defaultPrevented` 不关；再按一下才关壳。点遮罩同理：下拉收了那一击（记在 `outside-tap.ts`）→ 壳不关 | 壳（库里两件自己对好；测试 `elements-0.4.test.mjs`、`popup-menu.test.mjs`） |
| 下拉的层级 | 壳在 `--z-modal`，里面的下拉要 `band: "modal"` 才盖得住壳 | 宿主（建下拉时传） |
| 开壳之前已经开着的菜单 | 壳不关别人的弹层 | 宿主 |
| 提示条（notice） | 壳不碰；要不要重排归宿主 | 宿主 |
| 浮窗（float-window） | 壳不藏；要临时藏归宿主（宿主自己拨每扇窗的开关；0.7.1 起库里没有临时藏窗的口） | 宿主 |
| 键盘 | 壳只在自己的根上听（不挂 document / window） | 壳 |

## 树形列表 `tree-list`、树的拖拽 `tree-drag`（0.5.0 起）

`mountTreeList(host, 回调, { text, scroller?, rowHeight? })` → `{ set(输入), anchor(行), close() }`。

- 输入 = 展开之后的每一行（照显示的先后，带深度）；展开着哪些归宿主。回调原样带着行的 id：`tap`、`expand`、`count`（「×N」）、`cell`（行尾的格子）、`rename`、`drop`、`context`（右键、手指长按没挪）。
- 只画看得见的行：行高固定（`rowHeight`，缺 = 32），第 i 行摆在 i × 行高，列表的高度 = 行数 × 行高，滚动只换看得见的那一段。宿主照旧交全部的行。
- `anchor(行)`：一个跟着那一行走的元素（不画东西），给宿主弹出的窗当钉子；行元素每次重画都换，钉子一直是同一个。
- 字全由宿主给（`TreeListText`，纯文字）。样子的记号：`selected` / `here` / `hidden` / `band` / `fresh`（闪一下、滚到看得见）。
- token：`--ink --line --bg --accent --accent-soft --ink-soft`，`--wbe-tree-hover`（没给 = 淡灰）。
- `attachTreeDrag` 可以单独用：行元素带 `data-index`，第 i 行摆在 i × `rowHeight`；落点的判法是纯函数 `dropAt`、`rowAtY`。
- **行尾的状态、「…」、划过去批量改（0.9.0 起）**：行带 `status`（`{ icon, dim?, badges: [{ icon, corner }], label }`）= 最右边一格，底图 + 角标用代码合成（底图在角标的位置挖洞，不为每种组合各画一张）；点了、按住划过几行 = 回调 `status(划过的几行, { alt })`，第一个是按下的那一行，一次划完只交一次。行带 `menu: true` = 这一行画一颗「…」（0.9.1 起每一行都画；0.9.0 只在选中、现在在这一层的行上），点了 = `menu(行, 那颗钮)`，菜单归宿主；给了 `menu` 回调就不再画改名的笔，改名由宿主叫 `startRename(行)`。三样状态是什么意思、页头「点状态改哪一样」都归宿主（三维的页头三选一在它自己的适配器里）。
- **短字（0.10.0 起）**：行带 `tag`（`{ text, label }`）= 名字后面几个字（图层的混合模式、不透明度），`label` = 悬停提示。只是显示，不是钮：点它和点这一行一样。
- **落在一行上（0.10.1 起）**：`drop` 第四个参数 `onto` = true 是落在父亲那一行上，false 是插在行间的缝里；以前两种都交 `before: null`，分不开。宿主不理它 = 和以前一样。
- **抽屉（0.8.0 起）**：一行带 `drawer`（一个记号字符串）= 这一行下面挂一个抽屉。库建一个空元素交给回调 `drawer(行, el)`，里面放什么归宿主（库不认识）；高度由里面的东西撑开，库量（ResizeObserver），变了就重新摆。记号和上次一样 = 不重填（正在里面打字不被打断），不一样 = 清空、再叫一次 `drawer`。行的位置照前面的行和抽屉累计，看得见的那一段二分找；拖拽照同一张表（`attachTreeDrag` 的 `rowTop` / `rowSpan` / `rowAt`，纯函数 `rowAtTops`）。没有抽屉时和 0.7 一模一样。样子：`.wbe-tree-drawer`，token `--wbe-tree-drawer-bg`；带抽屉的行多一个类 `has-drawer`。

## 取色面板那一批：色轮 `color-wheel`、色名 `color-names`、`color-model`、`drag-value`、`input-sense`（0.7.0 起）

> added 2026-12-12 by Claude Fable 5.2 · CatsUp 绘制工单第 24 刀（user 12-12「取色面板进界面零件库」；家族规矩：灯的取色面板也用这一份）。来历：WeebPaint v0.14.94 的 `src/ui/color-wheel.ts`（Vue 外壳）、`src/ui/color-model.ts`、`src/ui/drag-value.ts`、`src/ui/input-sense.ts`、`src/color-name.ts` → 这里。语义不改；色轮的外壳从 Vue 改写成普通 DOM；画画软件自己的东西（字、色表怎么装载、界面语言、吸管点了做什么）改成宿主递。WeebPaint 这一次不动，等它自己碰到再换成用库的。

```ts
import { mountColorWheel, createColorNames } from "@internal/workbench-elements";
const names = createColorNames(colorsJson);            // 色表的数据 = 家族色彩库 `20260730 Colors` 的 colors.json，宿主自己 pull、自己装载；没有 = 不传 names
const wheel = mountColorWheel({                        // 照 value-control 的写法（下面一节；0.9.8 起）
  value: current(),                                    // 挂上那一刻的颜色（"#rrggbb"）
  emit: (hex, changing) => setCurrent(hex, changing),  // 人改了颜色（拖、键盘、输入框、选了色词）；changing = 手还没松
  onPickRequest: () => enterPickOnce(),                // 可以不给：不给 = 不画吸管钮
  text: { svPad: "饱和度 / 明度面板", hue: "色相", hex: "HEX", pick: "吸色" },
  names,
});
bodyEl.append(wheel.el);
wheel.update(hex);                                     // 外面的颜色变了（吸色、撤销、换了指着的东西）→ 推进来
```

- 色轮对外只有一个颜色值；浮窗的壳（`float-window`）、「这一份颜色指着谁」都归宿主。el = 三个子节点竖着排（方块、色相条、一行），间距 = `--wbe-cw-gap`（缺 8px）。
- 往返不变式：刚吐出去的颜色被宿主灌回来（`update(刚 emit 的值)`）不重算色相——拖到黑、白、灰时色相条不跳回 0。
- 输入框：只有回车才定，失焦、Esc 弹回；带 `#` 恒 hex（三位、六位），裸串先色名再试 hex；色温写 `5600k`；`词库:` 前缀 = 浏览整个色板。没给 `names` = 只认 hex。
- `createColorNames(data)`：`parse` / `parseInput` / `search` / `nameIn(词库, r, g, b)` / `namingCategories()` / `defaultCulture(界面语言)`；`kelvinToHex(K)` 单独导出。纯函数，不 fetch。
- `attachDragValue`（拖动取值核：pointer capture、buttons 兜底、Shift 细调；状态机 `dragBegin` / `dragMove` 是纯函数）、`attachInputSense`（文本框的输入联想：候选长什么样由数据源定）可以单独用。
- 样式：`.wbe-color-wheel`、`.wbe-cw-*`、`.wbe-color-chip`、`.wbe-input-sense*`。token：`--ink --line --bg-soft --z-popover`。吸管钮的图标 = 宿主 sprite 里的 `eyedropper`（`pickIcon` 可以换）。
- 颜色的写法 = `"#rrggbb"`（sRGB，每个通道 8 位）。没做：alpha、别的色彩空间、色板收藏。

## 曲线编辑器 `curve-editor`、色带编辑器 `ramp-editor`，连同数学 `anim-curve`、`color-ramp`（0.9.6 起）

> added 2026-12-15 by Claude Opus 5.5 · 三维绘制工单第 76 刀。来历：WeebPaint v0.15.0 `src/ui/{curve-editor,ramp-editor}.ts`、`src/common/{anim-curve,color-ramp}.ts` → 这里（手感、画法、数学不改）。

```ts
import { mountCurveEditor, identityCurve, mountRampEditor, grayRamp } from "@internal/workbench-elements";
const ed = mountCurveEditor({ value: curve, emit, text, lockEndpointsT: true, selected, onSelect });   // 照 value-control 的写法（下面一节；0.9.8 起）
const re = mountRampEditor({ value: ramp, emit, text, selected, onSelect });
host.append(ed.el); ed.update(另一条曲线); ed.dispose();
```

- 曲线 = Unity 的 AnimationCurve：点 + 切线把手 + 每个点的切线模式，t、v 都在 0–1。色带 = 色标 + 插值（线性 / 阶跃 / 缓和）+ 色彩空间（sRGB / OKLab）。
- 外面来的值（`update`）：点着的照原来的号留着，没有那个号了 = 不点着；手还按着时先不照它画（换了数据，手上拖着的那个点就没了）——这一次拖动什么都没改，松手时照它画；改了，松手交「定了」，听宿主的。
- 点着谁不在值里：`selected()` / `select(i)` / `onSelect`（色带多一个 `selectedStop()` = 点着的色标现在的样子）；加点、删点、拖过邻居时先说 `onSelect`、再交值。
- 拖着时根元素带 `is-dragging`，给宿主配光标。
- 色标的颜色不在编辑器里改：宿主从 `onSelect` 知道点着谁，自己接取色面板。通道也归宿主（一个通道一条曲线）。
- 字全由宿主给（`text`）；图标要 sprite 里有 `new`、`trash-can`；颜色用 `--bg --bg-soft --ink --ink-soft --line --accent`，曲线的颜色 = `accent`，参考线和点的外圈 = `--wbe-ce-strong`（不给 = `--ink-soft`）。
- WeebPaint 这一次不动，等它自己碰到再换成用库的；它的画画内核照旧留着自己那一份数学（烤表用），三维有测试把两份对着比。

## 改一个值的零件的统一写法 `value-control`（0.9.8 起）

> added 2026-12-16 by Claude Opus 5.5 · 三维 UI 预制件工单第 5 刀（user 12-15：共同形状进界面零件库「可以」）。色轮、曲线编辑器、色带编辑器照它写；以后往库里加一个「改一个值」的零件也照它写。规矩的全文在 `src/value-control.ts` 文件头。

```ts
interface ValueControlOpts<Value> { readonly value: Value; emit(value: Value, changing: boolean): void }   // 各个零件的参数在这上面加自己的
interface ValueControl<Value> { readonly el: HTMLElement; update(value: Value): void; dispose(): void }
```

- 挂上只调一次、不交值，`el` 由宿主放进页面。值不共用：零件自己留一份，交出去的、收进来的都不会再被它改。
- `emit(值, true)` = 手还没松（按住拖的每一下）；`emit(值, false)` = 定了。交过 true 的，松手（含被系统打断）一定再交一次 false；点钮、敲键、选一项只交一次 false。「一帧最多交一次」「一次拖动并成一步撤销」归宿主。
- `update(值)` 不重建、不往外交值；和现在画着的一样 = 什么都不动。拖到一半宿主取消了 = 松手的那次 false 之后再 `update` 一次。
- 点着哪个点这类界面自己的状态不在值里，零件留着。
- **键盘（0.9.10 起）**：挂上之后的 `keyboard = { keys, key(e) }` = 这个零件要哪些键、收到一下做什么（`e = { kind: "down" | "up", key, shift }`）。宿主挂的时候写 `keyboard: "host"` = 键由宿主送：零件不在元素上听键盘、不要浏览器的焦点。宿主答应两件：按着 Ctrl / ⌘ / Alt 的不送；送过 down 的一定再送一次 up（键被收走、窗口失焦也补）。不写 = 和以前一样，零件自己听。色轮、曲线、色带、`select-tree` 都有；`select-tree` 这时走到的那一行带类 `.wbe-tree-select-at`，样子归宿主，不要回车和空格。打字的框不在里面。
- **从 0.9.7 升上来要改的**：`mountColorWheel(el, { getColor, onPick })` → `mountColorWheel({ value, emit })`，自己 `append(el)`；`setColor` → `update`、`unmount` → `dispose`。`makeCurveEditor({ curve, onInput, onCommit })` → `mountCurveEditor({ value, emit })`，`setCurve` → `update`，色带同样；宿主的数据不再被原地改，`redraw` 没有了。
