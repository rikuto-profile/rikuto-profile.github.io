const TURN = (() => {
  const { sin, cos, sqrt, atan2, PI, min, max, abs } = Math;
  const INK = '#434343', WHITE = '#fafafa';
  const n = (v) => +v.toFixed(1);
  const pts = (p) => 'M' + p.map(([x, y]) => `${n(x)},${n(y)}`).join('L');
  const shape = (d, fill, w = 0, c = INK) => `<path d="${d}" fill="${fill}"${w ? ` stroke="${c}" stroke-width="${w}"` : ' stroke="none"'}/>`;
  const oval = (x, y, rx, ry, fill, w = 0) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ' stroke="none"'}/>`;
  const balls = (p, grow, dx = 0, dy = 0, k = 1) => p.map(([x, y, w]) => { const R = n(max(.5, w * k + grow)); return `M${n(x + dx * w - R)} ${n(y + dy * w)}a${R} ${R} 0 1 0 ${n(2 * R)} 0a${R} ${R} 0 1 0 ${n(-2 * R)} 0Z`; }).join('');
  const limb = (p, light, dark, line) => shape(balls(p, line / 2), INK) + shape(balls(p, -line / 2), dark) + shape(balls(p, -line / 2, .15, -.2, .8), light);
  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  const deg = PI / 180;

  const LIMB = '#cfd3dd', HUSK = '#6e6360', EYE = '#1d1c1d', CHEEK = '#c795a5', k = .84, LINE = 10.4;
  const side = [[0, 506], [34, 506], [80, 530], [112, 580], [160, 652], [212, 742], [236, 850], [262, 962], [256, 1030], [222, 1092], [196, 1140], [152, 1198], [48, 1199]];
  const rows = [];
  for (let i = 0; i + 3 < side.length; i += 3) for (let j = i ? 1 : 0; j <= 22; j++) rows.push([0, 1].map((q) => bez(side[i][q], side[i + 1][q], side[i + 2][q], side[i + 3][q], j / 22)));
  const wide = (y) => { const i = max(1, rows.findIndex((r) => r[1] >= y)), a = rows[i - 1], b = rows[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); };
  const STRIPES = [[-46, -40, -46, 4.6, 556, 1192, .5], [-62, -64, -62, 4.6, 584, 1090, .55], [29, 33.5, 40, 8.2, 640, 1190, .55], [50, 61, 58, 5.6, 566, 1140, .5],
    [104, 106, 104, 8, 570, 1180, .5], [146, 150, 146, 5, 600, 1150, .5], [200, 198, 200, 8, 640, 1190, .5], [238, 236, 238, 5, 580, 1130, .5], [268, 264, 268, 6, 560, 1180, .5]];
  const nuts = ({ yaw = 0, talk = 0, mouth = false, shut = false, left = 0, right = 0, step = 0, gait = 0, top = '', husk = HUSK } = {}) => {
    const c = cos(yaw), s = sin(yaw), out = sqrt(c * c + k * k * s * s);
    const edge = atan2(c, k * s), X = (a, w) => w * (sin(a) * c + k * cos(a) * s);
    const seen = (a) => { let q = a; while (q > edge + PI / 2) q -= 2 * PI; while (q < edge - PI * 1.5) q += 2 * PI; return q; };
    const clip = (a) => min(edge, max(edge - PI, a));
    let o = '';
    for (const [a0, a1, a2, half, y0, y1, fat] of STRIPES) {
      const l = [], r = [];
      for (let i = 0; i <= 44; i++) {
        const u = (1 - cos(PI * i / 44)) / 2, y = y0 + (y1 - y0) * u, v = u < fat ? .5 * u / fat : .5 + .5 * (u - fat) / (1 - fat);
        const mid = seen((u < .5 ? a0 + (a1 - a0) * sin(PI * u) : a2 + (a1 - a2) * sin(PI * u)) * deg), h = half * deg * sin(PI * v) ** .62, w = wide(y);
        l.push([X(clip(mid - h), w), y]); r.push([X(clip(mid + h), w), y]);
      }
      if (max(...l.map((p, i) => r[i][0] - p[0])) > 1) o += shape(pts(l.concat(r.reverse())) + 'Z', WHITE);
    }
    const body = pts(rows.map(([w, y]) => [w * out, y]).concat(rows.slice().reverse().map(([w, y]) => [-w * out, y]))) + 'Z';
    const stick = (x, y, draw) => {
      const w = wide(y), a = Math.asin(x / w), face = cos(a) * c - k * sin(a) * s;
      return face > .12 ? draw(X(a, w), y, min(1.12, face / cos(a))) : '';
    };
    let face = [-89, 45].map((x) => stick(x, 689, (a, b, q) => oval(a, b, 15 * q, 11.5, CHEEK))).join('');
    face += [-58, 21].map((x) => stick(x, 671, (a, b, q) => (shut ? shape(`M${n(a - 14 * q)},${b + 1}Q${n(a)},${b + 13} ${n(a + 14 * q)},${b + 1}`, 'none', 8, EYE) : oval(a, b, 15 * q, 17.5, EYE)))).join('');
    if (mouth) face += stick(-18, 700, (a, b, q) => talk ? oval(a, b + 3, 10 * q, 4 + 8 * talk, EYE) : shape(`M${n(a - 13 * q)},${b - 3}Q${n(a)},${b + 12} ${n(a + 13 * q)},${b - 3}`, 'none', 7.5, EYE));
    const arm = (sign, y, way, turn, beat) => {
      const ct = cos(turn), st = sin(turn), sw = beat * gait * .55, cs = cos(sw), ss = sin(sw), root = wide(y) * .97, p = [], [a, b, d, e] = way;
      for (let i = 0; i <= 20; i++) {
        const t = i / 20, [x0, y0, z0, w] = [0, 1, 2, 3].map((q) => bez(a[q], b[q], d[q], e[q], t)), x1 = x0 * ct - y0 * st, y1 = x0 * st + y0 * ct, y2 = y1 * cs - z0 * ss, z2 = z0 * cs + y1 * ss;
        const X = sign * root + x1, Z = 26 + z2; p.push([X * c + Z * s, y + y2, w * (1 + (Z * c - X * s) / 2600)]);
      }
      return { z: -sign * s, art: limb(p, WHITE, LIMB, LINE * .92) };
    };
    const arms = [arm(-1, 764, [[14, 2, 0, 17], [-46, 6, 14, 26], [-82, 34, 24, 27], [-92, 84, 26, 15]], left, cos(step + PI)), arm(1, 764, [[-8, 8, 0, 19], [16, -44, 14, 27], [46, -104, 20, 28], [62, -148, 22, 15]], right, cos(step))];
    const feet = [[-98, 0], [98, PI]].map(([x, turn]) => {
      const f = step + turn, z = 22 + 80 * cos(f) * gait, up = max(0, -sin(f)) * gait, X = (x - 18) * c + z * s, far = z * c - x * s;
      const wide2 = sqrt((29 * c) ** 2 + (45 * s) ** 2), y = 1224 + far * .055 - 34 * up, tip = -26 * s * (cos(f) * up * 1.3 + .5 * max(0, cos(f) - .7) * gait);
      return { far, art: `<g transform="translate(${n(X)} ${n(y)}) rotate(${n(tip)})">${oval(0, 0, wide2, 29, LIMB, LINE)}${oval(wide2 * .13, -6, wide2 * .76, 19.5, WHITE)}</g>` };
    }).sort((a, b) => a.far - b.far), ahead = (q) => q.far > 58;
    return feet.filter((q) => !ahead(q)).map((q) => q.art).join('') + arms.filter((a) => a.z <= .02).map((a) => a.art).join('') + top + shape(body, husk) + o + shape(body, 'none', LINE) + feet.filter(ahead).map((q) => q.art).join('') + face + arms.filter((a) => a.z > .02).map((a) => a.art).join('');
  };

  const TONE = { front: '#fafafa', side: '#d5dade', under: '#bcc3c8', top: '#eceef0', screen: '#dcebf2', neck: '#8f979d', neckside: '#a9b0b5', foot: '#c4cacf', footside: '#b0b7bc' }, W = 5.4, CAM = 1700;
  const spin = (yaw, pitch, roll = 0) => {
    const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), f = sin(roll);
    return ([x, y, z]) => { const x1 = x * a + z * b, z1 = z * a - x * b, y2 = y * c - z1 * d, z2 = z1 * c + y * d; return [x1 * e - y2 * f, y2 * e + x1 * f, z2]; };
  };
  const hull = (p) => {
    const q = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const t of list) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (t[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (t[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(t); } h.pop(); return h; };
    return half(q).concat(half(q.reverse()));
  };
  const round = (w, h, r) => { const p = []; [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([x, y, a]) => { for (let i = 0; i <= 6; i++) { const t = (a + i * 15) * deg; p.push([x * (w / 2 - r) + r * cos(t), y * (h / 2 - r) + r * sin(t)]); } }); return p; };
  const box = (at, [w, h, d], r, go, tone, more = () => '', line = W) => {
    const put = (x, y, z) => go([at[0] + x, at[1] + y, at[2] + z]), rim = round(w, h, r), q = r * .29;
    const f = rim.map(([x, y]) => put(x, y, d / 2)), b = rim.map(([x, y]) => put(x, y, -d / 2));
    const corner = (x, y, z) => put(x * (w / 2 - q), y * (h / 2 - q), z * d / 2);
    const faces = { left: [[-1, -1], [-1, 1]], right: [[1, 1], [1, -1]], top: [[1, -1], [-1, -1]], under: [[-1, 1], [1, 1]] }, seen = {};
    let o = shape(pts(hull(f.concat(b))) + 'Z', tone.side, line);
    for (const [name, [a, c]] of Object.entries(faces)) {
      const p = [corner(...a, 1), corner(...a, -1), corner(...c, -1), corner(...c, 1)];
      const area = p.reduce((t, v, i) => { const m = p[(i + 1) % 4]; return t + v[0] * m[1] - m[0] * v[1]; }, 0);
      if (area < 0) { seen[name] = 1; if (tone[name]) o += shape(pts(p) + 'Z', tone[name]); }
    }
    for (const [a, c, x, y] of [['left', 'under', -1, 1], ['right', 'under', 1, 1], ['left', 'top', -1, -1], ['right', 'top', 1, -1]]) if (seen[a] && seen[c]) o += shape(pts([corner(x, y, 1), corner(x, y, -1)]), 'none', line);
    o += shape(pts(hull(f.concat(b))) + 'Z', 'none', line);
    return o + shape(pts(f) + 'Z', tone.front, line) + more(put, d / 2);
  };
  const robo = ({ yaw = 0, pitch = 0, roll = 0, base = yaw * .5, over = .1, shut = false, talk = 0, lift = 0 } = {}) => {
    const see = ([x, y, z]) => { const m = CAM / (CAM - z); return [x * m, (y + 160) * m - 160]; };
    const low = spin(base, -over), still = (p) => see(low(p));
    const head = spin(yaw, pitch - over * .35, roll), PIVOT = [0, -96, -10];
    const up = low(PIVOT), nod = (p) => { const [x, y, z] = head([p[0] - PIVOT[0], p[1] - PIVOT[1], p[2] - PIVOT[2]]); return see([x + up[0], y + up[1] - lift - 34 * max(0, pitch), z + up[2]]); };
    const shoe = { front: TONE.foot, side: TONE.footside, top: TONE.top };
    const face = (put, z) => {
      const line = (a, b, w = 11) => shape(pts([put(...a, z), put(...b, z)]), 'none', w);
      const eye = shut ? 3 : 20, y = -23;
      const lips = talk ? shape(pts([[-20, 20], [20, 20], [20, 20 + 16 * talk], [-20, 20 + 16 * talk]].map(([a, b]) => put(a, b, z))) + 'Z', INK, 7) : line([-22, 25], [22, 25], 9.5);
      return shape(pts(round(196, 138, 10).map(([a, b]) => put(a, b - 5, z))) + 'Z', TONE.screen, W) + line([-26, y - eye], [-26, y + eye]) + line([26, y - eye], [26, y + eye]) + lips;
    };
    return box([0, -58, -10], [108, 64, 80], 3, still, { front: TONE.neck, side: TONE.neckside }) + (base > 0 ? [1, -1] : [-1, 1]).map((q) => box([q * 51, -20, 12], [93, 32, 112], 5, still, shoe)).join('')
      + box([0, -183, 0], [228, 230, 204], 13, nod, { front: TONE.front, side: TONE.side, under: TONE.under, top: TONE.top }, face);
  };
  const INKLINE = (d, w = LINE, c = INK) => shape(d, 'none', w, c);
  const eye = (x, y, rx, ry, iris) => oval(x, y, rx, ry, INK) + (iris ? oval(x, y + ry * .5, rx * .6, ry * .31, iris) + oval(x + rx * .12, y - ry * .32, rx * .56, ry * .37, '#ffffff') : oval(x + rx * .22, y - ry * .36, rx * .44, ry * .32, WHITE));
  const lid = (x, y, w, h) => INKLINE(`M${x - w} ${y}Q${x} ${y + h} ${x + w} ${y}`);
  const on = (axis, R, yaw, deep, x, y, art, dy = 0) => {
    const a = Math.asin((x - axis) / R), c = cos(yaw), s = sin(yaw), q = (cos(a) * c - deep * sin(a) * s) / cos(a);
    return q > .16 ? `<g transform="matrix(${n(q * 100) / 100} 0 0 1 ${n(axis + R * (sin(a) * c + deep * cos(a) * s) - q * x)} ${n(dy)})">${art}</g>` : '';
  };

  const yell = (x, y, w, h) => `M${x - w} ${y}Q${x} ${y - 5} ${x + w} ${y}Q${x + w - 3} ${n(y + h)} ${x} ${n(y + h)}Q${x - w + 3} ${n(y + h)} ${x - w} ${y}Z`;
  const akari = ({ yaw = 0, talk = 0, pitch = 0, shut = false, bob = 0, glow = 0 } = {}) => {
    const c = cos(yaw), s = sin(yaw), A = 652, glass = 'M574 1086V1016C574 900 408 838 408 646A244 244 0 0 1 896 646C896 838 730 900 730 1016V1086Z';
    let o = '<g class="halo">' + oval(A, 646, 372 + 46 * glow, 372 + 46 * glow, `rgba(255,226,122,${n(2.8 + 2.4 * glow) / 10})`) + oval(A, 646, 308 + 34 * glow, 308 + 34 * glow, `rgba(255,226,122,${n(3.4 + 3 * glow) / 10})`) + '</g><g class="rays">' + INKLINE('M356 646H312M401 489L364 466M522 380L503 340M782 380L801 340M903 489L940 466M948 646H992', 13.6, '#f0a81e') + '</g>';
    const hands = [[-290, -bob], [290, bob]].map(([x, b]) => { const z = 30 * c - x * s, m = 1 + z / 1100; return { z, art: limb([[A + x * c + 30 * s, 872 + b * 9 + z * .05, 42 * m]], '#fff9e4', '#ecd394', LINE) }; });
    o += hands.filter((h) => h.z < 0).map((h) => h.art).join('');
    o += shape('M598 1158C606 1194 628 1212 652 1212C676 1212 698 1194 706 1158Z', '#8b909c', LINE) + shape(glass, '#fff2ae', LINE);
    const w = yaw * 1.35, at = (x, y, z) => [647 + (x - 647) * cos(w) + z * sin(w), y], zig = [];
    for (let i = 0; i <= 8; i++) zig.push(at(611 + i * 10.25, i % 2 ? 925 : 948, i % 2 ? 24 : -14));
    const [l0, l1, r1, r0] = [at(606, 1092, 0), at(603, 1010, 8), at(692, 1010, 8), at(688, 1092, 0)], two = (p) => `${n(p[0])} ${p[1]}`;
    o += oval(A, 650, 170, 166, '#ffd447') + INKLINE(`M${two(l0)}Q${two(l1)} ${two(zig[0])}L${zig.slice(1).map(two).join('L')}Q${two(r1)} ${two(r0)}`, 8);
    o += shape('M581 1086H723Q733 1086 733 1096V1151Q733 1161 723 1161H581Q571 1161 571 1151V1096Q571 1086 581 1086Z', '#c3c8d1', LINE);
    let screw = '';
    for (let i = 0; i < 15; i++) { const a = i * 24 * deg + yaw * 1.3, x = (q) => n(A + 76 * sin(q)); if (cos(a) > .22 && cos(a + .15) > .22) screw += `M${x(a)} 1144L${x(a + .15)} 1103`; }
    o += INKLINE(screw, 7.2);
    const R = 178, up = -R * sin(pitch) * .62, put = (x, y, art) => on(A, sqrt(R * R - (y - 650) ** 2), yaw, 1, x, y, art, up);
    o += [602, 702].map((x) => put(x, 634, shut ? lid(x, 640, 20, 19) : eye(x, 634, 20, 31, '#c98a1f'))).join('') + [560, 744].map((x) => put(x, 692, oval(x, 692, 23, 15, '#f49a8c'))).join('') + put(652, 700, talk ? shape(yell(652, 690, 24, 12 + 18 * talk), INK) : INKLINE('M626 688Q652 718 678 688'));
    return o + hands.filter((h) => h.z >= 0).map((h) => h.art).join('');
  };

  const PAPER = { front: '#fbfaff', side: '#e2deec', under: '#d3cedf', top: '#f0edf7' };
  const PAGE = 1700;
  const lay = (d, at) => { let x = 0, y = 0; return d.replace(/([MLQCHVZ])([^MLQCHVZ]*)/g, (_, k, v) => { const q = (v.match(/-?[\d.]+/g) || []).map(Number); if (k === 'Z') return 'Z'; if (k === 'H') q.push(y); if (k === 'V') q.unshift(x); let o = ''; for (let i = 0; i < q.length; i += 2) { [x, y] = [q[i], q[i + 1]]; const p = at(x, y); o += `${i ? ' ' : ''}${n(p[0])} ${n(p[1])}`; } return (k === 'H' || k === 'V' ? 'L' : k) + o; }); };
  const tegami = ({ yaw = 0, talk = 0, pitch = 0, roll = 0, shut = false, wave = 0, swing = 0, dx = 0, dy = 0 } = {}) => {
    const A = 638, M = 891, t = spin(yaw, pitch, roll), near = (q) => PAGE / (PAGE - q[2]), go = (p) => { const q = t(p), m = near(q); return [A + dx + q[0] * m, M + dy + q[1] * m, q[2]]; }, c = cos(yaw);
    const tube = (d, w) => INKLINE(d, w + LINE * 2) + INKLINE(d, w, '#fbfaff');
    const hang = (x, y, art, a = 0) => { const p = go([x, y, 0]), m = near(t([x, y, 0])); return `<g transform="translate(${n(p[0])} ${n(p[1])}) scale(${n(max(.4, c) * m * 100) / 100} ${n(m * 100) / 100}) rotate(${n(a / deg)})">${art}</g>`; };
    const legs = [[-90, swing], [90, -swing]].map(([x, a]) => { const q = t([x, 205, 0]), m = near(q); return hang(x, 205, tube(`M0 0V${n((q[1] + 64) / m - q[1])}`, 27.2), a); }).join('');
    const pencil = '<g transform="rotate(-36 130 -156)">' + shape('M108 -244H152V-82L130 -32L108 -82Z', '#ffd04a', LINE) + shape('M108 -244V-266Q130 -282 152 -266V-244Z', '#f07f86', LINE) + shape('M120 -54L130 -32L140 -54Z', INK, 3.2) + '</g>';
    const left = hang(-312, 33, tube('M40 0Q-56 6 -94 94', 42.6), -wave * .6), right = hang(312, 25, pencil + tube('M-44 0Q60 -16 100 -140', 42.6), wave);
    const lash = (q) => shut ? `M${q ? 707 : 569} 812L${q ? 718 : 558} 826M${q ? 692 : 584} 816V834` : `M${q ? 709 : 567} 780L${q ? 720 : 556} 763M${q ? 693 : 583} 774L${q ? 696 : 580} 754`;
    const face = (put, z) => {
      const at = (x, y) => put(x - A, y - M, z), warp = (d) => lay(d, at);
      const set = (x, y, art) => { const o = at(x, y), u = at(x + 10, y), v = at(x, y + 10), m = [u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1]].map((q) => +(q / 10).toFixed(4)); return `<g transform="matrix(${m.join(' ')} ${n(o[0] - m[0] * x - m[2] * y)} ${n(o[1] - m[1] * x - m[3] * y)})">${art}</g>`; };
      return shape(warp('M344 696Q362 676 392 676H884Q914 676 932 696L690 944Q638 992 586 944Z'), '#ece3fa', LINE)
        + shape(warp('M868 776C824 744 812 716 832 700C848 688 864 698 868 712C872 698 888 688 904 700C924 716 912 744 868 776Z'), '#f07f86', 8.8) + INKLINE(warp(lash(0) + lash(1)), 8)
        + [[586, 584], [690, 692]].map(([e, l]) => set(e, 804, shut ? lid(l, 806, 20, 19) : eye(e, 804, 19, 29, '#8a5fb8'))).join('') + [552, 724].map((x) => set(x, 860, oval(x, 860, 22, 14, '#f49a8c'))).join('')
        + (talk ? shape(warp(yell(638, 856, 24, 12 + 18 * talk)), INK) : INKLINE(warp('M612 854Q638 884 664 854')));
    };
    return legs + left + right + box([0, 0, 0], [624, 430, 0], 52, go, PAPER, face, LINE);
  };

  const DOVE = '#ffffff', SHADE = '#dde4ef', dove = [[0, 414], [92, 414], [116, 520], [120, 628], [124, 740], [236, 850], [236, 1084], [236, 1254], [126, 1322], [0, 1322]], ring = [];
  for (let i = 0; i + 3 < dove.length; i += 3) for (let j = i ? 1 : 0; j <= 18; j++) ring.push([0, 1].map((q) => bez(dove[i][q], dove[i + 1][q], dove[i + 2][q], dove[i + 3][q], j / 18)));
  const girth = (y) => { const i = max(1, ring.findIndex((r) => r[1] >= y)), a = ring[i - 1], b = ring[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); };
  const dim = (A, out) => { const low = ring.filter((p) => p[1] >= 640), rim = low.map(([w, y]) => [A - w * out, y]), inn = low.map(([w, y]) => { const q = (y - 640) / 682; return [A - w * out + min(2 * w * out, 74 * sin(Math.PI * min(1, q * 1.02) * .5) * (1 - .1 * q)), y - 64 * q * q]; }).reverse(); const right = low.map(([w, y]) => [A + w * out, y]).filter((p) => p[1] > 1130); return `<path fill="${SHADE}" d="${pts([...rim, ...right.slice().reverse(), ...right.map(([x, y]) => [x, y - 64 * ((y - 1130) / 192)]), ...inn])}Z"/>`; };
  const hato = ({ yaw = 0, pitch = 0, turn = yaw * 1.35, shut = false, letter = null } = {}) => {
    const A = 652, K = .86, c = cos(yaw), s = sin(yaw), out = sqrt(c * c + K * K * s * s), h = letter ? yaw : turn;
    const back = sin(yaw - 115 * deg), T = (r, y) => `${n(A + r * back)} ${y}`;
    const tail = `M${T(120, 1040)}Q${T(214, 1174)} ${T(338, 1216)}C${T(366, 1228)} ${T(366, 1254)} ${T(340, 1264)}Q${T(180, 1318)} ${T(20, 1322)}Z`;
    const body = pts(ring.map(([w, y]) => [A + w * out, y]).concat(ring.slice().reverse().map(([w, y]) => [A - w * out, y]))) + 'Z';
    let toes = '';
    for (const x of [-74, 74]) { const X = A + x * c + 30 * s; toes += `M${n(X)} 1306V1424`; for (const a of [-62, 0, 62]) toes += `M${n(X)} 1424L${n(X + 54 * sin(a * deg + yaw))} ${n(1424 + 14 + 24 * cos(a * deg + yaw))}`; }
    let o = INKLINE(toes, 27.2) + INKLINE(toes, 9.6, '#f29a6a') + shape(tail, 'none', LINE * 1.7) + shape(body, 'none', LINE * 1.7) + shape(tail, SHADE) + shape(body, DOVE) + dim(A, out) + shape(body, 'none');
    if (back < -.62) o += INKLINE(`M${T(312, 1240)}L${T(230, 1231)}M${T(270, 1265)}L${T(198, 1256)}`, 8);
    const curve = (p, w, v) => { let d = '', pen = false; for (const [x, y] of p) { const R = girth(y), a = Math.asin(max(-1, min(1, x / R))), see = cos(a) * cos(v) - K * sin(a) * sin(v); if (see > .06) { d += `${pen ? 'L' : 'M'}${n(A + R * (sin(a) * cos(v) + K * cos(a) * sin(v)))} ${n(y + (y < 700 ? up : 0))}`; pen = true; } else pen = false; } return INKLINE(d, w); };
    const up = -70 * sin(pitch), q2 = (a, b, e) => Array.from({ length: 9 }, (_, i) => { const t = i / 8, u = 1 - t; return [0, 1].map((k2) => u * u * a[k2] + 2 * u * t * b[k2] + t * t * e[k2]); });
    for (const g of [-1, 1]) o += curve(q2([132 * g, 900], [132 * g, 990], [66 * g, 1024]), 8.8, yaw) + curve(q2([84 * g, 502], [54 * g, 500], [24 * g, 502]), 12, h) + on(A, girth(540), h, K, A + 46 * g, 540, shut ? lid(A + 46 * g, 540, 17, 16) : eye(A + 46 * g, 540, 15, 19), up);
    const R = girth(640), z = R * K, base = A + z * sin(h), wide2 = 30 * max(.55, cos(h)), tip = A + (z + (letter ? 80 : 52)) * sin(h);
    const beak = shape(`M${n(base - wide2)} ${n(640 + up)}Q${n(base + 12 * sin(h))} ${n(616 + up)} ${n(base + wide2)} ${n(640 + up)}L${n(tip)} ${n(708 + up)}Z`, '#f29a6a', 8.8);
    return o + (letter ? tegami({ ...letter, yaw, dx: 14 + 150 * s }) : '') + beak;
  };
  const SOAR = 'M516 664C552 620 574 566 560 516C546 460 474 452 424 494C384 528 352 578 322 618L128 640C76 612 18 574 -36 546C-84 524 -130 548 -124 604C-118 652 -96 690 -58 722C4 774 60 824 120 866C190 908 300 902 388 868C458 838 500 760 516 664Z';
  const FAN = 'M322 700C344 640 366 560 352 470C334 350 250 214 92 190C74 188 70 206 76 226C66 250 66 274 80 300C52 318 44 346 62 384C36 408 34 440 54 474C64 540 84 610 122 660C176 716 262 726 322 700Z';
  const fly = ({ flap = 1, tilt = 0, sway = 0, turn = 0, letter = null } = {}) => {
    const w = max(.06, abs(flap)) * (flap < 0 ? -.72 : 1), fan = FAN.replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${x} ${n(640 + (y - 640) * w)}`);
    const edge = (d) => shape(d, 'none', LINE * 1.7);
    const belly = `<path fill="${SHADE}" d="M-120 600C-118 652 -96 690 -58 722C4 774 60 824 120 866C190 908 300 902 388 868C440 846 478 802 500 750C440 806 340 836 236 814C130 790 40 716 -40 650C-70 626 -100 606 -120 600Z"/>` + shape(SOAR, 'none');
    const lines = INKLINE('M-86 586L-14 640M-62 566L18 620M-78 654L-8 690', 8);
    const bird = flap > 0
      ? edge(fan) + edge(SOAR) + shape(SOAR, DOVE) + belly + shape(fan, DOVE) + lines
      : edge(SOAR) + shape(SOAR, DOVE) + belly + lines + edge(fan) + shape(fan, SHADE);
    const face = INKLINE('M468 535H514', 12) + eye(497, 572, 13, 18);
    const beak = shape('M494 640Q520 616 546 634L536 706Q524 716 512 706Z', '#f29a6a', 8.8) + oval(512, 634, 17, 13, DOVE, 8.8);
    const go = `translate(${n(120 * turn)} 0) rotate(${n(tilt)} 520 660) translate(${n(520 * turn * .5)} 0) scale(${n((1 - turn * .5) * 100) / 100} 1)`;
    return `<g transform="${go}">${bird}${face}</g>${letter ? `<g transform="rotate(${n(sway)} 520 690)">${tegami({ ...letter, dx: 14 })}</g>` : ''}<g transform="${go}">${beak}</g>`;
  };
  return { nuts, robo, akari, tegami, hato, fly, BOX: { nuts: '-335 440 670 822', robo: '-198 -372 396 384', akari: '270 264 764 964', tegami: '170 560 960 610', hato: '270 392 764 1086', pair: '150 392 1010 1086' } };
})();

