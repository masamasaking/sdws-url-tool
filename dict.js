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
  { key:"flyer",     group:"よく使う", label:"チラシ・パンフレットに印刷する",
    source:"flyer",       medium:"offline",     hint:"ポスティング・設置パンフ・QR印刷物" },
  { key:"mailmag",   group:"よく使う", label:"メールで送る",
    source:"mailmagazine", medium:"email",      hint:"Benchmark配信・個別メール" },
  { key:"line_msg",  group:"よく使う", label:"LINEで個別に送る",
    source:"line",        medium:"messaging",   hint:"担当者から候補者へ個別に送付" },
  { key:"gbp",       group:"よく使う", label:"Googleビジネスプロフィールに登録する",
    source:"gbp",         medium:"referral",    campaignPrefix:"gbp",
    hint:"GBPのWebサイトリンク・予約リンク" },

  { key:"sns_ig",    group:"SNS・公式アカウント", label:"Instagramに投稿する",
    source:"instagram",   medium:"social",      hint:"通常投稿・プロフィールリンク" },
  { key:"sns_fb",    group:"SNS・公式アカウント", label:"Facebookに投稿する",
    source:"facebook",    medium:"social",      hint:"通常投稿" },
  { key:"sns_x",     group:"SNS・公式アカウント", label:"Xに投稿する",
    source:"x",           medium:"social",      hint:"通常投稿" },
  { key:"line_bc",   group:"SNS・公式アカウント", label:"LINE公式アカウントで配信する",
    source:"line",        medium:"broadcast",   hint:"一斉配信。個別送付とは分けて計測する" },

  { key:"ad_search", group:"広告（マーケ担当が使用）", label:"検索広告の遷移先にする",
    source:"google",      medium:"cpc",         hint:"Google検索広告" },
  { key:"ad_meta",   group:"広告（マーケ担当が使用）", label:"Meta広告（Facebook・Instagram）の遷移先にする",
    source:"meta",        medium:"paid_social", hint:"両面に配信されるため meta で受ける" },
  { key:"ad_x",      group:"広告（マーケ担当が使用）", label:"X広告の遷移先にする",
    source:"x",           medium:"paid_social", hint:"未稼働。枠のみ用意" },
  { key:"ad_line",   group:"広告（マーケ担当が使用）", label:"LINE広告の遷移先にする",
    source:"line",        medium:"paid_social", hint:"未稼働。枠のみ用意" },

  { key:"branch",    group:"その他", label:"上のどれでもない（対面・口頭で伝える等）",
    source:"branch",      medium:"offline",     campaignPrefix:"branch",
    hint:"最終手段。上に当てはまるものがあればそちらを選ぶ" },
];

const LOCATIONS = [
  { label:"秋田山王",   roma:"akita_sanno",
    bookings:[ {type:"見学", id:"3544f412"},
               {type:"個別ご相談会", id:"165b101b"} ] },
  { label:"秋田駅前",   roma:"akita_ekimae",
    bookings:[ {type:"見学", id:"58db8a18"},
               {type:"個別ご相談会", id:"798b74e2"} ] },
  { label:"内郷",       roma:"uchigo",
    bookings:[ {type:"見学", id:"7ce796e8"},
               {type:"個別ご相談会", id:"37c3309b"} ] },
  { label:"上荒川",     roma:"kamiarakawa",
    bookings:[ {type:"見学", id:"84f41484"},
               {type:"個別ご相談会", id:"842e53d1"} ] },
  { label:"郡山",       roma:"koriyama",
    bookings:[ {type:"見学", id:"9a9109c3"},
               {type:"個別ご相談会", id:"e40f9b90"} ] },
  { label:"郡山駅前",   roma:"koriyama_ekimae",
    bookings:[ {type:"見学", id:"fb613951"},
               {type:"個別ご相談会", id:"b1dfdf23"} ] },
  { label:"草加谷塚",   roma:"soka_yatsuka",
    bookings:[ {type:"見学", id:"3cc40556"},
               {type:"個別ご相談会", id:"0c2c466c"} ] },
  { label:"西宮",       roma:"nishinomiya",
    bookings:[ {type:"見学", id:"cdca3ebd"},
               {type:"個別ご相談会", id:"dd974f49"} ] },
  { label:"尼崎",       roma:"amagasaki",
    bookings:[ {type:"見学", id:"4414884d"},
               {type:"個別ご相談会", id:"c476c2a7"} ] },
  { label:"上熊本",     roma:"kamikumamoto",
    bookings:[ {type:"見学", id:"4cf8cda5"},
               {type:"個別ご相談会", id:"2c076df4"} ] },
  { label:"上乃裏",     roma:"kaminoura",
    bookings:[ {type:"見学", id:"baf154a0"},
               {type:"個別ご相談会", id:"989ca075"} ] },
  { label:"水前寺",     roma:"suizenji",
    bookings:[ {type:"見学", id:"a2f305f4"},
               {type:"個別ご相談会", id:"d2123a2d"} ] },
];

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
   短縮コード：<予約slug>-<チャネルkey>-<年月>[-<補足>]
   配列の並び順ではなく slug と key で引くので、あとで辞書に項目を足しても
   すでに配布したURLの行き先は変わらない（印刷物・送信済みリンクの保護）。
   常設導線（GBP・拠点手渡し）は年月を持たないので、その枠は空になる。
   =========================================================== */

function encodeCode(bk, ch, ym, content){
  const parts = [bk.id, ch.key, ch.campaignPrefix ? "" : ym];
  if(content) parts.push(encodeURIComponent(content));
  while(parts.length > 2 && parts[parts.length-1] === "") parts.pop();
  return parts.join("-");
}

/* ?c= を優先し、古い #コード 形式のURLも受ける（配布済みリンクを切らないため）。 */
function codeFromUrl(href){
  const u = new URL(href);
  return u.searchParams.get("c") || decodeURIComponent(u.hash.replace(/^#/, ""));
}

/* 転送先は必ず辞書から組み立てる。コードの中身をURLとして扱わないので
   任意の外部サイトへ飛ばされる余地はない。 */
function decodeCode(code){
  const p = String(code || "").split("-");
  const ch = CHANNELS.find(c => c.key === p[1]);
  const ym = p[2] || "";
  const content = p.length > 3 ? decodeURIComponent(p.slice(3).join("-")) : "";
  let loc = null, bk = null;
  LOCATIONS.forEach(l => l.bookings.forEach(b => { if(b.id === p[0]){ loc = l; bk = b; } }));
  if(!ch || !loc || !bk) return null;
  if(!ch.campaignPrefix && !/^\d{6}$/.test(ym)) return null;
  const params = new URLSearchParams({
    utm_source: ch.source, utm_medium: ch.medium, utm_campaign: campaignOf(loc, ch, ym),
  });
  if(content) params.set("utm_content", content);
  return { loc, bk, ch, url:`${TIMEREX_BASE}/${bk.id}?${params.toString()}` };
}
