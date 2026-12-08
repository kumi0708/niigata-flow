// データの読み込みと人流モデルの計算
// 区分: official=公式統計 / estimate=推計 / demo=デモ（仮定値）

export type DayType = 'weekday' | 'holiday';
export type DataClass = 'official' | 'estimate' | 'demo';

export interface Municipality {
  code: string;
  name: string;
  nameEn: string;
  lat: number;
  lon: number;
  pop2020: number; // 常住人口（夜間人口）
  areaKm2: number;
  /** 令和2年国勢調査 従業地・通学地集計（公式統計） */
  census: {
    day: number; // 昼間人口
    outflow: number; // 他市町村へ通勤・通学（県外含む）
    inflow: number; // 他市町村から通勤・通学（県外含む）
    outPref: number; // うち県外へ
    inPref: number; // うち県外から
  };
  /** 国土交通省「全国の人流オープンデータ」（昼の平均滞在人口） */
  stay: {
    outsideWeekday: number; // 県外からの来訪者（2020年10月・平日）
    outsideHoliday: number; // 同・休日
    holidayRatio: number; // 県内他市町村からの来訪者の 休日/平日 比（2019〜2021年）
  };
}

export interface MobilityData {
  baseYearMonth: string;
  sources: Record<'boundary' | 'population' | 'od' | 'odHoliday' | 'profile', string>;
  municipalities: Municipality[];
  od: Record<DayType, [number, number, number][]>;
  season: Record<DayType, number[][]>;
}

export interface Flow {
  from: number;
  to: number;
  value: number; // 人/時
}

// ── 時間帯プロファイル（デモ用の仮定値） ──────────────────────
// go: 出発側の移動（往路）/ ret: 帰路。各 24 要素、合計 1 に正規化する
const RAW_PROFILE: Record<DayType, { go: number[]; ret: number[] }> = {
  weekday: {
    go: [0.2, 0.1, 0, 0, 0.3, 1.2, 6, 19, 21, 10, 7, 5, 4.2, 4, 3.8, 3.2, 2.8, 2.6, 2, 1.6, 1.2, 0.8, 0.5, 0.3],
    ret: [0.6, 0.2, 0, 0, 0, 0, 0.2, 0.5, 1, 2, 3, 4, 5, 4.2, 5, 6.2, 8, 15, 17, 12, 7, 5, 3, 1.5],
  },
  holiday: {
    go: [0.2, 0.1, 0, 0, 0.1, 0.5, 2, 6, 11, 15, 14, 11, 9, 8, 6, 4.5, 3.5, 2.5, 2, 1.5, 1, 0.6, 0.4, 0.2],
    ret: [0.5, 0.2, 0, 0, 0, 0, 0, 0.2, 0.6, 1.2, 2.5, 4, 6, 7.5, 9, 11, 13, 13, 11, 8, 5.5, 3.5, 2, 1],
  },
};
const norm = (a: number[]) => {
  const s = a.reduce((x, y) => x + y, 0);
  return a.map((v) => v / s);
};
export const PROFILE: Record<DayType, { go: number[]; ret: number[] }> = {
  weekday: { go: norm(RAW_PROFILE.weekday.go), ret: norm(RAW_PROFILE.weekday.ret) },
  holiday: { go: norm(RAW_PROFILE.holiday.go), ret: norm(RAW_PROFILE.holiday.ret) },
};

// ── 季節係数 ──────────────────────────────────────────
// 人流オープンデータ（2019年）の月別来訪者を 10 月 = 1 とした比。行き先側に掛ける
/** 国勢調査の基準月（10月）。この月は係数 1 で、国勢調査の値をそのまま表示する */
export const BASE_MONTH = 10;
let SEASON: Record<DayType, number[][]> | null = null;
export function seasonFactor(dayType: DayType, month: number, destIndex: number): number {
  return SEASON?.[dayType][destIndex]?.[month - 1] ?? 1;
}

/** その条件の日量 OD が公式統計そのものか（平日・基準月のみ） */
export function isOfficialDaily(dayType: DayType, month: number): boolean {
  return dayType === 'weekday' && month === BASE_MONTH;
}

// ── 読み込み ─────────────────────────────────────────────
export async function loadGeo(signal?: AbortSignal): Promise<GeoJSON.FeatureCollection> {
  const r = await fetch(`${import.meta.env.BASE_URL}data/niigata-municipalities.geojson`, { signal });
  if (!r.ok) throw new Error(`境界データの取得に失敗しました (HTTP ${r.status})`);
  return r.json();
}
export async function loadMobility(signal?: AbortSignal): Promise<MobilityData> {
  const r = await fetch(`${import.meta.env.BASE_URL}data/mobility.json`, { signal });
  if (!r.ok) throw new Error(`人流データの取得に失敗しました (HTTP ${r.status})`);
  return r.json();
}

// ── 計算 ─────────────────────────────────────────────────
export class FlowModel {
  readonly n: number;
  private base: Record<DayType, Float64Array>; // 日量 OD 行列（平日=国勢調査、休日=国勢調査×人流オープンデータの比）

  constructor(readonly data: MobilityData) {
    this.n = data.municipalities.length;
    SEASON = data.season;
    const mk = (rows: [number, number, number][]) => {
      const m = new Float64Array(this.n * this.n);
      for (const [i, j, v] of rows) m[i * this.n + j] = v;
      return m;
    };
    this.base = { weekday: mk(data.od.weekday), holiday: mk(data.od.holiday) };
  }

  /** 季節係数を掛けた日量 OD（人/日） */
  daily(dayType: DayType, month: number): Float64Array {
    const n = this.n;
    const m = new Float64Array(this.base[dayType]);
    for (let j = 0; j < n; j++) {
      const f = seasonFactor(dayType, month, j);
      for (let i = 0; i < n; i++) m[i * n + j] *= f;
    }
    return m;
  }

  /**
   * 時間帯 h（0-23）の移動量（人/時）。
   * i→j = 往路 OD[i][j]·go[h] + 帰路 OD[j][i]·ret[h]
   */
  hourly(dayType: DayType, month: number, h: number): Float64Array {
    const n = this.n;
    const d = this.daily(dayType, month);
    const { go, ret } = PROFILE[dayType];
    const m = new Float64Array(n * n);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) if (i !== j) m[i * n + j] = d[i * n + j] * go[h] + d[j * n + i] * ret[h];
    return m;
  }

  /** 時刻 h 終了時点の滞在人口推計（夜間人口 + 累積の純流入） */
  presentPopulation(dayType: DayType, month: number, h: number): Float64Array {
    const n = this.n;
    const d = this.daily(dayType, month);
    const { go, ret } = PROFILE[dayType];
    let cgo = 0;
    let cret = 0;
    for (let k = 0; k <= h; k++) {
      cgo += go[k];
      cret += ret[k];
    }
    const pop = new Float64Array(n);
    const mun = this.data.municipalities;
    for (let i = 0; i < n; i++) pop[i] = mun[i].pop2020;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        // i の住民が j へ往路で出て、帰路で戻る
        const away = d[i * n + j] * (cgo - cret);
        pop[i] -= away;
        pop[j] += away;
      }
    return pop;
  }

  /** 日中のピーク時（滞在人口最大の時刻）における昼夜間人口比 */
  dayNightRatio(dayType: DayType, month: number, i: number): number {
    let max = 0;
    for (let h = 8; h <= 16; h++) max = Math.max(max, this.presentPopulation(dayType, month, h)[i]);
    return max / this.data.municipalities[i].pop2020;
  }
}

export function flowsOf(m: Float64Array, n: number, min = 0): Flow[] {
  const out: Flow[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const v = m[i * n + j];
      if (i !== j && v > min) out.push({ from: i, to: j, value: v });
    }
  return out;
}
