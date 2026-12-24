// The standard readings of numbers with counters, written out: what is scored must not come from the rules the
// package uses.
const kanji = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
const wide = (n) => String(n).replace(/\d/g, (d) => String.fromCharCode(d.charCodeAt(0) + 0xfee0));
// Each line: counter, a sentence with _ for the number and counter, then the readings of 1 to 10. "/" joins two.
const counters = `
本|鉛筆を_ください|いっぽん にほん さんぼん よんほん ごほん ろっぽん ななほん はっぽん/はちほん きゅうほん じゅっぽん/じっぽん
匹|犬が_いる|いっぴき にひき さんびき よんひき ごひき ろっぴき ななひき はっぴき/はちひき きゅうひき じゅっぴき/じっぴき
杯|水を_飲んだ|いっぱい にはい さんばい よんはい ごはい ろっぱい ななはい はっぱい/はちはい きゅうはい じゅっぱい/じっぱい
個|りんごを_買う|いっこ にこ さんこ よんこ ごこ ろっこ ななこ はっこ/はちこ きゅうこ じゅっこ/じっこ
回|もう_やった|いっかい にかい さんかい よんかい ごかい ろっかい ななかい はちかい/はっかい きゅうかい じゅっかい/じっかい
階|会場は_です|いっかい にかい さんがい/さんかい よんかい ごかい ろっかい ななかい はちかい/はっかい きゅうかい じゅっかい/じっかい
軒|隣の_先まで|いっけん にけん さんげん/さんけん よんけん ごけん ろっけん ななけん はっけん/はちけん きゅうけん じゅっけん/じっけん
足|靴下を_もらった|いっそく にそく さんぞく/さんそく よんそく ごそく ろくそく ななそく はっそく きゅうそく じゅっそく/じっそく
冊|本を_借りた|いっさつ にさつ さんさつ よんさつ ごさつ ろくさつ ななさつ はっさつ きゅうさつ じゅっさつ/じっさつ
歳|娘は_です|いっさい にさい さんさい よんさい ごさい ろくさい ななさい はっさい きゅうさい じゅっさい/じっさい
点|テストで_取った|いってん にてん さんてん よんてん ごてん ろくてん ななてん はってん きゅうてん じゅってん/じってん
分|あと_で着く|いっぷん にふん さんぷん よんぷん/よんふん ごふん ろっぷん ななふん はっぷん/はちふん きゅうふん じゅっぷん/じっぷん
秒|残り_です|いちびょう にびょう さんびょう よんびょう ごびょう ろくびょう ななびょう はちびょう きゅうびょう じゅうびょう
枚|切符を_買った|いちまい にまい さんまい よんまい ごまい ろくまい ななまい はちまい きゅうまい じゅうまい
台|車が_止まっている|いちだい にだい さんだい よんだい ごだい ろくだい ななだい はちだい きゅうだい じゅうだい
人|子供が_来た|ひとり ふたり さんにん よにん ごにん ろくにん しちにん/ななにん はちにん きゅうにん/くにん じゅうにん
円|お釣りは_です|いちえん にえん さんえん よえん ごえん ろくえん ななえん はちえん きゅうえん じゅうえん
年|それから_たった|いちねん にねん さんねん よねん ごねん ろくねん しちねん/ななねん はちねん きゅうねん/くねん じゅうねん
週間|旅行は_です|いっしゅうかん にしゅうかん さんしゅうかん よんしゅうかん ごしゅうかん ろくしゅうかん ななしゅうかん はっしゅうかん きゅうしゅうかん じゅっしゅうかん/じっしゅうかん
ヶ月|期間は_です|いっかげつ にかげつ さんかげつ よんかげつ ごかげつ ろっかげつ ななかげつ はちかげつ/はっかげつ きゅうかげつ じゅっかげつ/じっかげつ
番|出口は_です|いちばん にばん さんばん よんばん ごばん ろくばん ななばん はちばん きゅうばん じゅうばん
つ|ケーキを_ください|ひとつ ふたつ みっつ よっつ いつつ むっつ ななつ やっつ ここのつ
`;
const alternatives = (reading) => reading.replaceAll("/", ",");

export function counted() {
  const out = [];
  for (const line of counters.trim().split("\n")) {
    const [counter, sentence, list] = line.split("|");
    list.split(" ").forEach((reading, i) => {
      const n = i + 1;
      out.push(["counter", sentence.replace("_", `{${kanji[n]}${counter}|${alternatives(reading)}}`)]);
      if (counter !== "つ") {
        const digits = n % 3 === 0 ? wide(n) : String(n);
        out.push(["counter", sentence.replace("_", `{${digits}${counter}|${alternatives(reading)}}`)]);
      }
    });
  }
  out.push(["counter", "来月{二十歳|はたち}になる"], ["counter", "{20歳|はたち,にじゅっさい,にじっさい}の誕生日"]);
  return out;
}

const dayNames = `ついたち ふつか みっか よっか いつか むいか なのか ようか ここのか とおか じゅういちにち じゅうににち じゅうさんにち
じゅうよっか じゅうごにち じゅうろくにち じゅうしちにち じゅうはちにち じゅうくにち はつか にじゅういちにち にじゅうににち
にじゅうさんにち にじゅうよっか にじゅうごにち にじゅうろくにち にじゅうしちにち にじゅうはちにち にじゅうくにち
さんじゅうにち さんじゅういちにち`.split(/\s+/);
const kanjiNumber = (n) => (n <= 10 ? kanji[n] : `${n >= 20 ? kanji[Math.floor(n / 10)] : ""}十${n % 10 ? kanji[n % 10] : ""}`);
const monthNames = "いちがつ にがつ さんがつ しがつ ごがつ ろくがつ しちがつ はちがつ くがつ じゅうがつ じゅういちがつ じゅうにがつ".split(" ");

export function days() {
  const out = [];
  dayNames.forEach((reading, i) => {
    const n = i + 1;
    const month = (i % 12) + 1;
    out.push(["date", `{${month}月|${monthNames[month - 1]}}{${n}日|${reading}}に会いましょう`]);
    // 一日 alone is also a whole day.
    if (n > 1) out.push(["date", `締め切りは{${kanjiNumber(n)}日|${reading}}です`]);
  });
  out.push(["date", "明日は{二日|ふつか}です"], ["date", "{一月|いちがつ}{一日|ついたち}は休みだ"]);
  out.push(["date", "{一日|いちにち}中寝ていた"], ["date", "来月の{一日|ついたち}から始まる"]);
  return out;
}

export function months() {
  return monthNames.flatMap((reading, i) => [
    ["date", `{${kanjiNumber(i + 1)}月|${reading}}は忙しい`],
    ["date", `{${i + 1}月|${reading}}の予定を教えて`],
  ]);
}

export function weekdays() {
  const list = "月げつ 火か 水すい 木もく 金きん 土ど 日にち".split(" ");
  return list.flatMap((w) => [
    ["date", `{${w[0]}曜日|${w.slice(1)}ようび}は空いています`],
    ["date", `次の{${w[0]}曜|${w.slice(1)}よう}に行く`],
  ]);
}

const hours = "いちじ にじ さんじ よじ ごじ ろくじ しちじ/ななじ はちじ くじ じゅうじ じゅういちじ じゅうにじ".split(" ");
const minutes = {
  5: "ごふん",
  10: "じゅっぷん/じっぷん",
  15: "じゅうごふん",
  20: "にじゅっぷん/にじっぷん",
  30: "さんじゅっぷん/さんじっぷん",
  45: "よんじゅうごふん",
};

export function times() {
  const out = [];
  hours.forEach((reading, i) => {
    const h = i + 1;
    out.push(["time", `{${h}時|${alternatives(reading)}}に起きる`]);
    out.push(["time", `{${kanjiNumber(h)}時|${alternatives(reading)}}半に集合`]);
    const [m, said] = Object.entries(minutes)[i % 6];
    out.push(["time", `電車は{${h}時|${alternatives(reading)}}{${m}分|${alternatives(said)}}に出る`]);
  });
  return out;
}

const amounts = `10 じゅうえん|50 ごじゅうえん|100 ひゃくえん|120 ひゃくにじゅうえん|300 さんびゃくえん|400 よんひゃくえん
500 ごひゃくえん|600 ろっぴゃくえん|800 はっぴゃくえん|980 きゅうひゃくはちじゅうえん|1000 せんえん|1500 せんごひゃくえん
2000 にせんえん|3000 さんぜんえん|3800 さんぜんはっぴゃくえん|4000 よんせんえん|5000 ごせんえん|8000 はっせんえん
10000 いちまんえん|12000 いちまんにせんえん|50000 ごまんえん|100000 じゅうまんえん|1000000 ひゃくまんえん
324 さんびゃくにじゅうよえん|2400 にせんよんひゃくえん|6700 ろくせんななひゃくえん`.split(/[|\n]/);

export function money() {
  return amounts.flatMap((pair, i) => {
    const [n, reading] = pair.split(" ");
    const written = i % 2 ? Number(n).toLocaleString("en-US") : n;
    return [
      ["money", `これは{${written}円|${reading}}です`],
      ["money", `{${written}円|${reading}}払いました`],
    ];
  }).concat([
    ["money", "予算は{三万円|さんまんえん}だ"],
    ["money", "{五百円|ごひゃくえん}玉を拾った"],
    ["money", "{千円|せんえん}札しかない"],
    ["money", "家賃は{8万円|はちまんえん}です"],
    ["money", "{一億円|いちおくえん}の宝くじ"],
  ]);
}

export function hundreds() {
  const list = `百 ひゃく|二百 にひゃく|三百 さんびゃく|四百 よんひゃく|五百 ごひゃく|六百 ろっぴゃく|七百 ななひゃく|八百 はっぴゃく/やお
九百 きゅうひゃく|千 せん|三千 さんぜん|八千 はっせん|一万 いちまん|三百五十 さんびゃくごじゅう|千二百 せんにひゃく`.split(/[|\n]/);
  return list.flatMap((pair) => {
    const [written, reading] = pair.split(" ");
    return [
      ["counter", `全部で{${written}人|${reading.split("/").map((r) => `${r}にん`)}}います`],
      ["counter", `距離は約{${written}|${alternatives(reading)}}メートル`],
    ];
  });
}
