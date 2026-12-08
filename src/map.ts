// 3D地図（deck.gl）：人口密度の押出・立体アーク・人流パーティクル・都市パルス
import { Deck, FlyToInterpolator, MapView, LightingEffect, AmbientLight, DirectionalLight } from '@deck.gl/core';
import type { PickingInfo, MapViewState } from '@deck.gl/core';
import { GeoJsonLayer, PathLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers';
import type { Flow, Municipality } from './model';

export type Mode = 'out' | 'in' | 'both' | 'network';
export interface LayerFlags {
  density: boolean;
  arcs: boolean;
  particles: boolean;
  pulse: boolean;
  labels: boolean;
}
export interface MapScene {
  geo: GeoJSON.FeatureCollection;
  muni: Municipality[];
  selected: number;
  mode: Mode;
  flows: Flow[]; // 表示対象のフロー（人/時）
  present: Float64Array; // 滞在人口推計
  layers: LayerFlags;
}

type RGB = [number, number, number];
const C_OUT: RGB = [255, 106, 31];
const C_IN: RGB = [63, 216, 255];
const C_SEL: RGB = [255, 138, 0];
const C_NET: RGB = [255, 176, 74];

export const VIEW_PREF: MapViewState = { longitude: 138.78, latitude: 37.52, zoom: 7.75, pitch: 40, bearing: -16 };

export function viewForRegion(m: Municipality, mobile: boolean): MapViewState {
  // 選択地域を画面のやや下に置き、立体アークの見通しを確保する
  return { longitude: m.lon - 0.04, latitude: m.lat - 0.03, zoom: mobile ? 8.2 : 8.6, pitch: 54, bearing: -24 };
}

interface Arc {
  flow: Flow;
  path: [number, number, number][];
  color: RGB;
  width: number;
}
interface Particle {
  arc: number;
  offset: number; // 0-1 の位相
  speed: number;
}

const SEG = 28;

function arcPath(a: Municipality, b: Municipality, lift: number): [number, number, number][] {
  const dx = (b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180) * 111;
  const dy = (b.lat - a.lat) * 111;
  const distKm = Math.hypot(dx, dy);
  const h = Math.min(42000, 2500 + distKm * 300) * lift; // m
  const pts: [number, number, number][] = [];
  for (let s = 0; s <= SEG; s++) {
    const t = s / SEG;
    pts.push([a.lon + (b.lon - a.lon) * t, a.lat + (b.lat - a.lat) * t, 4 * h * t * (1 - t) + 300]);
  }
  return pts;
}

export class FlowMap {
  private deck: Deck<MapView>;
  private scene: MapScene | null = null;
  private arcs: Arc[] = [];
  private particles: Particle[] = [];
  private pPos = new Float32Array(0);
  private pCol = new Uint8Array(0);
  private densityMax = 1;
  private t0 = performance.now();
  private frozenT = 0;
  private raf = 0;
  private ripple = { idx: -1, start: -1e9 };
  private viewState: MapViewState = { ...VIEW_PREF, zoom: 6.6, pitch: 0, bearing: 0 };
  motion = true;
  onSelect: (idx: number) => void = () => {};
  onHover: (info: { x: number; y: number; idx: number } | null) => void = () => {};
  onView: (v: MapViewState) => void = () => {};

  constructor(private root: HTMLDivElement) {
    const lighting = new LightingEffect({
      ambient: new AmbientLight({ color: [255, 255, 255], intensity: 1.0 }),
      dir: new DirectionalLight({ color: [255, 214, 170], intensity: 1.1, direction: [-1, -2, -3] }),
    });
    this.deck = new Deck({
      parent: root,
      views: new MapView({ repeat: false }),
      viewState: this.viewState,
      controller: { dragRotate: true, touchRotate: true, keyboard: true, inertia: true },
      effects: [lighting],
      useDevicePixels: Math.min(window.devicePixelRatio, 2),
      onViewStateChange: ({ viewState }) => {
        this.viewState = viewState as MapViewState;
        this.deck.setProps({ viewState: this.viewState });
        this.onView(this.viewState);
        if (!this.motion) this.render();
      },
      getCursor: ({ isHovering, isDragging }) => (isDragging ? 'grabbing' : isHovering ? 'pointer' : 'grab'),
      layers: [],
    });
  }

  setScene(s: MapScene) {
    const prevSel = this.scene?.selected;
    this.scene = s;
    this.densityMax = Math.max(...s.muni.map((m) => m.pop2020 / m.areaKm2));
    this.buildArcs();
    if (prevSel !== s.selected) this.ripple = { idx: s.selected, start: performance.now() };
    this.render();
  }

  pulseRegion(idx: number) {
    this.ripple = { idx, start: performance.now() };
  }

  flyTo(v: MapViewState, duration = 2200) {
    const target: MapViewState = {
      ...v,
      transitionDuration: this.motion ? duration : 0,
      transitionInterpolator: this.motion ? new FlyToInterpolator({ speed: 1.4 }) : undefined,
    } as MapViewState;
    this.viewState = target;
    this.deck.setProps({ viewState: target });
  }

  setMotion(on: boolean) {
    this.motion = on;
    if (on) {
      this.t0 = performance.now() - this.frozenT;
      this.loop();
    } else {
      this.frozenT = performance.now() - this.t0;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.render();
    }
  }

  start() {
    if (this.motion) this.loop();
    else this.render();
  }

  private loop = () => {
    this.render();
    this.raf = requestAnimationFrame(this.loop);
  };

  private now() {
    return this.motion ? performance.now() - this.t0 : this.frozenT;
  }

  private buildArcs() {
    const s = this.scene!;
    const max = Math.max(1, ...s.flows.map((f) => f.value));
    this.arcs = s.flows.map((f) => {
      const isOut = f.from === s.selected;
      const color = s.mode === 'network' ? C_NET : isOut ? C_OUT : C_IN;
      const lift = s.mode === 'both' && !isOut ? 0.75 : 1;
      return { flow: f, path: arcPath(s.muni[f.from], s.muni[f.to], lift), color, width: 1 + 5 * Math.sqrt(f.value / max) };
    });
    // 粒子数は移動量に比例（1粒子 ≒ 一定人数）。上限を設けて描画負荷を抑える
    const total = s.flows.reduce((a, f) => a + f.value, 0);
    const budget = s.mode === 'network' ? 1600 : 900;
    const per = Math.max(total / budget, 1);
    const parts: Particle[] = [];
    // 位相は決定的に配置（再描画のたびに乱れないように）
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    this.arcs.forEach((a, k) => {
      const count = Math.min(80, Math.max(1, Math.round(a.flow.value / per)));
      for (let c = 0; c < count; c++) parts.push({ arc: k, offset: (c + rnd() * 0.6) / count, speed: 0.85 + rnd() * 0.3 });
    });
    this.particles = parts;
    this.pPos = new Float32Array(parts.length * 3);
    this.pCol = new Uint8Array(parts.length * 4);
  }

  private updateParticles(t: number) {
    const PERIOD = 3800; // 1区間を進む時間（ms）
    const arcs = this.arcs;
    this.particles.forEach((p, i) => {
      const a = arcs[p.arc];
      const u = (((t / PERIOD) * p.speed + p.offset) % 1 + 1) % 1;
      const f = u * SEG;
      const k = Math.min(SEG - 1, Math.floor(f));
      const r = f - k;
      const p0 = a.path[k];
      const p1 = a.path[k + 1];
      this.pPos[i * 3] = p0[0] + (p1[0] - p0[0]) * r;
      this.pPos[i * 3 + 1] = p0[1] + (p1[1] - p0[1]) * r;
      this.pPos[i * 3 + 2] = p0[2] + (p1[2] - p0[2]) * r;
      // 出発・到着付近では淡く
      const fade = Math.min(1, u * 8, (1 - u) * 8);
      this.pCol[i * 4] = a.color[0];
      this.pCol[i * 4 + 1] = a.color[1];
      this.pCol[i * 4 + 2] = a.color[2];
      this.pCol[i * 4 + 3] = Math.round(255 * fade);
    });
  }

  render() {
    const s = this.scene;
    if (!s) return;
    const t = this.now();
    const sel = s.selected;
    const flowsTo = new Set(s.flows.flatMap((f) => [f.from, f.to]));
    const layers = [];

    // 境界・人口密度の押出
    layers.push(
      new GeoJsonLayer({
        id: 'regions',
        data: s.geo,
        extruded: s.layers.density,
        wireframe: true,
        filled: true,
        stroked: true,
        pickable: true,
        getElevation: (f: any) => {
          const m = s.muni.find((x) => x.code === f.properties.code)!;
          return 400 + Math.sqrt(m.pop2020 / m.areaKm2 / this.densityMax) * 7500;
        },
        getFillColor: (f: any) => {
          const i = s.muni.findIndex((x) => x.code === f.properties.code);
          const m = s.muni[i];
          if (i === sel && s.mode !== 'network') return [255, 138, 0, 200];
          const d = Math.sqrt(m.pop2020 / m.areaKm2 / this.densityMax);
          const rel = flowsTo.has(i) && s.mode !== 'network';
          const base: [number, number, number] = [8 + 16 * d, 34 + 100 * d, 38 + 104 * d];
          return rel ? [base[0] + 14, base[1] + 34, base[2] + 44, 230] : [base[0], base[1], base[2], 225];
        },
        getLineColor: (f: any) => (s.muni[sel]?.code === f.properties.code ? [255, 210, 140, 255] : [255, 150, 30, 210]),
        getLineWidth: 1,
        lineWidthUnits: 'pixels',
        lineWidthMinPixels: 1,
        material: { ambient: 0.45, diffuse: 0.5, shininess: 12, specularColor: [30, 50, 50] },
        updateTriggers: { getFillColor: [sel, s.mode, s.flows], getLineColor: [sel], getElevation: [s.layers.density] },
        transitions: { getElevation: this.motion ? 600 : 1, getFillColor: this.motion ? 300 : 1 },
      }),
    );

    // 立体アーク
    if (s.layers.arcs) {
      layers.push(
        new PathLayer<Arc>({
          id: 'arcs-glow',
          data: this.arcs,
          getPath: (a) => a.path,
          getColor: (a) => [...a.color, 46],
          getWidth: (a) => a.width * 4,
          widthUnits: 'pixels',
          capRounded: true,
          jointRounded: true,
          parameters: { depthWriteEnabled: false },
        }),
        new PathLayer<Arc>({
          id: 'arcs',
          data: this.arcs,
          getPath: (a) => a.path,
          getColor: (a) => [...a.color, 200],
          getWidth: (a) => a.width,
          widthUnits: 'pixels',
          widthMinPixels: 1,
          capRounded: true,
          pickable: true,
        }),
      );
    }

    // 人流パーティクル（発光）
    if (s.layers.particles && this.particles.length) {
      this.updateParticles(t);
      const data = { length: this.particles.length, attributes: { getPosition: { value: this.pPos, size: 3 }, getFillColor: { value: this.pCol, size: 4, normalized: true } } };
      layers.push(
        new ScatterplotLayer({
          id: 'particles-glow',
          data,
          radiusUnits: 'pixels',
          getRadius: 7,
          opacity: 0.16,
          parameters: { depthWriteEnabled: false },
          updateTriggers: { getPosition: t, getFillColor: t },
        }),
        new ScatterplotLayer({
          id: 'particles',
          data,
          radiusUnits: 'pixels',
          getRadius: 2.2,
          parameters: { depthWriteEnabled: false },
          updateTriggers: { getPosition: t, getFillColor: t },
        }),
      );
    }

    // 都市パルス（滞在人口に応じた半径）
    if (s.layers.pulse) {
      const maxPop = Math.max(...s.present);
      const PER = 2600;
      const rings = s.muni.flatMap((m, i) =>
        [0, 0.5].map((ph) => {
          const u = this.motion ? ((t / PER + ph + i * 0.137) % 1) : ph + 0.25;
          return { m, i, u, base: 4 + 22 * Math.sqrt(s.present[i] / maxPop) };
        }),
      );
      layers.push(
        new ScatterplotLayer<any>({
          id: 'pulse',
          data: rings,
          getPosition: (d) => [d.m.lon, d.m.lat, 200],
          radiusUnits: 'pixels',
          getRadius: (d) => d.base * (0.35 + d.u),
          stroked: true,
          filled: false,
          lineWidthUnits: 'pixels',
          getLineWidth: 1.4,
          getLineColor: (d) => (d.i === sel ? [255, 176, 74, 255 * (1 - d.u)] : [120, 240, 220, 200 * (1 - d.u)]),
          updateTriggers: { getRadius: [t, s.present], getLineColor: [t, sel] },
          parameters: { depthWriteEnabled: false },
        }),
        new ScatterplotLayer<Municipality>({
          id: 'cores',
          data: s.muni,
          getPosition: (m) => [m.lon, m.lat, 250],
          radiusUnits: 'pixels',
          getRadius: (_m, { index }) => (index === sel ? 5 : 2.6),
          getFillColor: (_m, { index }) => (index === sel ? [255, 255, 255, 255] : [180, 255, 240, 230]),
          updateTriggers: { getRadius: sel, getFillColor: sel },
        }),
      );
    }

    // 選択時のレーダー波紋（局面の切替を示す 2.4 秒の一回性の動き）
    const rt = performance.now() - this.ripple.start;
    if (this.ripple.idx >= 0 && rt < 2400 && this.motion) {
      const m = s.muni[this.ripple.idx];
      layers.push(
        new ScatterplotLayer<number>({
          id: 'ripple',
          data: [0, 0.22, 0.44],
          getPosition: () => [m.lon, m.lat, 150],
          radiusUnits: 'meters',
          getRadius: (d) => Math.max(0, (rt / 2400 - d) * 30000),
          stroked: true,
          filled: false,
          lineWidthUnits: 'pixels',
          getLineWidth: 2,
          getLineColor: (d) => [255, 138, 0, Math.max(0, 255 * (1 - (rt / 2400 - d) * 1.4))],
          updateTriggers: { getRadius: rt, getLineColor: rt },
          parameters: { depthWriteEnabled: false },
        }),
      );
    }

    // 地名ラベル
    if (s.layers.labels) {
      layers.push(
        new TextLayer<Municipality>({
          id: 'labels',
          // ズームが小さいときは人口の多い市と選択地域・関連地域だけを表示し、重なりを避ける
          data: s.muni.filter((m, i) => {
            const z = this.viewState.zoom;
            const w = this.root.clientWidth;
            const minPop = z >= 8.4 && w > 500 ? 0 : z >= 7.6 && w > 500 ? 20000 : z >= 7.4 ? 45000 : 75000;
            return i === sel || m.pop2020 >= minPop || (z >= 8 && flowsTo.has(i));
          }),
          getPosition: (m) => [m.lon, m.lat, s.layers.density ? 3000 : 400],
          getText: (m) => m.name,
          getSize: (m) => (m === s.muni[sel] ? 17 : 12),
          getColor: (m) => (m === s.muni[sel] ? [255, 255, 255, 255] : [226, 230, 220, 215]),
          getPixelOffset: [0, -16],
          fontFamily: '"Noto Sans JP", "Hiragino Kaku Gothic ProN", sans-serif',
          fontWeight: 700,
          characterSet: 'auto',
          outlineWidth: 4,
          outlineColor: [3, 5, 4, 255],
          fontSettings: { sdf: true, fontSize: 48, buffer: 6 },
          billboard: true,
          parameters: { depthCompare: 'always' },
          updateTriggers: { getSize: sel, getColor: sel, getPosition: s.layers.density },
          dataComparator: ((a: Municipality[], b?: Municipality[]) => !!b && a.length === b.length && a.every((x, i) => x === b[i])) as any,
        }),
      );
    }

    this.deck.setProps({ layers, onClick: this.handleClick, onHover: this.handleHover });
  }

  private handleClick = (info: PickingInfo) => {
    const s = this.scene;
    if (!s || !info.object) return;
    if (info.layer?.id === 'regions') {
      const idx = s.muni.findIndex((m) => m.code === (info.object as any).properties.code);
      if (idx >= 0) this.onSelect(idx);
    }
  };

  private handleHover = (info: PickingInfo) => {
    const s = this.scene;
    if (!s || !info.object) return this.onHover(null);
    if (info.layer?.id === 'regions') {
      const idx = s.muni.findIndex((m) => m.code === (info.object as any).properties.code);
      return this.onHover({ x: info.x, y: info.y, idx });
    }
    if (info.layer?.id === 'arcs') {
      const a = info.object as Arc;
      return this.onHover({ x: info.x, y: info.y, idx: -1 - this.arcs.indexOf(a) });
    }
    this.onHover(null);
  };

  arcAt(i: number): Flow | undefined {
    return this.arcs[i]?.flow;
  }

  resize() {
    this.deck.redraw('resize');
  }
}
