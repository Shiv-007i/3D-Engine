# The wandering samurai: straw hat, scarf, robe with wide sleeves, shoulder plates, sash, torn coat and cape, hakama tied below the knee.
# Runs inside build.py and uses its tools.
LIFT = 0.022      # thickness of the sandals
X, UP = V((1, 0, 0)), V((0, 0, 1))
rag = lambda j, k=1: ((j * 7919 + k * 104729) % 97) / 97            # the same tears every time
waist, chest = joint("Spine"), joint("Spine2")
hem = 1.06

# ---------- hakama
hakama = {}
for s, m in side_of.items():
    hip, knee, foot = joint(s + "UpLeg"), joint(s + "Leg"), joint(s + "Foot")
    way = [V((hip.x * 0.95, 0.005, 1.03)), V((hip.x + 0.02 * m, 0.0, 0.86)), V((knee.x + 0.012 * m, -0.005, 0.62)), V((knee.x + 0.02 * m, 0.0, 0.46)), V((knee.x + 0.022 * m, 0.0, 0.335))]
    size = lambda t: (curve([(0, 0.105), (0.3, 0.135), (0.62, 0.15), (0.84, 0.148), (0.95, 0.088), (1, 0.066)], t), curve([(0, 0.13), (0.3, 0.145), (0.62, 0.15), (0.84, 0.15), (0.95, 0.09), (1, 0.07)], t))
    pleat = lambda t, a: (0.010 * math.sin(a * 7 + 0.7) + 0.006 * math.sin(a * 13 + 2)) * (0.35 + t) * (1 if t < 0.93 else 0.3) + 0.012 * math.sin(t * 22 + 2 * math.sin(a * 2)) * max(0, t - 0.55)
    grid = loft(way, X * m, size, 22, 30, [leg[s]], 0.012, ripple=pleat)
    for row in grid:
        for p in row:
            if p.x * m < 0.006:
                p.x = 0.006 * m
    allow = lambda n, s=s: n == "Hips" or n in (s + "UpLeg", s + "Leg")
    hakama[s] = solid(piece("hakama" + s, grid, "pants", lambda i, j, p, allow=allow: like_body(p, allow, 14), closed=True))
    piece("cuff" + s, loft([way[-1] + UP * 0.022, way[-1] - UP * 0.012], X * m, lambda t: (0.07, 0.074), 3, 20, [leg[s]], 0.016), "main", lambda i, j, p, allow=allow: like_body(p, allow), closed=True, thick=0.01)

    # ---------- shins: dark wraps and crossed laces
    shin = [V((knee.x + 0.02 * m, 0.0, 0.36)), (knee + foot) / 2 + V((0, 0, -0.03)), foot + V((0, 0.004, 0.03))]
    lower = lambda i, j, p, s=s: like_body(p, lambda n: n in (s + "Leg", s + "Foot"))
    sock = piece("shin" + s, loft(shin, X * m, lambda t: (0.03, 0.03), 18, 16, [leg[s]], 0.008, ripple=lambda t, a: 0.004 * ((t * 9 + a / (2 * PI)) % 1)), "wrap", lower, closed=True)
    smooth_leg = loft(shin, X * m, lambda t: (0.03, 0.03), 18, 24, [leg[s]], 0.012, ease=6)
    calf = BVHTree.FromPolygons([p for r in smooth_leg for p in r], [(i * 24 + j, i * 24 + 24 + j, i * 24 + 24 + (j + 1) % 24, i * 24 + (j + 1) % 24) for i in range(17) for j in range(24)])
    for k, turn in enumerate((1, -1)):
        lace = []
        for i in range(17):
            t = i / 16
            c, a = bend(shin, 0.1 + t * 0.86), turn * t * 2 * PI * 1.5 + PI
            lace.append(c + V((math.sin(a) * m, -math.cos(a), 0)) * 0.12)
        ribbon(lace, 0.02, calf, 0.003, "main", lower, f"lace{s}{k}", steps=34, thick=0.005)
    piece("ankle" + s, loft([foot + V((0, 0.004, 0.05)), foot + V((0, 0.004, 0.022))], X * m, lambda t: (0.04, 0.045), 3, 18, [leg[s]], 0.013), "main", lower, closed=True, thick=0.008)

    # ---------- sandals
    low = [p for p, o in zip(points, owner) if o.startswith(s) and ("Foot" in o or "Toe" in o) and p.z < 0.05]
    mid = sum(low, V()) / len(low)
    shape = []
    for j in range(22):
        a = 2 * PI * j / 22
        d = V((math.sin(a), -math.cos(a), 0))
        far = max((p - mid).dot(d) - abs((p - mid).dot(V((d.y, -d.x, 0)))) * 0.25 for p in low)
        shape.append(mid + d * (far + 0.007))
    flat = lambda z, k: [V((mid.x + (p.x - mid.x) * k, mid.y + (p.y - mid.y) * k, z)) for p in shape]
    stand = lambda i, j, p, s=s: like_body(V((p.x, p.y, 0.02)), lambda n: n in (s + "Foot", s + "ToeBase"))
    piece("sole" + s, [flat(-LIFT, 0.01), flat(-LIFT, 0.97), flat(-LIFT + 0.006, 1), flat(-0.004, 1), flat(0, 0.98), flat(0, 0.01)], "sole", stand, closed=True, smooth=False)
    top = leg[s]
    toe = joint(s + "ToeBase")
    front = V((toe.x - 0.012 * m, toe.y - 0.035, 0.05))
    for k in (-1, 1):
        ribbon([front, V((toe.x + 0.03 * k, toe.y + 0.02, 0.06)), V((foot.x + 0.048 * k, foot.y - 0.055, 0.035)), V((foot.x + 0.05 * k, foot.y - 0.01, 0.012))], 0.016, top, 0.007, "main", stand, f"strap{s}{k}", steps=16, thick=0.008)

# ---------- robe
torso_way = [V((0, 0.0, 1.0)), V((0, 0.0, 1.1)), V((0, 0.012, 1.22)), V((0, 0.02, 1.34)), V((0, 0.012, 1.44)), V((0, 0.004, 1.53))][::-1]
size = lambda t: (curve([(0, 0.075), (0.18, 0.15), (0.35, 0.182), (0.6, 0.168), (0.82, 0.152), (1, 0.17)], t), curve([(0, 0.075), (0.18, 0.1), (0.4, 0.13), (0.7, 0.122), (1, 0.13)], t))
fold = lambda t, a: 0.006 * math.sin(a * 3 + t * 9) * math.sin(t * PI) + 0.005 * math.sin(a * 9 + 1) * max(0, t - 0.55)
trunk_like = lambda i, j, p: like_body(p, lambda n: n.startswith(("Hips", "Spine", "Neck")) or n.endswith("Shoulder"), 12)
robe = solid(piece("robe", loft(torso_way, X, size, 20, 40, [trunk], 0.014, ripple=fold, ease=6), "torso", trunk_like, closed=True))
for k, m in enumerate((-1, 1)):
    ribbon([V((0.03 * m, 0.12, 1.53)), V((0.085 * m, 0.03, 1.53)), V((0.075 * m, -0.09, 1.47)), V((0.02 * m, -0.18, 1.33)), V((-0.045 * m, -0.2, 1.2)), V((-0.09 * m, -0.18, 1.1))],
           0.05 if m == 1 else 0.044, robe, 0.004 + 0.005 * k, "cream" if m == 1 else "black", trunk_like, f"collar{m}", steps=28, thick=0.004)

# ---------- sleeves, wraps on the forearms
for s, m in side_of.items():
    a0, a1, a2 = joint(s + "Arm"), joint(s + "ForeArm"), joint(s + "Hand")
    inner = joint(s + "Shoulder").lerp(a0, 0.42) - UP * 0.012
    way = [inner, a0.lerp(a1, 0.12) + UP * 0.004, a0.lerp(a1, 0.6), a1 - UP * 0.01, a1.lerp(a2, 0.35) - UP * 0.03]
    size = lambda t: (curve([(0, 0.075), (0.3, 0.09), (0.6, 0.098), (1, 0.142)], t), curve([(0, 0.092), (0.3, 0.09), (0.6, 0.094), (1, 0.118)], t))
    fold = lambda t, a: 0.008 * math.sin(t * 17 + 1.6 * math.sin(a + 1)) * (0.4 + t) + 0.009 * math.sin(a * 5 + 1) * t * t
    of_arm = lambda i, j, p, s=s: like_body(p, lambda n: n.startswith(s) and n.endswith(("Shoulder", "Arm")) , 14)
    # the lower side of the opening hangs further down
    piece("sleeve" + s, loft(way, V((0, 1, 0)), size, 16, 26, [arm[s]], 0.012, ripple=fold, shift=lambda t, a: 0.035 * t ** 3 * math.cos(a) * -m), "sleeve", of_arm, closed=True, thick=0.007)
    fore = [a1.lerp(a2, 0.12), a1.lerp(a2, 0.5), a1.lerp(a2, 0.94)]
    near = lambda i, j, p, s=s: like_body(p, lambda n: n in (s + "ForeArm", s + "Hand"))
    piece("bracer" + s, loft(fore, V((0, 1, 0)), lambda t: (0.02, 0.02), 16, 16, [arm[s]], 0.008, ripple=lambda t, a: 0.005 * ((t * 7 + a / (2 * PI)) % 1)), "wrap", near, closed=True)
    piece("wrist" + s, loft([a1.lerp(a2, 0.84), a1.lerp(a2, 0.96)], V((0, 1, 0)), lambda t: (0.02, 0.02), 3, 16, [arm[s]], 0.014), "main", near, closed=True, thick=0.008)

    # ---------- shoulder plates, each over the next
    along = (a1 - a0).normalized()
    outward = V((m, 0, 0.35)).normalized()
    start = a0 - along * 0.045 + V((0, 0.0, 0.012))
    # stiff plates have a bone of their own: it follows the arm's direction but not its twist (runtime/cloth.js)
    chain("plate" + s, [a0, a0 + along * 0.2], s + "Shoulder")
    for k in range(4):
        c = start + along * (0.052 * k)
        wide = [0.106, 0.119, 0.126, 0.133][k]
        side = V((0, 1, 0))
        facing = math.atan2(outward.dot(side), outward.dot(along.cross(side)))
        arc = (facing - 1.32, facing + 1.32)
        grid = loft([c, c + along * 0.033, c + along * 0.068], side, lambda t: (wide * 0.95 + 0.008 * t, wide + 0.012 * t), 4, 13, arc=arc)
        piece(f"plate{s}{k}", grid, "sode", lambda i, j, p, s=s: {"plate" + s: 1}, thick=0.011, uv=lambda i, j, k=k: (j / 12, (k + i / 3) / 4))

# ---------- belt, sash, knot
belt_like = lambda i, j, p: like_body(p, lambda n: n in ("Hips", "Spine"), 14)
obi = piece("obi", loft([V((0, 0, 1.15)), V((0, 0, 1.1)), V((0, 0, 1.025))], X, lambda t: (0.165, 0.128), 5, 36, [robe], 0.01), "obi", belt_like, closed=True, thick=0.008)
belt = solid(obi)
piece("sash", loft([V((0, 0, 1.118)), V((0, 0, 1.092)), V((0, 0, 1.062))], X, lambda t: (0.17 + 0.012 * math.sin(t * PI), 0.133 + 0.012 * math.sin(t * PI)), 6, 36, [belt], 0.007, ripple=lambda t, a: 0.003 * math.sin(a * 11 + t * 7)), "sash", belt_like, closed=True, thick=0.01)
knot = V((-0.055, -0.185, 1.088))
hips_only = lambda i, j, p: {M + "Hips": 1}
ball = lambda c, rx, ry, rz, n=8: [[c + V((math.sin(PI * i / 6) * math.sin(2 * PI * j / n) * rx, -math.sin(PI * i / 6) * math.cos(2 * PI * j / n) * ry, math.cos(PI * i / 6) * rz)) for j in range(n)] for i in range(7)]
piece("knot", ball(knot, 0.03, 0.026, 0.034), "main", hips_only, closed=True)


# ---------- cloth that hangs from the belt
def panel(name, mid, half, length, region, rows=12, cols=9, flare=0.13, off=0.0, chains=1, links=3, ragged=0.0, slant=0.0, thick=0.007, top=hem):
    lengths = [length + slant * (j / (cols - 1) - 0.5) + ragged * ((1 if j % 2 else -1) * (0.35 + 0.65 * rag(j, len(name)))) for j in range(cols)]
    rx, ry = 0.178 + off, 0.142 + off
    out_so_far = [0.0] * cols
    grid = []
    for i in range(rows):
        t, row = i / (rows - 1), []
        for j in range(cols):
            s = j / (cols - 1) * 2 - 1
            a = mid + half * s * (1 + 0.12 * t)
            d = V((math.sin(a), -math.cos(a), 0))
            r = 1 / math.sqrt((math.sin(a) / rx) ** 2 + (math.cos(a) / ry) ** 2)
            z = top - lengths[j] * t
            c = V((0, 0, z))
            need = reach(list(hakama.values()) + [belt], c, d, 0.014 + off)
            far = max(r + flare * t ** 1.15, need, out_so_far[j] - 0.004)
            out_so_far[j] = far
            wave = 0.016 * t * math.sin(s * 5.2 + mid * 3) + 0.006 * t * math.sin(s * 11)
            row.append(c + d * (far + wave))
        grid.append(row)
    if chains > 1:
        for c in range(chains):
            j = round(c / (chains - 1) * (cols - 1))
            chain(f"{name}{c}", [grid[round(k / links * (rows - 1))][j] for k in range(links + 1)], "Hips")
    else:
        chain(name, [grid[round(k / links * (rows - 1))][cols // 2] for k in range(links + 1)], "Hips")
    w = hang(name, rows, list(range(chains)) if chains > 1 else None)
    return piece(name, grid, region, lambda i, j, p: w(i, j, p, cols), thick=thick)


panel("coatL", 1.95, 0.88, 0.6, "tail", rows=22, cols=16, flare=0.27, chains=5, links=7, ragged=0.06, slant=0.16)
panel("coatR", -1.95, 0.88, 0.6, "tail", rows=22, cols=16, flare=0.27, chains=5, links=7, ragged=0.06, slant=-0.16)
panel("front", -0.62, 0.42, 0.47, "side", rows=16, cols=9, flare=0.13, off=0.006, chains=3, links=6, slant=-0.1)
panel("apron", 0.42, 0.36, 0.45, "apron", rows=16, cols=9, flare=0.1, off=0.012, chains=3, links=6, slant=0.06)
panel("stripA", 0.62, 0.1, 0.24, "strip", rows=10, cols=4, flare=0.075, off=0.024, links=3, slant=0.03)
panel("stripB", 0.93, 0.12, 0.33, "strip", rows=10, cols=4, flare=0.11, off=0.022, links=3, slant=0.05)
panel("sashA", -0.36, 0.13, 0.38, "ribbon", rows=13, cols=4, flare=0.085, off=0.03, links=4, slant=0.03, top=1.085)
panel("sashB", -0.2, 0.1, 0.27, "ribbon", rows=10, cols=4, flare=0.07, off=0.036, links=3, slant=-0.03, top=1.085)

# ---------- cape
back = [solid(o) for o in pieces if o.name.startswith(("robe", "coat", "obi", "sash", "hakama"))]
rows, cols, links = 31, 16, 10
drop = [0.9 - 0.21 * (j / 7.5 - 1) + (1 if j % 2 else -1) * (0.012 + 0.05 * rag(j, 3)) for j in range(cols)]
grid, deep = [[None] * cols for _ in range(rows)], [0.0] * cols
for i in range(rows):
    t = i / (rows - 1)
    for j in range(cols):
        s = j / (cols - 1) * 2 - 1
        z = 1.5 - drop[j] * t
        x = s * (0.135 + 0.05 * min(1, t * 4) + 0.2 * t)
        need = 0.0
        for solid_part in back:
            hit, _, _, d = solid_part.ray_cast(V((x, 1, z)), V((0, -1, 0)), 1.0)
            if hit:
                need = max(need, hit.y + 0.022)
        y = max(need, 0.1 - 0.05 * s * s + 0.13 * t, deep[j] - 0.006)
        deep[j] = y
        grid[i][j] = V((x, y + 0.02 * t * math.sin(s * 8 + 1) + 0.008 * t * math.sin(s * 17), z))
for _ in range(3):      # what presses it out from below is rounded off
    for i in range(1, rows - 1):
        for j in range(cols):
            grid[i][j].y = max(grid[i][j].y, (grid[i - 1][j].y + grid[i + 1][j].y + grid[i][max(0, j - 1)].y + grid[i][min(cols - 1, j + 1)].y) / 4)
for c in range(8):
    j = round(c / 7 * (cols - 1))
    chain(f"cape{c}", [grid[round(k / links * (rows - 1))][j] for k in range(links + 1)], "Spine2")
w = hang("cape", rows, list(range(8)))
piece("cape", grid, "cape", lambda i, j, p: w(i, j, p, cols), thick=0.008, uv=lambda i, j: (j / (cols - 1), i / (rows - 1) * drop[j] / max(drop)))

# ---------- scarf: three thick turns, the lowest one drops to a point in front and behind
turns = [(1.478, 0.132, 0.122, 0.054, 0.046, 0.085, 0.07), (1.54, 0.106, 0.122, 0.05, 0.05, 0.03, 0.025), (1.6, 0.092, 0.126, 0.038, 0.046, 0.006, 0.012)]
for k, (z, rx, ry, thick_r, tall, drop_front, drop_back) in enumerate(turns):
    grid = []
    for q in range(12):
        b_ = 2 * PI * q / 12
        row = []
        for j in range(36):
            a = 2 * PI * j / 36
            d = V((math.sin(a), -math.cos(a), 0))
            front, rear = max(0, math.cos(a)) ** 3, max(0, -math.cos(a)) ** 3
            r = 1 / math.sqrt((math.sin(a) / rx) ** 2 + (math.cos(a) / ry) ** 2)
            swell = 1 + 0.16 * math.sin(a * 3 + k * 2) + 0.1 * math.sin(a * 7 + k)
            crease = 1 + 0.17 * math.sin(b_ * 3 + a * 2 + k)
            c = V((0, 0.004, z - drop_front * front - drop_back * rear + 0.008 * math.sin(a * 2 + k)))
            row.append(c + d * (r + math.cos(b_) * thick_r * swell * crease + 0.012 * front) + UP * math.sin(b_) * tall * swell * crease)
        grid.append(row)
    share_neck = [0.1, 0.45, 0.8][k]
    piece(f"scarf{k}", grid + [grid[0]], "scarf", lambda i, j, p, n=share_neck: {M + "Neck": n, M + "Spine2": 1 - n}, closed=True, uv=lambda i, j, k=k: (j / 36, (k + i / 12) / 3))
tail_grid = []
for i in range(11):
    t = i / 10
    c = V((0.115 + 0.02 * t, 0, 1.45 - 0.36 * t))
    hit = robe.ray_cast(V((c.x, -1, c.z)), V((0, 1, 0)), 1.2)[0]
    y = min((hit.y if hit else -0.13) - 0.022, -0.15 - 0.01 * t)
    tail_grid.append([V((c.x + (q / 3 - 0.5) * (0.055 + 0.03 * t), y - 0.012 * math.sin(q * 2.1 + t * 3), c.z - (0.03 * (q % 2) + 0.012 * q if i == 10 else 0))) for q in range(4)])
chain("scarf", [tail_grid[k][1] for k in range(0, 11, 2)], "Spine2")
w2 = hang("scarf", 11)
piece("scarftail", tail_grid, "ribbon", lambda i, j, p: w2(i, j, p, 4), thick=0.009)

# ---------- two long ends of the scarf that stream behind him, over the cape
behind = solid(next(o for o in pieces if o.name == "cape"))
for name, x0, lean_, long_, wide in (("tailA", 0.095, 0.15, 1.2, 0.105), ("tailB", -0.09, -0.14, 0.98, 0.09)):
    n, links, out_ = 37, 12, 0.0
    grid = []
    for i in range(n):
        t = i / (n - 1)
        c = V((x0 + lean_ * t, 0, 1.49 - long_ * t))
        hit = behind.ray_cast(V((c.x, 1.2, max(0.72, c.z))), V((0, -1, 0)), 1.4)[0]
        out_ = max(out_, (hit.y if hit else 0.1) + 0.03, 0.15 + 0.1 * t)
        half = wide * (0.42 + 0.35 * t) * (1 if t < 0.97 else 0.8)
        grid.append([V((c.x + (q / 4 - 0.5) * 2 * half, out_ + 0.012 * math.sin(q * 1.7 + t * 5) + 0.01 * math.sin(t * 9), c.z - (0.05 * (q % 2) + 0.02 * q if i == n - 1 else 0))) for q in range(5)])
    for c, j in ((0, 0), (1, 4)):
        chain(f"{name}{c}", [grid[round(k / links * (n - 1))][j] for k in range(links + 1)], "Spine2")
    wt = hang(name, n, [0, 1])
    piece(name, grid, "ribbon", lambda i, j, p, wt=wt: wt(i, j, p, 5), thick=0.006)

# ---------- hat
crown, brim, high = V((0, -0.022, 1.668)), 0.292, 0.17
head_only = lambda i, j, p: {M + "Head": 1}
disc = lambda r, a: (0.5 + 0.5 * r * math.sin(a), 0.5 + 0.5 * r * math.cos(a))
ring = lambda r, z, n=40: [crown + V((math.sin(2 * PI * j / n) * r, -math.cos(2 * PI * j / n) * r, z)) for j in range(n)]
over = [(0.004, 1.0), (0.12, 0.93), (0.3, 0.755), (0.5, 0.53), (0.7, 0.31), (0.88, 0.115), (1.0, 0.0)]
piece("hat", [ring(r * brim, z * high) for r, z in over], "hat", head_only, closed=True, uv=lambda i, j: disc(over[i][0], 2 * PI * j / 32))
under = [(1.0, -0.004), (0.86, 0.09), (0.6, 0.36), (0.004, 0.88)]
piece("hatunder", [ring(r * brim, z * high) for r, z in under], "hat_in", head_only, closed=True, uv=lambda i, j: disc(under[i][0], 2 * PI * j / 32), flip=True)
piece("hatrim", [[crown + V((math.sin(2 * PI * j / 32) * (brim + 0.006 * math.cos(q * PI / 3)), -math.cos(2 * PI * j / 32) * (brim + 0.006 * math.cos(q * PI / 3)), 0.006 * math.sin(q * PI / 3) - 0.001)) for j in range(32)] for q in range(7)], "gold", head_only, closed=True)

# ---------- sword beside the left hip, outside all the cloth and tied to the belt: the sheath keeps the blade, the sword has a bone of its own so that it can be drawn
guard, tip = V((0.25, -0.15, 1.085)), V((0.425, 0.53, 0.86))
grip = guard - (tip - guard).normalized() * 0.245
line_of = (tip - guard).normalized()
chain("sheath", [guard, tip], "Hips")
chain("sheathtip", [tip, tip + line_of * 0.05], "Hips")
for k, t in enumerate((0.07, 0.2)):
    on = guard.lerp(tip, t)
    from_belt = V((0.172, on.y * 0.75, 1.085))
    piece(f"cord{k}", loft([from_belt, from_belt.lerp(on, 0.55) - UP * 0.012, on + UP * 0.022], UP, lambda t: (0.007, 0.007), 7, 6), "main", lambda i, j, p: {M + "Hips": 1}, closed=True)
    piece(f"loop{k}", loft([on - line_of * 0.011, on + line_of * 0.011], line_of.cross(UP).normalized(), lambda t: (0.0175, 0.027), 3, 10), "main", lambda i, j, p: {"sheath": 1}, closed=True, thick=0.004)
chain("sword", [guard, grip], "Hips")
sheathed, drawn = (lambda i, j, p: {"sheath": 1}), (lambda i, j, p: {"sword": 1})
arch = (guard + tip) / 2 + V((0, 0, -0.022))
flat_side = line_of.cross(UP).normalized()
piece("sheath", loft([guard, guard.lerp(arch, 0.5) - UP * 0.006, arch, arch.lerp(tip, 0.5) - UP * 0.006, tip], flat_side, lambda t: (0.0125, 0.021) if t < 0.99 else (0.004, 0.008), 14, 10), "saya", sheathed, closed=True)
piece("mouth", loft([guard, guard + line_of * 0.03], flat_side, lambda t: (0.0155, 0.0245), 3, 10), "gold", sheathed, closed=True, thick=0.003)
piece("tsuba", [[guard - line_of * (0.006 if k in (0, 1) else 0.013) + (flat_side * math.sin(2 * PI * j / 16) + line_of.cross(flat_side) * math.cos(2 * PI * j / 16)) * (0.002 if k in (0, 3) else 0.04) for j in range(16)] for k in range(4)], "gold", drawn, closed=True, smooth=False)
piece("handle", loft([guard - line_of * 0.012, guard.lerp(grip, 0.5) + UP * 0.004, grip], flat_side, lambda t: (0.0135, 0.019), 9, 10), "tsuka", drawn, closed=True)
piece("pommel", ball(grip, 0.0165, 0.0165, 0.021), "gold", drawn, closed=True)
blade_way = [guard, arch, tip - line_of * 0.02]
piece("blade", loft(blade_way, flat_side, lambda t: (0.0032, 0.0145 * (1 if t < 0.93 else 1 - (t - 0.93) * 12)), 12, 4), "steel", drawn, closed=True, smooth=False, line=0.4)

# ---------- face cloth over nose and mouth
eye = joint("Head").z + 0.085
piece("mask", loft([V((0, -0.01, eye - 0.012)), V((0, -0.014, eye - 0.06)), V((0, -0.012, eye - 0.13))], X, lambda t: (0.03, 0.03), 8, 24, [neck], 0.006, arc=(-2.0, 2.0), ripple=lambda t, a: 0.012 * max(0, math.cos(a)) ** 8 * math.sin(t * PI)), "black", head_only, thick=0.004, line=0.5)
piece("hood", loft([V((0, 0.004, 1.5)), V((0, 0.0, 1.58)), V((0, -0.002, 1.66)), V((0, 0.0, 1.735))], X, lambda t: (0.05, 0.05), 9, 26, [neck], 0.01, arc=(0.95, 2 * PI - 0.95), ease=0), "black", head_only, thick=0.004, line=0.5)
