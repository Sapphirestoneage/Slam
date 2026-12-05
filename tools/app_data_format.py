# SPDX-License-Identifier: AGPL-3.0-only
# Lays out the app's data files so they are easy to read: one field per line, with short lists (a chip, an option)
# kept on one line. Run after editing: python3 tools/app_data_format.py
import json, pathlib

def dump(v, ind=0):
    pad = "  " * ind
    one = json.dumps(v, ensure_ascii=False)
    if not isinstance(v, (dict, list)) or len(one) <= 100 - len(pad) and not (isinstance(v, dict) and ind < 2):
        return one
    if isinstance(v, list):
        return "[\n" + ",\n".join(pad + "  " + dump(x, ind + 1) for x in v) + "\n" + pad + "]"
    return "{\n" + ",\n".join(pad + "  " + json.dumps(k) + ": " + dump(x, ind + 1) for k, x in v.items()) + "\n" + pad + "}"

for f in pathlib.Path(__file__).parent.parent.glob("app/data/*.json"):
    d = json.loads(f.read_text())
    f.write_text(dump(d) + "\n")
