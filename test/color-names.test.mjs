// color-names（0.7.0）：宿主递色表 → 解析（色温 / `词库:名` / 全字典 / 带 # 恒 hex）、输入联想（词库候选置顶、三档模糊、整板浏览保持源序、suppress 的被动隐身和兄弟联想）、起名（OKLab 最近、slang 不参与、没有色表返回 hex）。
// created 2026-12-12 by Claude Fable 5.2（CatsUp 绘制工单第 24 刀）。用的是这里现编的一小份色表（形状照家族色彩库 colors.json 的 schema v2）；真色表的完整性由色彩库自己的 build.py 把守。
import { test, eq, assert } from "./runner.mjs";
import { createColorNames, kelvinToHex } from "../src/color-names.ts";

const DATA = {
  categories: [
    { id: "css", label: "CSS", aliases: ["web"], naming: false, default_for: [] },
    { id: "xkcd", label: "xkcd", aliases: [], naming: true, default_for: ["en"] },
    { id: "zh-trad", label: "中国传统色", aliases: ["传统色"], naming: true, default_for: ["zh"] },
    { id: "retro", label: "Retro", aliases: [], naming: false, default_for: [], suppress: true },
    { id: "pico", label: "PICO-8", aliases: [], naming: false, default_for: [], parent: "retro" },
  ],
  words: [
    ["css", "red", "#ff0000"],
    ["css", "skyblue", "#87ceeb"],
    ["xkcd", "sky blue", "#75bbfd"],
    ["xkcd", "puke", "#a5a502", undefined, 1],
    ["xkcd", "olive", "#6e750e"],
    ["zh-trad", "豆汁黄", "#f8e8c1", "douzhihuang"],
    ["zh-trad", "藏青", "#2e4e7e", "zangqing"],
    ["zh-trad", "暗号", "#123456", undefined, 2],
    ["pico", "0", "#000000"],
    ["pico", "8", "#ff004d"],
  ],
};
const N = createColorNames(DATA);

test("color-names · 解析：全字典、大小写和空格、别名、词库前缀、色温", () => {
  eq(N.parse("red"), "#ff0000");
  eq(N.parse("  Sky Blue "), "#75bbfd", "带空格的名字先到先得");
  eq(N.parse("skyblue"), "#87ceeb", "去空格的写法先到先得（css 在前）");
  eq(N.parse("zangqing"), "#2e4e7e", "别名");
  eq(N.parse("传统色:藏青"), "#2e4e7e", "词库的别名当前缀");
  eq(N.parse("中国传统色：藏青"), "#2e4e7e", "全角冒号");
  eq(N.parse("css:藏青"), null, "那个词库里没有");
  eq(N.parse("5600k"), kelvinToHex(5600), "色温不吃色表");
  eq(N.parse("没有这个颜色"), null);
});
test("color-names · suppress：全局裸名不认，作用域寻址照常", () => {
  eq(N.parse("暗号"), null, "词的 suppress");
  eq(N.parse("zh-trad:暗号"), "#123456");
  eq(N.parse("8"), null, "祖先 suppress 的词库");
  eq(N.parse("pico:8"), "#ff004d");
  eq(N.parse("retro:8"), "#ff004d", "父词库 = 子树");
});
test("color-names · 输入框的解析：带 # 恒 hex，裸串先色名再 hex", () => {
  eq(N.parseInput("#ABC"), "#aabbcc");
  eq(N.parseInput("#red"), null, "带 # 不查色名");
  eq(N.parseInput("red"), "#ff0000");
  eq(N.parseInput("1b1b1b"), "#1b1b1b");
  eq(N.parseInput("???"), null);
});
test("color-names · 联想：词库候选置顶、前缀 → 子串 → 子序列、整板浏览保持源序、色温单条", () => {
  const hits = N.search("黄");
  eq(hits[0].name, "豆汁黄", "子串命中"); eq(hits.length, 2, "后面跟着同词库 suppress 的那个词（兄弟联想）");
  eq(N.search("豆黄")[0].name, "豆汁黄", "子序列命中");
  const cat = N.search("传统");
  eq(cat[0].category, "zh-trad", "词库候选置顶"); eq(cat[0].name, "中国传统色:");
  eq(N.search("pico:").map((h) => h.name).join(","), "0,8", "整板、源序");
  eq(N.search("retro").length, 0, "被动隐身的词库不出候选");
  const k = N.search("3200k");
  eq(k.length, 1); eq(k[0].hex, kelvinToHex(3200));
  const sky = N.search("sky").map((h) => h.name);
  assert(sky.includes("skyblue") && sky.includes("sky blue"), "两个词库的都出");
  eq(N.search("").length, 0);
});
test("color-names · 联想：命中了某个词库的词 → 同词库 suppress 的词追加在末尾", () => {
  const hits = N.search("藏青").map((h) => h.name);
  eq(hits[0], "藏青"); eq(hits[hits.length - 1], "暗号");
});
test("color-names · 起名：OKLab 最近、slang 和 suppress 不参与、默认词库照界面语言", () => {
  eq(N.nameIn("xkcd", 0x75, 0xbb, 0xfd), "sky blue");
  eq(N.nameIn("xkcd", 0xa5, 0xa5, 0x02), "olive", "slang 不拿来起名");
  eq(N.nameIn("zh-trad", 0x12, 0x34, 0x56), "藏青", "suppress 的词不拿来起名");
  eq(N.nameIn("没有的词库", 0x75, 0xbb, 0xfd), "sky blue", "没有的词库 → xkcd 兜底");
  eq(N.defaultCulture("zh"), "zh-trad"); eq(N.defaultCulture("ja"), "xkcd");
  eq(N.namingCategories().map((c) => c.id).join(","), "xkcd,zh-trad");
  eq(N.categoryLabel("zh-trad"), "中国传统色"); eq(N.categoryLabel("x"), "x");
});
test("color-names · 没有色表：色温和 hex 照常，起名返回 hex", () => {
  const E = createColorNames(null);
  eq(E.parse("red"), null); eq(E.parseInput("#f00"), "#ff0000"); eq(E.parse("6500K"), kelvinToHex(6500));
  eq(E.search("red").length, 0); eq(E.nameIn("xkcd", 255, 0, 0), "#ff0000");
});
test("color-names · 色温：越低越暖", () => {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const warm = rgb(kelvinToHex(1900)), cold = rgb(kelvinToHex(12000));
  assert(warm[0] > warm[2], "1900K 红多蓝少"); assert(cold[2] >= cold[0], "12000K 蓝不少于红");
});
