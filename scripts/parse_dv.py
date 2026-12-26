import json, re, sys
src, out = sys.argv[1], sys.argv[2]
want = {"Türkiye":"TR","China":"CN","India":"IN","Egypt":"EG","Ukraine":"UA","United Arab Emirates":"AE","Bahrain":"BH","Brazil":"BR","Kazakhstan":"KZ","Korea, Republic of (South Korea":"KR","Viet Nam":"VN"}
names = {"TR":"Türkiye","CN":"China","IN":"India","EG":"Egypt","UA":"Ukraine","AE":"United Arab Emirates","BH":"Bahrain","BR":"Brazil","KZ":"Kazakhstan","KR":"South Korea","VN":"Viet Nam"}
keep_sectors = {"Iron and steel":"steel","Aluminium":"aluminium"}
def num(s):
    s=s.strip()
    if s in ("-","N/A","","see below"): return None
    try: return float(s.replace(",", "."))
    except ValueError: return None
res = {}
cur = None; sector = None
for line in open(src, encoding="utf-8"):
    if line.startswith("## "):
        h = line[3:].strip()
        cur = want.get(h); sector=None
        if cur: res[cur] = {"name": names[cur], "goods": []}
        continue
    if not cur or not line.startswith("|"): continue
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if len(cells) < 5: continue
    if cells[1]=="" and cells[2]=="" and cells[0] in ("Cement","Fertilisers","Aluminium","Hydrogen","Iron and steel","Electricity"):
        sector = keep_sectors.get(cells[0]); continue
    if sector is None: continue
    cn = cells[0]
    if not re.fullmatch(r"[0-9 ]{4,}", cn): continue
    if cells[2].lower()=="see below": continue
    direct, total = num(cells[2]), num(cells[4])
    if direct is None and total is None: continue
    res[cur]["goods"].append({"cn": cn, "desc": cells[1].replace("\\[","[").replace("\\]","]"), "sector": sector,
        "direct": direct, "total": total, "route": cells[5] if len(cells)>5 else ""})
json.dump(res, open(out,"w",encoding="utf-8"), ensure_ascii=False, indent=0)
for k,v in res.items(): print(k, len(v["goods"]))
