export declare interface AdoptedPopupOpts extends PopupAnchorOpts {
    /** 节点原本嵌在某容器里（backdrop-filter / overflow 会困住它）→ 收养时搬到 body（一次性）。 */
    mountToBody?: boolean;
    /** 不重定位（节点由 CSS 钉死）——只要外点关/Escape/栈。 */
    position?: "anchor" | "css";
    /** 0.9.9：上下键交给内容自己走（1 = 往下）。不给 = 照旧，在弹层里的按钮之间挪焦点。 */
    onArrow?: (dir: 1 | -1) => void;
    /** 0.9.9：弹层外面的滚动把锚带走了怎么办："close"（缺省，照旧）= 收；"follow" = 跟着锚重新摆。 */
    anchorScroll?: "close" | "follow";
}

export declare interface AnimCurve {
    keys: Keyframe_2[];
    preWrap: WrapMode;
    postWrap: WrapMode;
}

export declare function attachDragValue(el: HTMLElement, opts: DragValueOpts): DragValueHandle;

export declare function attachInputSense<T>(input: HTMLInputElement, opts: {
    search: (query: string) => InputSenseItem<T>[];
    onPick: (item: InputSenseItem<T>) => void;
    /** 可选截断；缺省不设上限（菜单限高滚动，2026-07-30 user 拍板）。 */
    limit?: number;
}): InputSenseHandle;

/** 把拖拽挂到列表上（事件委托：列表内容重画不掉）。返回拆掉的函数。列表要 position: relative（插入线按它定位）。 */
export declare function attachTreeDrag(list: HTMLElement, opts: TreeDragOpts): () => void;

/** 256 项 8-bit LUT：t = x/255 → round(v·255) clamp 0..255。curves-kernel 消费。 */
export declare function bakeCurveLut8(c: AnimCurve): Uint8Array;

/** 256×RGBA LUT：t = i/255。 */
export declare function bakeRampLut(r: ColorRamp): Uint8ClampedArray;

/** 所有开着的窗重钳一遍、再叫各自的 onViewport（和视口事件同一条路）。宿主布局变了（抽屉开合这类）时调。 */
export declare function clampAllFloatingWindows(): void;

export declare function cloneCurve(c: AnimCurve): AnimCurve;

export declare function cloneRamp(r: ColorRamp): ColorRamp;

export declare const closeAllPopupMenus: typeof closePopupMenu;

export declare function closeNotice(id: string): void;

/** 全关（下笔 / 切页等外部时机用）。 */
export declare function closePopupMenu(): void;

/** 关某个节点的 popup（不在栈里 → 只确保它 hidden；老调用方「menu.classList.add("hidden")」的替身）。 */
export declare function closePopupMenuOf(el: HTMLElement | null): void;

export declare interface ColorCategory {
    id: string;
    label: string;
    aliases: string[];
    naming: boolean;
    default_for: string[];
    parent?: string | null;
    multi_anchor?: boolean;
    suppress?: boolean;
    kind?: string;
}

/** 候选：色词（name + hex），或者词库本身（category：选中 = 回填「词库:」接着浏览整板）。 */
export declare interface ColorNameHit {
    name: string;
    hex: string;
    category?: string;
}

/** 一份色表上的全部问法。 */
export declare interface ColorNames {
    /** 界面语言 → 默认用哪个词库起名（数据里的 default_for；没中 → xkcd）。 */
    defaultCulture(lang: string): string;
    /** 能用来起名的词库（下拉的数据源；label = 词库自己语言的显示名）。 */
    namingCategories(): {
        id: string;
        label: string;
    }[];
    categoryLabel(id: string): string;
    /** 指定词库下这个颜色叫什么。数据是空的 → 返回 hex。 */
    nameIn(culture: string, r: number, g: number, b: number): string;
    /** 颜色名（任意词库 / 色温 / `词库:名`）→ hex；认不出 → null。 */
    parse(text: string): string | null;
    /** 界面上的颜色输入框统一的解析：带 `#` 恒 hex；裸串先色名、再试 hex。 */
    parseInput(text: string): string | null;
    /** 输入联想的候选。 */
    search(query: string, limit?: number): ColorNameHit[];
}

export declare interface ColorRamp {
    stops: RampStop[];
    interp: RampInterp;
    space: RampSpace;
}

/** 色名的数据源（createColorNames 交回的那一份就合这个形状）。 */
export declare interface ColorWheelNames {
    parseInput(text: string): string | null;
    search(query: string): ColorNameHit[];
}

/** 值 = "#rrggbb"。拖方块、色相条 = changing，松手定了；键盘、输入框、色词每一下都是定了。 */
export declare interface ColorWheelOpts extends ValueControlOpts<string> {
    /** 点了吸管钮（宿主进一次性取样）。不给 = 不画吸管钮。 */
    onPickRequest?: () => void;
    text: ColorWheelText;
    names?: ColorWheelNames;
    /** 吸管钮的图标：sprite 的 symbol id（缺 = "eyedropper"）。 */
    pickIcon?: string;
}

/** 色轮上给人看的字（纯文字，库里不带默认的）。pick 只在给了 onPickRequest 时用。 */
export declare interface ColorWheelText {
    svPad: string;
    hue: string;
    hex: string;
    pick?: string;
}

/** [词库, 名字, hex, 别名?, flags?]。 */
export declare type ColorWordRow = [string, string, string, string?, number?];

/** 色表的数据（家族色彩库 colors.json 解析出来的样子）。 */
export declare interface ColorWords {
    categories: ColorCategory[];
    words: ColorWordRow[];
}

/** 顶地板（纯函数）：max(安全区 + 24（iOS 顶边不上报的触摸死区）, HUD 顶排下缘 + 4)。hudBottom = null = 顶排看不见。 */
export declare function computeTopFloor(safeTop: number, hudBottom: number | null): number;

/** 配宿主的布局知识（只改给了的项；可以再调，后调的盖先调的）。不调 = FloatingWindowsConfig 里写的缺省。 */
export declare function configureFloatingWindows(c: FloatingWindowsConfig): void;

export declare function configureFloors(f: Partial<HostFloors>): void;

/** 宿主送给零件的一下键。key = KeyboardEvent.key 的写法。按着 Ctrl / ⌘ / Alt 的不送。 */
export declare interface ControlKeyEvent {
    readonly kind: "down" | "up";
    readonly key: string;
    readonly shift: boolean;
}

/** 一个零件要的键。送过 down 的一定再送一次 up（键被宿主收走了、窗口失焦也补）；按着不放 = down 连着来。 */
export declare interface ControlKeys {
    readonly keys: readonly string[];
    key(e: ControlKeyEvent): void;
}

/** 照一份色表建全部问法。data 不给 / 是空的 = 没有色表（色温、hex 照常认）。 */
export declare function createColorNames(data?: ColorWords | null): ColorNames;

/** 现建一个下拉按钮。 */
export declare function createSelectField(opts: SelectFieldOpts & {
    id?: string;
    className?: string;
}): SelectField;

export declare function createTabStrip<Id extends string>(opts: TabStripOpts<Id>): TabStrip<Id>;

/** 最上层的 popup（没有 = null）。 */
export declare function currentPopupMenu(): PopupMenuHandle | null;

export declare interface CurveEditorHandle extends ValueControl<AnimCurve> {
    setPlotSize(px: number): void;
    plotSize(): number;
    selected(): number;
    select(i: number): void;
}

export declare interface CurveEditorOpts extends ValueControlOpts<AnimCurve> {
    text: CurveEditorText;
    ariaLabel?: string;
    selected?: number;
    onSelect?(i: number): void;
    selectClass?: string;
    selectBand?: PopupBand;
    plotSize?: number;
    lockEndpointsT?: boolean;
    showIdentity?: boolean;
    accent?: string;
    fmt?: (t: number, v: number) => string;
    keyStep?: number;
}

/** 界面上的字（库里不带默认的字）。add / remove / broken / weighted / reset 也是读屏名。 */
export declare interface CurveEditorText {
    readonly tangent: string;
    readonly modes: Readonly<Record<TangentMode, string>>;
    readonly broken: string;
    readonly weighted: string;
    readonly reset: string;
    readonly addKey: string;
    readonly removeKey: string;
}

/** 结构相等（切线 / 模式 / broken 全比；浮点按 1e-12 容差）。 */
export declare function curveEquals(a: AnimCurve, b: AnimCurve): boolean;

export declare const DEFAULT_PLOT_SIZE = 200;

export declare function dragBegin(ev: DragMoveEv, rect: DragRect, cur: {
    x: number;
    y: number;
}): DragState;

export declare function dragMove(st: DragState, ev: DragMoveEv, rect: DragRect, fineGain: number): DragState;

export declare interface DragMoveEv {
    clientX: number;
    clientY: number;
    shiftKey: boolean;
}

export declare interface DragRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

export declare interface DragState {
    mode: "abs" | "rel";
    x: number;
    y: number;
    lastPx: number;
    lastPy: number;
}

export declare interface DragValueHandle {
    dispose(): void;
    dragging(): boolean;
}

export declare interface DragValueOpts {
    /** 当前归一化值（相对模式起步锚；1D 宿主只用 x）。 */
    getValue(): {
        x: number;
        y: number;
    };
    /** 每次取值变化回调（fine = 当拍处于 shift 细调）。 */
    onDrag(x: number, y: number, fine: boolean): void;
    /** 拖动结束（up/cancel/buttons 兜底），coalescing-history 类消费者在这里落 undo。 */
    onCommit?(): void;
    /** shift 细调增益，默认 0.15。 */
    fineGain?: number;
}

/** 落点（纯函数）：at.row = 指针在哪一行（越界按最近的那行）、fy = 在那一行里的竖向位置 0..1、depth = 想要的深度（宿主按横向挪了几格缩进算）。 */
export declare function dropAt(rows: readonly TreeRow[], dragged: number, at: {
    row: number;
    fy: number;
    depth: number;
}, opts?: {
    minDepth?: number;
    edge?: number;
}): TreeDrop | null;

export declare function evaluateCurve(c: AnimCurve, t: number): number;

export declare function evaluateRamp(r: ColorRamp, t: number): Rgba8;

/** 树里第一个 value = v 的叶子（钮面用）。 */
export declare function findSelectLeaf(items: readonly SelectItem[], v: string): SelectItem | undefined;

/** 现在的顶地板（px）：浮窗拖把的上沿不高过它。宿主配了 topFloor = 照它；没配 = computeTopFloor(安全区, hudBottom())。每次现量（旋转 / 顶排显隐 / 安全区变了都准）。 */
export declare function floatingTopFloor(): number;

/** 只排前后的成员的手柄。 */
export declare interface FloatingWindowGuest {
    /** 置顶（这扇窗打开的时候叫）。 */
    raise(): void;
    /** 出 z 栈、摘掉监听、清掉库写的 z-index。 */
    dispose(): void;
}

/** 注册之后拿到的手柄。 */
export declare interface FloatingWindowHandle {
    /** 这扇窗的元素。 */
    readonly el: HTMLElement;
    /** spec.id。 */
    readonly id: string;
    /** 开：显示、置顶、钳进视口，叫 onOpenChange(true)。 */
    open(): void;
    /** 关：藏起来，叫 onOpenChange(false)。 */
    close(): void;
    /** 开着就关、关着就开（force 给了 = 照它）；返回现在开没开。 */
    toggle(force?: boolean): boolean;
    /** 现在开着没有。 */
    isOpen(): boolean;
    /** 置顶。 */
    raise(): void;
    /** 钳进视口（拖把不进顶地板、不出屏、不被屏底盖住；能改大小的太大先缩）。藏着时不做。 */
    clamp(): void;
    /** 放到这个位置（钳过；给了宽高且能改大小 = 也设宽高）；null = 回 CSS 默认位（清掉行内的位置和宽高）。 */
    restore(pos: (PanelPos & {
        width?: number;
        height?: number;
    }) | null): void;
    /** 壳：现在收没收着（没开 collapsible = 永远 false）。 */
    collapsed(): boolean;
    /** 壳：收起 / 恢复（没开 collapsible = 不做；变了才叫 onCollapse）。 */
    setCollapsed(on: boolean): void;
    /** 拆：摘掉库挂的所有监听和计时器、出 z 栈。元素本身留给宿主。 */
    dispose(): void;
}

/** 宿主的布局知识（app 级，开机配一次；不调 configureFloatingWindows = 下面每一项的缺省）。 */
export declare interface FloatingWindowsConfig {
    /** HUD 顶排的下缘（px，视口坐标），浮窗的拖把不进到它上面；返回 null = 顶排现在看不见。每次钳制现量。不给 = 用 host-floors 的 floors.floatingTop()（没配过 floors = 安全区）。 */
    hudBottom?: () => number | null;
    /** 顶地板整个由宿主给（px，视口坐标；0 = 整个视口都能拖到）。给了它 = 不用上面那条算法（安全区、24、hudBottom 都不看）。每次钳制现量。不给 / 给 null = 照 computeTopFloor。0.5.1 加（CatsUp：user 2026-12-10「建议是全视口都可以拖」）。 */
    topFloor?: (() => number) | null;
    /** 显隐用的类名（画画仓 = "hidden"：有这个类 = 藏着）。不给 / 给 null = 用元素的 hidden 属性。 */
    hiddenClass?: string | null;
    /** z 序底数的兜底：先读宿主 :root 的 CSS 变量 --z-window，读不到才用它。不给 = 200。第 i 扇（从下往上）的 z-index = 底数 + i。 */
    zBase?: number;
}

/** 四样可选的壳零件（一样都不给 = 没有壳，和 0.1.x 宿主自己的浮窗一模一样）。样子在 workbench-elements.css 的 .wbe-float-*。 */
export declare interface FloatingWindowShell {
    /** 左上圆钮。点一下 = 收起 / 恢复（开了 collapsible 才有）；按住动过 4 px = 挪窗（落点照样给 spec.onMove）。不给 = 没有圆钮。 */
    knob?: {
        /** 图标：sprite 里 symbol 的 id（和 popup-menu 的 icon 一样；库用 iconHtml 画，sprite 归宿主）。 */
        icon: string;
        /** 读屏名（aria-label）。 */
        label: string;
        /** 悬停提示（title）。不给 = 用 label。 */
        hint?: string;
    };
    /** 能收成小图标：44 px 圆钮、同一个图标、同一个位置；拖 = 挪，点 = 恢复；原来的宽高留着。必须同时给 knob（收起之后它是唯一的回来路），不给 knob = 注册时抛。不给 collapsible = 收不起来。 */
    collapsible?: {
        /** 注册时就收着。不给 = 展开。 */
        collapsed?: boolean;
        /** 收起 / 恢复之后告诉宿主（宿主决定记不记、记在哪）。 */
        onCollapse?: (collapsed: boolean) => void;
        /** 收着时那颗小图标的读屏名。不给 = knob.label。 */
        restoreLabel?: string;
        /** 收着时那颗小图标的悬停提示。不给 = knob.hint，再没有 = 收着时的读屏名。 */
        restoreHint?: string;
    };
    /** 右下斜纹角（19 px，触屏能拖）：库自己建这个改大小的把手。必须同时给 spec.resize（要 min 那些）且 resize.grip 给 null；没给 resize、或者 resize.grip 也给了元素 = 注册时抛（两个把手不悄悄挑一个）。不给 = 没有斜纹角（把手照旧看 resize.grip）。 */
    corner?: boolean;
    /** 闲置淡出：窗上 2.5 秒不动 → 零件淡到 0.35；能悬停的设备上指针离窗 → 全隐、进窗即现；拖窗 / 改大小时不淡。宿主自己的小钮加类名 wbe-float-part 也跟着淡（收起时也跟着藏）。不给 = 不淡。 */
    fade?: boolean;
}

/** 一扇浮窗的说明（registerFloatingWindow 的第二个参数）。 */
export declare interface FloatingWindowSpec {
    /** 这扇窗的名字（floatingWindowStack 里报它；同一个元素再注册 = 先拆旧的）。 */
    id: string;
    /** 拖把（标题栏）：按住它拖整扇窗。不给 / null = 不靠标题栏拖（壳的圆钮、或宿主自己拖）。 */
    head?: HTMLElement | null;
    /** 拖把上哪些目标按下去不起拖（关闭钮这类）。不给 = 拖把上哪里都起拖。 */
    ignoreDragOn?: (target: Element) => boolean;
    /** 每次挪窗的落点（已钳过，库已写好 left / top）——宿主只管记。不给 = 不报。 */
    onMove?: (pos: PanelPos) => void;
    /** 能改大小。不给 = 库不改大小（也不做「太大先缩」）。 */
    resize?: {
        /** 改大小的把手元素；null = 没有宿主给的把手（用壳的 corner，或者只要「太大先缩」）。 */
        grip: HTMLElement | null;
        /** 最小宽高（px）：拖不小于它，缩也不缩过它。 */
        min: {
            w: number;
            h: number;
        };
        /** "x" = 只改宽（画画仓的图层窗，高归宿主）。不给 = "both"。 */
        axis?: "both" | "x";
        /** 起拖时量现在的尺寸。不给 = 窗的 offsetWidth / offsetHeight。 */
        getSize?: () => {
            w: number;
            h: number;
        };
        /** 自己落地尺寸。给了它库就不写 style.width / height（也不做「太大先缩」）。不给 = 库写行内宽高。 */
        apply?: (size: {
            w: number;
            h: number;
        }) => void;
        /** 改完大小的回声（宿主记）。不给 = 不报。 */
        onResize?: (size: {
            w: number;
            h: number;
        }) => void;
    };
    /** open / close 的回声（钮的按下态这类）。不给 = 不报。 */
    onOpenChange?: (open: boolean) => void;
    /** 视口变了（旋转 / 拉窗 / 宿主调 clampAllFloatingWindows）、库重钳完之后叫，带现在的顶地板——给自己再钳一遍里面东西的组件用。不给 = 不叫。 */
    onViewport?: (floor: number) => void;
    /** 藏着时量不到尺寸，恢复位置钳的时候用它当窗的大小。不给 = 280 × 240。 */
    fallbackSize?: {
        w: number;
        h: number;
    };
    /** 屏底被占掉的高度（px：底部抽屉、软键盘），每次钳制现量：拖 / 恢复 / 改大小 / 视口钳制都让出来，右下角不被盖住；给了它的窗也跟 visualViewport 重钳。不给 = 0。 */
    bottomFloor?: () => number;
    /** 壳零件。不给 = 没有壳。 */
    shell?: FloatingWindowShell;
}

/** 诊断 / 探针：现在注册着的窗的 id，按 z 从下往上。 */
export declare function floatingWindowStack(): string[];

export declare const floors: Readonly<HostFloors>;

/** 黑→白 = 渐变映射的恒等默认（luma 查表回自己）。 */
export declare function grayRamp(): ColorRamp;

export declare function hexToHsv(hex: string): Hsv;

/** #rrggbb / #rrggbbaa → Rgba8（解析失败 → null）。 */
export declare function hexToRgba8(hex: string): Rgba8 | null;

export declare interface HostFloors {
    /** 顶部工具条群的下缘（px，视口坐标）——popup belowToolbars / notice docked-top 用。 */
    toolbarBottom: () => number;
    /** 浮窗/停靠通知的顶地板（px）——默认 = 顶栏下缘。 */
    floatingTop: () => number;
}

export declare interface Hsv {
    h: number;
    s: number;
    v: number;
}

export declare function hsvToHex(h: number, s: number, v: number): string;

/** 图标的 HTML 字符串（给 innerHTML / v-html / 模板拼接用）。 */
export declare function iconHtml(name: IconName, opts?: {
    size?: number;
    cls?: string;
}): string;

export declare type IconName = string;

/** (0,0)–(1,1)：clampedAuto 两端切线都是割线 1 → 逐点恒等（bakeLut8 逐字节 lut[x] == x）。 */
export declare function identityCurve(): AnimCurve;

export declare interface InputSenseHandle {
    dispose(): void;
}

export declare interface InputSenseItem<T> {
    label: string;
    value: T;
    /** 可选前导媒体块（色板 chip / 缩略图 / 图标…）。数据源现建现给，控件只负责摆。 */
    media?: HTMLElement;
}

export declare function isNoticeOpen(id: string): boolean;

export declare function isPopupOpen(el: HTMLElement | null): boolean;

/** 让一扇不归这个库管的窗（别的库的窗，比如 @internal/reference-window 的参考窗）和浮窗排同一个前后：按在它上面 = 置顶，库写它的内联 z-index（底数 + 栈位）。
 *  库只管这一样：它的显隐、位置、大小、钳制照旧归它自己。同一个元素再加入 = 先拆旧的。0.5.1 加。 */
export declare function joinFloatingWindowStack(el: HTMLElement, id: string): FloatingWindowGuest;

export declare function kelvinToHex(kelvin: number): string;

declare interface Keyframe_2 {
    t: number;
    v: number;
    inTan: number;
    outTan: number;
    inMode: TangentMode;
    outMode: TangentMode;
    broken: boolean;
    inWeight?: number;
    outWeight?: number;
}
export { Keyframe_2 as Keyframe }

/** 建曲线：按 t 排序；同 t（|Δt| < 1e-9）后者覆盖前者；缺省切线模式 clampedAuto；建完即 refreshTangents。 */
export declare function makeCurve(pts: Array<{
    t: number;
    v: number;
} & Partial<Keyframe_2>>, wrap?: WrapMode): AnimCurve;

export declare function makeRamp(stops: RampStop[], interp?: RampInterp, space?: RampSpace): ColorRamp;

/** 收养的菜单原地翻到的那一页（0.6.0，openMenuPage）：items + onPick 由库画；或 render 由宿主往 box 里自己画（行里要放别的控件时）。 */
export declare interface MenuPage<Id extends string = string> {
    /** 顶上「‹ 标题」那一行的字（纯文字，库转义）。 */
    title: string;
    items?: () => PopupMenuItem<Id>[];
    /** 选了一项：缺省之后整个菜单关；返回 "keep" = 留在这一页并重画。 */
    onPick?: (id: Id, item: PopupMenuItem<Id>) => void | "keep";
    /** 宿主自己画这一页（每次翻进来调一次；box 是空的 div）。和 items 二选一。 */
    render?: (box: HTMLElement) => void;
    /** 「‹ 标题」的无障碍名前缀（缺 = 只读标题）。 */
    backLabel?: string;
}

export declare interface MenuPageHandle {
    /** 回上一页（菜单留着）。 */
    back(): void;
    /** 宿主自己画的那一页重画一遍（items 那种 = 重算项目表）。 */
    refresh(): void;
    readonly isOpen: boolean;
}

export declare function mountColorWheel(opts: ColorWheelOpts): ValueControl<string>;

export declare function mountCurveEditor(o: CurveEditorOpts): CurveEditorHandle;

export declare function mountRampEditor(o: RampEditorOpts): RampEditorHandle;

export declare function mountSelectField(el: HTMLElement, opts: SelectFieldOpts): SelectField;

export declare function mountSelectTree(opts: SelectTreeOpts): SelectTree;

/** 装进 host（一个会被这里清空、重画的元素）。 */
export declare function mountTreeList(host: HTMLElement, cb: TreeListCallbacks, opts: TreeListOpts): TreeList;

export declare function normalizeHex(input: string): string | null;

export declare interface NoticeAction {
    label: string;
    onClick: () => void;
    primary?: boolean;
}

export declare function noticeCount(): number;

export declare interface NoticeHandle {
    readonly el: HTMLElement;
    readonly id: string;
    setText(text: string): void;
    close(): void;
    isOpen(): boolean;
}

export declare type NoticeLevel = "neutral" | "info" | "warning" | "error";

export declare interface NoticeOpts {
    id?: string;
    level?: NoticeLevel;
    text: string;
    actions?: NoticeAction[];
    dismissible?: boolean;
    dismissLabel?: string;
    tapToDismiss?: boolean;
    autoHideMs?: number;
    onDismiss?: () => void;
    ariaLive?: "polite" | "assertive";
}

/** 收养静态节点：显示 + 锚定 + 栈 + 外点关/Escape；关 = 加 hidden（节点留在 DOM，内容仍是 index.html 的）。 */
export declare function openAdoptedPopup(el: HTMLElement, opts: AdoptedPopupOpts): PopupMenuHandle;

/** 收养的菜单原地翻页（0.6.0）：el 必须是开着的弹层（openAdoptedPopup / openPopupMenu 开的）；没开着 = 什么也不做、返回关着的句柄。
 *  翻页 = 原来的内容整个收进一个藏起来的格子（节点不删，事件和宿主的引用都还在），换上「‹ 标题」+ 这一页；回上一页 / 菜单关掉 = 原样换回。
 *  已经在一页里再翻 = 先回上一页再翻（只一层）。 */
export declare function openMenuPage<Id extends string>(el: HTMLElement, pg: MenuPage<Id>): MenuPageHandle;

export declare function openPanelShell<Tab extends string>(opts: PanelShellOpts<Tab>): PanelShell<Tab>;

export declare function openPopupMenu<Id extends string>(opts: PopupMenuOpts<Id>): PopupMenuHandle;

export declare interface PanelButton {
    id: string;
    /** 钮上的字（纯文字；库不带默认的「好」「关」）。 */
    label: string;
    primary?: boolean;
    danger?: boolean;
}

/** 浮窗左上角在视口里的位置（CSS px）。 */
export declare interface PanelPos {
    /** 离视口左边。 */
    left: number;
    /** 离视口上边。 */
    top: number;
}

export declare interface PanelShell<Tab extends string = string> {
    /** 整层（遮罩 + 卡片）：`<div class="wbe-panel">`。 */
    readonly el: HTMLElement;
    /** 壳的滚动层（`.wbe-panel-scroll`）：一直是这一个节点，换内容不换它。 */
    readonly scroller: HTMLElement;
    /** 宿主交进来的那一块（现在的）。 */
    readonly content: HTMLElement;
    /** 页签条（opts.tabs 给了才有）。 */
    readonly tabs: TabStrip<Tab> | null;
    readonly isOpen: boolean;
    /** 换掉宿主那一块（滚动层不换，滚到哪儿留着——浏览器按新内容的高度收一下）。 */
    setContent(next: HTMLElement): void;
    /** 宿主关：拆掉、不回 onClose；能重复调。 */
    close(): void;
}

export declare interface PanelShellOpts<Tab extends string = string> {
    /** 标题（纯文字）。也是对话框的读屏名。 */
    title: string;
    /** 有 = 标题下面一条页签条（第七件）；换页时宿主自己换 content，壳不管。 */
    tabs?: TabStripOpts<Tab>;
    /** 宿主交进来的内容（放进壳的滚动层里）。 */
    content: HTMLElement;
    /** 底下一排钮（从左到右）。至少一颗；库不带默认的钮。 */
    buttons: readonly PanelButton[];
    /** 底下哪一颗 = 人关（点了 = 壳拆掉自己、回 onClose）；其余的点了回 onButton。不给 = 底下没有关的钮（遮罩 / Esc 照样能关）。 */
    closeId?: string;
    /** 点了底下 closeId 以外的钮。 */
    onButton?(id: string): void;
    /** 人关了（closeId 钮 / 点遮罩 / Esc）：壳已经拆掉了，回这一次。宿主在这里销掉自己的盖层登记等。 */
    onClose(): void;
    /** 卡片多宽：narrow ≈ 360 px（问一句的那种），wide = 设置那种。默认 narrow。 */
    width?: "narrow" | "wide";
    /** 挂在哪个节点下；默认 document.body。 */
    mount?: HTMLElement;
}

/** 现建 / 收养共用的锚定与关闭选项。 */
export declare interface PopupAnchorOpts {
    anchor: HTMLElement;
    align?: "left" | "right";
    offsetY?: number;
    belowToolbars?: boolean;
    /** 摆在锚的哪边（0.6.0）：缺省 below；beside = 贴在锚右边、顶和锚对齐，右边放不下摆左边（旁边另开一层的子菜单用）。 */
    side?: "below" | "beside";
    edgeMargin?: number;
    /** z band：现建默认 menu；收养默认 "css"（保留节点自己的 CSS z）。菜单内再弹 = popover；sheet(modal) 内 = modal。 */
    band?: PopupBand | "css";
    swallowOutsideTap?: boolean;
    onClose?: () => void;
    ariaLabel?: string;
}

export declare type PopupBand = "menu" | "popover" | "modal";

export declare interface PopupMenuHandle {
    close(): void;
    /** 现建：重绘 items + 重定位；收养：重定位。 */
    refresh(): void;
    readonly isOpen: boolean;
    readonly el: HTMLElement;
    readonly anchor: HTMLElement;
}

export declare interface PopupMenuItem<Id extends string = string> {
    id: Id;
    label: string;
    icon?: string;
    hidden?: boolean;
    disabled?: boolean;
    danger?: boolean;
    checked?: boolean;
    separatorBefore?: boolean;
    header?: boolean;
    /** 子菜单（0.6.0）：这一行 = 名字 + ›，点开下一级（怎么开看 PopupMenuOpts.submenu）；只一层，子项的 children 不看。选了子项 = onPick(子项的 id, 子项)。 */
    children?: PopupMenuItem<Id>[];
}

export declare interface PopupMenuOpts<Id extends string = string> extends PopupAnchorOpts {
    items: () => PopupMenuItem<Id>[];
    /** 返回 "keep" = 选了但菜单不关（随后请 refresh）。 */
    onPick: (id: Id, item: PopupMenuItem<Id>) => void | "keep";
    variant?: PopupVariant;
    /** 带 children 的项怎么开（0.6.0）：缺省 in-place。 */
    submenu?: SubmenuMode;
    /** 原地展开时「‹ 名字」那一行的无障碍名前缀（库里不带默认文字；缺 = 只读名字）。 */
    backLabel?: string;
}

export declare type PopupVariant = "list" | "compact";

declare interface PositionOpts {
    anchor?: HTMLElement | null;
    align?: "left" | "right";
    offsetY?: number;
    edgeMargin?: number;
    belowToolbars?: boolean;
    clampViewport?: boolean;
    /** 0.6.0：beside = 贴锚右边、顶和锚对齐（子菜单第一项和这一行对齐，减 6 px 内边距），右边放不下摆左边；align / offsetY 不看。 */
    side?: "below" | "beside";
}

export declare function positionPopup(popupEl: HTMLElement | null, opts?: PositionOpts): void;

/** 按元素置顶（没注册过 / null = 不做）。 */
export declare function raiseFloatingWindow(el: HTMLElement | null): void;

export declare const RAMP_INTERPS: readonly RampInterp[];

export declare const RAMP_SPACES: readonly RampSpace[];

/** 256 段硬边渐变：第 i 段覆盖 [i/256, (i+1)/256]（双位置色标语法）。 */
export declare function rampCssGradient(lut: Uint8ClampedArray): string;

export declare interface RampEditorHandle extends ValueControl<ColorRamp> {
    selected(): number;
    /** 点着的那个色标现在的样子（拷贝）；没有 = null。宿主画它的颜色用。 */
    selectedStop(): RampStop | null;
    select(i: number): void;
}

export declare interface RampEditorOpts extends ValueControlOpts<ColorRamp> {
    text: RampEditorText;
    ariaLabel?: string;
    selected?: number;
    selectClass?: string;
    selectBand?: PopupBand;
    onSelect?(i: number): void;
}

/** 界面上的字（库里不带默认的字）。 */
export declare interface RampEditorText {
    readonly interp: string;
    readonly interps: Readonly<Record<RampInterp, string>>;
    readonly space: string;
    readonly spaces: Readonly<Record<RampSpace, string>>;
    readonly flip: string;
    readonly addStop: string;
    readonly removeStop: string;
    readonly position: string;
}

/** 一样不一样：色标（位置、颜色）、插值、色彩空间全比。 */
export declare function rampEquals(a: ColorRamp, b: ColorRamp): boolean;

export declare type RampInterp = "linear" | "constant" | "ease";

export declare type RampSpace = "srgb" | "oklab";

export declare interface RampStop {
    t: number;
    rgba: Rgba8;
}

/** 把一个宿主建好的元素登记成浮窗（先藏着；第一次 open 才置顶）。同一个元素再登记 = 先拆旧的。shell 的组合不对（见 FloatingWindowShell）= 抛。 */
export declare function registerFloatingWindow(el: HTMLElement, spec: FloatingWindowSpec): FloatingWindowHandle;

/** 模态/gate 开合后调（C3 sheet 模块的开合路径）；也可在任何布局变化后调。 */
export declare function relayoutNotices(): void;

export declare type Rgba8 = [number, number, number, number];

/** 指针的竖向位置 → 第几行、在那一行里的哪里（纯函数）。y = 相对列表顶的像素；越过最后一行 = 最后一行的底。 */
export declare function rowAtY(y: number, rowHeight: number, count: number): {
    row: number;
    fy: number;
};

export declare interface RowNote {
    /** 名字后面那个小标记上的字（纯文字，如 "?"、"©"；是字不是图标）。 */
    mark: string;
    /** 读屏 / 悬停的全名（纯文字，如「这是什么」「版权和使用规则」）。 */
    label: string;
    /** 点开后这一行下面展开的那一段（HTML，宿主负责转义）。 */
    html: string;
}

export declare function safeAreaTop(): number;

export declare function sameHex(a: string | null, b: string | null): boolean;

/** 运行时校验（读持久化 / 笔刷 JSON 用）：形状合法 → 归一化副本；否则 null。 */
export declare function sanitizeCurve(raw: unknown): AnimCurve | null;

/** 运行时校验（读持久化 / MCP 参数）：合法 → 归一化副本；否则 null。 */
export declare function sanitizeRamp(raw: unknown): ColorRamp | null;

export declare type SelectFace = "label" | "short" | "icon";

export declare interface SelectField {
    readonly el: HTMLElement;
    readonly value: string;
    /** 值在外面改了 → 重画钮面（弹层开着 = 里面的勾也换）。 */
    refresh(): void;
    dispose(): void;
}

export declare interface SelectFieldOpts {
    items: () => SelectItem[];
    /** 受控：当前值由宿主持有。 */
    value: () => string;
    /** changing（0.9.9，只有 stayOpen 会交 true）= 按着上下键还没松；交过 true 的一定再交一次 false。 */
    onChange: (v: string, changing: boolean) => void;
    /** 弹层压在哪一层（面板 / 弹窗里传 "modal"）；默认 menu。 */
    band?: PopupBand;
    align?: "left" | "right";
    ariaLabel?: string;
    /** 钮面档（见文件头）；默认 label。 */
    face?: SelectFace;
    /** 0.9.3：分类树的第一级画成弹层顶上的一排页签（见文件头）；默认 false。
     *  0.9.5：页签放不下收进末尾一颗「»」（页签条的 more）；写成 { moreTitle } = 「»」的悬停提示和读屏名（纯文字；true = 没有提示）。 */
    topTabs?: boolean | {
        moreTitle: string;
    };
    /** 0.9.9：选了不关（见文件头）；默认 false = 选了就关。 */
    stayOpen?: boolean;
    /** 0.9.9：分类树 / 选了不关的弹层开了（交它的根元素）、收了（null）。宿主自己管「点外面关菜单」「键盘归谁」的登记用；平的、选了就关的不通知。 */
    onOpenChange?: (popup: HTMLElement | null) => void;
}

/** 一项：value = 宿主的值；label = 全名（弹层里写的）；short = 定宽钮面的缩写；icon = sprite 的 symbol id；group = 组名（换了就插组标题）。
 *  0.9.2 起：hint = 行尾的说明（纯文字，库转义；只在分类树里画）；disabled 可以是一句为什么（纯文字：灰着，那句话代替 hint 写在行尾）；
 *  children = 这一项是一个分类（分类树，见文件头），它自己的 value 只当分类的身份（记展开着哪些），选不中。 */
export declare interface SelectItem {
    value: string;
    label: string;
    short?: string;
    icon?: string;
    group?: string;
    hint?: string;
    disabled?: boolean | string;
    children?: SelectItem[];
}

/** 一组项 + 当前值 → 弹层的项（换组插一行组标题；当前项打勾）。纯函数。 */
export declare function selectMenuItems(items: readonly SelectItem[], cur: string): PopupMenuItem[];

/** 页签那一档：哪几页（第一级里有叶子的那几项）、打开时停在哪一页。cur 在哪一页就停哪一页；不在树里 = last（不是一页了 = 第一页）。纯函数。 */
export declare function selectTabPages(items: readonly SelectItem[], cur: string, last?: string): {
    pages: SelectItem[];
    page: string | undefined;
};

export declare interface SelectTree extends ValueControl<string> {
    /** 走一行（1 = 往下，−1 = 往上），和按一下上下键一样。 */
    step(dir: 1 | -1): void;
    /** 焦点放到选着的那一行（不在这一页 = 放到根元素上；walk: false = 不动），页签照现在的宽度重排。刚放进页面时叫。 */
    focus(): void;
}

/** 展开着哪些、停在哪一页：零件自己的状态。宿主给一份 = 收掉再挂时接着用（下拉每次打开就是这样）。 */
export declare interface SelectTreeMemory {
    readonly expanded: Set<string>;
    page?: string;
}

export declare interface SelectTreeOpts extends ValueControlOpts<string> {
    items: () => SelectItem[];
    /** 第一级画成顶上一排页签；{ moreTitle } = 放不下收进的「»」的悬停提示。树里没有分类时不起作用。 */
    topTabs?: boolean | {
        moreTitle: string;
    };
    /** 上下键走到哪就交哪（见文件头）；缺省 true。 */
    walk?: boolean;
    /** 「»」列出来的弹层压在哪一层；缺省 menu。 */
    band?: PopupBand;
    memory?: SelectTreeMemory;
    /** 展开、收起、换页之后高度变了：弹层用来重新摆。 */
    onResize?: () => void;
}

/** value = v 的那一项所在的各级分类的 value（外层在前）；不在树里 = []。 */
export declare function selectTreePath(items: readonly SelectItem[], v: string): string[];

/** 分类树里画出来的一行。category = 有孩子的那种（open = 展开着）；leaf = 能选的。 */
export declare interface SelectTreeRow {
    item: SelectItem;
    depth: number;
    kind: "category" | "leaf";
    open: boolean;
    checked: boolean;
}

/** 一棵树 + 现在选着的 + 展开着哪些 → 画出来的行（收起的分类不往下走；没有叶子的分类不画）。纯函数。 */
export declare function selectTreeRows(items: readonly SelectItem[], cur: string, expanded: ReadonlySet<string>, depth?: number): SelectTreeRow[];

export declare function setStopColor(r: ColorRamp, i: number, rgba: Rgba8): void;

/** 一行的 HTML：`<div class="wbe-row">`（头 = 名字 + 小标记 + 控件；下面是各段说明（收着）和常驻的那一块）。 */
export declare function settingRowHtml(o: SettingRowOpts): string;

export declare interface SettingRowOpts {
    /** 左边名字（纯文字，库转义）。和 labelHtml 二选一。 */
    label?: string;
    /** 左边名字要带标记时用这个（HTML，宿主负责转义）。 */
    labelHtml?: string;
    /** 右边控件（HTML：下拉、钮…）；不给 = 没有。 */
    controlHtml?: string;
    /** 名字后面的小标记，按给的顺序；一个都没有 = 不画。同一行一次只展开一段。 */
    notes?: readonly RowNote[];
    /** 这一行下面常驻的一块（HTML：列表、状态行…）。 */
    belowHtml?: string;
    /** 宿主自己的属性，名字 → 值（值库转义；名字只许字母、数字和 -、不许以 on 开头（事件属性），不合 = 抛错）。拼在这一行的根上。 */
    attrs?: Readonly<Record<string, string>>;
}

export declare function showNotice(opts: NoticeOpts): NoticeHandle;

/** 子菜单怎么开（0.6.0）：in-place = 原地换成下一级、顶上「‹ 名字」返回（手机 / iPad）；beside = 这一行旁边另开一层（桌面、鼠标）。 */
export declare type SubmenuMode = "in-place" | "beside";

/** i 那一行的子孙到哪为止（不含）。 */
export declare function subtreeEnd(rows: readonly TreeRow[], i: number): number;

export declare interface TabSpec<Id extends string = string> {
    id: Id;
    /** 一格里的短名字（纯文字，库用 textContent 写，不当 HTML）。放不下 = 省略号。 */
    label: string;
    /** 宿主 sprite 里的图标 id；不给 = 只有字。 */
    icon?: IconName;
    /** 全名（纯文字）：悬停提示 + 读屏名；不给 = label。 */
    title?: string;
}

/** 放不下时藏哪几格：宽度（照先后）、条能放多宽、「»」多宽、现在那一页是第几格 → 每一格露不露。从末尾往前藏，现在那一页不藏。纯函数。 */
export declare function tabsThatFit(widths: readonly number[], room: number, moreWidth: number, current: number): boolean[];

export declare interface TabStrip<Id extends string = string> {
    /** `<div class="wbe-tabs" role="tablist">`：宿主放到哪里由宿主定（面板外壳会放在标题下面）。 */
    readonly el: HTMLElement;
    /** 宿主换了页（比如从别处跳进来）= 亮那一格；不回调 onPick。 */
    set(id: Id): void;
    /** 页变了（多一页 / 少一页 / 换了界面语言）：整排重画；current 不给 = 留在原来那一页（不在了 = 第一页）。不回调。 */
    update(tabs: readonly TabSpec<Id>[], current?: Id): void;
    /** 0.9.5：照现在的宽度重排一次（给了 more 才有用；条刚露出来时叫）。 */
    layout(): void;
    /** 拆掉监听、从页面上拿掉。 */
    dispose(): void;
}

export declare interface TabStripOpts<Id extends string = string> {
    tabs: readonly TabSpec<Id>[];
    current: Id;
    /** 人点了一格（或用左右键挪到）= 告诉宿主；库先把那一格亮起来再回调。点已经亮着的那一格不回调。 */
    onPick(id: Id): void;
    /** 0.9.5：放不下收进「»」（见文件头）。title = 「»」的悬停提示和读屏名（纯文字）；band = 列出藏起来的几页的弹层压在哪一层（缺省 menu）。 */
    more?: {
        title: string;
        band?: PopupBand;
    };
}

export declare const TANGENT_MODES: readonly TangentMode[];

export declare type TangentMode = "clampedAuto" | "auto" | "free" | "flat" | "linear" | "constant";

export declare function toggleAdoptedPopup(el: HTMLElement, opts: AdoptedPopupOpts): PopupMenuHandle | null;

/** 锚按钮 toggle 语义：同一锚已开 → 关并返回 null；否则开。 */
export declare function togglePopupMenu<Id extends string>(opts: PopupMenuOpts<Id>): PopupMenuHandle | null;

export declare function topToolbarBottom(): number;

export declare interface TreeDragOpts {
    /** 一行的选择器；行元素带 data-index（第几行）。 */
    readonly rowSelector: string;
    /** 一行多高（像素）：第 i 行摆在列表顶上往下 i × rowHeight（下面三个不给时）。 */
    readonly rowHeight: number;
    /** 行不一样高时（0.8.0）：第 i 行的顶、占多高（含它下面的抽屉）、y（相对列表顶）落在哪一行的哪里。三个一起给；不给 = 照 rowHeight。 */
    rowTop?(i: number): number;
    rowSpan?(i: number): number;
    rowAt?(y: number, count: number): {
        row: number;
        fy: number;
    };
    rows(): readonly TreeRow[];
    /** 一格缩进多少像素（判深度 + 插入线缩进）。 */
    readonly indent: number;
    /** 第 0 层插入线的左缘（像素，相对列表）。 */
    readonly lineLeft: number;
    readonly minDepth?: number;
    /** 自动滚的那个元素（缺 = 列表自己）。 */
    readonly scroller?: HTMLElement;
    canDrag?(row: number): boolean;
    onDrop(dragged: number, drop: TreeDrop): void;
    /** 手指长按起拖、没挪就松手。 */
    onHold?(row: number, el: HTMLElement): void;
}

export declare type TreeDrop = 
/** 放进 parent 那一行（当它的孩子）。 */
    {
    readonly kind: "into";
    readonly parent: number;
}
/** 插进 parent（−1 = 最外层）的孩子里、before 那一行前面（null = 排最后）；插入线画在 lineAfter 那一行下面、缩进到 depth。 */
| {
    readonly kind: "insert";
    readonly parent: number;
    readonly before: number | null;
    readonly depth: number;
    readonly lineAfter: number;
};

export declare interface TreeList {
    set(input: TreeListInput): void;
    /** 在 row 那一行上开始改名（0.9.0；宿主从自己的菜单里叫）：那一行的 rename 是 true 才开。行没画着（滚出去了）= 先滚到看得见。 */
    startRename(row: string): void;
    /** 钉在 row 那一行上的元素（不画东西，跟着那一行的位置走；行没了 = 不显示）。同一个列表一直是同一个元素，给宿主弹出的窗当钉子。 */
    anchor(row: string): HTMLElement;
    close(): void;
}

/** 状态那一格的一个角标：icon = 宿主 sprite 里的一个 id；corner = 挂在底图的哪个角。 */
declare interface TreeListBadge {
    readonly icon: string;
    readonly corner: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

export declare interface TreeListCallbacks {
    tap(row: string, how: {
        readonly clicks: number;
        readonly shift: boolean;
        readonly ctrl: boolean;
    }): void;
    expand(row: string, open: boolean): void;
    count(row: string): void;
    cell(row: string, cell: string): void;
    rename(row: string, name: string): void;
    /** 拖到了 parent 那一行底下、before 那一行前面（null = 排最后）。
     *  onto（0.10.1）= true：落在 parent 那一行上（不是行间的缝，这时 before = null），放在里面的哪里由宿主定；不理它 = 照排最后。 */
    drop(row: string, parent: string, before: string | null, onto: boolean): void;
    /** 右键一行、手指长按一行没挪。不给 = 右键什么都不做。 */
    context?(row: string): void;
    /** 点了一行的状态、或者按住从一行的状态划过几行（0.9.0）：rows = 划过的几行，第一个是按下的那一行，照划过的先后、不重复；alt = 按着 Alt / Option（单击时）。
     *  划过去时每一行照什么改归宿主（一般 = 改成和第一行改完一样）。不给 = 状态只是显示。 */
    status?(rows: readonly string[], how: {
        readonly alt: boolean;
    }): void;
    /** 点了一行的「…」（0.9.0）：anchor = 那颗钮（宿主的菜单贴着它弹）。 */
    menu?(row: string, anchor: HTMLElement): void;
    /** 填 row 那一行的抽屉（0.8.0）：el 是库建的、挂在那一行下面的空元素，宿主往里放东西（每次叫之前库先清空）。行带着 drawer 才会叫；不给 = 抽屉是空的。 */
    drawer?(row: string, el: HTMLElement): void;
}

export declare interface TreeListCell {
    readonly id: string;
    readonly icon: string;
    readonly label: string; /** 开着的样子（锁着、锁定了选择……）：画实一点。不写 = 平常的样子。 */
    readonly on?: boolean;
}

export declare interface TreeListInput {
    readonly rows: readonly TreeListRow[];
    /** 拖的时候落点最浅到第几层。 */
    readonly minDragDepth: number;
}

export declare interface TreeListOpts {
    readonly text: TreeListText;
    /** 行多了由谁滚（缺 = host）。host 要在它里面。 */
    readonly scroller?: HTMLElement;
    /** 一行多高（像素，缺 = 32）。 */
    readonly rowHeight?: number;
}

export declare interface TreeListRow {
    readonly id: string;
    readonly depth: number;
    readonly label: string;
    /** 没起名：淡色等宽。 */
    readonly unnamed?: boolean;
    readonly icon?: string;
    /** 小三角；没有孩子 = null。 */
    readonly caret: "open" | "closed" | null;
    /** 样子的记号：selected / here / hidden / band / fresh（刚出现的：闪一下、滚到看得见）。不认识的不画。 */
    readonly marks: readonly string[];
    /** 「×N」那颗钮：n = 几份、open = 摊开着。 */
    readonly count?: {
        readonly n: number;
        readonly open: boolean;
    };
    /** 名字后面的短字（0.10.0）：text = 几个字，label = 悬停提示说清是什么（都是纯文字）。只是显示，不是钮。不写 = 没有。 */
    readonly tag?: {
        readonly text: string;
        readonly label: string;
    };
    readonly cells: readonly TreeListCell[];
    readonly rename: boolean;
    readonly drag: boolean;
    /** 行尾的状态（0.9.0）：一个底图 + 几个角标，合成在最右边一格里。不写 = 没有这一格。 */
    readonly status?: TreeListStatus;
    /** 画一颗「…」（0.9.0；0.9.1 起每一行都画，以前只在选中、现在在的这一层的行上）：点了 = cb.menu。 */
    readonly menu?: boolean;
    /** 抽屉开着（0.8.0）：这一行下面挂一个抽屉，里面由宿主填（cb.drawer）。值 = 里面的样子的记号：和上次不一样 = 库再叫一次 cb.drawer 让宿主重填；一样 = 不动（正在里面打字也不被打断）。
     *  不写 = 没有抽屉（开着的会被拿掉）。 */
    readonly drawer?: string;
}

/** 行尾的状态（0.9.0）：底图 icon（dim = 画淡），角标照给的先后叠上去；label = 悬停提示和读屏的字（纯文字）。 */
declare interface TreeListStatus {
    readonly icon: string;
    readonly dim?: boolean;
    readonly badges: readonly TreeListBadge[];
    readonly label: string;
}

/** 列表上给人看的字（库里不带默认文字；都是纯文字，库转义）。 */
export declare interface TreeListText {
    readonly expand: string;
    readonly collapse: string;
    readonly rename: string;
    /** 改名的输入框的无障碍名字。 */
    readonly nameField: string;
    /** 「×N」摊开着 / 合着时的悬停提示。 */
    readonly mergeCopies: string;
    readonly spreadCopies: string;
    /** 没起名的那一行悬停提示里跟在名字后面的一句。 */
    readonly unnamedSuffix: string;
    /** 「…」那颗钮的悬停提示（0.9.0；不给 = 「…」）。 */
    readonly menu?: string;
}

export declare interface TreeRow {
    readonly depth: number;
}

/** 挂上之后交回的。 */
export declare interface ValueControl<Value> {
    readonly el: HTMLElement;
    /** 外面的值变了：照它画，不重建 el，不往外交值。 */
    update(value: Value): void;
    /** 要哪些键；没有 = 不要键。 */
    readonly keyboard?: ControlKeys;
    dispose(): void;
}

/** 挂一个零件时宿主给的：现在的值、改了往哪交。各个零件的参数在这上面加自己的。 */
export declare interface ValueControlOpts<Value> {
    /** 挂上那一刻的值。 */
    readonly value: Value;
    /** 人改了值。changing = 手还没松；交过 true 的一定再交一次 false。 */
    emit(value: Value, changing: boolean): void;
    /** "host" = 键由宿主从 ValueControl.keyboard 送进来，零件自己不听键盘、不要焦点。没写 = 零件自己听。 */
    readonly keyboard?: "host";
}

/** 在根上挂一次：点某一行的小标记 = 这一行下面展开那一段（同一行别的段收起），再点收。回一个解绑。 */
export declare function wireSettingRows(root: HTMLElement): () => void;

export declare type WrapMode = "clamp" | "loop" | "pingPong";

export { }
