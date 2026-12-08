"""令和2年国勢調査（従業地・通学地集計）の Excel から新潟県分を抜き出して CSV にする。

実行（openpyxl が必要）:
    python3 scripts/extract-census.py <第3表 新潟県常住地 xlsx> <第1-1表 xlsx>

入力ファイル（e-Stat から取得）:
    第3表 総数（男女）［新潟県（常住地）］
        https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032214168&fileKind=0
    第1-1表 常住地又は従業地・通学地別人口及び昼夜間人口比率
        https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032214141&fileKind=0

出力:
    data/census2020/od-commute.csv   常住市町村 → 従業・通学市町村 の人数（県内＋県外合計）
    data/census2020/day-night.csv    市町村ごとの夜間人口・昼間人口・流入・流出
"""

import csv
import os
import sys

import openpyxl

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'data', 'census2020')


def num(v):
    # e-Stat の表では「-」が 0 を表す
    if v in (None, '-', '…', 'x', 'X'):
        return 0
    return int(v)


def code_of(label):
    # "15201_長岡市" → "15201"
    return str(label).split('_', 1)[0]


def to_muni(code):
    # 新潟市の区（15101〜15108）は市（15100）にまとめる
    if code.startswith('151') and code != '15100':
        return '15100'
    return code


def extract_od(path):
    wb = openpyxl.load_workbook(path, read_only=True)
    ws = wb.worksheets[0]
    flows = {}
    for r in ws.iter_rows(min_row=11, values_only=True):
        if r[0] != '0_総数':
            continue
        home = code_of(r[3])
        # 常住地は「市町村」の行だけを使う（区の行は新潟市の行と重複する）
        if home == '15000' or (home.startswith('151') and home != '15100'):
            continue
        if not str(r[5]).startswith('02_'):
            continue
        dest_code = code_of(r[8])
        dest_pref = code_of(r[7])
        level = str(r[6])
        total = num(r[9])  # 総数（15歳未満通学者を含む）
        if total == 0 or dest_code == '00000':
            continue
        if dest_pref == '15':
            # 県内：市町村（a 以外）の行を使い、新潟市の区は市へ寄せる
            if dest_code == '15000':
                continue
            if dest_code == '15100':
                continue  # 区の行で集計するので市の小計は使わない
            key = (home, to_muni(dest_code))
        else:
            # 県外：都道府県単位の行（a）だけを使う
            if level != 'a':
                continue
            key = (home, 'PREF' + dest_pref)
        if key[0] == key[1]:
            continue  # 新潟市内の区間移動は市内の移動として除く
        flows[key] = flows.get(key, 0) + total
    return flows


def extract_day_night(path):
    wb = openpyxl.load_workbook(path, read_only=True)
    ws = wb.worksheets[0]
    rows = {}
    for r in ws.iter_rows(min_row=11, values_only=True):
        if r[3] != '0_総数' or r[4] != '00_総数':
            continue
        if not str(r[1]).startswith('15_'):
            continue
        code = code_of(r[2])
        if code == '15000' or (code.startswith('151') and code != '15100'):
            continue
        rows[code] = {
            'code': code,
            'name': str(r[2]).split('_', 1)[1],
            'night': num(r[5]),
            'day': num(r[17]),
            # 新潟市は「市内他区」を除いた市外との出入り
            'outflow': num(r[12]) + num(r[13]),
            'inflow': num(r[20]) + num(r[21]),
            'out_pref': num(r[13]),
            'in_pref': num(r[21]),
        }
    return rows


def main():
    od_path, t11_path = sys.argv[1], sys.argv[2]
    os.makedirs(OUT_DIR, exist_ok=True)
    flows = extract_od(od_path)
    with open(os.path.join(OUT_DIR, 'od-commute.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['home', 'dest', 'persons'])
        for (h, d), v in sorted(flows.items()):
            w.writerow([h, d, v])
    dn = extract_day_night(t11_path)
    with open(os.path.join(OUT_DIR, 'day-night.csv'), 'w', newline='', encoding='utf-8') as f:
        cols = ['code', 'name', 'night', 'day', 'outflow', 'inflow', 'out_pref', 'in_pref']
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        for k in sorted(dn):
            w.writerow(dn[k])
    print('od rows', len(flows), 'municipalities', len(dn))


if __name__ == '__main__':
    main()
