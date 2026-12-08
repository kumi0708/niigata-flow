// 人流データを生成するスクリプト
// 実行: node scripts/build-data.mjs
// 入力: data/census2020/*.csv（scripts/extract-census.py で e-Stat の Excel から作成）
// 出力: public/data/mobility.json
//
// データの区分
//   公式統計 : 人口・平日の市町村間移動（令和2年国勢調査 従業地・通学地集計の通勤・通学者数）
//   推計     : 休日の市町村間移動・季節変動（国土交通省「全国の人流オープンデータ」の
//              滞在人口の比率を、国勢調査の通勤・通学人数に掛けて求める）
//   デモ     : 時間帯プロファイル（表示用の仮定値。runtime 側で適用）
import fs from 'node:fs';

// 簡易 CSV 読み込み（カンマ・改行を含む値はない）
function readCsv(rel) {
  const [head, ...lines] = fs.readFileSync(new URL(rel, import.meta.url), 'utf8').trim().split(/\r?\n/);
  const cols = head.split(',');
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, k) => [cols[k], v])));
}
const census = Object.fromEntries(readCsv('../data/census2020/day-night.csv').map((r) => [r.code, r]));
const censusOD = readCsv('../data/census2020/od-commute.csv');

// 人流オープンデータ（市区町村単位発地別・昼の滞在人口）
// key: year|month|dayflag|code|from_area  dayflag 0=休日 1=平日
const stay = new Map();
for (const r of readCsv('../data/jinryu/stay-city.csv')) {
  if (r.timezone !== '0') continue; // 昼のみ
  stay.set(`${r.year}|${r.month}|${r.dayflag}|${r.code}|${r.from_area}`, Number(r.population));
}
const YEARS = ['2019', '2020', '2021'];
const MONTHS = Array.from({ length: 12 }, (_, k) => String(k + 1).padStart(2, '0'));
const stayOf = (y, m, flag, code, areas) => areas.reduce((a, fa) => a + (stay.get(`${y}|${m}|${flag}|${code}|${fa}`) ?? 0), 0);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const geo = JSON.parse(fs.readFileSync(new URL('../public/data/niigata-municipalities.geojson', import.meta.url)));

// 代表点は市役所・役場付近の概略座標（アーク・パーティクルの起点）
// 人口は国勢調査の CSV から読む（下の数値は使わない）
const MUNI = [
  ['15100', '新潟市', 'NIIGATA', 37.9161, 139.0364, 789275],
  ['15202', '長岡市', 'NAGAOKA', 37.4467, 138.8513, 266539],
  ['15204', '三条市', 'SANJO', 37.6366, 138.9617, 94642],
  ['15205', '柏崎市', 'KASHIWAZAKI', 37.3719, 138.559, 81526],
  ['15206', '新発田市', 'SHIBATA', 37.9478, 139.3273, 94927],
  ['15208', '小千谷市', 'OJIYA', 37.3143, 138.7951, 34096],
  ['15209', '加茂市', 'KAMO', 37.6662, 139.0401, 25262],
  ['15210', '十日町市', 'TOKAMACHI', 37.1276, 138.7559, 49820],
  ['15211', '見附市', 'MITSUKE', 37.531, 138.9128, 39404],
  ['15212', '村上市', 'MURAKAMI', 38.2239, 139.4802, 57418],
  ['15213', '燕市', 'TSUBAME', 37.673, 138.8824, 77201],
  ['15216', '糸魚川市', 'ITOIGAWA', 37.039, 137.8627, 40765],
  ['15217', '妙高市', 'MYOKO', 37.0253, 138.2537, 30383],
  ['15218', '五泉市', 'GOSEN', 37.7446, 139.1826, 47679],
  ['15222', '上越市', 'JOETSU', 37.1479, 138.2361, 188047],
  ['15223', '阿賀野市', 'AGANO', 37.8344, 139.226, 41430],
  ['15224', '佐渡市', 'SADO', 38.0183, 138.3681, 51492],
  ['15225', '魚沼市', 'UONUMA', 37.2301, 138.9615, 34407],
  ['15226', '南魚沼市', 'MINAMIUONUMA', 37.0655, 138.8762, 54945],
  ['15227', '胎内市', 'TAINAI', 38.0597, 139.4103, 27976],
  ['15307', '聖籠町', 'SEIRO', 37.9744, 139.2742, 13904],
  ['15342', '弥彦村', 'YAHIKO', 37.6918, 138.8546, 7795],
  ['15361', '田上町', 'TAGAMI', 37.6989, 139.0583, 11421],
  ['15385', '阿賀町', 'AGA', 37.6757, 139.4589, 10060],
  ['15405', '出雲崎町', 'IZUMOZAKI', 37.5306, 138.7096, 4104],
  ['15461', '湯沢町', 'YUZAWA', 36.9334, 138.8177, 7743],
  ['15482', '津南町', 'TSUNAN', 37.0124, 138.6574, 9123],
  ['15504', '刈羽村', 'KARIWA', 37.4227, 138.6224, 4415],
  ['15581', '関川村', 'SEKIKAWA', 38.089, 139.5634, 5267],
  ['15586', '粟島浦村', 'AWASHIMAURA', 38.4655, 139.254, 349],
];

// 球面上の多角形面積（km²）。簡略化した境界からの概算
const R = 6371.0088;
const rad = (d) => (d * Math.PI) / 180;
function ringArea(ring) {
  let s = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    s += rad(x2 - x1) * (2 + Math.sin(rad(y1)) + Math.sin(rad(y2)));
  }
  return Math.abs((s * R * R) / 2);
}
function featureArea(f) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  let a = 0;
  for (const p of polys) {
    a += ringArea(p[0]);
    for (let k = 1; k < p.length; k++) a -= ringArea(p[k]);
  }
  return a;
}
const areaByCode = Object.fromEntries(geo.features.map((f) => [f.properties.code, featureArea(f)]));


const municipalities = MUNI.map(([code, name, nameEn, lat, lon]) => {
  const c = census[code];
  if (!c) throw new Error(`国勢調査データに ${code} ${name} がありません`);
  return {
    code,
    name,
    nameEn,
    lat,
    lon,
    pop2020: Number(c.night), // 常住人口（夜間人口）
    areaKm2: Math.round(areaByCode[code] * 10) / 10,
    census: {
      day: Number(c.day), // 昼間人口
      outflow: Number(c.outflow), // 他市町村（県外含む）へ通勤・通学
      inflow: Number(c.inflow), // 他市町村（県外含む）から通勤・通学
      outPref: Number(c.out_pref), // うち県外へ
      inPref: Number(c.in_pref), // うち県外から
    },
  };
});
const idxOf = Object.fromEntries(municipalities.map((m, i) => [m.code, i]));

// 各市町村の「休日 ÷ 平日」の来訪者比（県内の他市町村から来た人の昼の滞在人口、3年36か月の合計で比較）
// 新潟市は区単位の集計を合算しているため、他区からの来訪者も含む（比率なので影響は小さい）
const holidayRatio = municipalities.map((m) => {
  let wd = 0;
  let hd = 0;
  for (const y of YEARS)
    for (const mo of MONTHS) {
      wd += stayOf(y, mo, '1', m.code, ['1']);
      hd += stayOf(y, mo, '0', m.code, ['1']);
    }
  // 来訪者が少なすぎて秘匿（10人未満）が多い場合は比率を使わない
  return wd < 2000 ? 1 : clamp(hd / wd, 0.3, 3);
});

// 季節係数：2019年（コロナ禍前）の月別来訪者（市外から来た人の合計）を 10 月 = 1 として表す
function seasonOf(flag) {
  return municipalities.map((m) => {
    const v = MONTHS.map((mo) => stayOf('2019', mo, flag, m.code, ['1', '2', '3']));
    const base = v[9];
    if (base < 500) return MONTHS.map(() => 1);
    return v.map((x) => Math.round(clamp(x / base, 0.2, 5) * 1000) / 1000);
  });
}

// 県外からの来訪者（2020年10月・昼の平均滞在人口）
municipalities.forEach((m) => {
  m.stay = {
    outsideWeekday: stayOf('2020', '10', '1', m.code, ['2', '3']),
    outsideHoliday: stayOf('2020', '10', '0', m.code, ['2', '3']),
    holidayRatio: Math.round(holidayRatio[idxOf[m.code]] * 1000) / 1000,
  };
});

// 平日：国勢調査の県内市町村間 通勤・通学者数（実測）
function censusWeekdayOD() {
  const out = [];
  for (const r of censusOD) {
    if (r.dest.startsWith('PREF')) continue; // 県外は地図上に行き先がないため OD には入れない
    const i = idxOf[r.home];
    const j = idxOf[r.dest];
    if (i === undefined || j === undefined) throw new Error(`未知の市町村コード ${r.home}→${r.dest}`);
    out.push([i, j, Number(r.persons)]);
  }
  return out;
}

// 休日 OD：行き先 j に来る人の合計 = 国勢調査の平日の流入 × 休日/平日の来訪者比（人流オープンデータ）
// どこから来るかの割合は、平日（国勢調査）と同じと仮定する
function holidayOD(weekday) {
  return weekday
    .map(([i, j, v]) => [i, j, Math.round(v * holidayRatio[j])])
    .filter(([, , v]) => v > 0);
}

const weekdayOD = censusWeekdayOD();
const data = {
  version: 1,
  generatedAt: new Date().toISOString().slice(0, 10),
  baseYearMonth: '2020-10',
  sources: {
    boundary: '国土数値情報 行政区域データ（国土交通省）を加工（niiyz/JapanCityGeoJson 経由、簡略化）',
    population: '令和2年国勢調査 人口・昼夜間人口（総務省統計局、e-Stat 第1-1表）',
    od: '平日：令和2年国勢調査 従業地・通学地集計 第3表の県内市町村間 通勤・通学者数（総務省統計局、e-Stat。市町村内・県外との移動は地図に含まない）',
    odHoliday: '休日・季節変動：国土交通省「全国の人流オープンデータ」（市区町村単位発地別、2019〜2021年）の滞在人口の比率を国勢調査の人数に掛けて推計',
    profile: '時間帯の配分はデモ用の仮定値',
  },
  municipalities,
  od: { weekday: weekdayOD, holiday: holidayOD(weekdayOD) },
  season: { weekday: seasonOf('1'), holiday: seasonOf('0') },
};

fs.writeFileSync(new URL('../public/data/mobility.json', import.meta.url), JSON.stringify(data));
console.log('municipalities', municipalities.length, 'od weekday', data.od.weekday.length, 'holiday', data.od.holiday.length);
console.log(municipalities.map((m) => `${m.name}:${m.areaKm2}`).join(' '));
