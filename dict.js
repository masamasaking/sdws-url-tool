/* ===========================================================
   辞書と組み立てルールの唯一の正。index.html と r/index.html が共有する。
   ここを更新すれば、生成・ルール表示・短縮URLの転送先が同時に変わる。
   （2026-08-13 index.html から切り出し。値は一切変更していない）
   =========================================================== */

/* 短縮URLの土台。ドメインを変えるときはここだけ差し替える。
   2026-08-14 に SDWS の独自サブドメイン s.sdws.jp へ切り替えた
   （DNSは sdws.jp 側で CNAME → masamasaking.github.io を設定済み）。
   コードは # ではなくクエリに置く。メールのURL書き換え（Outlook SafeLinks 等）で
   # 以降が落ちることがあり、落ちるとコードを復元できないため。 */
const REDIRECT_BASE = "https://s.sdws.jp/r/?c=";

/* 予約slugは 2026-06-30 にTimeRex管理画面から取得した実値。
   campaign用ローマ字は候補者マスター config タブと一致（2026-07-14時点の確定値）。 */

const TIMEREX_BASE = "https://timerex.net/s/SOCIALSQUARE";

const CHANNELS = [
  { key:"flyer", code:"fl",     group:"よく使う", label:"チラシ・パンフレットに印刷する",
    source:"flyer",       medium:"offline",     hint:"ポスティング・設置パンフ・QR印刷物" },
  { key:"mailmag", code:"ml",   group:"よく使う", label:"メールで送る",
    source:"mailmagazine", medium:"email",      hint:"Benchmark配信・個別メール" },
  { key:"line_msg", code:"lm",  group:"よく使う", label:"LINEで個別に送る",
    source:"line",        medium:"messaging",   hint:"担当者から候補者へ個別に送付" },
  { key:"gbp", code:"gb",       group:"よく使う", label:"Googleビジネスプロフィールに登録する",
    source:"gbp",         medium:"referral",    campaignPrefix:"gbp",
    hint:"GBPのWebサイトリンク・予約リンク" },

  { key:"sns_ig", code:"ig",    group:"SNS・公式アカウント", label:"Instagramに投稿する",
    source:"instagram",   medium:"social",      hint:"通常投稿・プロフィールリンク" },
  { key:"sns_fb", code:"fb",    group:"SNS・公式アカウント", label:"Facebookに投稿する",
    source:"facebook",    medium:"social",      hint:"通常投稿" },
  { key:"sns_x", code:"sx",     group:"SNS・公式アカウント", label:"Xに投稿する",
    source:"x",           medium:"social",      hint:"通常投稿" },
  { key:"sns_th", code:"th",    group:"SNS・公式アカウント", label:"Threadsに投稿する",
    source:"threads",     medium:"social",      hint:"通常投稿・プロフィールリンク" },
  { key:"line_bc", code:"lb",   group:"SNS・公式アカウント", label:"LINE公式アカウントで配信する",
    source:"line",        medium:"broadcast",   hint:"一斉配信。個別送付とは分けて計測する" },

  { key:"ad_search", code:"pg", group:"広告（マーケ担当が使用）", label:"検索広告の遷移先にする",
    source:"google",      medium:"cpc",         hint:"Google検索広告" },
  { key:"ad_meta", code:"pm",   group:"広告（マーケ担当が使用）", label:"Meta広告（Facebook・Instagram）の遷移先にする",
    source:"meta",        medium:"paid_social", hint:"両面に配信されるため meta で受ける" },
  { key:"ad_x", code:"px",      group:"広告（マーケ担当が使用）", label:"X広告の遷移先にする",
    source:"x",           medium:"paid_social", hint:"未稼働。枠のみ用意" },
  { key:"ad_line", code:"pl",   group:"広告（マーケ担当が使用）", label:"LINE広告の遷移先にする",
    source:"line",        medium:"paid_social", hint:"未稼働。枠のみ用意" },

  { key:"branch", code:"br",    group:"その他", label:"上のどれでもない（対面・口頭で伝える等）",
    source:"branch",      medium:"offline",     campaignPrefix:"branch",
    hint:"最終手段。上に当てはまるものがあればそちらを選ぶ" },

  /* 2026-11-12 追加：問い合わせ後のステップメール（メルマガとは別に計測する）。
     配信タイミングごとに別チャネルにして、選び忘れが起きないようにする。
     source/medium は4通で共通、タイミングは utm_content の先頭（contentTag）で分ける。
     areaOnly：宛先は拠点ではなくエリア（下の AREAS）に限る。
     code は3文字にして、既存の2文字チャネルcodeと形の上でも重ならないようにした。 */
  { key:"stepmail_d00", code:"s00", group:"ステップメール（問い合わせ後・エリア宛て）",
    label:"ステップメール：直後の通", source:"stepmail", medium:"email",
    contentTag:"d00", areaOnly:true, hint:"問い合わせ直後に届く1通目。拠点ではなくエリアを選ぶ" },
  { key:"stepmail_d03", code:"s03", group:"ステップメール（問い合わせ後・エリア宛て）",
    label:"ステップメール：3日後の通", source:"stepmail", medium:"email",
    contentTag:"d03", areaOnly:true, hint:"問い合わせ3日後の通。拠点ではなくエリアを選ぶ" },
  { key:"stepmail_d07", code:"s07", group:"ステップメール（問い合わせ後・エリア宛て）",
    label:"ステップメール：7日後の通", source:"stepmail", medium:"email",
    contentTag:"d07", areaOnly:true, hint:"問い合わせ7日後の通。拠点ではなくエリアを選ぶ" },
  { key:"stepmail_d14", code:"s14", group:"ステップメール（問い合わせ後・エリア宛て）",
    label:"ステップメール：14日後の通", source:"stepmail", medium:"email",
    contentTag:"d14", areaOnly:true, hint:"問い合わせ14日後の通（送るかは未決）。拠点ではなくエリアを選ぶ" },
];

const LOCATIONS = [
  { label:"秋田山王",   roma:"akita_sanno", code:"as",
    bookings:[ {type:"見学", code:"k", id:"3544f412"},
               {type:"個別ご相談会", code:"s", id:"165b101b"} ] },
  { label:"秋田駅前",   roma:"akita_ekimae", code:"ae",
    bookings:[ {type:"見学", code:"k", id:"58db8a18"},
               {type:"個別ご相談会", code:"s", id:"798b74e2"} ] },
  { label:"内郷",       roma:"uchigo", code:"uc",
    bookings:[ {type:"見学", code:"k", id:"7ce796e8"},
               {type:"個別ご相談会", code:"s", id:"37c3309b"} ] },
  { label:"上荒川",     roma:"kamiarakawa", code:"ka",
    bookings:[ {type:"見学", code:"k", id:"84f41484"},
               {type:"個別ご相談会", code:"s", id:"842e53d1"} ] },
  { label:"郡山",       roma:"koriyama", code:"ko",
    bookings:[ {type:"見学", code:"k", id:"9a9109c3"},
               {type:"個別ご相談会", code:"s", id:"e40f9b90"} ] },
  { label:"郡山駅前",   roma:"koriyama_ekimae", code:"ke",
    bookings:[ {type:"見学", code:"k", id:"fb613951"},
               {type:"個別ご相談会", code:"s", id:"b1dfdf23"} ] },
  { label:"草加谷塚",   roma:"soka_yatsuka", code:"sy",
    bookings:[ {type:"見学", code:"k", id:"3cc40556"},
               {type:"個別ご相談会", code:"s", id:"0c2c466c"} ] },
  { label:"西宮",       roma:"nishinomiya", code:"ni",
    bookings:[ {type:"見学", code:"k", id:"cdca3ebd"},
               {type:"個別ご相談会", code:"s", id:"dd974f49"} ] },
  { label:"尼崎",       roma:"amagasaki", code:"am",
    bookings:[ {type:"見学", code:"k", id:"4414884d"},
               {type:"個別ご相談会", code:"s", id:"c476c2a7"} ] },
  { label:"上熊本",     roma:"kamikumamoto", code:"km",
    bookings:[ {type:"見学", code:"k", id:"4cf8cda5"},
               {type:"個別ご相談会", code:"s", id:"2c076df4"} ] },
  { label:"上乃裏",     roma:"kaminoura", code:"kn",
    bookings:[ {type:"見学", code:"k", id:"baf154a0"},
               {type:"個別ご相談会", code:"s", id:"989ca075"} ] },
  { label:"水前寺",     roma:"suizenji", code:"sz",
    bookings:[ {type:"見学", code:"k", id:"a2f305f4"},
               {type:"個別ご相談会", code:"s", id:"d2123a2d"} ] },
];

/* ===========================================================
   エリア（2026-11-12 追加。ステップメール専用の宛先）
   TimeRex のルーティングURL（/r/）で、開いた人がエリア内の拠点を選んで予約へ進む。
   値は 2026-11-12 SDWs側から受領（Linear MSK-315 に記録）。
   関東は草加谷塚のみのためルーティングを作らず、草加谷塚の見学URL（/s/）をそのまま使う。

   - roma に "area_" を付ける：campaign が 年月_area_kansai になり、
     同名の拠点（郡山＝koriyama）の campaign と混ざらない。
   - code は4文字（ar＋2字）：拠点+予約タイプの3文字codeと長さで必ず異なる。
     CODE_INDEX の重複検査には同じ表で載せるので、万一重なっても全停止で気づける。
   - bySlug（旧形式の索引）には載せない：関東の 3cc40556 は草加谷塚の見学slugと
     同じ値なので、載せると重複扱いで索引ごと止まる。エリアに旧形式の配布物は無い。
   =========================================================== */
const TIMEREX_ROUTE_BASE = "https://timerex.net/r/SOCIALSQUARE";

const AREAS = [
  { label:"熊本エリア", roma:"area_kumamoto", code:"arkm", isArea:true,
    bookings:[ {type:"見学（エリア内の拠点を選ぶ）", code:"", id:"4808144c", base:TIMEREX_ROUTE_BASE} ] },
  { label:"いわきエリア", roma:"area_iwaki", code:"ariw", isArea:true,
    bookings:[ {type:"見学（エリア内の拠点を選ぶ）", code:"", id:"b0ba6691", base:TIMEREX_ROUTE_BASE} ] },
  { label:"関西エリア", roma:"area_kansai", code:"arks", isArea:true,
    bookings:[ {type:"見学（エリア内の拠点を選ぶ）", code:"", id:"e0417424", base:TIMEREX_ROUTE_BASE} ] },
  { label:"秋田エリア", roma:"area_akita", code:"arak", isArea:true,
    bookings:[ {type:"見学（エリア内の拠点を選ぶ）", code:"", id:"a43a2786", base:TIMEREX_ROUTE_BASE} ] },
  { label:"郡山エリア", roma:"area_koriyama", code:"arko", isArea:true,
    bookings:[ {type:"見学（エリア内の拠点を選ぶ）", code:"", id:"d30355d1", base:TIMEREX_ROUTE_BASE} ] },
  { label:"関東エリア（草加谷塚）", roma:"area_kanto", code:"arkt", isArea:true,
    bookings:[ {type:"見学（草加谷塚）", code:"", id:"3cc40556", base:TIMEREX_BASE} ] },
];

/* 遷移先。既存の拠点は base を持たないので従来どおり TIMEREX_BASE/slug になる */
function destOf(bk){ return `${bk.base || TIMEREX_BASE}/${bk.id}`; }

/* エリアはステップメール専用、ステップメールはエリア専用。
   既存チャネル×既存拠点は常に true（どちらのフラグも持たない）。 */
function pairAllowed(loc, ch){ return !!loc.isArea === !!ch.areaOnly; }

/* utm_content。contentTag を持つチャネル（ステップメール）は配信タイミングを先頭に付ける。
   既存チャネルは手入力の補足そのまま（従来どおり）。 */
function contentOf(ch, content){
  if(!ch.contentTag) return content;
  return content ? `${ch.contentTag}_${content}` : ch.contentTag;
}

/* ===========================================================
   参考：採用関連フォルダのslug（採用PR用・集客ツールでは未使用）
   カジュアル面談 草加谷塚:a38e57c7 西宮:3208600b 上荒川:c272f4e3
     上乃裏:bd277738 尼崎:f22f34d4 秋田駅前:92470682 共通(大森):e5c196f7
   一次選考 上熊本:49504872 上荒川:13a11c98 西宮:e036116c 尼崎:7221c0fd
     秋田駅前:94e0ac3e 上乃裏:57549a1d オファー共通:c4652c5b 一次共通:5db78f08
   見学(採用) 郡山:b8f3b246 兵庫(西宮):5801f3bb 秋田(駅前):c37629b0
     熊本(上熊本):d7eacf68 熊本2(上乃裏):02475a02
   フリー テスト:42ce31a0 西宮面談(小松):4d173e54
   =========================================================== */

/* 常設導線（campaignPrefix あり）は 媒体_拠点、都度導線は 年月_拠点 */
function campaignOf(loc, ch, ym){
  return ch.campaignPrefix
    ? `${ch.campaignPrefix}_${loc.roma}`
    : `${ym}_${loc.roma}`;
}

/* ===========================================================
   短縮コード：<拠点2字+予約タイプ1字>-<チャネル2字>-<年月4字>[-<補足>]
   例 nik-ml-2608 ＝ 西宮・見学・メール・2026年8月

   上の code は固定値。配列の並び順から作らないので、あとで辞書に拠点や
   チャネルを足しても、すでに配布したURLの行き先は変わらない
   （印刷物・送信済みリンクの保護）。**一度振った code は変えない・使い回さない。**
   常設導線（GBP・拠点手渡し）は年月を持たないので、その枠ごと落とす。

   2026-08-14 以前に発行した長い形式（予約slug-チャネルkey-年月6字）も
   decodeCode 側で受け続ける。

   年は下2桁しか持たないので、扱えるのは 2000〜2099年。
   =========================================================== */

function encodeCode(loc, bk, ch, ym, content){
  /* ym は "2026-08" 形式でも "202608" でも来るので、末尾4桁（YYMM）だけ使う */
  const ym4 = ch.campaignPrefix ? "" : String(ym || "").replace("-", "").slice(2);
  const parts = [loc.code + bk.code, ch.code, ym4];
  if(content) parts.push(encodeURIComponent(content));
  while(parts.length > 2 && parts[parts.length-1] === "") parts.pop();
  return parts.join("-");
}

/* ?c= を優先し、古い #コード 形式のURLも受ける（配布済みリンクを切らないため）。
   ここで percent-encode を解く。decodeCode は「復号済みのコード」を受け取る前提で、
   二重に解かない（補足に % が入ると URIError で転送が止まるため）。 */
function codeFromUrl(href){
  const u = new URL(href);
  return u.searchParams.get("c") || decodeURIComponent(u.hash.replace(/^#/, ""));
}

/* 辞書の索引。code が重複していたら索引ごと無効にする。
   重複を放置すると、配布済みURLの行き先が黙って別拠点に変わる。
   黙って誤着地させるより、全部止めて気づかせるほうが被害が小さい。 */
const CODE_INDEX = (function(){
  const byCode = new Map(), bySlug = new Map(), chByCode = new Map(), chByKey = new Map();
  let ok = true;
  const put = (m, k, v) => { if(m.has(k)) ok = false; else m.set(k, v); };
  LOCATIONS.forEach(l => l.bookings.forEach(b => {
    put(byCode, l.code + b.code, { loc:l, bk:b });
    put(bySlug, b.id, { loc:l, bk:b });
  }));
  /* エリアは byCode にだけ載せる（拠点codeとの衝突も同じ表で検出する）。bySlug に載せない理由は AREAS の注記 */
  AREAS.forEach(l => l.bookings.forEach(b => put(byCode, l.code + b.code, { loc:l, bk:b })));
  CHANNELS.forEach(c => { put(chByCode, c.code, c); put(chByKey, c.key, c); });
  return { ok, byCode, bySlug, chByCode, chByKey };
})();

/* 転送先は必ず辞書から組み立てる。コードの中身をURLとして扱わないので
   任意の外部サイトへ飛ばされる余地はない。 */
function decodeCode(code){
  if(!CODE_INDEX.ok) return null;
  const p = String(code || "").split("-");
  const content = p.length > 3 ? p.slice(3).join("-") : "";
  /* 先頭が8桁の16進なら旧形式（予約slug-チャネルkey-年月6字） */
  const isOld = /^[0-9a-f]{8}$/.test(p[0] || "");
  const ch = isOld ? CODE_INDEX.chByKey.get(p[1]) : CODE_INDEX.chByCode.get(p[1]);
  const hit = isOld ? CODE_INDEX.bySlug.get(p[0]) : CODE_INDEX.byCode.get(p[0]);
  if(!ch || !hit) return null;
  const loc = hit.loc, bk = hit.bk;
  if(!pairAllowed(loc, ch)) return null;  /* エリア×既存チャネル、拠点×ステップメールは発行しない組み合わせ */
  /* 旧は 202608、新は 2608。内部では6桁に揃える。
     月を検証しないと、崩れたURLが 202613 のような存在しない月のまま転送されてしまう。 */
  const raw = p[2] || "";
  if(ch.campaignPrefix){
    if(raw !== "") return null;           /* 常設導線に年月枠は無い */
  }else{
    const pat = isOld ? /^\d{4}(0[1-9]|1[0-2])$/ : /^\d{2}(0[1-9]|1[0-2])$/;
    if(!pat.test(raw)) return null;
  }
  const ym = ch.campaignPrefix ? "" : (isOld ? raw : "20" + raw);
  const params = new URLSearchParams({
    utm_source: ch.source, utm_medium: ch.medium, utm_campaign: campaignOf(loc, ch, ym),
  });
  const uc = contentOf(ch, content);
  if(uc) params.set("utm_content", uc);
  return { loc, bk, ch, url:`${destOf(bk)}?${params.toString()}` };
}
