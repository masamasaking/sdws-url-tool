/* ステップメール×エリアの発行例を一覧で出す。node tools/stepmail-examples.mjs [年月 例 2026-11]
   発行（encodeCode）→ 短縮URL → 復号（codeFromUrl→decodeCode）の順に実際の関数を通し、
   転送先が要件書のエリアURL＋UTMと一致するかを行ごとに OK/NG で出す。
   本人が公開前に目で確認するための表。ネットワークには触らない。 */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ctx = { URLSearchParams, URL, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "dict.js"), "utf8") +
  "\n;globalThis.__x={AREAS,CHANNELS,encodeCode,decodeCode,codeFromUrl,REDIRECT_BASE};", ctx);
const X = ctx.__x;

/* 要件書の値（dict.js とは独立に持つ） */
const AREA_DEST = {
  area_kumamoto: "https://timerex.net/r/SOCIALSQUARE/4808144c",
  area_iwaki:    "https://timerex.net/r/SOCIALSQUARE/b0ba6691",
  area_kansai:   "https://timerex.net/r/SOCIALSQUARE/e0417424",
  area_akita:    "https://timerex.net/r/SOCIALSQUARE/a43a2786",
  area_koriyama: "https://timerex.net/r/SOCIALSQUARE/d30355d1",
  area_kanto:    "https://timerex.net/s/SOCIALSQUARE/3cc40556",
};
const ym = process.argv[2] || "2026-11";
const ym6 = ym.replace("-", "");
const steps = X.CHANNELS.filter(c => c.areaOnly);
let ng = 0, n = 0;
const out = ["エリア\tタイミング\t補足\t短縮URL\t復号した転送先\t判定"];
for (const a of X.AREAS) for (const ch of steps) for (const content of ["", "v1"]) {
  /* 補足ありは代表として関西×3日後だけ出す */
  if (content && !(a.roma === "area_kansai" && ch.contentTag === "d03")) continue;
  const bk = a.bookings[0];
  const short = X.REDIRECT_BASE + X.encodeCode(a, bk, ch, ym, content);
  const hit = X.decodeCode(X.codeFromUrl(short));
  const p = new URLSearchParams({ utm_source: "stepmail", utm_medium: "email", utm_campaign: `${ym6}_${a.roma}` });
  p.set("utm_content", content ? `${ch.contentTag}_${content}` : ch.contentTag);
  const want = `${AREA_DEST[a.roma]}?${p}`;
  const ok = !!hit && hit.url === want;
  n++; if (!ok) ng++;
  out.push([a.label, ch.label.replace("ステップメール：", ""), content || "-", short, hit ? hit.url : "null", ok ? "OK" : "NG 期待:" + want].join("\t"));
}
console.log(out.join("\n"));
console.log(`\n${n} 件 / NG ${ng} 件`);
process.exit(ng ? 1 : 0);
