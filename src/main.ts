import './style.css';
import { FlowModel, flowsOf, isOfficialDaily, loadGeo, loadMobility, type DayType, type Flow, type MobilityData } from './model';
import { FlowMap, VIEW_PREF, viewForRegion, type LayerFlags, type Mode } from './map';

// ───────── 状態 ─────────
interface State {
  selected: number;
  mode: Mode;
  day: DayType;
  month: number;
  hour: number;
  playing: boolean;
  speed: number;
  motion: boolean;
  layers: LayerFlags;
}
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const state: State = {
  selected: 0,
  mode: 'both',
  day: 'weekday',
  month: 10,
  hour: 8,
  playing: false,
  speed: 1,
  motion: !reduceMotion,
  layers: { density: true, arcs: true, particles: true, pulse: true, labels: true },
};
const INITIAL_REGION = '15206'; // 新発田市

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const app = $('app');
const fmt = (v: number) => Math.round(v).toLocaleString('ja-JP');
const pad = (n: number) => String(n).padStart(2, '0');
const isMobile = () => window.innerWidth < 900;
const prefView = () => (isMobile() ? { ...VIEW_PREF, longitude: 138.6, zoom: VIEW_PREF.zoom - 1.15 } : { ...VIEW_PREF });
const shortName = (name: string) => (name.length > 2 ? name.replace(/[市町村]$/, '') : name);

let model: FlowModel;
let data: MobilityData;
let geo: GeoJSON.FeatureCollection;
let map: FlowMap;

// ───────── 起動演出（実際の読み込み状態と連動） ─────────
const bootEl = $('boot');
const bootLog = $('boot-log');
const bootBars = bootEl.querySelectorAll<HTMLElement>('.boot-progress i');
let bootSkipped = false;
let bootStep = 0;
const wait = (ms: number) => new Promise((r) => setTimeout(r, bootSkipped || reduceMotion ? 0 : ms));

function logLine(text: string, cls = '') {
  const li = document.createElement('li');
  li.className = cls;
  li.innerHTML = `<span>${text}</span><span class="st">${cls === 'ready' ? '' : '····'}</span>`;
  bootLog.appendChild(li);
  return {
    done: (st: string, ok = true) => {
      li.classList.add(ok ? 'ok' : 'err');
      li.querySelector('.st')!.textContent = st;
      if (ok) bootBars[bootStep++]?.classList.add('on');
    },
  };
}

function hideBoot() {
  bootEl.classList.add('hide');
  setTimeout(() => (bootEl.hidden = true), 500);
}

function skipBoot() {
  if (bootSkipped) return;
  bootSkipped = true;
  hideBoot();
}
$('boot-skip').addEventListener('click', skipBoot);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !bootEl.hidden) skipBoot();
});
$('boot-retry').addEventListener('click', () => location.reload());

async function boot() {
  const geoP = loadGeo();
  const mobP = loadMobility();
  // 失敗時に未処理例外とならないように
  geoP.catch(() => {});
  mobP.catch(() => {});

  logLine('NIIGATA FLOW SYSTEM').done('ONLINE');
  await wait(260);
  const init = logLine('INITIALIZING...');
  map = new FlowMap($<HTMLDivElement>('deck-root'));
  map.motion = state.motion;
  await wait(320);
  init.done('OK');

  try {
    const lg = logLine('LOADING GEOSPATIAL DATA...');
    const t0 = performance.now();
    geo = await geoP;
    await wait(380 - (performance.now() - t0));
    lg.done(`OK · ${geo.features.length} FEATURES`);

    const lm = logLine('LOADING HUMAN MOBILITY DATA...');
    const t1 = performance.now();
    data = await mobP;
    model = new FlowModel(data);
    await wait(420 - (performance.now() - t1));
    lm.done(`OK · CENSUS 2020 · ${data.od.weekday.length} OD PAIRS`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logLine(msg, 'err').done('FAILED', false);
    app.dataset.state = 'error';
    $('status-text').textContent = 'DATA LOAD FAILED';
    $('boot-retry').hidden = false;
    $('boot-skip').hidden = true;
    bootEl.hidden = false;
    bootEl.classList.remove('hide');
    const se = $('stage-error');
    se.hidden = false;
    se.textContent = `データを読み込めませんでした：${msg}`;
    return;
  }

  const sel = data.municipalities.findIndex((m) => m.code === INITIAL_REGION);
  state.selected = sel >= 0 ? sel : 0;
  setupUI();
  logLine('SYSTEM READY', 'ready');
  bootBars[bootStep++]?.classList.add('on');
  app.dataset.state = 'ready';
  $('status-text').textContent = 'SYSTEM READY';

  map.flyTo(prefView(), 0);
  update({ analyze: false });
  map.start();
  await wait(700);
  hideBoot();
  // 県全域 → 新発田市 へのカメラ移動
  const initial = state.selected;
  await wait(bootSkipped ? 0 : 900);
  // 起動中に利用者が地域を選び直した場合は、その操作を優先する
  if (state.selected !== initial) return;
  map.flyTo(viewForRegion(data.municipalities[state.selected], isMobile()), 3600);
  map.pulseRegion(state.selected);
}

// ───────── UI 構築 ─────────
// 六角形タイルマップの配置（行, 列）。奇数行は半セル右へずらす。地理の概略配置
const HEX_LAYOUT: Record<string, [number, number]> = {
  '15586': [0, 6], '15212': [0, 7],
  '15227': [1, 6], '15581': [1, 7],
  '15224': [2, 2], '15307': [2, 5], '15206': [2, 6],
  '15100': [3, 4], '15223': [3, 5], '15385': [3, 6],
  '15342': [4, 2], '15213': [4, 3], '15361': [4, 4], '15218': [4, 5],
  '15405': [5, 2], '15204': [5, 3], '15209': [5, 4],
  '15504': [6, 2], '15202': [6, 3], '15211': [6, 4],
  '15205': [7, 2], '15208': [7, 3], '15225': [7, 4],
  '15222': [8, 1], '15210': [8, 2], '15226': [8, 3],
  '15216': [9, 0], '15217': [9, 1], '15482': [9, 2], '15461': [9, 3],
};

function buildHexMap() {
  const svg = $('hexmap') as unknown as SVGSVGElement;
  const w = 34;
  const h = (w * 2) / Math.sqrt(3);
  const pts = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = (Math.PI / 3) * k - Math.PI / 2;
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
  const cols = 8.5;
  svg.setAttribute('viewBox', `0 0 ${cols * w + 2} ${9 * h * 0.75 + h + 2}`);
  svg.innerHTML = data.municipalities
    .map((m, i) => {
      const [r, c] = HEX_LAYOUT[m.code] ?? [0, 0];
      const cx = 1 + w / 2 + c * w + (r % 2 ? w / 2 : 0);
      const cy = 1 + h / 2 + r * h * 0.75;
      return `<g class="hex" data-idx="${i}" role="button" tabindex="0" aria-label="${m.name}" aria-pressed="false">
        <polygon points="${pts(cx, cy, h / 2 - 1.2)}"/><text x="${cx}" y="${cy}">${shortName(m.name)}</text></g>`;
    })
    .join('');
  svg.querySelectorAll<SVGGElement>('.hex').forEach((g) => {
    const go = () => select(Number(g.dataset.idx));
    g.addEventListener('click', go);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go();
      }
    });
  });
}

function setRadio(groupId: string, attr: string, value: string) {
  $(groupId)
    .querySelectorAll<HTMLButtonElement>('[role=radio]')
    .forEach((b) => {
      const on = b.dataset[attr] === value;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
}
function bindRadio(groupId: string, attr: string, onPick: (v: string) => void) {
  const group = $(groupId);
  const buttons = [...group.querySelectorAll<HTMLButtonElement>('[role=radio]')];
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => onPick(b.dataset[attr]!));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const nb = buttons[(i + d + buttons.length) % buttons.length];
      nb.focus();
      onPick(nb.dataset[attr]!);
    });
  });
}

function setupUI() {
  // 地域セレクト
  const rs = $<HTMLSelectElement>('region-select');
  rs.innerHTML = data.municipalities.map((m, i) => `<option value="${i}">${m.name}（${m.code}）</option>`).join('');
  rs.addEventListener('change', () => select(Number(rs.value)));
  buildHexMap();

  bindRadio('mode-group', 'mode', (v) => {
    state.mode = v as Mode;
    update({ analyze: false });
  });
  bindRadio('day-group', 'day', (v) => {
    state.day = v as DayType;
    update({ analyze: true });
  });
  bindRadio('speed-group', 'speed', (v) => {
    state.speed = Number(v);
    setRadio('speed-group', 'speed', v);
    if (state.playing) startPlay();
  });
  setRadio('speed-group', 'speed', String(state.speed));

  $('layer-group')
    .querySelectorAll<HTMLInputElement>('input')
    .forEach((inp) =>
      inp.addEventListener('change', () => {
        state.layers = { ...state.layers, [inp.dataset.layer!]: inp.checked };
        update({ analyze: false });
      }),
    );

  // 時間スライダー
  const hour = $<HTMLInputElement>('hour');
  hour.value = String(state.hour);
  hour.addEventListener('input', () => {
    state.hour = Number(hour.value);
    update({ analyze: false });
  });
  $('play').addEventListener('click', () => (state.playing ? stopPlay() : startPlay()));
  document.querySelector('.tl-ticks')!.innerHTML = Array.from({ length: 24 }, (_, h) => `<span>${h % 3 === 0 ? pad(h) : '·'}</span>`).join('');

  // 対象年月
  const ms = $<HTMLSelectElement>('month');
  const [baseY, baseM] = data.baseYearMonth.split('-').map(Number);
  ms.innerHTML = Array.from({ length: 12 }, (_, k) => {
    const m = k + 1;
    return `<option value="${m}">${baseY}年${m}月${m === baseM ? '（国勢調査）' : ''}</option>`;
  }).join('');
  ms.value = String(state.month);
  ms.addEventListener('change', () => {
    state.month = Number(ms.value);
    update({ analyze: true });
  });

  // 出典
  const src = data.sources;
  $('sources').innerHTML = [
    ['official', '公式', src.od],
    ['official', '公式', src.population],
    ['official', '公式', src.boundary],
    ['estimate', '推計', src.odHoliday],
    ['demo', 'デモ', src.profile],
  ]
    .map(([c, l, t]) => `<li title="${t}"><span class="dc dc-${c}">${l}</span><span>${t}</span></li>`)
    .join('');

  // 動きの停止
  const mt = $('motion-toggle');
  const applyMotion = () => {
    app.dataset.motion = state.motion ? 'on' : 'off';
    mt.setAttribute('aria-pressed', String(!state.motion));
    mt.querySelector('.motion-lbl')!.textContent = state.motion ? '動きを停止' : '動きを再開';
    map.setMotion(state.motion);
  };
  mt.addEventListener('click', () => {
    state.motion = !state.motion;
    applyMotion();
  });
  applyMotion();

  $('cam-pref').addEventListener('click', () => map.flyTo(prefView(), 1800));
  $('cam-region').addEventListener('click', () => map.flyTo(viewForRegion(data.municipalities[state.selected], isMobile()), 1800));

  // 地図イベント
  map.onSelect = (i) => select(i);
  const tip = $('tooltip');
  map.onHover = (h) => {
    if (!h) return void (tip.hidden = true);
    tip.hidden = false;
    tip.style.left = `${Math.min(h.x + 14, $('stage').clientWidth - 240)}px`;
    tip.style.top = `${h.y + 14}px`;
    if (h.idx >= 0) {
      const m = data.municipalities[h.idx];
      const ins = cur.hourly.reduce((a, _v, k) => a + (k % model.n === h.idx ? _v : 0), 0);
      const outs = cur.hourly.slice(h.idx * model.n, (h.idx + 1) * model.n).reduce((a, b) => a + b, 0);
      tip.innerHTML = `<b>${m.name}</b> ${m.code}<br>人口 ${fmt(m.pop2020)}（2020）<br>滞在推計 ${fmt(cur.present[h.idx])}<br>流入 ${fmt(ins)} / 流出 ${fmt(outs)} 人/時`;
    } else {
      const f = map.arcAt(-1 - h.idx);
      if (!f) return void (tip.hidden = true);
      tip.innerHTML = `<b>${data.municipalities[f.from].name} → ${data.municipalities[f.to].name}</b><br>${fmt(f.value)} 人/時（推計）`;
    }
  };
  const ro = $('cam-readout');
  map.onView = (v) => {
    ro.textContent = `LON ${v.longitude.toFixed(3)} LAT ${v.latitude.toFixed(3)} Z ${v.zoom.toFixed(1)} P ${Math.round(v.pitch ?? 0)}°`;
  };

  // キーボード：←→ で時間帯
  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || (e.target as HTMLElement).closest('#deck-root')) return;
    if (e.key === '[' || e.key === ']') {
      state.hour = (state.hour + (e.key === ']' ? 1 : 23)) % 24;
      update({ analyze: false });
    }
  });
  window.addEventListener('resize', () => map.resize());
}

// ───────── 再生 ─────────
let playTimer = 0;
function startPlay() {
  state.playing = true;
  clearInterval(playTimer);
  playTimer = window.setInterval(() => {
    state.hour = (state.hour + 1) % 24;
    update({ analyze: false });
  }, 1400 / state.speed);
  $('play').setAttribute('aria-pressed', 'true');
  $('play').querySelector('.play-lbl')!.textContent = '一時停止';
}
function stopPlay() {
  state.playing = false;
  clearInterval(playTimer);
  $('play').setAttribute('aria-pressed', 'false');
  $('play').querySelector('.play-lbl')!.textContent = '自動再生';
}

function select(i: number) {
  if (i === state.selected) {
    map.flyTo(viewForRegion(data.municipalities[i], isMobile()), 1600);
    return;
  }
  state.selected = i;
  update({ analyze: true });
  map.flyTo(viewForRegion(data.municipalities[i], isMobile()), 2000);
}

// ───────── 数値のカウントアップ ─────────
const counters = new WeakMap<HTMLElement, number>();
function countTo(el: HTMLElement, to: number, signed = false) {
  const from = counters.get(el) ?? 0;
  counters.set(el, to);
  const f = (v: number) => (signed && v > 0 ? '+' : '') + fmt(v);
  if (!state.motion || from === to) return void (el.textContent = f(to));
  const t0 = performance.now();
  const D = 650;
  const step = () => {
    const u = Math.min(1, (performance.now() - t0) / D);
    const e = 1 - Math.pow(1 - u, 3);
    el.textContent = f(from + (to - from) * e);
    if (u < 1 && counters.get(el) === to) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ───────── 再計算と描画 ─────────
let cur: { hourly: Float64Array; present: Float64Array } = { hourly: new Float64Array(0), present: new Float64Array(0) };

function update({ analyze }: { analyze: boolean }) {
  const { selected: sel, day, month, hour, mode } = state;
  const n = model.n;
  const mun = data.municipalities;
  const m = mun[sel];
  const hourly = model.hourly(day, month, hour);
  const present = model.presentPopulation(day, month, hour);
  const daily = model.daily(day, month);
  cur = { hourly, present };

  // 流入・流出
  // 時間値は往路・帰路を含む実移動。日量は往路（他市町村の住民が訪れる／住民が出かける）の片道
  let inH = 0, outH = 0, inD = 0, outD = 0;
  for (let k = 0; k < n; k++) {
    inH += hourly[k * n + sel];
    outH += hourly[sel * n + k];
    inD += daily[k * n + sel];
    outD += daily[sel * n + k];
  }

  // 地図に渡すフロー
  const all = flowsOf(hourly, n, 0.5);
  const allDaily = flowsOf(daily, n, 0);

  // 日量の区分：平日・10月は国勢調査の実測値、それ以外は係数を掛けた推計
  const official = isOfficialDaily(day, month);
  document.querySelectorAll<HTMLElement>('.cls-daily').forEach((el) => {
    el.className = `dc sm cls-daily dc-${official ? 'official' : 'estimate'}`;
    el.textContent = official ? '公式' : '推計';
  });
  $('bal-note').textContent =
    day === 'weekday'
      ? `日量：令和2年国勢調査の通勤・通学者数（県内の他市町村との間）${official ? '' : `に、人流オープンデータの${month}月の季節係数を掛けた値`}。人/時：日量を時間帯に配分した推計。`
      : `休日：国勢調査の人数に、人流オープンデータで測った行き先ごとの「休日÷平日」の来訪者比${month === 10 ? '' : `と${month}月の季節係数`}を掛けた推計。`;
  const TOP = isMobile() ? 10 : 16;
  let flows: Flow[];
  if (mode === 'network') {
    flows = all.sort((a, b) => b.value - a.value).slice(0, isMobile() ? 40 : 70);
  } else {
    const outs = all.filter((f) => f.from === sel).sort((a, b) => b.value - a.value).slice(0, TOP);
    const ins = all.filter((f) => f.to === sel).sort((a, b) => b.value - a.value).slice(0, TOP);
    flows = mode === 'out' ? outs : mode === 'in' ? ins : [...outs, ...ins];
  }
  map.setScene({ geo, muni: mun, selected: sel, mode, flows, present, layers: state.layers });

  // 上部・見出し
  $('top-region').textContent = m.name;
  $('top-code').textContent = `${m.code} / ${m.nameEn}`;
  $('hl-name').textContent = m.name;
  $('hl-code').textContent = m.code;
  $('hl-en').textContent = `${m.nameEn} ${m.name.endsWith('市') ? 'CITY' : m.name.endsWith('町') ? 'TOWN' : 'VILLAGE'}`;
  const net = inH - outH;
  const ratio = net / Math.max(1, inH + outH);
  const vEl = $('hl-verdict');
  const kind = mode === 'network' ? 'net' : ratio > 0.08 ? 'in' : ratio < -0.08 ? 'out' : 'flat';
  vEl.dataset.kind = kind;
  vEl.textContent = mode === 'network' ? '全域ネットワーク' : kind === 'in' ? '流入超過' : kind === 'out' ? '流出超過' : '流出入均衡';
  $('hl-verdict-sub').textContent = `${pad(hour)}:00–${pad(hour)}:59 · IN ${fmt(inH)} / OUT ${fmt(outH)} 人/時 · 推計`;
  $('mt-val').textContent = `${pad(hour)}:00`;
  $('mt-day').textContent = `${day === 'weekday' ? '平日' : '休日'} · ${data.baseYearMonth.slice(0, 4)}-${pad(month)}`;

  // 左パネルの同期
  $<HTMLSelectElement>('region-select').value = String(sel);
  setRadio('mode-group', 'mode', mode);
  setRadio('day-group', 'day', day);
  $<HTMLInputElement>('hour').value = String(hour);
  const outSet = new Set(flows.filter((f) => f.from === sel).map((f) => f.to));
  const inSet = new Set(flows.filter((f) => f.to === sel).map((f) => f.from));
  document.querySelectorAll<SVGGElement>('#hexmap .hex').forEach((g) => {
    const i = Number(g.dataset.idx);
    g.setAttribute('aria-pressed', String(i === sel));
    g.classList.toggle('rel-out', mode !== 'network' && i !== sel && outSet.has(i));
    g.classList.toggle('rel-in', mode !== 'network' && i !== sel && inSet.has(i) && !outSet.has(i));
  });
  document.querySelectorAll('.tl-ticks span').forEach((s, h) => s.classList.toggle('on', h === hour));

  // 右パネル：流入・流出
  countTo($('v-in'), inH);
  countTo($('v-out'), outH);
  countTo($('v-in-day'), inD);
  countTo($('v-out-day'), outD);
  countTo($('v-net'), net, true);
  const tot = Math.max(1, inH + outH);
  $('netbar-in').style.width = `${(inH / tot) * 100}%`;
  $('netbar-out').style.width = `${(outH / tot) * 100}%`;

  // 3系統判定
  renderUnits(ratio, present[sel] / m.pop2020, daily, sel);

  // 移動先ランキング
  const destEl = $('rank-dest');
  if (mode === 'network') {
    $('dest-title').textContent = '主要OD（県全域）';
    const top = [...allDaily].sort((a, b) => b.value - a.value).slice(0, 8);
    const mx = top[0]?.value ?? 1;
    destEl.innerHTML = top
      .map((f) => `<li><button data-i="${f.to}">${shortName(mun[f.from].name)}→${shortName(mun[f.to].name)}</button><span class="bar"><i style="width:${(f.value / mx) * 100}%"></i></span><span class="v">${fmt(f.value)}<small> 人/日</small></span></li>`)
      .join('');
  } else {
    const useIn = mode === 'in';
    $('dest-title').textContent = useIn ? '流入元ランキング' : '移動先ランキング';
    const rows = allDaily
      .filter((f) => (useIn ? f.to === sel : f.from === sel))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    const mx = rows[0]?.value ?? 1;
    destEl.innerHTML = rows.length
      ? rows
          .map((f) => {
            const o = useIn ? f.from : f.to;
            return `<li><button data-i="${o}">${mun[o].name}</button><span class="bar"><i class="${useIn ? 'in' : ''}" style="width:${(f.value / mx) * 100}%"></i></span><span class="v">${fmt(f.value)}<small> 人/日</small></span></li>`;
          })
          .join('')
      : '<li class="rank-empty">市町村をまたぐ移動はほぼありません</li>';
  }

  // 人口集中ランキング（滞在人口推計）
  const order = [...present.keys()].sort((a, b) => present[b] - present[a]);
  const top = order.slice(0, 8);
  if (!top.includes(sel)) top.push(sel);
  const mxp = present[order[0]];
  $('rank-pop').innerHTML = top
    .map((i) => {
      const rank = order.indexOf(i) + 1;
      return `<li class="${i === sel ? 'sel' : ''}" style="${rank > 8 ? `counter-set:r ${rank}` : ''}"><button data-i="${i}">${mun[i].name}</button><span class="bar"><i style="width:${(present[i] / mxp) * 100}%"></i></span><span class="v">${fmt(present[i])}</span></li>`;
    })
    .join('');
  document.querySelectorAll<HTMLButtonElement>('.rank button[data-i]').forEach((b) => b.addEventListener('click', () => select(Number(b.dataset.i))));

  // 詳細
  const dn = model.dayNightRatio(day, month, sel);
  const dens = m.pop2020 / m.areaKm2;
  const densRank = [...mun].sort((a, b) => b.pop2020 / b.areaKm2 - a.pop2020 / a.areaKm2).indexOf(m) + 1;
  const popRank = [...mun].sort((a, b) => b.pop2020 - a.pop2020).indexOf(m) + 1;
  const B = (c: string, l: string) => `<span class="dc dc-${c} sm">${l}</span>`;
  $('detail').innerHTML = `
    <dt>市町村コード</dt><dd>${m.code}</dd>
    <dt>人口（2020）</dt><dd>${fmt(m.pop2020)} 人${B('official', '公式')}</dd>
    <dt>人口順位</dt><dd>${popRank} / ${mun.length}${B('official', '公式')}</dd>
    <dt>面積（境界から算出）</dt><dd>${m.areaKm2.toLocaleString('ja-JP')} km²${B('estimate', '推計')}</dd>
    <dt>人口密度</dt><dd>${fmt(dens)} 人/km²${B('estimate', '推計')}</dd>
    <dt>密度順位</dt><dd>${densRank} / ${mun.length}${B('estimate', '推計')}</dd>
    <dt>昼間人口（国勢調査）</dt><dd>${fmt(m.census.day)} 人${B('official', '公式')}</dd>
    <dt>昼夜間人口比（国勢調査）</dt><dd>${(m.census.day / m.pop2020).toFixed(3)}${B('official', '公式')}</dd>
    <dt>他市町村へ通勤・通学</dt><dd>${fmt(m.census.outflow)} 人<small>（うち県外 ${fmt(m.census.outPref)}）</small>${B('official', '公式')}</dd>
    <dt>他市町村から通勤・通学</dt><dd>${fmt(m.census.inflow)} 人<small>（うち県外 ${fmt(m.census.inPref)}）</small>${B('official', '公式')}</dd>
    <dt>休日÷平日 来訪者比（国交省 人流データ）</dt><dd>${m.stay.holidayRatio.toFixed(2)}${B('official', '公式')}</dd>
    <dt>県外からの来訪者（昼・平日／休日）</dt><dd>${fmt(m.stay.outsideWeekday)}／${fmt(m.stay.outsideHoliday)} 人${B('official', '公式')}</dd>
    <dt>${pad(hour)}時台の滞在人口</dt><dd>${fmt(present[sel])} 人${B('estimate', '推計')}</dd>
    <dt>昼夜間人口比（モデル・日中最大）</dt><dd>${dn.toFixed(3)}${B('estimate', '推計')}</dd>`;

  renderSpark(sel);

  if (analyze) runAnalyze(m.name, m.code);
}

// 3系統判定（MAGI 的な配置を、実際の3指標に割り当てる）
function renderUnits(ratio: number, stayRatio: number, daily: Float64Array, sel: number) {
  const n = model.n;
  let origins = 0;
  for (let k = 0; k < n; k++) if (k !== sel && daily[k * n + sel] >= 300) origins++;
  const units = [
    {
      key: 'BALANCE',
      word: ratio > 0.08 ? '流入超過' : ratio < -0.08 ? '流出超過' : '均衡',
      tone: ratio > 0.08 ? 'in' : ratio < -0.08 ? 'out' : 'flat',
      why: `収支：純流入比 ${(ratio * 100).toFixed(1)}%（±8% で判定）`,
    },
    {
      key: 'STAY',
      word: stayRatio > 1.03 ? '昼間集中' : stayRatio < 0.97 ? '居住地型' : '中立',
      tone: stayRatio > 1.03 ? 'in' : stayRatio < 0.97 ? 'out' : 'flat',
      why: `滞在：現時刻の滞在／夜間人口 ${stayRatio.toFixed(3)}（±3%）`,
    },
    {
      key: 'HUB',
      word: origins >= 10 ? '広域拠点' : origins >= 4 ? '地域拠点' : '周辺',
      tone: origins >= 10 ? 'in' : origins >= 4 ? 'flat' : 'out',
      why: `結節：日量300人以上の流入元 ${origins} 市町村（10以上／4以上）`,
    },
  ];
  const fill = { in: '#3fd8ff', out: '#ff8a3a', flat: '#b9c4bb' } as Record<string, string>;
  // 角を落とした多角形ノード
  const node = (x: number, y: number, w: number, h: number, cut: number, flipX = false) => {
    const p = flipX
      ? [[x, y], [x + w - cut, y], [x + w, y + cut], [x + w, y + h], [x, y + h]]
      : [[x, y + cut], [x + cut, y], [x + w, y], [x + w, y + h], [x, y + h]];
    return p.map((q) => q.join(',')).join(' ');
  };
  const pos = [
    { x: 8, y: 10, flip: false },
    { x: 232, y: 10, flip: true },
    { x: 120, y: 92, flip: false },
  ];
  const svg = $('units') as unknown as SVGSVGElement;
  svg.innerHTML = `
    <path class="u-link" d="M108 34 H232 M58 58 V116 H120 M282 58 V116 H220"/>
    <polygon class="u-core" points="146,46 194,46 204,58 194,70 146,70 136,58"/>
    <text class="u-core-t" x="170" y="62" text-anchor="middle">VERDICT</text>
    ${units
      .map((u, i) => {
        const p = pos[i];
        return `<g><polygon class="unit-face" points="${node(p.x, p.y, 100, 48, 12, p.flip)}" fill="${fill[u.tone]}" stroke="#ff8a00"/>
        <text class="u-name" x="${p.x + 8 + (p.flip ? 0 : 6)}" y="${p.y + 16}">${u.key}·${i + 1}</text>
        <text class="u-word" x="${p.x + 8 + (p.flip ? 0 : 6)}" y="${p.y + 39}">${u.word}</text></g>`;
      })
      .join('')}`;
  $('units-text').innerHTML = units.map((u) => `<li><b>${u.word}</b> — ${u.why}</li>`).join('');
}

// 時間帯スライダー背面のスパークライン（選択地域の流入＋流出）
let sparkKey = '';
function renderSpark(sel: number) {
  const key = `${sel}-${state.day}-${state.month}`;
  const svg = $('tl-spark') as unknown as SVGSVGElement;
  const n = model.n;
  if (key !== sparkKey) {
    sparkKey = key;
    const vals = Array.from({ length: 24 }, (_, h) => {
      const m = model.hourly(state.day, state.month, h);
      let v = 0;
      for (let k = 0; k < n; k++) v += m[k * n + sel] + m[sel * n + k];
      return v;
    });
    const mx = Math.max(...vals, 1);
    svg.setAttribute('viewBox', '0 0 240 40');
    const pts = vals.map((v, h) => `${h * 10 + 5},${38 - (v / mx) * 34}`).join(' ');
    svg.innerHTML = `<rect class="sp-cur" id="sp-cur" x="0" y="0" width="10" height="40"/><polygon class="sp-total" points="0,40 ${pts} 240,40"/>`;
  }
  svg.querySelector('#sp-cur')?.setAttribute('x', String(state.hour * 10));
}

// 地域選択時の解析アニメーション（約0.9秒・操作を妨げない）
let anTimer = 0;
function runAnalyze(name: string, code: string) {
  if (!state.motion) return;
  const el = $('analyze');
  $('analyze-target').textContent = name;
  const step = $('analyze-step');
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
  const steps = [`TARGET ${code}`, 'OD MATRIX', 'STAY POP', 'VERDICT'];
  steps.forEach((s, i) => setTimeout(() => (step.textContent = s), i * 200));
  const units = document.querySelector('.sec-units')!;
  units.classList.remove('scanning');
  void (units as HTMLElement).offsetWidth;
  units.classList.add('scanning');
  clearTimeout(anTimer);
  anTimer = window.setTimeout(() => {
    el.classList.remove('on');
    units.classList.remove('scanning');
  }, 950);
}

// ───────── 時計（端末のシステム時刻。データ時刻とは別） ─────────
function tick() {
  const d = new Date();
  $('clock').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
tick();
setInterval(tick, 1000);

boot();
