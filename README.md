<div align="center">

<img src="docs/images/boot.png" alt="NIIGATA FLOW 起動画面" width="100%">

# NIIGATA FLOW

**新潟県 人流解析システム — HUMAN MOBILITY ANALYSIS SYSTEM**

新潟県30市町村の人の動きを、3D地図・立体アーク・発光パーティクルで可視化する<br>
近未来の都市管制コンソール風 Web アプリケーション

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-kumi0708.github.io%2Fniigata--flow-ff8a00?style=for-the-badge&labelColor=030504)](https://kumi0708.github.io/niigata-flow/)
[![Deploy](https://img.shields.io/github/actions/workflow/status/kumi0708/niigata-flow/deploy.yml?branch=main&style=for-the-badge&label=DEPLOY&labelColor=030504)](https://github.com/kumi0708/niigata-flow/actions/workflows/deploy.yml)

**日本語** ・ [English](README.en.md)

</div>

---

## ▶ デモ

**👉 [https://kumi0708.github.io/niigata-flow/](https://kumi0708.github.io/niigata-flow/)**（PC・スマートフォン対応、インストール不要）

<p align="center">
  <img src="docs/images/demo.gif" alt="起動から新発田市へのカメラ移動" width="100%">
  <br><sub>起動演出 → 県全域 → 新発田市へのシネマティックなカメラ移動</sub>
</p>

<p align="center">
  <img src="docs/images/tour.gif" alt="地域選択・全域ネットワーク・流出モードの切替" width="100%">
  <br><sub>地域選択時の解析アニメーション → 全域ネットワーク → 長岡市の流出モード</sub>
</p>

---

## ◆ メイン画面

![メイン画面（新発田市・平日8時・双方向）](docs/images/hero.png)

| 位置 | 表示内容 |
|---|---|
| **上部** | システム名、選択中の地域、データ区分の凡例（公式統計／推計／デモ）、システム状態、端末時刻、動きの停止ボタン |
| **左側** | 地域選択（プルダウン＋六角形タイルマップ）、表示モード、平日・休日、レイヤー設定 |
| **中央** | 新潟県の3D地図（高さ＝人口密度）、立体アーク、人流パーティクル、都市パルス、大きな地域名と判定語 |
| **右側** | 流入・流出人数、3系統判定、移動先ランキング、人口集中ランキング、地域の詳細 |
| **下部** | 時間スライダー、自動再生、再生速度、対象年月、データ出典 |

---

## ◆ 主な機能

### 🛰 3D人流マップ

市町村ごとに人口密度で立ち上げた3D地図の上に、移動量に比例した太さの**立体アーク**と、移動量に比例した数の**発光パーティクル**を流します。流出はオレンジ、流入はシアンで表示します。各都市からは、滞在人口の大きさに応じた**パルス**が広がります。

<table>
<tr>
<td width="50%"><img src="docs/images/network.png" alt="全域ネットワーク"><br><sub><b>全域ネットワーク</b>：県内の主要な移動70本を同時に表示。新潟市・長岡市・上越市を中心とした都市間ネットワークが浮かび上がります</sub></td>
<td width="50%"><img src="docs/images/niigata.png" alt="新潟市・双方向"><br><sub><b>新潟市・双方向</b>：平日朝8時。県内各地からの通勤・通学の流入（シアン）が集中します</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/images/nagaoka-evening.png" alt="長岡市・夕方の流出"><br><sub><b>長岡市・平日17時・流出モード</b>：帰宅時間帯に周辺の市町村へ戻る流れ</sub></td>
<td width="50%"><img src="docs/images/yuzawa-holiday.png" alt="湯沢町・休日1月の流入"><br><sub><b>湯沢町・休日・1月・流入モード</b>：季節係数（デモ）により冬の流入が増加</sub></td>
</tr>
</table>

### 🎯 地域選択時の解析アニメーション

地図上の市町村やタイルマップをクリックすると、カメラがその地域へ移動し、レーダー状の波紋と「ANALYZING」の解析帯が走ります。完了後、数値がカウントアップして確定します。

![解析アニメーション](docs/images/analyzing.png)

### ⬡ 3系統判定（ANALYSIS UNITS）

MAGI 風の3つの判定ユニットに、**実際に計算した3つの指標**を割り当てています。判定の基準と根拠も同じ画面に表示します。

<table>
<tr>
<td width="38%"><img src="docs/images/panel-right.png" alt="右パネル"></td>
<td>

| ユニット | 指標 | 判定 |
|---|---|---|
| **BALANCE·1** 収支 | 純流入 ÷（流入＋流出） | ±8% で 流入超過／均衡／流出超過 |
| **STAY·2** 滞在 | 現時刻の滞在人口 ÷ 夜間人口 | ±3% で 昼間集中／中立／居住地型 |
| **HUB·3** 結節 | 日量300人以上の流入元の数 | 10以上 広域拠点／4以上 地域拠点／周辺 |

右パネルにはこのほか、以下を表示します。

- 流入・流出人数（1時間あたり／1日あたり）と純流入
- 移動先ランキング（流入モードでは流入元ランキング）
- 人口集中ランキング（その時間帯の滞在人口）
- 人口・面積・人口密度・昼夜間人口比などの詳細

</td>
</tr>
</table>

### 🎛 操作パネル

<table>
<tr>
<td width="24%"><img src="docs/images/panel-left.png" alt="左パネル"></td>
<td>

- **地域選択**：プルダウンか、30市町村を地理の位置関係に沿って並べた**六角形タイルマップ**から選びます。流出先・流入元のタイルは色が変わります。
- **表示モード**：流出／流入／双方向／全域ネットワーク
- **平日・休日**：通勤中心の平日と、観光・買い物中心の休日で、移動の推計を切り替えます。
- **レイヤー**：人口密度の押出、移動アーク、人流パーティクル、都市パルス、地名ラベルを個別に表示・非表示にできます。
- **カメラ**：県全域／選択地域へワンクリックで移動します。地図はドラッグで回転・傾け、ホイールで拡大縮小できます。

</td>
</tr>
</table>

### ⏱ タイムライン

![タイムライン](docs/images/timeline.png)

時間スライダーの背面には、選択地域の時間帯ごとの移動量の波形を表示します。自動再生（×1／×2／×4）で、1日の人流の変化を連続して再生できます。対象年月を変えると、季節係数（デモ）が反映されます。

### 🚀 起動演出

`NIIGATA FLOW SYSTEM → INITIALIZING → LOADING GEOSPATIAL DATA → LOADING HUMAN MOBILITY DATA → SYSTEM READY` の各行は、**実際のデータ取得の完了と連動**して進みます。取得に失敗した場合はエラーと再読み込みボタンを表示します。`Esc` キーかボタンでスキップできます。

### 📱 スマートフォン対応

<table>
<tr>
<td width="50%" align="center"><img src="docs/images/mobile-top.png" alt="スマホ：地図" width="300"></td>
<td width="50%" align="center"><img src="docs/images/mobile-results.png" alt="スマホ：解析結果" width="300"></td>
</tr>
</table>

幅900px未満では、地図 → 時間操作 → 条件 → 解析結果 の順に縦に並びます。タップしやすいよう、ボタンは44px以上の高さを確保しています。データ区分と「非リアルタイム」の表示は、スマホでも常に画面上部に出ます。

---

## ◆ データについて

> [!IMPORTANT]
> このアプリは**リアルタイム監視システムではありません**。表示する移動量は、公開統計から計算した**推計値**です。携帯電話の位置情報などの実測データは使っていません。

画面上では、すべての数値に次の3区分のどれかを付けています。色だけでなく形（塗り／枠線／斜線）でも見分けられます。

| 区分 | 内容 | 出典・方法 |
|---|---|---|
| <img src="https://img.shields.io/badge/公式統計-51e593?style=flat-square" alt="公式統計"> | 市町村人口（2020年） | 令和2年国勢調査（総務省統計局） |
| <img src="https://img.shields.io/badge/公式統計-51e593?style=flat-square" alt="公式統計"> | 市町村境界 | 国土数値情報 行政区域データ（国土交通省）を加工 |
| <img src="https://img.shields.io/badge/推計-f6de30?style=flat-square" alt="推計"> | 市町村間の移動量 | 重力モデルによる推計（下記） |
| <img src="https://img.shields.io/badge/デモ-a2601c?style=flat-square" alt="デモ"> | 時間帯の変化・季節係数 | 表示用の仮定値 |

### 推計モデル

県内の市町村 *i* から *j* への1日あたりの移動量を、**重力モデル**で推計しています。

```
T_ij = 出発人口_i × 市外移動率_i × [ P_j^α · 魅力度_j · exp(−距離_ij / β) ] ÷ Σ_k[ … ]
```

- **市外移動率**：人口5万人を基準にし、人口が多いほど小さくなります（大都市ほど市内で移動が完結するため）。周辺に目的地が少ない地域ほど、さらに小さくなります。
- **α > 1**：就業・商業機能が大都市に集まる効果を表します。
- **魅力度**：平日は工業地帯（聖籠町・刈羽村）、休日は観光地（湯沢町・弥彦村・佐渡市など）を高く設定しています。
- **離島**（佐渡市・粟島浦村）との移動は、航路しかないため大きく減らしています。
- 1時間ごとの値は、日量に時間帯の変化パターン（往路・帰路、デモ）を掛けて求めています。

この結果、新潟市・長岡市・聖籠町・刈羽村は昼間に人が増え、周辺の市町村は減るという、実際の通勤構造に近い傾向が出ます。ただし**県外との移動**（首都圏からのスキー客など）と**市町村内の移動**は含みません。

> [!NOTE]
> 人口は国勢調査の値を `scripts/build-data.mjs` に転記したものです。研究や業務に使う場合は、[e-Stat](https://www.e-stat.go.jp/) の公表値と照合してください。

---

## ◆ アクセシビリティと動きの制御

- 右上の **「動きを停止」** で、パーティクル・パルス・カメラ移動・カウントアップ・解析演出をすべて止められます。
- OS の「視差効果を減らす」（`prefers-reduced-motion`）が有効な場合は、最初から停止した状態で起動します。
- 点滅表示はありません。走査線は動かない静止表示です。
- タイルマップ・表示切替はキーボードで操作できます（`Tab`／`Enter`／矢印キー）。`[` `]` で時間帯を前後に移動します。
- 状態は色だけでなく、判定語（流入超過など）と形でも示します。

---

## ◆ 技術構成

| 分類 | 使用技術 |
|---|---|
| ビルド | [Vite](https://vite.dev/) ＋ TypeScript |
| 3D描画 | [deck.gl](https://deck.gl/)（GeoJsonLayer／PathLayer／ScatterplotLayer／TextLayer） |
| UI | HTML ＋ CSS（UIライブラリは使用していません）。判定ユニット・タイルマップは SVG |
| 書体 | Noto Serif JP（900）、Barlow Condensed、Share Tech Mono、Noto Sans JP（Google Fonts） |
| データ加工 | [mapshaper](https://github.com/mbloch/mapshaper)、Node.js スクリプト |
| 公開 | GitHub Actions → GitHub Pages |

背景の地図タイルは使わず、市町村境界のポリゴンだけで地図を描いています。外部の地図APIキーは必要ありません。

---

## ◆ ローカルでの実行

```bash
git clone https://github.com/kumi0708/niigata-flow.git
cd niigata-flow
npm install
npm run dev
```

ブラウザで http://localhost:5178 を開きます。本番用のビルドは次のコマンドで `dist/` に出力されます。

```bash
npm run build
```

### データの再生成

推計の移動量（`public/data/mobility.json`）を作り直す場合：

```bash
npm run data:mobility
```

市町村境界（`public/data/niigata-municipalities.geojson`）を作り直す場合は、生データを取得してから加工します。

```bash
mkdir -p .cache/raw && for c in 15101 15102 15103 15104 15105 15106 15107 15108 15202 15204 15205 15206 15208 15209 15210 15211 15212 15213 15216 15217 15218 15222 15223 15224 15225 15226 15227 15307 15342 15361 15385 15405 15461 15482 15504 15581 15586; do curl -sf -o .cache/raw/$c.json https://raw.githubusercontent.com/niiyz/JapanCityGeoJson/master/geojson/15/$c.json; done
```

```bash
RAW_GEO_DIR=.cache/raw npm run data:geo
```

元データには、飛び地や離島のリングの「外周」と「穴」の区別が崩れている箇所があります（刈羽村など）。`scripts/prepare-geo.mjs` でこれを補正しています。補正後の面積は、30市町村とも公表値とほぼ一致します。

### デプロイ

`main` ブランチに push すると、GitHub Actions（[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)）がビルドし、GitHub Pages に自動で公開します。

---

## ◆ ディレクトリ構成

```
niigata-flow/
├── index.html                 画面の骨格（起動画面・各パネル）
├── src/
│   ├── main.ts                状態管理・起動演出・UI描画・再生制御
│   ├── map.ts                 deck.gl による3D地図・アーク・パーティクル・パルス
│   ├── model.ts               データ読込、時間帯・季節係数、流動量の計算
│   └── style.css              管制コンソールのデザイン
├── public/data/
│   ├── niigata-municipalities.geojson   市町村境界（簡略化済み）
│   └── mobility.json                    人口・代表点・推計OD
├── scripts/
│   ├── prepare-geo.mjs        境界データの外周・穴の補正
│   └── build-data.mjs         重力モデルによるOD推計
└── docs/images/               README 用の画像
```

---

## ◆ デザインについて

エヴァンゲリオン的な劇中コンソールの画面文法を、人流分析に合わせて翻案したデザインです。

- 極太の明朝による地域名と判定語
- 細長い欧文の機器ラベル
- オレンジの機械情報、シアンの流入、橙赤の流出
- 角を落とした多角形ノード
- 情報密度の強弱、静止した走査線

公式作品のロゴ・画像・フォントファイルは使用していません。また、実在の組織の画面を再現したものでもありません。

## ◆ クレジット

- 行政区域データ：国土交通省「国土数値情報（行政区域データ）」を加工して作成
- GeoJSON の取得元：[niiyz/JapanCityGeoJson](https://github.com/niiyz/JapanCityGeoJson)
- 人口：総務省統計局「令和2年国勢調査」
