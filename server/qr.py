"""二维码点阵（只用标准库）：字节模式、纠错等级 M、版本 1–10（最多 213 字节，够一条链接）。
matrix(text) 返回一行一个字符串的列表，'1' = 黑。不含四周留白，画的时候自己留 4 格。
算法照 ISO/IEC 18004：数据 → Reed-Solomon 纠错 → 分块交织 → 摆功能图形 → 之字形填数据 → 8 种掩码按扣分选最好的。"""

# 版本 → (每块纠错码字数, [(块数, 每块数据码字数), …])，纠错等级 M
_M = {1: (10, [(1, 16)]), 2: (16, [(1, 28)]), 3: (26, [(1, 44)]), 4: (18, [(2, 32)]), 5: (24, [(2, 43)]),
      6: (16, [(4, 27)]), 7: (18, [(4, 31)]), 8: (22, [(2, 38), (2, 39)]), 9: (22, [(3, 36), (2, 37)]), 10: (26, [(4, 43), (1, 44)])}
_ALIGN = {1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]}
_REM = {1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0}

_EXP, _LOG = [0] * 512, [0] * 256
_x = 1
for _i in range(255):
    _EXP[_i] = _x
    _LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    _EXP[_i] = _EXP[_i - 255]


def _mul(a, b):
    return 0 if a == 0 or b == 0 else _EXP[_LOG[a] + _LOG[b]]


def _rs(data, n):
    gen = [1]
    for i in range(n):   # (x - α^0)(x - α^1)…(x - α^(n-1))
        gen = [a ^ _mul(b, _EXP[i]) for a, b in zip(gen + [0], [0] + gen)]
    res = [0] * n
    for d in data:
        f = d ^ res[0]
        res = res[1:] + [0]
        for j in range(n):
            res[j] ^= _mul(gen[j + 1], f)
    return res


def _codewords(raw):
    for v in range(1, 11):
        ec, groups = _M[v]
        cap = sum(b * d for b, d in groups)
        cc = 8 if v < 10 else 16
        if 4 + cc + 8 * len(raw) <= cap * 8:
            break
    else:
        raise ValueError('太长了：二维码最多放 213 个字节')
    bits = [0, 1, 0, 0] + [(len(raw) >> i) & 1 for i in range(cc - 1, -1, -1)]
    for b in raw:
        bits += [(b >> i) & 1 for i in range(7, -1, -1)]
    bits += [0] * min(4, cap * 8 - len(bits))
    bits += [0] * (-len(bits) % 8)
    data = [int(''.join(map(str, bits[i:i + 8])), 2) for i in range(0, len(bits), 8)]
    pad = 0
    while len(data) < cap:
        data.append((0xEC, 0x11)[pad % 2])
        pad += 1
    blocks, k = [], 0
    for nb, nd in groups:
        for _ in range(nb):
            blocks.append(data[k:k + nd])
            k += nd
    out = []
    for i in range(max(len(b) for b in blocks)):
        out += [b[i] for b in blocks if i < len(b)]
    eccs = [_rs(b, ec) for b in blocks]
    for i in range(ec):
        out += [e[i] for e in eccs]
    return v, out


def _penalty(m):
    n, s = len(m), 0
    for rows in (m, [list(c) for c in zip(*m)]):
        for r in rows:   # 一行 / 一列里连续同色 ≥ 5
            run, prev = 0, None
            for c in r:
                if c == prev:
                    run += 1
                else:
                    if run >= 5:
                        s += run - 2
                    run, prev = 1, c
            if run >= 5:
                s += run - 2
            line = ''.join('1' if c else '0' for c in r)   # 像定位图形的 1:1:3:1:1
            s += 40 * (line.count('10111010000') + line.count('00001011101'))
    for y in range(n - 1):   # 2 × 2 同色
        for x in range(n - 1):
            if m[y][x] == m[y][x + 1] == m[y + 1][x] == m[y + 1][x + 1]:
                s += 3
    dark = sum(map(sum, m))   # 黑白比例
    s += abs(dark * 20 - n * n * 10) // (n * n) * 10
    return s


def matrix(text):
    v, cw = _codewords(text.encode('utf-8'))
    n = 17 + 4 * v
    m = [[0] * n for _ in range(n)]
    fn = [[False] * n for _ in range(n)]

    def put(x, y, d):
        m[y][x] = 1 if d else 0
        fn[y][x] = True

    for i in range(n):   # 定时图形
        put(6, i, i % 2 == 0)
        put(i, 6, i % 2 == 0)
    for cx, cy in ((3, 3), (n - 4, 3), (3, n - 4)):   # 三个角的定位图形 + 分隔白边
        for dy in range(-4, 5):
            for dx in range(-4, 5):
                x, y = cx + dx, cy + dy
                if 0 <= x < n and 0 <= y < n:
                    d = max(abs(dx), abs(dy))
                    put(x, y, d not in (2, 4))
    al = _ALIGN[v]
    for i, ax in enumerate(al):   # 校正图形
        for j, ay in enumerate(al):
            if (i == 0 and j == 0) or (i == 0 and j == len(al) - 1) or (i == len(al) - 1 and j == 0):
                continue
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    put(ax + dx, ay + dy, max(abs(dx), abs(dy)) != 1)

    def fmt(mask):
        d = (0 << 3) | mask   # 纠错等级 M 的格式位是 00
        r = d
        for _ in range(10):
            r = (r << 1) ^ ((r >> 9) * 0x537)
        b = ((d << 10) | r) ^ 0x5412
        g = lambda i: (b >> i) & 1
        for i in range(6):
            put(8, i, g(i))
        put(8, 7, g(6))
        put(8, 8, g(7))
        put(7, 8, g(8))
        for i in range(9, 15):
            put(14 - i, 8, g(i))
        for i in range(8):
            put(n - 1 - i, 8, g(i))
        for i in range(8, 15):
            put(8, n - 15 + i, g(i))
        put(8, n - 8, 1)   # 固定的黑点

    fmt(0)   # 先占位，选好掩码再写真的
    if v >= 7:
        r = v
        for _ in range(12):
            r = (r << 1) ^ ((r >> 11) * 0x1F25)
        b = (v << 12) | r
        for i in range(18):
            a, c = n - 11 + i % 3, i // 3
            put(a, c, (b >> i) & 1)
            put(c, a, (b >> i) & 1)

    bits = []
    for c in cw:
        bits += [(c >> i) & 1 for i in range(7, -1, -1)]
    bits += [0] * _REM[v]
    i, right = 0, n - 1
    while right >= 1:   # 之字形：两列一组，从右下往上、再往下
        if right == 6:
            right = 5
        for vert in range(n):
            for j in range(2):
                x = right - j
                y = n - 1 - vert if ((right + 1) & 2) == 0 else vert
                if not fn[y][x] and i < len(bits):
                    m[y][x] = bits[i]
                    i += 1
        right -= 2

    masks = [lambda x, y: (x + y) % 2 == 0, lambda x, y: y % 2 == 0, lambda x, y: x % 3 == 0, lambda x, y: (x + y) % 3 == 0,
             lambda x, y: (x // 3 + y // 2) % 2 == 0, lambda x, y: x * y % 2 + x * y % 3 == 0,
             lambda x, y: (x * y % 2 + x * y % 3) % 2 == 0, lambda x, y: ((x + y) % 2 + x * y % 3) % 2 == 0]
    best = None
    base = [r[:] for r in m]
    for k, f in enumerate(masks):
        for y in range(n):
            for x in range(n):
                m[y][x] = base[y][x] ^ (1 if not fn[y][x] and f(x, y) else 0)
        fmt(k)
        p = _penalty(m)
        if best is None or p < best[0]:
            best = (p, k)
    k = best[1]
    for y in range(n):
        for x in range(n):
            m[y][x] = base[y][x] ^ (1 if not fn[y][x] and masks[k](x, y) else 0)
    fmt(k)
    return [''.join(str(c) for c in r) for r in m]
