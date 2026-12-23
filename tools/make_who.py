# Rút gọn bảng chuẩn tăng trưởng WHO (LMS theo ngày / theo cm) thành các điểm nút để nội suy tuyến tính.
# Chạy: python3 tools/make_who.py <thư mục chứa các file xlsx tải từ who.int> > src/data/who.js
import sys, json, openpyxl
D = sys.argv[1]
def load(name):
    rows = list(openpyxl.load_workbook(f"{D}/{name}.xlsx", data_only=True).active.iter_rows(values_only=True))[1:]
    return [(float(r[0]), float(r[1]), float(r[2]), float(r[3])) for r in rows if r[0] is not None]
def val(l, m, s, z): return m*(1+l*s*z)**(1/l) if abs(l) > 1e-9 else m*2.718281828459045**(s*z)
def zof(l, m, s, y):
    import math
    return ((y/m)**l-1)/(l*s) if abs(l) > 1e-9 else math.log(y/m)/s
def err(a, b, p):
    f = (p[0]-a[0])/(b[0]-a[0]); q = [a[i]+(b[i]-a[i])*f for i in (1, 2, 3)]
    return max(abs(zof(*q, val(p[1], p[2], p[3], z))-z) for z in (-3, -2, 0, 2, 3))
def thin(pts, tol):
    keep = [0]; i = 0; n = len(pts)
    while i < n-1:
        lo, hi = i+1, n-1            # bước xa nhất mà sai số vẫn dưới tol
        ok = lambda j: all(err(pts[i], pts[j], pts[k]) <= tol for k in range(i+1, j))
        j = i+1; step = 1
        while j+step <= n-1 and ok(j+step): j += step; step *= 2
        while step >= 1:
            if j+step <= n-1 and ok(j+step): j += step
            else: step //= 2
        keep.append(j); i = j
    return [pts[k] for k in keep]
def pack(pts): return [[int(p[0]) if p[0] == int(p[0]) else round(p[0], 1), round(p[1], 4), round(p[2], 4), round(p[3], 5)] for p in pts]
out = {}
for sex, s in (("male", "boys"), ("female", "girls")):
    l = load(f"lhfa_{s}")
    out[sex] = {
        "w": [pack(thin(load(f"wfa_{s}"), .008))],
        # dưới 731 ngày: chiều dài nằm; từ 731 ngày: chiều cao đứng (lệch 0,7 cm)
        "l": [pack(thin([p for p in l if p[0] <= 730], .008)), pack(thin([p for p in l if p[0] >= 731], .008))],
        "h": [pack(thin(load(f"hcfa_{s}"), .008))],
        "wl": [pack(thin(load(f"wfl_{s}"), .008))],
        "wh": [pack(thin(load(f"wfh_{s}"), .008))],
    }
print("// Chuẩn tăng trưởng trẻ em WHO 2006, tham số LMS. File này do tools/make_who.py sinh ra, đừng sửa tay.")
print("// w, l, h: [ngày tuổi, L, M, S]; wl (dưới 24 tháng), wh (từ 24 tháng): [chiều cao cm, L, M, S].")
print("export const WHO = " + json.dumps(out, separators=(",", ":")) + ";")
sys.stderr.write(json.dumps({k: {a: [len(x) for x in b] for a, b in v.items()} for k, v in out.items()})+"\n")
