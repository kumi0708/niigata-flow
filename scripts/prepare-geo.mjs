// 境界データの前処理
// 元データ（niiyz/JapanCityGeoJson、国土数値情報 N03 由来）は、リングの外周・穴の区別が
// 崩れている箇所がある（例: 刈羽村の飛び地が穴として記録、柏崎市の外周が小島の後に記録）。
// 同一市町村内で「他のより大きいリングに含まれるリング」を穴、それ以外を外周として組み直す。
// 使い方: node scripts/prepare-geo.mjs <生データのディレクトリ> <出力ファイル>
import fs from 'node:fs';
import path from 'node:path';

const [, , srcDir, outFile] = process.argv;

const area = (r) => {
  let s = 0;
  for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
  return Math.abs(s / 2);
};
const inside = (pt, ring) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
// リングの代表点（頂点の中点を数点試し、他リングとの境界共有に強くする）
const containedIn = (small, big) => {
  const samples = [0, 0.25, 0.5, 0.75].map((t) => small[Math.floor(t * (small.length - 1))]);
  return samples.filter((p) => inside(p, big)).length >= 3;
};

const features = [];
for (const f of fs.readdirSync(srcDir).filter((n) => n.endsWith('.json'))) {
  const fc = JSON.parse(fs.readFileSync(path.join(srcDir, f)));
  for (const feat of fc.features) {
    const g = feat.geometry;
    const rings = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flat(1).map((r) => ({ r, a: area(r) }));
    rings.sort((x, y) => y.a - x.a);
    const polys = [];
    for (const ring of rings) {
      // 自分より大きい外周に含まれ、かつその外周の既存の穴に含まれない → 穴
      const host = polys.find((p) => containedIn(ring.r, p[0]) && !p.slice(1).some((h) => containedIn(ring.r, h)));
      if (host) host.push(ring.r);
      else polys.push([ring.r]);
    }
    const code7 = feat.properties.N03_007;
    const isNiigataWard = code7.startsWith('151');
    features.push({
      type: 'Feature',
      properties: { code: isNiigataWard ? '15100' : code7, name: isNiigataWard ? '新潟市' : feat.properties.N03_004 },
      geometry: { type: 'MultiPolygon', coordinates: polys },
    });
  }
}
fs.writeFileSync(outFile, JSON.stringify({ type: 'FeatureCollection', features }));
console.log('features', features.length);
