"""国土交通省「全国の人流オープンデータ」（市区町村単位発地別）の新潟県分を CSV にまとめる。

実行（Python 標準ライブラリのみ）:
    python3 scripts/extract-jinryu.py <monthly_fromto_city_15.zip>

入力ファイル（G空間情報センター。ダウンロードにはユーザー登録が必要）:
    https://www.geospatial.jp/ckan/dataset/mlit-1km-fromto
    monthly_fromto_city_15（新潟県）

出力:
    data/jinryu/stay-city.csv
        year, month, dayflag(0=休日 1=平日 2=全日), timezone(0=昼 1=深夜 2=終日),
        code(新潟市の区は 15100 に合算), from_area(0=同一市区町村 1=県内他市町村 2=同地方他県 3=それ以外), population
"""

import csv
import io
import os
import sys
import zipfile
from collections import defaultdict

OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'jinryu', 'stay-city.csv')


def to_muni(code):
    # 新潟市の区（15101〜15108）は市（15100）にまとめる
    return '15100' if code.startswith('151') else code


def read_csvs(zf):
    # 外側の zip の中に、年月ごとの csv.zip が入っている
    for name in zf.namelist():
        if not name.endswith('.csv.zip'):
            continue
        with zipfile.ZipFile(io.BytesIO(zf.read(name))) as inner:
            for n in inner.namelist():
                if n.endswith('.csv'):
                    yield inner.read(n).decode('utf-8-sig')


def main():
    totals = defaultdict(int)
    with zipfile.ZipFile(sys.argv[1]) as zf:
        for text in read_csvs(zf):
            for r in csv.DictReader(io.StringIO(text)):
                key = (r['year'], r['month'].zfill(2), r['dayflag'], r['timezone'], to_muni(r['citycode']), r['from_area'])
                totals[key] += int(r['population'])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['year', 'month', 'dayflag', 'timezone', 'code', 'from_area', 'population'])
        for k in sorted(totals):
            w.writerow([*k, totals[k]])
    print('rows', len(totals))


if __name__ == '__main__':
    main()
