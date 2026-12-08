<div align="center">

<img src="docs/images/boot.png" alt="NIIGATA FLOW boot screen" width="100%">

# NIIGATA FLOW

**Human Mobility Analysis System for Niigata Prefecture, Japan**

A futuristic city-control-console web app that visualizes how people move between<br>
the 30 municipalities of Niigata Prefecture with a 3D map, 3D arcs and glowing particles

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-kumi0708.github.io%2Fniigata--flow-ff8a00?style=for-the-badge&labelColor=030504)](https://kumi0708.github.io/niigata-flow/)
[![Deploy](https://img.shields.io/github/actions/workflow/status/kumi0708/niigata-flow/deploy.yml?branch=main&style=for-the-badge&label=DEPLOY&labelColor=030504)](https://github.com/kumi0708/niigata-flow/actions/workflows/deploy.yml)

[日本語](README.md) ・ **English**

</div>

---

## ▶ Demo

**👉 [https://kumi0708.github.io/niigata-flow/](https://kumi0708.github.io/niigata-flow/)** (desktop and mobile, nothing to install)

<p align="center">
  <img src="docs/images/demo.gif" alt="Boot sequence and camera flight to Shibata" width="100%">
  <br><sub>Boot sequence → whole prefecture → cinematic camera flight to Shibata City</sub>
</p>

<p align="center">
  <img src="docs/images/tour.gif" alt="Region selection, network mode and outflow mode" width="100%">
  <br><sub>Analysis animation on region selection → prefecture-wide network → outflow mode for Nagaoka City</sub>
</p>

> The interface text is in Japanese. Key terms: 流入 = inflow, 流出 = outflow, 平日 = weekday, 休日 = holiday, 推計 = estimate, 公式統計 = official statistics, デモ = demo values.

---

## ◆ Main screen

![Main screen (Shibata City, weekday 8:00, both directions)](docs/images/hero.png)

| Area | Content |
|---|---|
| **Top** | System name, selected region, data class legend (official / estimate / demo), system status, device clock, motion stop button |
| **Left** | Region selection (drop-down + hexagonal tile map), display mode, weekday / holiday, layer settings |
| **Center** | 3D map of Niigata (height = population density), 3D arcs, mobility particles, city pulses, large region name and verdict |
| **Right** | Inflow / outflow, three-unit analysis, destination ranking, population concentration ranking, region details |
| **Bottom** | Time-of-day slider, auto play, playback speed, target month, data sources |

---

## ◆ Features

### 🛰 3D mobility map

Each municipality is extruded by its population density. On top of it, **3D arcs** (width proportional to flow) and **glowing particles** (count proportional to flow) travel between cities: orange for outflow, cyan for inflow. Each city emits a **pulse** scaled to the number of people present at that hour.

<table>
<tr>
<td width="50%"><img src="docs/images/network.png" alt="Prefecture-wide network"><br><sub><b>Network mode</b>: the 70 largest flows in the prefecture at once. The inter-city network around Niigata, Nagaoka and Joetsu emerges.</sub></td>
<td width="50%"><img src="docs/images/niigata.png" alt="Niigata City, both directions"><br><sub><b>Niigata City, both directions</b>: weekday 8 AM. Commuter inflow (cyan) converges from across the prefecture.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/images/nagaoka-evening.png" alt="Nagaoka City evening outflow"><br><sub><b>Nagaoka City, weekday 17:00, outflow mode</b>: people returning home to surrounding municipalities.</sub></td>
<td width="50%"><img src="docs/images/yuzawa-holiday.png" alt="Yuzawa Town holiday inflow in January"><br><sub><b>Yuzawa Town, holiday, January, inflow mode</b>: the seasonal factor (demo) raises winter inflow.</sub></td>
</tr>
</table>

### 🎯 Analysis animation on region selection

Click a municipality on the map or the tile map. The camera flies to it, a radar ripple spreads, and an "ANALYZING" band sweeps across the map. The numbers then count up to their final values.

![Analysis animation](docs/images/analyzing.png)

### ⬡ Three-unit analysis (ANALYSIS UNITS)

The three MAGI-style judgment units are each mapped to **a real computed indicator**. The thresholds and the evidence behind each verdict are shown on the same screen.

<table>
<tr>
<td width="38%"><img src="docs/images/panel-right.png" alt="Right panel"></td>
<td>

| Unit | Indicator | Verdict |
|---|---|---|
| **BALANCE·1** | Net inflow ÷ (inflow + outflow) | ±8% → net inflow / balanced / net outflow |
| **STAY·2** | People present now ÷ resident population | ±3% → daytime hub / neutral / residential |
| **HUB·3** | Number of origins sending ≥ 300 people/day | ≥10 regional hub / ≥4 local hub / peripheral |

The right panel also shows:

- Inflow and outflow (per hour and per day) and net inflow
- Destination ranking (origin ranking in inflow mode)
- Population concentration ranking (people present at the selected hour)
- Details: population, area, density, day/night population ratio and more

</td>
</tr>
</table>

### 🎛 Control panel

<table>
<tr>
<td width="24%"><img src="docs/images/panel-left.png" alt="Left panel"></td>
<td>

- **Region selection**: a drop-down, or a **hexagonal tile map** of the 30 municipalities laid out to follow geography. Tiles of destinations and origins change color.
- **Display mode**: outflow / inflow / both / prefecture-wide network
- **Weekday / holiday**: weekdays use census commuting data; holidays adjust it with MLIT human-flow open data.
- **Layers**: toggle the density extrusion, arcs, particles, city pulses and place labels one by one.
- **Camera**: one click to the whole prefecture or the selected region. Drag to rotate and tilt; scroll to zoom.

</td>
</tr>
</table>

### ⏱ Timeline

![Timeline](docs/images/timeline.png)

Behind the time slider is the hourly flow curve of the selected region. Auto play (×1 / ×2 / ×4) animates a full day of movement. Changing the target month applies the seasonal factors (demo).

### 🚀 Boot sequence

The lines `NIIGATA FLOW SYSTEM → INITIALIZING → LOADING GEOSPATIAL DATA → LOADING HUMAN MOBILITY DATA → SYSTEM READY` advance **only when each data file has actually finished loading**. If loading fails, an error and a reload button appear. Press `Esc` or the button to skip.

### 📱 Mobile support

<table>
<tr>
<td width="50%" align="center"><img src="docs/images/mobile-top.png" alt="Mobile: map" width="300"></td>
<td width="50%" align="center"><img src="docs/images/mobile-results.png" alt="Mobile: results" width="300"></td>
</tr>
</table>

Below 900 px wide, the layout stacks vertically: map → time controls → conditions → results. Touch targets are at least 44 px tall. The data class legend and the "not real-time" notice stay at the top of the screen on mobile too.

---

## ◆ About the data

> [!IMPORTANT]
> This is **not a real-time monitoring system**. Weekday flows between municipalities come from the **commuter and student counts of the 2020 Population Census of Japan**, and holidays and seasonality from the **MLIT nationwide human-flow open data**. Both are published open data aggregated around 2020.

Every number on screen carries one of three data classes. They differ in shape (solid / outline / hatched) as well as color.

| Class | Content | Source / method |
|---|---|---|
| <img src="https://img.shields.io/badge/Official-51e593?style=flat-square" alt="Official"> | **Weekday flows between municipalities** (per day) | 2020 Population Census, tabulation by place of work or schooling, Table 3: workers and students by place of work or schooling (Statistics Bureau of Japan, e-Stat) |
| <img src="https://img.shields.io/badge/Official-51e593?style=flat-square" alt="Official"> | Population, daytime population, inflow and outflow totals | 2020 Population Census, same tabulation, Table 1-1 (e-Stat) |
| <img src="https://img.shields.io/badge/Official-51e593?style=flat-square" alt="Official"> | Municipal boundaries | National Land Numerical Information, Administrative Boundaries (Ministry of Land, Infrastructure, Transport and Tourism), processed |
| <img src="https://img.shields.io/badge/Estimate-f6de30?style=flat-square" alt="Estimate"> | Hourly flows and population present at each hour | Official daily totals distributed over the day |
| <img src="https://img.shields.io/badge/Official-51e593?style=flat-square" alt="Official"> | Holiday/weekday visitor ratio, monthly visitors, visitors from other prefectures | MLIT human-flow open data (by municipality and origin, G-Spatial Information Center) |
| <img src="https://img.shields.io/badge/Estimate-f6de30?style=flat-square" alt="Estimate"> | Holiday flows and flows for months other than October | Census counts multiplied by ratios from the open data (below) |
| <img src="https://img.shields.io/badge/Demo-a2601c?style=flat-square" alt="Demo"> | Time-of-day profile | Assumed values for display |

### What is used as published, and what is derived

| How it is used | Items |
|---|---|
| **Shown as published** | Weekday (October) commuters and students between municipalities; population, daytime population and day/night ratio; commuters to and from other municipalities and prefectures (all from the census); visitors from other prefectures and the holiday/weekday visitor ratio (human-flow open data); municipal boundaries (National Land Numerical Information) |
| **Computed by applying open-data ratios** (shown as "Estimate") | Holiday flows between municipalities; flows for months other than October |
| **Assumed, because no data exists** (shown as "Demo") | The hourly distribution pattern. Hourly values and population present at each hour derived from it are shown as "Estimate" |

The published values are only reorganized as follows:

- Niigata City's eight wards are merged into one city, and trips between wards are treated as trips within the city.
- Municipal boundaries are simplified to keep the page light.

### Weekdays: census commuting data

The census publishes, for each municipality, how many residents commute to work or school in each other municipality. From the table for residents of Niigata Prefecture (Table 3), the app takes the **commuters and students (including those under 15) between the 30 municipalities** and uses them directly as daily weekday flows.

- Niigata City's eight wards are merged into one city, and trips between its wards are treated as trips within the city.
- Commuting to other prefectures has no destination on the map, so it is not drawn as arcs. Its official count appears in the detail panel.
- For all 30 municipalities, the extracted totals match the "commuting to other municipalities in the prefecture" counts in Table 1-1.
- When a month other than October (the census reference month) is selected, the display switches to an **estimate** with seasonal factors from the open data applied.

Examples: Shibata → Niigata 9,058 per day, Mitsuke → Nagaoka 7,175 per day, Gosen → Niigata 6,705 per day (census values).

### Holidays and seasonality: MLIT human-flow open data

The census has no holiday trips, so they are adjusted with the [nationwide human-flow open data](https://www.geospatial.jp/ckan/dataset/mlit-1km-fromto) from the Ministry of Land, Infrastructure, Transport and Tourism (by municipality and visitor origin, monthly daytime average population present, 2019–2021).

- **Holiday flows**: for each destination, the holiday-to-weekday ratio of visitors from other municipalities in the prefecture (summed over 36 months) is applied to the census commuter counts. The origin mix is assumed to be the same as on weekdays (estimate).
- **Seasonality**: monthly visitors in 2019 (before COVID-19), relative to October, are applied on the destination side. Yuzawa on holidays, for example, rises to several times its October level in January–March.
- **Detail panel**: shows the holiday/weekday ratio and the number of visitors from other prefectures (October 2020, weekday and holiday) as published.

The open data is converted population based on smartphone location data from Agoop Corp. It can be downloaded after registering on the G-Spatial Information Center.

### Time of day

The census has no time information, so hourly values multiply the daily totals by an outbound/return profile (demo).

---

## ◆ Accessibility and motion control

- The **motion stop button** (top right, labeled 動きを停止) stops particles, pulses, camera flights, count-ups and the analysis animation.
- If the OS has reduced motion enabled (`prefers-reduced-motion`), the app starts with motion already stopped.
- Nothing blinks. The scan lines are static.
- The tile map and toggles work with the keyboard (`Tab` / `Enter` / arrow keys). `[` and `]` step the time of day.
- States are shown by verdict words and shapes, not by color alone.

---

## ◆ Tech stack

| Area | Technology |
|---|---|
| Build | [Vite](https://vite.dev/) + TypeScript |
| 3D rendering | [deck.gl](https://deck.gl/) (GeoJsonLayer / PathLayer / ScatterplotLayer / TextLayer) |
| UI | Plain HTML + CSS (no UI library). Analysis units and tile map in SVG |
| Fonts | Noto Serif JP (900), Barlow Condensed, Share Tech Mono, Noto Sans JP (Google Fonts) |
| Data processing | [mapshaper](https://github.com/mbloch/mapshaper), Node.js scripts |
| Hosting | GitHub Actions → GitHub Pages |

The map is drawn from municipal boundary polygons only, with no base map tiles, so no map API key is needed.

---

## ◆ Running locally

```bash
git clone https://github.com/kumi0708/niigata-flow.git
cd niigata-flow
npm install
npm run dev
```

Open http://localhost:5178 in your browser. A production build goes to `dist/`:

```bash
npm run build
```

### Regenerating the data

To rebuild the flow data (`public/data/mobility.json`), download the census Excel files from e-Stat, convert them to CSV (requires Python `openpyxl`), then generate:

```bash
mkdir -p .cache/estat && curl -sL -o .cache/estat/t3.xlsx "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032214168&fileKind=0" && curl -sL -o .cache/estat/t1-1.xlsx "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032214141&fileKind=0"
```

```bash
python3 scripts/extract-census.py .cache/estat/t3.xlsx .cache/estat/t1-1.xlsx
```

Holidays and seasonality use `monthly_fromto_city_15.zip` downloaded from the G-Spatial Information Center (registration required):

```bash
python3 scripts/extract-jinryu.py data/jinryu/monthly_fromto_city_15.zip
```

```bash
npm run data:mobility
```

To rebuild the municipal boundaries (`public/data/niigata-municipalities.geojson`), first download the raw data:

```bash
mkdir -p .cache/raw && for c in 15101 15102 15103 15104 15105 15106 15107 15108 15202 15204 15205 15206 15208 15209 15210 15211 15212 15213 15216 15217 15218 15222 15223 15224 15225 15226 15227 15307 15342 15361 15385 15405 15461 15482 15504 15581 15586; do curl -sf -o .cache/raw/$c.json https://raw.githubusercontent.com/niiyz/JapanCityGeoJson/master/geojson/15/$c.json; done
```

```bash
RAW_GEO_DIR=.cache/raw npm run data:geo
```

In the raw data, some exclaves and islands have their outer rings and holes mixed up (Kariwa Village, for example). `scripts/prepare-geo.mjs` corrects this. After correction, the areas of all 30 municipalities closely match the official figures.

### Deployment

Every push to `main` triggers GitHub Actions ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)), which builds the site and publishes it to GitHub Pages.

---

## ◆ Project structure

```
niigata-flow/
├── index.html                 Page skeleton (boot screen and panels)
├── src/
│   ├── main.ts                State, boot sequence, UI rendering, playback
│   ├── map.ts                 3D map, arcs, particles and pulses with deck.gl
│   ├── model.ts               Data loading, hourly and seasonal factors, flow calculation
│   └── style.css              Control-console design
├── public/data/
│   ├── niigata-municipalities.geojson   Municipal boundaries (simplified)
│   └── mobility.json                    Population, anchor points, OD (weekdays from the census)
├── scripts/
│   ├── prepare-geo.mjs        Fixes outer rings and holes in the boundaries
│   ├── extract-census.py      Converts the census Excel files for Niigata to CSV
│   ├── extract-jinryu.py      Aggregates the human-flow open data zip to CSV
│   └── build-data.mjs         Builds mobility.json from the census CSV and the holiday estimate
├── data/census2020/           CSV extracted from the census (OD, daytime/nighttime population)
├── data/jinryu/               Human-flow open data aggregated by municipality, month and day type
└── docs/images/               Images for the README
```

---

## ◆ Design

The design adapts the screen language of the control consoles seen in Evangelion to mobility analysis:

- Region names and verdicts in extra-bold Mincho
- Narrow Latin equipment labels
- Orange for machine information, cyan for inflow, red-orange for outflow
- Polygon nodes with clipped corners
- Deliberate contrast in information density, and static scan lines

No official logos, images or font files from the series are used. The screen does not reproduce the interface of any real organization.

## ◆ Credits

- Administrative boundaries: processed from "National Land Numerical Information (Administrative Boundaries)", Ministry of Land, Infrastructure, Transport and Tourism
- GeoJSON source: [niiyz/JapanCityGeoJson](https://github.com/niiyz/JapanCityGeoJson)
- Human-flow data: "Nationwide human-flow open data", MLIT ([G-Spatial Information Center](https://www.geospatial.jp/ckan/dataset/mlit-1km-fromto), Government Standard Terms of Use), processed
- Population and commuting data: "2020 Population Census, tabulation by place of work or schooling", Statistics Bureau of Japan ([e-Stat](https://www.e-stat.go.jp/en))
