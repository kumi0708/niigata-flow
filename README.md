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
- **平日・休日**：平日は国勢調査の通勤・通学データ、休日はそれを国土交通省の人流オープンデータで補正した値に切り替えます。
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
> このアプリは**リアルタイム監視システムではありません**。平日の市町村間の移動は**令和2年国勢調査の通勤・通学者数**を、休日と季節変動は**国土交通省「全国の人流オープンデータ」**を使っています。どちらも公開されているオープンデータで、2020年前後の集計値です。

画面上では、すべての数値に次の3区分のどれかを付けています。色だけでなく形（塗り／枠線／斜線）でも見分けられます。

| 区分 | 内容 | 出典・方法 |
|---|---|---|
| <img src="https://img.shields.io/badge/公式統計-51e593?style=flat-square" alt="公式統計"> | **平日の市町村間の移動量**（1日あたり） | 令和2年国勢調査 従業地・通学地集計 第3表「従業地・通学地別 就業者・通学者数」（総務省統計局、e-Stat） |
| <img src="https://img.shields.io/badge/公式統計-51e593?style=flat-square" alt="公式統計"> | 市町村人口・昼間人口・流入／流出人口 | 令和2年国勢調査 従業地・通学地集計 第1-1表（総務省統計局、e-Stat） |
| <img src="https://img.shields.io/badge/公式統計-51e593?style=flat-square" alt="公式統計"> | 市町村境界 | 国土数値情報 行政区域データ（国土交通省）を加工 |
| <img src="https://img.shields.io/badge/推計-f6de30?style=flat-square" alt="推計"> | 1時間ごとの移動量、時間帯ごとの滞在人口 | 公式の日量を時間帯に配分して計算 |
| <img src="https://img.shields.io/badge/公式統計-51e593?style=flat-square" alt="公式統計"> | 休日÷平日の来訪者比、月別の来訪者、県外からの来訪者 | 国土交通省「全国の人流オープンデータ」（市区町村単位発地別、G空間情報センター） |
| <img src="https://img.shields.io/badge/推計-f6de30?style=flat-square" alt="推計"> | 休日の市町村間の移動量、10月以外の月の移動量 | 国勢調査の人数に人流オープンデータの比率を掛けて計算（下記） |
| <img src="https://img.shields.io/badge/デモ-a2601c?style=flat-square" alt="デモ"> | 時間帯の配分パターン | 表示用の仮定値 |

### どこまでがオープンデータそのままか

| 使い方 | 項目 |
|---|---|
| **値をそのまま表示** | 平日（10月）の市町村間の通勤・通学人数／人口・昼間人口・昼夜間人口比／他市町村・県外との通勤・通学人数（以上、国勢調査）、県外からの来訪者数・休日÷平日の来訪者比（人流オープンデータ）、市町村境界（国土数値情報） |
| **オープンデータの比率を掛けて計算**（画面では「推計」） | 休日の市町村間の移動人数、10月以外の月の移動人数 |
| **データがないため仮定値を使用**（画面では「デモ」） | 1時間ごとの配分パターン。これを掛けた「人/時」の値と時間帯ごとの滞在人口は「推計」 |

そのまま表示している値にも、次の整理だけは加えています。

- 新潟市の8区は1つの市に合算し、区の間の移動は市内の移動として除いています。
- 市町村境界は、表示を軽くするために形を簡略化しています。

### 平日：国勢調査の通勤・通学データ

国勢調査では「どこに住んでいる人が、どこの市町村に通勤・通学しているか」が市町村単位で公表されています。新潟県に住む人の表（第3表）から、**県内30市町村の間の通勤・通学者数（15歳未満の通学者を含む）**を取り出して、そのまま平日の1日の移動量として使っています。

- 新潟市の8区は1つの市にまとめ、区の間の移動は「市内の移動」として除いています。
- 県外への通勤・通学は地図上に行き先がないため矢印には含めず、詳細欄に人数（公式）を表示しています。
- 取り出した値は、第1-1表の「県内他市町村で従業・通学」の人数と30市町村すべてで一致することを確認しています。
- 対象月を10月（国勢調査の基準月）以外にした場合は、人流オープンデータの季節係数を掛けた**推計**の表示に切り替わります。

例：新発田市 → 新潟市 9,058人／日、見附市 → 長岡市 7,175人／日、五泉市 → 新潟市 6,705人／日（いずれも国勢調査の値）

### 休日・季節変動：国土交通省「全国の人流オープンデータ」

休日の市町村間の移動は国勢調査にないため、国土交通省の[全国の人流オープンデータ](https://www.geospatial.jp/ckan/dataset/mlit-1km-fromto)（市区町村単位発地別、2019〜2021年の月別・昼の平均滞在人口）を使って補正しています。

- **休日の移動**：行き先の市町村ごとに「県内の他市町村から来た人」の休日と平日の比を36か月分の合計で求め、国勢調査の通勤・通学人数に掛けています。どこから来るかの割合は平日と同じと仮定しています（推計）。
- **季節変動**：2019年（コロナ禍前）の月別の来訪者数を、10月を1とした比にして行き先側に掛けています。例えば湯沢町の休日は1〜3月に10月の数倍になります。
- **詳細欄**：休日÷平日の来訪者比と、県外からの来訪者数（2020年10月、平日・休日）をそのまま表示しています。

人流オープンデータは株式会社Agoopのスマートフォン位置情報をもとにした換算人口です。G空間情報センターでのユーザー登録後にダウンロードできます。

### 時間帯の配分

国勢調査には時刻の情報がないため、1時間ごとの値は「朝に出かけて夕方に戻る」配分パターン（デモ）を1日の移動量に掛けて求めています。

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

移動量のデータ（`public/data/mobility.json`）を作り直す場合は、e-Stat から国勢調査の Excel を取得して CSV に変換してから生成します（変換には Python の `openpyxl` が必要です）。

```bash
mkdir -p .cache/estat && curl -sL -o .cache/estat/t3.xlsx "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032214168&fileKind=0" && curl -sL -o .cache/estat/t1-1.xlsx "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032214141&fileKind=0"
```

```bash
python3 scripts/extract-census.py .cache/estat/t3.xlsx .cache/estat/t1-1.xlsx
```

休日・季節変動には、G空間情報センターからダウンロードした `monthly_fromto_city_15.zip`（要ユーザー登録）を使います。

```bash
python3 scripts/extract-jinryu.py data/jinryu/monthly_fromto_city_15.zip
```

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
│   └── mobility.json                    人口・代表点・OD（平日は国勢調査）
├── scripts/
│   ├── prepare-geo.mjs        境界データの外周・穴の補正
│   ├── extract-census.py      国勢調査の Excel から新潟県分を CSV に変換
│   ├── extract-jinryu.py      人流オープンデータの zip を CSV に集計
│   └── build-data.mjs         国勢調査 CSV と休日推計から mobility.json を生成
├── data/census2020/           国勢調査から取り出した CSV（OD・昼夜間人口）
├── data/jinryu/               人流オープンデータを市町村・月・平休日別に集計した CSV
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
- 人流データ：国土交通省「全国の人流オープンデータ」（[G空間情報センター](https://www.geospatial.jp/ckan/dataset/mlit-1km-fromto)、政府標準利用規約）を加工して作成
- 人口・通勤通学データ：総務省統計局「令和2年国勢調査 従業地・通学地による人口・就業状態等集計」（[e-Stat](https://www.e-stat.go.jp/)）
