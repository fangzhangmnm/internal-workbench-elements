# 20260909 internal-workbench-elements — 本库规则（@internal/workbench-elements）

家族总规则见 `../CLAUDE.md`。created 2026-09-09 by Claude Fable 5.1（CatsUp 总账 A5：user 2026-09-06「也是近期要做的」「第二个用户第三个用户才长抽象，所以你来更适合」；A5 原文预名 `20260906 …`，按家规「创建日期 = 首次提交日」落 20260909）。

- **0.2.0 起第五件 = `float-window` 浮窗的壳**（WeebPaint → CatsUp 的 floating-window + panel-gizmo 搬进来，两家差别做成参数，加可选的四样壳零件；说明在 README 那一节、门牌每个成员都有注释；CatsUp 施工单十七 / 家族周账 F-253，user 11-11 批升版本）。added by Claude Opus 5.5 2026-11-11
- **0.5.1（补丁）浮窗多两个口**：`configureFloatingWindows({ topFloor })` = 顶地板整个由宿主给（CatsUp 给 0：user 2026-12-10「建议是全视口都可以拖」）；`joinFloatingWindowStack(el, id)` = 别的库的窗只加入前后次序（CatsUp 的参考窗：以前 z-index 固定，点它不到最前）。不配这两样 = 和 0.5.0 一模一样。added by Claude Fable 5.2 2026-12-10
- **0.3.0 起第六件 = `select-field` 下拉标准件**（原生 `<select>` 的替身：一颗按钮 + popup-menu compact 弹层；项能带图标 / 分组 / 当前项打勾；钮面三档 全名 / 缩写 / 只图标）。WeebPaint `src/ui/select-field.ts` 搬进来，语义不改；画画软件自己的两样留在那边（Vue 的包装 `SelectFieldVue`、取自它 icon.ts 的小三角——这里内联同一枚形状）。MoonSinger 施工单 7-T，user 2026-11-12「当然要抽库…可以跳一个小版本」。WeebPaint 本身这次不动，等它自己碰到再换成用库的。added by Claude Opus 5.5 2026-11-12
- **0.4.0 起第七、八、九件 = 页签条 `tab-strip`、面板外壳 `panel-shell`、一项一行 `setting-row`**（MoonSinger 施工单 13-0 / 13-3，user 2026-11-12 批的那一次小号；写歌软件统筹审的接口九处已照改：`wbe-` 前缀、库里不带默认文字、Esc 只在壳根上听且下拉开着时只收下拉、滚动层归壳、关的两条路写死、`--z-modal`、配合表在 README、转义写在成员说明里、不加没人要的东西）。「名字后面一个小问号、点了下面展开」以后只有 `setting-row` 这一份。**库收到的字符串：成员名不以 `Html` 结尾 = 纯文字、库转义；以 `Html` 结尾 = HTML、宿主负责**（全库一条，以后加成员照这个起名）。added by Claude Opus 5.5 2026-11-12
- **0.5.0 起第十件 = 树形列表 `tree-list`（连同树的拖拽 `tree-drag`）**（CatsUp 层级窗口搬来；user 2026-11-11「tree view 应该是个 UI element」「往界面零件库里加树形列表，会让那个库的版本号升中间那一位 approved」，12-07「搬」）。只画看得见的行：行高固定（`rowHeight`，缺 = 32），第 i 行摆在 i × 行高，滚动只换看得见的那一段；宿主交全部展开着的行（展开着哪些归宿主）。拖拽按行高算第几行，行元素带 `data-index`。回调多一个 `context`（右键、手指长按没挪）；`anchor(行)` = 跟着那一行走的钉子，给宿主弹出的窗用。字全由宿主给（`TreeListText`）。没做：键盘上下走。added by Claude Fable 5.2 2026-12-07
- **本库 = 家族 UI 原子**：`popup-menu` / `anchored-popup` / `notice` / `icon` 四件，**WeebPaint `src/ui` 的 WET 拷贝、不改语义**，签名以 WeebPaint `api/src/ui/*.d.ts` + `api/src/anchored-popup.d.ts` 为准。**不叫 `ui`**（scope bleeding 教训）。
- **宿主知识全走注入**：顶栏下缘 / 浮窗顶地板 = `configureFloors({ toolbarBottom, floatingTop })`（不配 = 0 / safeAreaTop）；sprite 归宿主，包只拼 `<use href="#id">`；CSS 在 `src/workbench-elements.css`（门牌 `./workbench-elements.css`），token（`--ink --line --z-*` 等）由宿主 `:root` 提供。
- **消费方**：CatsUp 删 `src/app/ui/` 三件替身换 import；WeebPaint 由其 session 收货（跑 `tools/probes/{context-toolbar,verb-toolbar,pick-once}.mjs` 回归）；`@internal/gallery` 的 UI 层依赖本包。
- **只出货不送货 / 版本纪律 / API ritual**：同 `../20260813 internal-store/CLAUDE.md`（tgz + pull-package.sh；开发期 0.0.0；exports 过目才写版本）。
- 测试 `npm test`（node runner + 最小 DOM 假件，覆盖「anchored-popup 钳视口 + 顶栏下缘 getter」）；`journal/` 人类区，AI 永不写。
