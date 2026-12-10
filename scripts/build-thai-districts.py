"""Build district reference points from HDX's tha_adminpoints.geojson."""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

source = json.loads(Path(sys.argv[1]).read_text())
provinces, districts = {}, defaultdict(list)
for feature in source["features"]:
    props = feature["properties"]
    code = props.get("srcid") or ""
    if props["level"] == 1 and re.fullmatch(r"TH\d{2}", code):
        provinces[code] = props["name1"]
    if props["level"] == 2 and re.fullmatch(r"TH\d{4}", code):
        name = "ป้อมปราบศัตรูพ่าย" if code == "TH1008" else props["name1"]
        lon, lat = feature["geometry"]["coordinates"]
        districts[code[:4]].append([code, name, round(lat, 6), round(lon, 6)])
assert len(provinces) == 77 and sum(map(len, districts.values())) == 928
records = {name: sorted(districts[code]) for code, name in provinces.items()}
assert len(records) == 77 and all(records.values())
data = [f"  {json.dumps(name, ensure_ascii=False)}: {json.dumps(rows, ensure_ascii=False, separators=(',', ':'))}" for name, rows in sorted(records.items())]
Path("dist/thai-district-points.js").write_text(
    "// Thailand COD-AB, OCHA/HDX, CC BY-IGO. Reference points, not addresses.\n"
    "const THAI_DISTRICT_POINTS = {\n" + ",\n".join(data) + "\n};\n"
)
