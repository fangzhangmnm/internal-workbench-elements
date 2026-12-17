// value-control —— 改一个值的零件的统一写法（0.9.8 起）。只有类型，没有代码。
// created 2026-12-16 by Claude Opus 5.5（三维 UI 预制件工单第 5 刀「共同形状进界面零件库」，user 12-15「可以」）。来历：三维的预制块合同 `src/app/ui/field-controls/contract.ts` 用过十三块之后，把跟三维无关的那一半搬来。
//   现在照它写的：色轮 color-wheel、曲线编辑器 curve-editor、色带编辑器 ramp-editor。以后往库里加一个「改一个值」的零件 = 照这个写。
//
// 规矩：
//   · 挂上 = `mountXxx({ value, emit, … })`，只调一次，交回一个还没进页面的 el；宿主自己放到哪里。挂上不交值。
//   · 零件只知道：值、自己的参数、宿主给的字。不知道自己在哪个窗里、改了之后交给谁、算不算一步撤销。
//   · 值不共用：零件自己留一份；交出去的和收进来的都不会再被它改。
//   · 交值 emit(值, changing)：changing = true 是手还没松（按住拖的每一下，含按下去就改了值的那一下）；false = 这一下定了。交过 true 的，松手（含被系统打断）一定再交一次 false；
//     点一颗钮、敲一个键、选一项 = 只交一次 false。「一帧最多交一次」归宿主。
//   · 外面的值变了 = update(值)：不重建 el，不往外交值。和现在画着的一样 = 什么都不动（所以宿主把刚收到的值原样灌回来是安全的）。
//     手还按着的时候来的值，由零件自己定什么时候照它画（写在各自的文件头）。宿主不认某一次拖动（拖到一半取消了）= 松手的那次 false 之后再 update 一次。
//   · 点着哪个点、展开着哪个这类界面自己的状态不在值里，零件留着；宿主要知道的，零件另外开口（selected / onSelect）。
//   · 键盘（0.9.10 起）：零件在 keyboard 里声明自己要哪些键、收到一下做什么。宿主写了 keyboard: "host" = 键由宿主送（照它自己的规矩定这一下归谁），零件不在元素上听键盘、不要浏览器的焦点；
//     没写 = 和以前一样，零件自己在元素上听。打字的框不在里面：框里的键照旧是浏览器和框自己的。
//   · 收掉 = dispose()：监听、计时器、开着的弹层都收干净，el 从页面上拿走；之后不再交值（收掉时手还按着 = 那一次 false 由宿主自己补）。

/** 挂一个零件时宿主给的：现在的值、改了往哪交。各个零件的参数在这上面加自己的。 */
export interface ValueControlOpts<Value> {
  /** 挂上那一刻的值。 */
  readonly value: Value;
  /** 人改了值。changing = 手还没松；交过 true 的一定再交一次 false。 */
  emit(value: Value, changing: boolean): void;
  /** "host" = 键由宿主从 ValueControl.keyboard 送进来，零件自己不听键盘、不要焦点。没写 = 零件自己听。 */
  readonly keyboard?: "host";
}
/** 宿主送给零件的一下键。key = KeyboardEvent.key 的写法。按着 Ctrl / ⌘ / Alt 的不送。 */
export interface ControlKeyEvent { readonly kind: "down" | "up"; readonly key: string; readonly shift: boolean }
/** 一个零件要的键。送过 down 的一定再送一次 up（键被宿主收走了、窗口失焦也补）；按着不放 = down 连着来。 */
export interface ControlKeys {
  readonly keys: readonly string[];
  key(e: ControlKeyEvent): void;
}
/** 挂上之后交回的。 */
export interface ValueControl<Value> {
  readonly el: HTMLElement;
  /** 外面的值变了：照它画，不重建 el，不往外交值。 */
  update(value: Value): void;
  /** 要哪些键；没有 = 不要键。 */
  readonly keyboard?: ControlKeys;
  dispose(): void;
}
