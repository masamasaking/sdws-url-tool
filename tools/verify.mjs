/* 短縮URLまわりの回帰チェック。node tools/verify.mjs で実行する。
   このツールが守りたいのは1点だけ：すでに配った予約URL・短縮URLの行き先を変えないこと。
   拠点やチャネルを足したあと、コミット前に必ず通す。 */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

/* index.html の <script> を実際に走らせるための最小DOM。
   本物の build() / decodeCode() を動かしたいので、ロジックを写経しない。 */
function makeEl(id) {
  const el = {
    id, _value: "", _options: [], textContent: "", disabled: false,
    style: {}, dataset: {}, classList: { add() {}, remove() {} },
    get value() { return this._value; },
    set value(v) { this._value = String(v); },
    add(o) { this._options.push(o); if (this._options.length === 1) this._value = String(o.value); },
    appendChild(c) { (c._options || []).forEach(o => this.add(o)); },
    querySelector() { return makeEl(id + ":sub"); },
    addEventListener() {},
  };
  let inner = "";
  Object.defineProperty(el, "innerHTML", {
    get: () => inner,
    set(v) { inner = v; if (v === "") { el._options = []; el._value = ""; } },
  });
  return el;
}

function load() {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const dict = fs.readFileSync(path.join(ROOT, "dict.js"), "utf8");
  const els = new Map();
  const document = {
    getElementById(id) { if (!els.has(id)) els.set(id, makeEl(id)); return els.get(id); },
    createElement: t => makeEl("<" + t + ">"),
    querySelectorAll: () => [],
  };
  function Option(text, value) { return { text, value, _options: null }; }
  const ctx = {
    document, Option, URLSearchParams, URL, Date, console,
    navigator: { clipboard: { writeText: async () => {} } },
    fetch: async () => { throw new Error("検証中にネットワークを触ってはいけない"); },
    QRCode: function () {},
  };
  ctx.QRCode.CorrectLevel = { M: 0 };
  vm.createContext(ctx);
  vm.runInContext(dict + "\n" + [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1] +
    "\n;globalThis.__x={LOCATIONS,CHANNELS,build,current,encodeCode,decodeCode,codeFromUrl," +
    "REDIRECT_BASE,CODE_INDEX};", ctx);
  return { X: ctx.__x, document };
}

/* 補足の % は 2026-08-14 のレビューで露呈した見落とし（50%OFF で転送が例外停止した）。
   この列から外さない。 */
const CONTENTS = ["", "spring_flyer", "a-b-c", "春 チラシ", "50%OFF", "a%20b", "100%", "a+b", "a&b=c"];
const YMS = ["2026-08", "2026-01", ""];

const { X, document } = load();
const { LOCATIONS, CHANNELS } = X;
let ng = 0;
const fail = (...m) => { ng++; console.log("  NG:", ...m); };

/* 1. すでに配った予約URLが変わっていないか（金型との突き合わせ）。
      新しい拠点・チャネルの行が増えるのは正常なので、金型にある組み合わせだけ見る。 */
/* 金型そのものが削られたら検査は素通りしてしまうので、行数を固定値で持つ。
   金型は過去の凍結値であり、チャネルを足しても増えない。増減したら意図的な再生成か疑う。 */
const GOLDEN_URLS = 1872, GOLDEN_CODES = 1248;
const readGolden = (file, expected, keyOf) => {
  const rows = fs.readFileSync(path.join(ROOT, file), "utf8").trim().split("\n").map(l => l.split("\t"));
  if (rows.length !== expected) fail(`${file} の行数が ${expected} から ${rows.length} に変わっている（金型が壊れた可能性）`);
  if (new Set(rows.map(keyOf)).size !== rows.length) fail(`${file} に重複キーがある`);
  return rows;
};
const golden = readGolden("tools/expected-urls.tsv", GOLDEN_URLS, r => r.slice(0, 5).join("\t"));
const now = new Map();
for (let li = 0; li < LOCATIONS.length; li++) {
  document.getElementById("location").value = li;
  for (let bi = 0; bi < LOCATIONS[li].bookings.length; bi++)
    for (let ci = 0; ci < CHANNELS.length; ci++)
      for (const ym of YMS) for (const c of ["", "spring_flyer"]) {
        document.getElementById("booking").value = bi;
        document.getElementById("channel").value = ci;
        document.getElementById("ym").value = ym;
        document.getElementById("content").value = c;
        now.set([LOCATIONS[li].roma, LOCATIONS[li].bookings[bi].id, CHANNELS[ci].key, ym || "-", c || "-"].join("\t"),
          X.build() === null ? "NULL" : X.build());
      }
}
let changed = 0;
for (const row of golden) {
  const key = row.slice(0, 5).join("\t"), want = row[5];
  const got = now.get(key);
  if (got === undefined) { changed++; if (changed <= 3) fail("組み合わせが消えた", key); }
  else if (got !== want) { changed++; if (changed <= 3) fail("URLが変わった", key, "\n     旧:", want, "\n     新:", got); }
}
console.log(`[1] 既存URLの不変        金型 ${golden.length} 件 / 変化 ${changed} 件`);

/* 2. 発行した短縮コードが、同じ予約URLに戻るか */
let rt = 0, rtNg = 0;
for (let li = 0; li < LOCATIONS.length; li++) {
  document.getElementById("location").value = li;
  for (let bi = 0; bi < LOCATIONS[li].bookings.length; bi++)
    for (let ci = 0; ci < CHANNELS.length; ci++)
      for (const ym of YMS) for (const content of CONTENTS) {
        document.getElementById("booking").value = bi;
        document.getElementById("channel").value = ci;
        document.getElementById("ym").value = ym;
        document.getElementById("content").value = content;
        const want = X.build();
        if (want === null) continue;
        const cur = X.current();
        const short = X.REDIRECT_BASE + X.encodeCode(cur.loc, cur.bk, cur.ch, cur.ym, cur.content);
        let got = null, err = null;
        try { got = X.decodeCode(X.codeFromUrl(short)); } catch (e) { err = e.constructor.name + ": " + e.message; }
        rt++;
        if (err || !got || got.url !== want) { rtNg++; if (rtNg <= 3) fail("往復", short, "→", err || (got && got.url)); }
      }
}
if (rtNg) ng += 0; // fail() で計上済み
console.log(`[2] 短縮コードの往復      ${rt} 件 / 不一致 ${rtNg} 件`);

/* 3. code の一意性。重複すると配布済みURLの行き先が変わる */
const pairs = LOCATIONS.flatMap(l => l.bookings.map(b => l.code + b.code));
const slugs = LOCATIONS.flatMap(l => l.bookings.map(b => b.id));
const chC = CHANNELS.map(c => c.code), chK = CHANNELS.map(c => c.key);
for (const [name, arr] of [["拠点+予約タイプ", pairs], ["予約slug", slugs], ["チャネルcode", chC], ["チャネルkey", chK]])
  if (new Set(arr).size !== arr.length) fail(`${name} が重複`, arr.filter((v, i) => arr.indexOf(v) !== i));
console.log(`[3] codeの一意性          拠点+予約 ${new Set(pairs).size}/${pairs.length}  slug ${new Set(slugs).size}/${slugs.length}  チャネル ${new Set(chC).size}/${chC.length}`);
if (!X.CODE_INDEX.ok) fail("CODE_INDEX.ok が false（辞書に重複がある）");

/* 4. 旧形式コードが今も解決できるか（2026-08-14 以前に配ったURL） */
const oldCases = [
  ["cdca3ebd-mailmag-202608", "https://timerex.net/s/SOCIALSQUARE/cdca3ebd?utm_source=mailmagazine&utm_medium=email&utm_campaign=202608_nishinomiya"],
  ["cdca3ebd-gbp", "https://timerex.net/s/SOCIALSQUARE/cdca3ebd?utm_source=gbp&utm_medium=referral&utm_campaign=gbp_nishinomiya"],
  ["a2f305f4-line_msg-202601", "https://timerex.net/s/SOCIALSQUARE/a2f305f4?utm_source=line&utm_medium=messaging&utm_campaign=202601_suizenji"],
  ["cdca3ebd-flyer-202608-spring_flyer", "https://timerex.net/s/SOCIALSQUARE/cdca3ebd?utm_source=flyer&utm_medium=offline&utm_campaign=202608_nishinomiya&utm_content=spring_flyer"],
];
let okOld = 0;
for (const [c, want] of oldCases) { const g = X.decodeCode(c); if (g && g.url === want) okOld++; else fail("旧形式", c, "→", g && g.url); }
console.log(`[4] 旧形式コードの互換    ${okOld}/${oldCases.length} 件`);

/* 5. 壊れたコードを拒否するか。誤った予約ページへ飛ばすのが最悪の事故 */
const bad = ["nik-ml-2613", "nik-ml-0000", "cdca3ebd-mailmag-202613", "nik-gb-junk",
  "nig-gb", "nik-zz-2608", "zzz-ml-2608", "", "nik", "cdca3ebd-mailmag-2608"];
let rej = 0;
for (const c of bad) {
  let r = null;
  try { r = X.decodeCode(c); } catch (e) { r = "例外:" + e.message; }
  if (r === null) rej++; else fail("拒否されず", JSON.stringify(c), "→", (r && r.url) || r);
}
console.log(`[5] 壊れたコードの拒否    ${rej}/${bad.length} 件`);

/* 6. すでに配った短縮コードが、いまも同じ予約ページに解決するか。
      [2] の往復検査は encodeCode と decodeCode を突き合わせるだけなので、
      辞書の code を書き換えると両方が同時に変わって素通りしてしまう。
      ここは凍結した実コードを直接 decodeCode に渡すので、code の書き換えを検知できる。 */
const codeGolden = readGolden("tools/expected-codes.tsv", GOLDEN_CODES, r => r[0]);
let liveNg = 0;
for (const [code, want] of codeGolden) {
  let got = null;
  try { got = X.decodeCode(code); } catch (e) { got = null; }
  if (!got || got.url !== want) {
    liveNg++;
    if (liveNg <= 3) fail("配布済みコードが解決できない", code, "→", got ? got.url : "null", "\n     期待:", want);
  }
}
console.log(`[6] 配布済みコードの解決  ${codeGolden.length - liveNg}/${codeGolden.length} 件`);

console.log(ng === 0 ? "\n全項目OK" : `\n${ng} 件の問題あり`);
process.exit(ng === 0 ? 0 : 1);
