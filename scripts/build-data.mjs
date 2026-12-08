// 人流データを生成するスクリプト
// 実行: node scripts/build-data.mjs
// 入力: data/census2020/*.csv（scripts/extract-census.py で e-Stat の Excel から作成）
// 出力: public/data/mobility.json
//
// データの区分
//   公式統計 : 人口・平日の市町村間移動（令和2年国勢調査 従業地・通学地集計の通勤・通学者数）
//   推計     : 休日の市町村間移動（国勢調査に休日の移動はないため重力モデルで推計）
//   デモ     : 時間帯プロファイル・季節係数（表示用の仮定値。runtime 側で適用）
import fs from 'node:fs';

// 簡易 CSV 読み込み（カンマ・改行を含む値はない）
function readCsv(rel) {
  const [head, ...lines] = fs.readFileSync(new URL(rel, import.meta.url), 'utf8').trim().split(/\r?\n/);
  const cols = head.split(',');
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, k) => [cols[k], v])));
}
const census = Object.fromEntries(readCsv('../data/census2020/day-night.csv').map((r) => [r.code, r]));
const censusOD = readCsv('../data/census2020/od-commute.csv');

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

// 離島（海を越える移動は大きく減衰させる）
const ISLAND = new Set(['15224', '15586']);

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

function distKm(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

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

// 重力モデル：T_ij ∝ P_i · A_j · exp(-d_ij / β)
// 行和を「人口 × 市町村外への移動率」に正規化する
// rate: 人口5万人の市町村の市町村外への移動率。大都市ほど市内で完結するため、人口の -0.6 乗で減衰させる
// massExp > 1 は、就業・商業機能が大都市へ集積することを表す
const PARAMS = {
  holiday: {
    beta: 30,
    rate: 0.2,
    rateExp: -0.55,
    massExp: 1.0,
    attract: { '15100': 1.45, '15461': 3.2, '15342': 3.0, '15226': 1.6, '15224': 2.2, '15216': 1.3, '15217': 1.6 },
  },
};

function buildOD(kind) {
  const p = PARAMS[kind];
  // 重み行列と、各市町村の到達容易性（周辺の目的地の多さ）
  const W = municipalities.map((a, i) =>
    municipalities.map((b, j) => {
      if (i === j) return 0;
      const d = distKm(a, b);
      let v = Math.pow(b.pop2020, p.massExp) * (p.attract[b.code] ?? 1) * Math.exp(-d / p.beta);
      // 離島と本土・離島間の移動は航路のみのため大きく減衰
      if (ISLAND.has(a.code) || ISLAND.has(b.code)) v *= 0.03;
      return v;
    }),
  );
  const access = W.map((row) => row.reduce((x, y) => x + y, 0));
  const median = [...access].sort((x, y) => x - y)[Math.floor(access.length / 2)];
  const out = [];
  municipalities.forEach((a, i) => {
    const sum = access[i];
    // 周辺に目的地が乏しい地域ほど市町村外への移動は少ない
    const accessFactor = Math.min(1.25, Math.max(0.08, Math.sqrt(access[i] / median)));
    const rate = Math.min(0.3, p.rate * Math.pow(a.pop2020 / 50000, p.rateExp)) * accessFactor;
    const total = a.pop2020 * rate;
    W[i].forEach((v, j) => {
      const trips = Math.round((v / sum) * total);
      if (trips >= 3) out.push([i, j, trips]);
    });
  });
  return out;
}

const data = {
  version: 1,
  generatedAt: new Date().toISOString().slice(0, 10),
  baseYearMonth: '2020-10',
  sources: {
    boundary: '国土数値情報 行政区域データ（国土交通省）を加工（niiyz/JapanCityGeoJson 経由、簡略化）',
    population: '令和2年国勢調査 人口・昼夜間人口（総務省統計局、e-Stat 第1-1表）',
    od: '平日：令和2年国勢調査 従業地・通学地集計 第3表の県内市町村間 通勤・通学者数（総務省統計局、e-Stat。市町村内・県外との移動は地図に含まない）',
    odHoliday: '休日：国勢調査に休日の移動はないため、人口と距離から重力モデルで推計',
    profile: '時間帯の配分・季節変動はデモ用の仮定値',
  },
  municipalities,
  od: { weekday: censusWeekdayOD(), holiday: buildOD('holiday') },
};

fs.writeFileSync(new URL('../public/data/mobility.json', import.meta.url), JSON.stringify(data));
console.log('municipalities', municipalities.length, 'od weekday', data.od.weekday.length, 'holiday', data.od.holiday.length);
console.log(municipalities.map((m) => `${m.name}:${m.areaKm2}`).join(' '));
