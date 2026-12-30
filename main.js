(() => {
  const $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)];
  const root = document.documentElement, paper = $('#page'), D = Math.PI / 180;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none)');
  const cap = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now();
  root.dataset.js = '';

  // ───── 覚えておくこと（この機械の中だけ）
  const memo = {
    get: (k) => { try { return localStorage.getItem(`walk-${k}`) || ''; } catch { return ''; } },
    set: (k, v) => { try { localStorage.setItem(`walk-${k}`, v); } catch { } },
  };

  // ───── 音。押したときだけ、ポコっと鳴る
  let loud = memo.get('sound') !== 'off', ear = null;
  const pop = (top = 620) => {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!loud || !Audio) return;
    try {
      const c = (ear ??= new Audio());
      if (c.state === 'suspended') c.resume();
      const t = c.currentTime + .01, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(top * .55, t); o.frequency.exponentialRampToValueAtTime(top, t + .035); o.frequency.exponentialRampToValueAtTime(top * .42, t + .12);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .15);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + .17);
    } catch { }
  };

  // ───── 作品の絵と、札
  for (const el of $$('[data-thing]')) { const t = THINGS[el.dataset.thing]; el.insertAdjacentHTML('afterbegin', `<svg viewBox="${t.box}" aria-hidden="true">${t.svg}</svg>`); }

  // ───── 手で引いたような線。乗ると少したわみ、カーソルを合わせると少しゆれる
  const noise = (n) => { let s = n * 7919 + 17; return () => (s = s * 16807 % 2147483647) / 2147483647 - .5; };
  const lines = $$('.rule,.frame').map((el, i) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('class', 'line'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('pathLength', '1'); svg.append(path); el.prepend(svg);
    return { el, svg, path, i, box: el.classList.contains('frame'), w: 0, h: 0, bend: null, boil: 0, seed: i + 1 };
  });
  const sag = (l, x, t) => { if (!l.bend) return 0; const q = (t - l.bend.t) / 1000; return l.bend.a * Math.exp(-5.5 * q) * Math.cos(19 * q) * Math.exp(-(((x - l.bend.x) / 120) ** 2)); };
  const side = (r, x0, y0, x1, y1, first, push) => {
    const far = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(far / 46)), ux = (x1 - x0) / far, uy = (y1 - y0) / far, p = [];
    for (let i = 0; i <= n; i++) { const e = i && i < n ? r() * 1.7 : r() * 1, x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; p.push([x - uy * e, y + ux * e + (push ? push(x) : 0)]); }
    let d = `${first ? 'M' : 'L'}${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    for (let i = 1; i < n; i++) d += `Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${((p[i][0] + p[i + 1][0]) / 2).toFixed(1)} ${((p[i][1] + p[i + 1][1]) / 2).toFixed(1)}`;
    return d + `L${p[n][0].toFixed(1)} ${p[n][1].toFixed(1)}`;
  };
  const ink = (l, t = 0) => {
    const r = noise(l.seed), push = l.bend ? (x) => sag(l, x, t) : null;
    l.path.setAttribute('d', l.box ? side(r, 0, 0, l.w, 0, true, l.bend?.foot ? null : push) + side(r, l.w, 0, l.w, l.h) + side(r, l.w, l.h, 0, l.h, false, l.bend?.foot ? push : null) + side(r, 0, l.h, 0, 0) + 'Z' : side(r, 0, 8, l.w, 8, true, push));
  };
  const lineOf = new Map(lines.map((l) => [l.el, l]));
  const shiver = (el) => { if (still.matches) return; for (const l of [lineOf.get(el), ...$$('.rule,.frame', el).map((x) => lineOf.get(x))]) if (l) l.boil = now() + 420; wake(500); };

  // ───── ことば。日本語と英語
  let lang = 'ja', W = WORDS.ja;
  const phrases = (s) => s.split('|').map((x) => `<span class="phrase">${x.trim()}</span>${/ $/.test(x) ? ' ' : ''}`).join('');
  const page = (k) => (W.page[k] ?? '').replace('{stage}', W.stage).replace('{Stage}', W.stage[0].toUpperCase() + W.stage.slice(1));
  const address = (name) => `#${lang === 'en' ? (name === 'top' ? 'en' : `en-${name}`) : name}`;
  const safe = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const label = () => {
    const dark = root.dataset.room === 'dark';
    $('#room span').textContent = page(dark ? 'light' : 'dark'); $('#sound span').textContent = page(loud ? 'mute' : 'sound');
    $('#sound').classList.toggle('off', !loud); $('#lang').textContent = page('other'); $('#lang').lang = lang === 'ja' ? 'en' : 'ja';
    $('meta[name=theme-color]').content = dark ? '#181a21' : '#f3f3f3';
  };
  const spell = (to) => {
    lang = to; W = WORDS[to]; root.lang = to; document.title = page('title');
    for (const el of $$('[data-t]')) el.innerHTML = page(el.dataset.t);
    for (const el of $$('[data-label]')) el.setAttribute('aria-label', page(el.dataset.label).replace(/<[^>]*>/g, ''));
    for (const el of $$('[data-to]')) el.setAttribute('href', address(el.dataset.to));
    $('#papers').innerHTML = WORDS.papers.map((p) => {
      const q = to === 'en' ? { ...p, ...p.en } : p, name = phrases(safe(q.title || q.venue)), more = q.title ? [q.venue, q.pages].filter(Boolean).join(to === 'ja' ? '、' : ', ') : '';
      return `<li><span class="year">${safe(p.year)}</span><div><b>${/^https?:/.test(p.link || '') ? `<a href="${safe(p.link)}" target="_blank" rel="noopener">${name}</a>` : name}</b>${p.planned ? ` <i class="tag">${page('planned')}</i>` : ''}${q.authors ? `<p>${phrases(safe(q.authors))}</p>` : ''}${more ? `<p class="soft">${phrases(safe(more))}</p>` : ''}</div></li>`;
    }).join('') || `<li>${page('noPapers')}</li>`;
    label();
  };

  // ───── 待っている3人。カーソルのほうを向き、呼ばれると答える
  const DROP = 287;
  const CAST = {
    akari: { turn: 26, eye: .38, look: -14, draw: (a, p, w) => TURN.akari({ talk: a.talk, yaw: a.yaw * D, pitch: a.pitch * D, shut: a.shut, bob: w * 2 + p * 4, glow: -1 + 1.5 * a.warm + p * .4 }) },
    robo: { turn: 34, eye: .4, look: -24, draw: (a, p) => TURN.robo({ talk: a.talk, yaw: a.yaw * D, pitch: a.pitch * D - p * .2, roll: -a.yaw * D * .1, shut: a.shut }) },
    pair: { turn: 25, eye: .66, look: 18, draw: (a, p, w) => !still.matches ? TURN.tegami({ yaw: a.yaw * D, pitch: a.pitch * D * .6, talk: a.talk, shut: a.shut || a.shut2, wave: w * .05 - (p * .5 + a.warm * .28 + (a.trip?.kind === 'pick' ? .5 : 0)), dx: 14, dy: DROP }) : TURN.hato({ yaw: a.yaw * D, pitch: a.pitch * D * .4, shut: a.shut, letter: { talk: a.talk, shut: a.shut2, wave: w * .05 - (p * .5 + a.warm * .28) } }) },
  };
  const cast = $$('.cast').map((el, i) => {
    const kind = el.dataset.who, me = CAST[kind];
    el.innerHTML = `<svg viewBox="${TURN.BOX[kind]}" aria-hidden="true"></svg>`;
    return { el, kind, me, i, svg: el.firstChild, yaw: me.look, pitch: 0, warm: 0, on: false, seen: false, hit: -1e9, shut: false, shut2: false, talk: 0, drawn: '' };
  });
  const who = (kind) => cast.find((a) => a.kind === kind);
  const show = (a, t) => {
    const q = (t - a.hit) / 640, p = q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0, w = still.matches ? 0 : Math.sin(t / 900 + a.i);
    const key = [a.yaw, a.pitch, a.warm * 30, p * 30, a.kind === 'robo' ? 0 : w * 3].map((v) => v.toFixed(1)).join() + a.shut + a.shut2 + a.talk.toFixed(1);
    if (key !== a.drawn) { a.drawn = key; a.svg.innerHTML = a.me.draw(a, p, w); }
    if (a.fall) { const q = (t - a.fall) / 290; if (q >= 1) { a.fall = 0; touch2(a, t); } else a.svg.style.transform = `translate(0,${(-high2(a) * (1 - Math.max(0, q) ** 2)).toFixed(1)}px) rotate(${(5 * Math.sin(Math.PI * Math.max(0, q))).toFixed(1)}deg)`; }
    if (a.down) { const d = (t - a.down) / 380; a.svg.style.transform = d < 1 ? `scale(${(1 + .05 * Math.sin(Math.PI * d)).toFixed(3)},${(1 - .09 * Math.sin(Math.PI * d)).toFixed(3)})` : ''; if (d >= 1) a.down = 0; }
  };

  const pair = who('pair');
  if (pair) { pair.bird = pair.svg.cloneNode(false); pair.bird.setAttribute('class', 'bird'); pair.el.append(pair.bird); }
  const high2 = (a) => a.el.getBoundingClientRect().width / 1010 * DROP;
  const touch2 = (a, t) => { a.down = t; a.svg.style.transform = ''; const l = lines.find((l) => l.el === a.el.nextElementSibling); if (l && l.w) l.bend = { x: l.w / 2, a: 8, t }; };
  const wings = (a, art, x, y) => { a.bird.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; a.bird.innerHTML = TURN.fly(art); };
  const home = (a) => { a.trip = null; a.bird.innerHTML = ''; a.bird.style.transform = ''; };
  const hide = (a) => { a.away = true; a.down = a.fall = 0; a.svg.style.visibility = 'hidden'; a.svg.style.transform = ''; if (talker === a) hush(); };
  const soar = (a, t) => {
    const { kind, from, T, x, y, low } = a.trip, q = cap((t - from) / T, 0, 1), left = 1 - q, ms = t - from, beat = Math.cos(ms / 1000 * Math.PI * 2 * (kind === 'in' ? 4.4 + 1.2 * q : 5.4)), flap = beat * .85 + .15, rock = Math.sin(ms / 190), letter = { shut: a.shut2 };
    if (kind === 'in') {
      const near = cap((q - .74) / .26, 0, 1);
      wings(a, { flap, tilt: 5 * (1 - near) - 12 * Math.sin(Math.PI * near), sway: (4 * rock + 5 * near) * Math.min(1, left * 6), letter: { ...letter, swing: .25 * rock * Math.min(1, left * 4) } }, x * left * left, y * left ** 1.5 + beat * 5 * Math.min(1, left * 3));
      if (q === 1) { a.away = false; a.yaw = 0; a.drawn = ''; a.fall = t; a.svg.style.visibility = ''; a.svg.style.transform = `translate(0,${(-high2(a)).toFixed(1)}px)`; a.trip = { kind: 'free', from: t, T: 720, x: innerWidth - a.el.getBoundingClientRect().left, y: -cap(innerHeight * .42, 180, 380) }; soar(a, t); }
    } else if (kind === 'free') {
      wings(a, { flap, tilt: -16 * Math.min(1, q * 4) }, x * q ** 1.7, y * q ** 1.25 + beat * 5);
      if (q === 1) home(a);
    } else if (kind === 'pick') {
      wings(a, { flap, tilt: 14 * Math.sin(Math.PI * Math.min(1, q * 1.1)) * left ** .4 }, x * left ** 1.2, low + (y - low) * left ** 1.5);
      if (q === 1) { hide(a); const r = a.el.getBoundingClientRect(), far = innerWidth - r.left + r.width * .3; a.trip = { kind: 'out', turn: a.yaw, from: t, T: cap(330 + far * .34, 460, 780), x: far, y: S.way > 0 ? -30 : -innerHeight * .2, low }; soar(a, t); }
    } else {
      const start = cap(q / .2, 0, 1);
      wings(a, { flap, tilt: -13 * Math.sin(Math.PI * Math.min(1, q / .5)) + 3 * q, sway: (4 * rock + 7 * Math.min(1, q * 3)) * start, letter: { ...letter, yaw: a.trip.turn * D * (1 - cap(q / .3, 0, 1)), swing: .25 * rock * start } }, x * q ** 1.25, low + (y - low) * (1 - left ** 1.7) + beat * 5 * start);
      if (q === 1) home(a);
    }
  };
  const arrive = (a, t) => {
    home(a); a.away = false; a.fall = 0; a.yaw = 0; a.drawn = ''; a.svg.style.transform = a.svg.style.visibility = '';
    if (!still.matches) touch2(a, t);
    show(a, t); wake(900);
  };
  const come = (a) => {
    if (!a.away || a.trip) return;
    const r = a.el.getBoundingClientRect(), x = -(r.right + 24);
    a.trip = { kind: 'in', from: now(), T: cap(620 + -x * .45, 760, 1100), x, y: -cap(innerHeight * .3, 120, 250) }; wake(400);
  };
  const leave = (a, r) => { a.left = S.way; a.trip = { kind: 'pick', from: now(), T: cap(260 + r.right * .32, 330, 480), x: -(r.right + 24), y: -30, low: high2(a) }; wake(400); };
  const mail = (a, t) => {
    if (a.trip) return;
    const r = a.el.getBoundingClientRect(), H = innerHeight, top = r.top + r.height * .5, early = Math.min(Math.abs(S.v) * 460, H * .22), gone = r.bottom < 56 || top > H;
    const cut = () => top - (root.scrollHeight - H - scrollY) < 56;
    const going = S.way > 0 ? top < 74 + early && cut() : r.bottom > H - 10 - early && scrollY > 0;
    if (!a.away) {
      if (gone) hide(a);
      else if (going) { if (t - a.hit > 900) leave(a, r); else wake(1000); }
      a.due = 0; return;
    }
    if (gone) a.left = 0;
    if (going || a.left === S.way || top < 60 || top > H * .84) { a.due = 0; return; }
    if (!a.due) { a.due = t; wake(300); } else if (t - a.due > 90) { a.due = 0; come(a); }
  };
  if (pair && !still.matches) { pair.away = true; pair.svg.style.visibility = 'hidden'; }

  // ───── 案内役の種。ページの線と枠が足場
  const N = { el: $('#nuts'), x: 0, y: 0, yaw: 0, size: 78, at: null, hop: null, down: 0, talk: 0, step: 0, legs: 0, gait: 0, stage: 0, want: 0, born: 0, thud: false, shut: false, hit: -1e9, drawn: '', ready: false };
  N.el.innerHTML = `<svg viewBox="${TURN.BOX.nuts}" aria-hidden="true"></svg>`; N.svg = N.el.firstChild;
  let spots = [], lure = null, gaze = null, gazed = 0, mouse = null, frame = 0, busy = 0, last = 0, wide = 0;
  const seen = new Set(), goal = $('.end .rule');
  let told = false, talker = null, talkTill = 0;

  const measure = () => {
    const b = paper.getBoundingClientRect(); wide = b.width;
    for (const l of lines) { const r = l.el.getBoundingClientRect(); if (Math.abs(r.width - l.w) > .5 || Math.abs(r.height - l.h) > .5) { l.w = r.width; l.h = r.height; if (l.w) ink(l); l.path.style.setProperty('--d', (7 / Math.max(60, 2 * (l.w + l.h))).toFixed(4)); } }
    N.size = N.el.getBoundingClientRect().width || 78;
    const stand = (el, at, foot) => {
      const r = el.getBoundingClientRect(), [a, z] = at.split(' ').map(Number), half = N.size * .62;
      const word = !foot && /^H[23]$/.test(el.previousElementSibling?.tagName) && $('span', el.previousElementSibling), low = word ? word.getBoundingClientRect().right - b.left + half + 6 : half;
      const x = (q) => cap(Math.max(low, r.left - b.left + r.width * q), half, wide - half * .9);
      return { el, foot, line: lineOf.get(el), left: r.left - b.left, y: (foot ? r.bottom : r.top) - b.top, a: x(a), z: x(z) };
    };
    spots = [...$$('[data-perch]').filter((el) => !el.hasAttribute(innerWidth < 760 ? 'data-wide' : 'data-narrow')).map((el) => stand(el, el.dataset.perch, false)),
      ...$$('[data-foot]').filter((el) => innerWidth < 760 || !/narrow/.test(el.dataset.foot)).map((el) => stand(el, el.dataset.foot, true))].filter((s) => s.line && s.line.w).sort((p, q) => p.y - q.y);
    if (N.at) { const same = spots.find((s) => s.el === N.at.el && s.foot === N.at.foot); if (same) { N.at = same; if (!N.hop) { N.x = cap(N.x, Math.min(same.a, same.z), Math.max(same.a, same.z)); N.y = same.y; } } else N.at = null; }
  };
  const S = { y: scrollY, t: 0, v: 0, way: 1, turn: 0, calm: 0, fast: false };
  const feel = (t) => {
    const ms = t - S.t, d = scrollY - S.y; S.t = t; S.y = scrollY;
    if (ms <= 0) return;
    { const v = ms < 120 ? cap(d / ms, -6, 6) : 0; S.v += (v - S.v) * (1 - Math.exp(-ms / (Math.abs(v) > Math.abs(S.v) ? 28 : 90))); } if (Math.abs(S.v) < .004) S.v = 0;
    S.fast = t < S.calm || Math.abs(S.v) > (S.fast ? 1.6 : 2.6);
    S.turn = d * S.way < 0 ? S.turn + Math.abs(d) : d ? 0 : S.turn; if (S.turn > 24) { S.way = -S.way; S.turn = 0; }
  };
  const tall = () => N.size * [1.26, 1.44, 1.64, 1.72][N.stage];
  const view = () => { const top = -paper.getBoundingClientRect().top; return { top, high: top + 62 + tall(), low: top + innerHeight - 4 }; };
  const choose = () => {
    const H = innerHeight, { top, high, low } = view(), far = Math.max(1, root.scrollHeight - H), near = cap((scrollY - far + H * .6) / (H * .6), 0, 1), v = S.v;
    const base = top + H * (.62 + .36 * near), lead = still.matches ? 0 : cap(v * 460, -H * .42, H * .42), line = base + lead;
    if (N.first && scrollY < 24 && spots[0]) return { s: spots[0], x: spots[0].a };
    N.first = false;
    const on = N.at && N.at.y > high && N.at.y < low ? N.at : null;
    if (N.at && !still.matches && ((talker === N && on) || S.fast)) return { s: N.at, x: N.x };
    if (lure) { const s = spots.find((p) => p.el === lure); if (s && s.y > high && s.y < top + H) return { s, x: (s.a + s.z) / 2 }; }
    const from = high + (lead > 0 ? lead : lead * .15), to = low + (lead < 0 ? lead : lead * .15), open = spots.filter((p) => p.y > from && p.y < to);
    let s = open.filter((p) => p.y <= line).pop() || open[0] || on || N.at || spots.filter((p) => p.y <= base).pop() || spots[0];
    if (!s) return null;
    if (on && s !== on && (spots.indexOf(s) - spots.indexOf(on)) * S.way < 0) s = on;
    if (s === N.at && !on) return { s, x: N.x };
    const next = spots[spots.indexOf(s) + 1], q = next ? cap((base - s.y) / Math.max(1, next.y - s.y), 0, 1) : 1;
    return { s, x: s.a + (s.z - s.a) * q };
  };
  const place = () => { const k = N.size / 670; N.el.style.transform = `translate(${(N.x - N.size / 2).toFixed(1)}px,${(N.y - 814 * k).toFixed(1)}px)`; };
  const land = (s, t) => { if (s.line && !still.matches) { s.line.bend = { x: N.x - s.left, a: 7, t, foot: s.foot }; wake(900); } };

  const airtime = (far) => cap(230 + 13 * Math.sqrt(far), 300, 640);
  const move = (dt, t) => {
    feel(t);
    const { high, low } = view();
    let aim = 0, go = false, to = null;
    if (!N.hop) {
      to = choose(); if (!to) return false;
      if (to.s !== N.at) {
        const first = !N.at, far = first ? 0 : Math.hypot(to.x - N.x, to.s.y - N.y); N.at = to.s; if (talker === N) hush();
        if (still.matches || first) { N.x = to.x; N.y = to.s.y; if (first && !still.matches && scrollY < 40) { N.y = -40; N.hop = { x: to.x, y: -40, X: to.x, q: 0, T: 620, up: 0, start: true }; } }
        else N.hop = { x: N.x, y: N.y, X: to.x, q: 0, T: airtime(far), up: 26 + Math.min(80, far * .16), out: N.y < high - tall() * .5 };
      }
    }
    if (N.hop) {
      const h = N.hop; h.q = Math.min(1, h.q + dt / h.T);
      const q = h.q, roof = high - (h.out ? tall() * 1.1 * Math.max(0, 1 - q * 3) : 0), Y = N.at.y;
      const from = h.start ? h.y : cap(h.y, roof, Math.max(roof, low)), c = Math.min(from, Y) - 2 * (h.start ? h.up : Math.min(h.up, Math.max(6, Math.min(from, Y) - roof + tall() * .12)));
      N.x = h.x + (h.X - h.x) * q; N.y = (1 - q) * (1 - q) * from + 2 * q * (1 - q) * c + q * q * Y;
      aim = cap((h.X - h.x) * .4, -34, 34); N.legs = 0; go = true;
      if (q === 1) { N.hop = null; N.down = t; land(N.at, t); wake(400); if (N.greet) { N.greet = false; hello(); } else if (N.asked) { N.asked = false; chat(); } }
    } else {
      const dx = to.x - N.x, sink = N.at.line && !!N.at.line.bend?.foot === N.at.foot ? sag(N.at.line, N.x - N.at.left, t) : 0;
      if (Math.abs(dx) > 1.5 && !still.matches) { const v = cap(Math.abs(dx) * 5, 24, N.size * 2.7) * dt / 1000; N.x += Math.sign(dx) * Math.min(v, Math.abs(dx)); N.step += v / N.size * 12; N.legs = 1; aim = Math.sign(dx) * 42; go = true; } else { if (still.matches) N.x = to.x; N.legs = 0; }
      N.y = N.at.y + sink;
      if (N.stage === 3 && !N.born && !told && N.at.el === goal) { told = true; nutsSay(W.nuts.bloom, 6500); }
    }
    if (!go && talker !== N) { const b = paper.getBoundingClientRect(); aim = gaze ? cap((gaze[0] - b.left - N.x) / 9, -30, 30) : 0; }
    N.yaw += (aim - N.yaw) * (1 - Math.exp(-dt / 130));
    N.gait += (N.legs - N.gait) * (1 - Math.exp(-dt / 80)); if (N.gait < .02 && !N.legs) N.gait = 0;
    N.talk = mouth(N, t);
    place();
    const more = grow(t, high, low);
    return more || go || N.gait > 0 || Math.abs(aim - N.yaw) > .6 || N.talk > 0;
  };
  // ───── 育つところ。ぎゅっとしゃがんで、のびると同時に、芽、つぼみ、花が出る
  const PUFF = 300, LIFE = 1450;
  const grow = (t, high, low) => {
    if (N.born) {
      if (!N.thud && t - N.born > PUFF + 560 && !N.hop) { N.thud = true; land(N.at, t); }
      if (t - N.born > LIFE) N.born = 0;
    }
    if (N.want <= N.stage || N.born) return !!N.born;
    if (still.matches) { N.stage = N.want; return false; }
    const here = N.at && N.y > high && N.y < low;
    if (!here || N.hop || Math.abs(S.v) > .5) return !!here;
    if (talker === N) hush();
    N.stage++; N.born = t; N.thud = false; N.hit = t + PUFF; return true;
  };
  const spark = (e, stage) => {
    if (e < 0) return '';
    const [cy, R, rays, bits, tint] = [0, [410, 120, 11, 7, ['#86c96a', '#9bdc80']], [350, 160, 13, 9, ['#f8a5be', '#9bdc80', '#f8a5be']], [310, 215, 17, 16, ['#ffcf3d', '#ffbe2e', '#ffdf7a']]][stage], out = (v) => 1 - Math.exp(-v);
    let o = '', d = '';
    if (e < 460) { const q = e / 460, far = R + 40 + 150 * (1 - (1 - q) ** 3), len = 82 * Math.sin(Math.PI * Math.min(1, q + .12)); for (let i = 0; i < rays; i++) { const a = (-218 + 256 * i / (rays - 1)) * D, l = len * (i % 2 ? .6 : 1); d += `M${(Math.cos(a) * far).toFixed(0)} ${(cy + Math.sin(a) * far).toFixed(0)}l${(Math.cos(a) * l).toFixed(0)} ${(Math.sin(a) * l).toFixed(0)}`; } o += `<path d="${d}" fill="none" stroke-width="10.4" style="stroke:var(--ink)"/>`; }
    const fade = cap((LIFE - PUFF - e) / 320, 0, 1);
    for (let i = 0; i < bits; i++) { const a = (-172 + 164 * (i + .5) / bits + (i * 37 % 17) - 8) * D, v = R * .7 + 210 + (i * 53 % 140), g = out(e / 230), x = Math.cos(a) * v * g + Math.sin(e / 150 + i * 2) * 20 * g, y = cy + Math.sin(a) * v * g + .00026 * e * e; o += `<path transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(i * 47 + e * (i % 2 ? .3 : -.24)).toFixed(0)}) scale(${(cap(e / 120, 0, 1) * (.8 + i % 3 * .22)).toFixed(2)})" d="M0 -34C24 -14 22 16 0 34C-22 16 -24 -14 0 -34Z" fill="${tint[i % tint.length]}" opacity="${fade.toFixed(2)}"/>`; }
    return o;
  };
  const sprout = (g) => {
    if (g < 0) return GROW[N.stage];
    const put = (art, s, r) => art && `<g transform="translate(-2 514) rotate(${r.toFixed(1)}) scale(${s.toFixed(3)}) translate(2 -514)">${art}</g>`, e = g - PUFF;
    if (e < 0) return put(GROW[N.stage - 1], 1 - .3 * Math.sin(Math.PI / 2 * g / PUFF), Math.sin(g / 17) * 3);
    return put(GROW[N.stage], 1 - (N.stage > 1 ? .65 : 1) * Math.exp(-e / 125) * Math.cos(e / 78), 13 * Math.exp(-e / 280) * Math.sin(e / 88));
  };
  const showNuts = (t) => {
    const g = N.born ? t - N.born : -1, low = g < 0 ? 0 : g < PUFF ? Math.sin(Math.PI / 2 * Math.min(1, g / 230)) : 0, tall2 = g > PUFF && g < PUFF + 360 ? Math.sin(Math.PI * (g - PUFF) / 360) : 0;
    const q = (t - N.hit) / 560, p = q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0, up = N.hop ? Math.sin(Math.PI * N.hop.q) : 0, walk = Math.sin(N.step) * N.gait, d = N.down ? (t - N.down) / 260 : 1, dip = d < 1 && !still.matches ? Math.sin(Math.PI * d) : 0;
    const key = [N.yaw, p * 20, up * 20, N.gait && N.step * 12, N.gait * 20, dip * 9, N.talk * 9, N.stage, g / 8].map((v) => v.toFixed(0)).join() + N.shut;
    if (key === N.drawn) return;
    N.drawn = key;
    N.svg.innerHTML = `${g < PUFF ? '' : `<g transform="translate(0 ${(-120 * p - 70 * tall2).toFixed(1)})">${spark(g - PUFF, N.stage)}</g>`}<g transform="translate(0 ${(-120 * p - Math.abs(walk) * 20).toFixed(1)}) rotate(${(walk * 3 + low * Math.sin(g / 15) * 1.4).toFixed(1)} 0 1254) translate(0 1254) scale(${(1 + .06 * dip + .1 * low - .06 * tall2).toFixed(3)} ${(1 - .1 * dip - .17 * low + .1 * tall2).toFixed(3)}) translate(0 -1254)">${TURN.nuts({ yaw: N.yaw * D + walk * .09, talk: N.talk, mouth: true, shut: N.shut || low > .2, step: N.step, gait: N.gait, right: -(p + up) * .4 + walk * .26, left: (p + up) * .5 + walk * .26, top: sprout(g) })}</g>`;
  };

  // ───── ことばが替わるときの動き。大きい文字は1文字ずつ横に回り、長い文はふわっと替わる
  const BIG = 'h1>[data-t=name],.motto>[data-t],h2>[data-t],h3>[data-t],.lead,.way b', SOFT = '.kana,.of,.photo>span,.way>span,.way i,.row>p,.row>ul,.lamp dl,.list ul,.work p,.code,.told>p,.links,#lang';
  const BLOCK = '.who>h1,.who>.of,.photo,.hero .in>.rule,.motto,.way,h2,.part>.in>.rule,.lead,.two>div>*,.list>h3,.list>.rule,.list>ul,.first,.cols>div>*,.shop>div>*,.end>.rule,.git,.links';
  let turning = null;
  const letters = (el) => {
    const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n; (n = walk.nextNode());) { let i = 0; for (const c of n.data) { const z = i + c.length; if (c.trim()) { r.setStart(n, i); r.setEnd(n, z); const b = r.getBoundingClientRect(); out.push({ c, x: b.left, y: b.top, w: b.width, h: b.height }); } i = z; } }
    return out;
  };
  const inView = (b) => b.height > 0 && b.bottom > 30 && b.top < innerHeight + 30;
  const relang = (to) => {
    turning?.();
    const lively = !still.matches && !document.hidden && typeof paper.animate === 'function', rect = (el) => el.getBoundingClientRect();
    const blocks = $$(BLOCK).map((el) => ({ el, was: rect(el) })), hold = scrollY > 4 ? blocks.filter((b) => b.was.height > 4 && b.was.top > 60).sort((a, b) => a.was.top - b.was.top)[0] : null, seed = N.at?.el ? rect(N.at.el).top : null;
    const big = lively ? $$(BIG).map((el) => { const was = rect(el); return { el, was, old: inView(was) ? letters(el) : [] }; }) : [];
    const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect?.().width || rect(el).width; };
    const soft = lively ? $$(SOFT).map((el) => { const was = rect(el); return { el, was, w: el.matches('.of') ? text(el) : was.width, copy: inView(was) ? el.cloneNode(true) : null }; }) : [];
    root.style.overflowAnchor = 'none';
    spell(to);
    if (hold) scrollTo({ top: scrollY + rect(hold.el).top - hold.was.top, behavior: 'instant' });
    S.y = scrollY; S.v = 0; S.calm = now() + 700;
    measure();
    if (!lively) { root.style.overflowAnchor = ''; return; }
    const jobs = [], undo = [], run = (el, frames, delay, duration, easing) => jobs.push(el.animate(frames, { delay, duration, easing, fill: 'both' }));
    let end = 620, timer = 0;
    const done = () => {
      if (turning !== done) return;
      turning = null; clearTimeout(timer);
      for (const a of jobs) a.cancel();
      for (const f of undo) f();
      root.style.overflowAnchor = ''; measure(); wake();
    };
    turning = done;
    try {
      const shift = new Map(), at = (el) => shift.get(el?.closest(BLOCK)) || 0, slide = 'cubic-bezier(.35,.05,.2,1)';
      for (const b of blocks) { const is = rect(b.el), d = b.was.top - is.top; if (b.was.height && Math.abs(d) > .5 && Math.abs(d) < innerHeight * .7 && (inView(b.was) || inView(is))) shift.set(b.el, d); }
      for (const g of big) { g.is = rect(g.el); g.new = g.old.length || inView(g.is) ? letters(g.el) : []; }
      for (const f of soft) f.is = rect(f.el);
      const drop = seed === null || !N.at || N.hop ? 0 : seed - rect(N.at.el).top;
      for (const el of shift.keys()) if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; undo.push(() => { el.style.position = ''; if (!el.getAttribute('style')) el.removeAttribute('style'); }); }

      const open = big.filter((g) => g.new.length), first = Math.min(...open.flatMap((g) => [g.was.top, g.is.top]).filter((y) => y > 30), innerHeight);
      for (const g of open) { g.set = document.createElement('em'); g.set.className = 'turn'; g.set.setAttribute('aria-hidden', 'true'); g.el.classList.add('turning'); g.el.append(g.set); undo.push(() => { g.set.remove(); g.el.classList.remove('turning'); if (!g.el.className) g.el.removeAttribute('class'); }); }
      for (const f of soft) {
        if (!f.copy) continue;
        for (const x of [f.copy, ...$$('[id]', f.copy)]) x.removeAttribute('id');
        f.copy.setAttribute('aria-hidden', 'true'); f.copy.inert = true; f.copy.classList.add('ghost'); f.copy.style.width = `${f.w + .5}px`; f.el.after(f.copy); undo.push(() => f.copy.remove());
      }
      for (const g of open) g.from = rect(g.set);
      for (const f of soft) if (f.copy) f.from = rect(f.copy);

      for (const g of open) {
        const d = at(g.el), all = [...g.old, ...g.new], left = Math.min(...all.map((c) => c.x)), wide = Math.max(1, Math.max(...all.map((c) => c.x + c.w)) - left), pace = Math.min(1.7, 560 / wide);
        const put = (c, dy) => { const b = document.createElement('b'); b.textContent = c.c; b.style.cssText = `left:${(c.x - g.from.left).toFixed(2)}px;top:${(c.y - dy - g.from.top).toFixed(2)}px;width:${c.w.toFixed(2)}px;height:${c.h.toFixed(2)}px;line-height:${c.h.toFixed(2)}px`; g.set.append(b); return b; };
        const turn = (deg) => `perspective(10em) rotateY(${deg}deg)`, wait = (c, dy) => cap((c.y - dy - first) * .5, 0, 420) + (c.x + c.w / 2 - left) * pace;
        for (const c of g.old) run(put(c, d), [{ transform: turn(0), opacity: 1 }, { transform: turn(75), opacity: 1, offset: .8 }, { transform: turn(90), opacity: 0 }], wait(c, d), 230, 'ease-in');
        for (const c of g.new) { const t = wait(c, 0) + 230; run(put(c, 0), [{ transform: turn(-90), opacity: 0 }, { transform: turn(-75), opacity: 1, offset: .12 }, { transform: turn(14), opacity: 1, offset: .75 }, { transform: turn(0), opacity: 1 }], t, 440, 'ease-out'); end = Math.max(end, t + 440); }
      }
      for (const f of soft) {
        if (f.copy) { f.copy.style.left = `${(f.was.left - f.from.left).toFixed(2)}px`; f.copy.style.top = `${(f.was.top - at(f.copy.parentElement) - f.from.top).toFixed(2)}px`; run(f.copy, [{ opacity: 1 }, { opacity: 0 }], 0, 260, 'ease-out'); }
        if (f.copy || inView(f.is)) run(f.el, [{ opacity: 0 }, { opacity: 1 }], 160, 460, 'ease-out');
      }
      for (const [el, d] of shift) run(el, [{ transform: `translateY(${d.toFixed(1)}px)` }, { transform: 'none' }], 0, 600, slide);
      if (Math.abs(drop) > .5 && Math.abs(drop) < innerHeight * .7) run(N.el, [{ translate: `0 ${drop.toFixed(1)}px` }, { translate: '0 0' }], 0, 600, slide);
    } catch { done(); return; }
    timer = setTimeout(done, end + 80);
  };

  // ───── ひとことの吹き出し。はじめと、押したときだけ
  const box = $('#say'); let shut = 0;
  const hush = () => { clearTimeout(shut); box.classList.remove('up'); if (talker) { talker.talk = 0; talker = null; wake(900); } };
  const mouth = (a, t) => a === talker && t < talkTill && !still.matches ? .15 + .85 * Math.abs(Math.sin(t / 95)) : 0;
  const say = (by, words, x, y, ms = 4600) => {
    if (talker) talker.talk = 0;
    talker = by; talkTill = now() + cap(words.replace(/<[^>]*>|\|/g, '').length * (lang === 'ja' ? 85 : 42), 500, 2200); wake(1200);
    box.classList.remove('beside'); box.style.maxWidth = '';
    box.innerHTML = phrases(words);
    const photo = $('.photo')?.getBoundingClientRect(), of = $('.of')?.getBoundingClientRect(), left = paper.getBoundingClientRect();
    const gap = wide >= 760 && photo && of && y < Math.max(photo.bottom, of.bottom) - left.top + 40 ? [of.right - left.left + 12, photo.left - left.left - 14] : null;
    if (gap && gap[1] - gap[0] < 250) box.style.maxWidth = `${Math.max(180, gap[1] - gap[0]).toFixed(0)}px`;
    const w = box.offsetWidth, h = box.offsetHeight, high = y - h - 14;
    let X = cap(x - w * (x > wide * .6 ? .72 : .3), 14, Math.max(14, wide - w - 14));
    if (photo && high < photo.bottom - left.top + 8 && X + w > photo.left - left.left - 14) X = Math.max(14, Math.min(X, photo.left - left.left - 14 - w));
    if (gap && high < of.bottom - left.top + 4) X = Math.max(X, Math.min(gap[0], wide - w - 14));
    box.style.transform = `translate(${X.toFixed(0)}px,${(y - h - 14).toFixed(0)}px)`; box.style.setProperty('--tail', `${cap(x - X, 22, w - 22).toFixed(0)}px`);
    box.classList.add('up'); clearTimeout(shut); shut = setTimeout(hush, ms);
  };
  const head = (el, down = 0) => { const r = el.getBoundingClientRect(), b = paper.getBoundingClientRect(); return [r.left + r.width / 2 - b.left, r.top - b.top + r.height * down]; };
  const nutsSay = (words, ms) => {
    say(N, words, N.x, N.at.y - N.size * [1.24, 1.42, 1.62, 1.7][N.stage], ms);
    const room = N.x - N.size * .62 - 24, beside = wide < 760 && room > 200;
    box.classList.toggle('beside', beside); if (beside) box.style.maxWidth = `${Math.min(250, room)}px`;
    if (beside) box.style.transform = `translate(${Math.max(10, N.x - N.size * .62 - 12 - box.offsetWidth).toFixed(0)}px,${(N.at.y - box.offsetHeight - 6).toFixed(0)}px)`;
  };
  const met = memo.get('met'), back = met === 'yes' || (met !== '' && Date.now() - Number(met) >= 30 * 60000);
  const hello = () => nutsSay(W.nuts[back ? 'again' : 'hello'].join(lang === 'en' ? ' |' : '|'), 5200);

  // ───── はじめての合図。あいさつが終わって、まだ一度も案内役を押していない人にだけ、そばに出す
  const hint = { el: document.createElement('span'), left: 14000, calm: 0, since: 0, timer: 0, up: false };
  hint.el.className = 'hint'; hint.el.setAttribute('aria-hidden', 'true'); N.el.append(hint.el);
  hint.el.innerHTML = '<span><svg viewBox="0 0 34 24"><path fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M31 4.500C21 2.500 10 7 4.500 17.500M3.600 8.500L4.300 17.800L13 14.800"/></svg><b></b></span>';
  const hintOff = () => { if (!hint.up) return; hint.up = false; hint.left -= now() - hint.since; hint.el.classList.remove('up'); clearTimeout(hint.timer); };
  const hintOn = () => {
    if (hint.up || !hint.calm || now() - hint.calm < 650 || hint.left < 1200 || memo.get('pressed') || document.hidden) return;
    $('b', hint.el).textContent = WORDS.hint[touch.matches ? 1 : 0];
    const b = paper.getBoundingClientRect(), w = hint.el.offsetWidth || 120, h = 32, half = N.size / 2, H = N.size * 1.227, x0 = b.left + N.x, y0 = b.top + N.y - N.size * 1.215;
    const words = $$('h1,.kana,.of span,.of a,.motto span,.photo,.way b,.way span,h2 span,h3 span,p:not(.motto):not(.of):not(#say),li,dt,dd,.cast,.pic,.work .code').map((el) => el.getBoundingClientRect());
    const free = ([left, low]) => { const x = left ? x0 - half - 4 - w : x0 + half + 4, y = y0 + H * (low ? .56 : .14); return x > b.left + 8 && x + w < b.right - 8 && y > 62 && y + h < innerHeight && !words.some((q) => q.width && q.left < x + w && q.right > x && q.top < y + h && q.bottom > y); };
    const at = [[0, 0], [1, 0], [0, 1], [1, 1]].find(free); if (!at) return;
    hint.el.classList.toggle('left', !!at[0]); hint.el.classList.toggle('low', !!at[1]); hint.el.classList.add('up');
    hint.up = true; hint.since = now(); hint.timer = setTimeout(hintOff, hint.left);
  };
  const beckon = (t) => {
    if (N.at && !N.greet && !N.hop && !N.legs && !N.born && !talker && Math.abs(S.v) < .05) { if (!hint.calm) { hint.calm = t; setTimeout(hintOn, 760); } } else { hint.calm = 0; hintOff(); }
  };

  // ───── 動かす。何も動いていないときは、止まっている
  function wake(ms = 900) { busy = Math.max(busy, now() + ms); if (!frame && !document.hidden) { last = now(); frame = requestAnimationFrame(tick); } }
  function tick(t) {
    frame = -1;
    const dt = Math.min(50, Math.max(1, t - last)); last = t;
    let more = move(dt, t); showNuts(t);
    if (gaze && t - gazed > 5000) gaze = null;
    if (mouse && t > mouse[2]) mouse = null;
    const home0 = paper.getBoundingClientRect();
    beckon(t);
    for (const a of cast) {
      if (a === pair && !still.matches) { mail(a, t); if (a.trip) { soar(a, t); more = true; } if (a.away) continue; }
      if (!a.seen) continue;
      const front = talker === a; a.talk = mouth(a, t); if (a.talk || a.down || a.fall) more = true;
      let y = front ? 0 : a.me.look + (a.peek || 0), p = 0;
      if (!front && !still.matches) {
        const b = a.el.getBoundingClientRect(), away = mouse ? Math.hypot(Math.max(b.left - mouse[0], 0, mouse[0] - b.right), Math.max(b.top - mouse[1], 0, mouse[1] - b.bottom)) : 1e9;
        a.near = away < (a.near ? 220 : 140);
        const to = a.near ? mouse : N.at ? [home0.left + N.x, home0.top + N.y - N.size * .6] : null;
        if (to) { const dx = to[0] - b.left - b.width / 2, dy = to[1] - b.top - b.height * a.me.eye; y = a.me.turn * 1.25 * dx / (Math.abs(dx) + 190) + (a.near ? 0 : (a.peek || 0) * .4); p = cap(-22 * dy / (Math.abs(dy) + 220), -11, 14); }
      }
      const e = still.matches ? 1 : 1 - Math.exp(-dt / 170), warm = a.on ? 1 : 0;
      y = cap(y, -a.me.turn, a.me.turn);
      a.yaw += (y - a.yaw) * e; a.pitch += (p - a.pitch) * e; a.warm += (warm - a.warm) * (still.matches ? 1 : 1 - Math.exp(-dt / 130));
      if (Math.abs(y - a.yaw) > .4 || Math.abs(p - a.pitch) > .4 || Math.abs(warm - a.warm) > .01) more = true;
      show(a, t);
    }
    for (const l of lines) {
      if (l.bend) { if (t - l.bend.t > 850) l.bend = null; ink(l, t); more = true; }
      if (l.boil) { const k = t < l.boil ? Math.ceil((l.boil - t) / 85) : 0; if (k !== l.beat) { l.beat = k; l.seed = l.i + 1 + k * 97; ink(l, t); } if (!k) { l.boil = 0; l.beat = -1; } more = true; }
    }
    frame = (more || t < busy) && !document.hidden ? requestAnimationFrame(tick) : 0;
  }
  const blink = () => {
    if (!document.hidden && !still.matches) {
      const up = cast.filter((a) => a.seen), k = Math.floor(Math.random() * (up.length + 1)), a = up[k];
      if (a) { const key = a.kind === 'pair' && Math.random() < .5 ? 'shut2' : 'shut'; a[key] = true; if (!a.near) a.peek = (Math.random() - .5) * 16; setTimeout(() => { a[key] = false; wake(200); }, 130); } else { N.shut = true; setTimeout(() => { N.shut = false; wake(60); }, 130); }
      wake(160);
    }
    setTimeout(blink, 1700 + Math.random() * 2400);
  };

  // ───── カーソルを合わせると、そこの主が反応する。さわる画面では、まん中に来たとき
  const lamp = $('.lamp');
  const call = (el, yes) => {
    if (el.classList.contains('on') === yes) return;
    el.classList.toggle('on', yes);
    const a = who(el.dataset.host); if (!a) return;
    a.on = $$(`[data-host=${a.kind}].on`).length > 0;
    if (a.kind === 'akari') lamp.classList.toggle('lit', a.on);
    if (yes) { shiver(el.matches('h2') ? el.nextElementSibling : el); if (a.kind === 'robo' && !still.matches) a.hit = now(); }
    wake(700);
  };
  const hosts = $$('[data-host]');
  for (const el of hosts) {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') call(el, true); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') call(el, el.contains(document.activeElement) && el.matches(':focus-within')); });
    el.addEventListener('focusin', () => call(el, true)); el.addEventListener('focusout', () => call(el, false));
  }
  const a0 = who('akari');
  a0.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') call(lamp, true); });
  a0.el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') call(lamp, false); });
  a0.el.addEventListener('focus', () => call(lamp, true)); a0.el.addEventListener('blur', () => call(lamp, false));
  for (const el of $$('.way')) {
    const lead = (yes) => { lure = yes ? el : null; if (yes) N.first = false; el.classList.toggle('on', yes); if (yes) shiver(el); wake(300); };
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') lead(true); }); el.addEventListener('pointerleave', () => lead(false));
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) lead(true); }); el.addEventListener('blur', () => lead(false)); el.addEventListener('click', () => { lead(false); pop(520); });
  }

  // ───── 押したとき
  let talk = 0;
  const answer = { akari: () => W.bulb, robo: () => { const k = $$('.work').map((el) => el.dataset.key), on = $('.work.on'); return W.robot[on ? on.dataset.key : k[talk++ % k.length]]; }, pair: () => W.letter };
  for (const a of cast) a.el.addEventListener('click', () => { a.hit = now(); pop({ akari: 760, robo: 440, pair: 640 }[a.kind]); if (a.away || a.trip?.kind === 'pick') { arrive(a, now()); a.hit = now(); } say(a, answer[a.kind](), ...head(a.el, { akari: .1, pair: still.matches ? 0 : .5 }[a.kind] ?? 0)); wake(800); });
  const heard = {};
  const chat = () => {
    const y = (N.at?.y ?? N.y) - 1, top = paper.getBoundingClientRect().top, spot = N.at?.el === goal ? 'end' : ['workshops', 'works', 'research'].find((id) => document.getElementById(id).getBoundingClientRect().top - top <= y) || 'top';
    const news = N.stage && heard.stage !== N.stage ? [0, W.nuts.sprout, W.nuts.bud, W.nuts.bloom][N.stage] : null, list = W.nuts.talk[spot];
    if (news) { heard.stage = N.stage; if (N.stage === 3) told = true; }
    const i = heard[spot] || 0; if (!news) heard[spot] = i + 1;
    nutsSay(news || list[i % list.length], 5200);
  };
  N.el.addEventListener('click', () => { memo.set('pressed', 'yes'); hintOff(); N.hit = now(); pop(700); if (N.hop) N.asked = true; else chat(); wake(700); });

  $('#room').addEventListener('click', () => { const to = root.dataset.room === 'dark' ? 'light' : 'dark'; root.dataset.room = to; memo.set('room', to); label(); });
  $('#sound').addEventListener('click', () => { loud = !loud; memo.set('sound', loud ? 'on' : 'off'); label(); pop(); });

  // ───── 場所へ行く。#research、英語は #en-research
  const read = () => { const h = decodeURIComponent(location.hash.slice(1)); return h === 'en' || h.startsWith('en-') ? ['en', h.slice(3) || 'top'] : ['ja', h || 'top']; };
  const visit = (name, smooth) => { const el = document.getElementById(name); if (el && el.matches('section')) { S.calm = now() + 1500; el.scrollIntoView({ behavior: smooth && !still.matches ? 'smooth' : 'auto', block: 'start' }); } };
  const note = (hash, way = 'pushState') => { try { history[way](null, '', hash); } catch { } };
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-to]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); note(address(a.dataset.to)); visit(a.dataset.to, true); if (a.dataset.to !== 'top') { const h = $(`#${a.dataset.to} h2`); h.tabIndex = -1; h.focus({ preventScroll: true }); } });
  $('#lang').addEventListener('click', () => { const [, name] = read(); hush(); relang(lang === 'ja' ? 'en' : 'ja'); memo.set('lang', lang); note(address(name), 'replaceState'); wake(); });
  addEventListener('hashchange', () => { const [l, name] = read(); if (l !== lang) { spell(l); measure(); } visit(name, false); wake(); });

  // ───── 見えたもの
  const near = new IntersectionObserver((all) => { for (const x of all) { const a = cast.find((c) => c.el === x.target); if (a) { a.seen = x.isIntersecting; if (a.seen) wake(200); } } }, { rootMargin: '60px' });
  for (const a of cast) near.observe(a.el);
  pair?.el.addEventListener('focus', () => { if (pair.away && !still.matches) arrive(pair, now()); });
  const drawn = new IntersectionObserver((all) => { for (const x of all) if (x.isIntersecting) { const l = lineOf.get(x.target); drawn.unobserve(x.target); l.svg.classList.add('drawn'); setTimeout(() => l.svg.classList.add('done'), 1300); } }, { rootMargin: '0px 0px -8% 0px' });
  for (const l of lines) drawn.observe(l.el);
  const middle = new IntersectionObserver((all) => { if (touch.matches) for (const x of all) call(x.target, x.isIntersecting); }, { rootMargin: '-34% 0px -40% 0px' });
  for (const el of hosts) if (!el.matches('h2')) middle.observe(el);
  const visited = new IntersectionObserver((all) => { for (const x of all) if (x.isIntersecting && !seen.has(x.target.id)) { seen.add(x.target.id); bloom(); } }, { rootMargin: '0px 0px -45% 0px' });
  for (const id of ['research', 'works', 'workshops']) visited.observe(document.getElementById(id));
  const last5 = new IntersectionObserver((all) => { for (const x of all) if (x.isIntersecting) bloom(true); }, { rootMargin: '0px 0px -40px 0px' });
  last5.observe(goal);
  function bloom(end) {
    const to = Math.max(N.want, end && seen.size === 3 ? 3 : seen.size - 1);
    if (to === N.want) return;
    N.want = to; wake(700);
  }

  // ───── はじまり
  const watch = (e) => { if (e.pointerType === 'mouse' || e.type === 'pointerdown') { gaze = [e.clientX, e.clientY]; gazed = now(); mouse = [...gaze, e.pointerType === 'mouse' ? Infinity : gazed + 2500]; wake(300); } };
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { mouse = null; wake(600); } });
  addEventListener('pointermove', watch, { passive: true }); addEventListener('pointerdown', watch, { passive: true });
  addEventListener('scroll', () => wake(300), { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  still.addEventListener('change', () => { if (pair && still.matches) arrive(pair, now()); wake(); });
  const [l0, spot] = location.hash ? read() : [memo.get('lang') || 'ja', 'top'];
  root.dataset.room = memo.get('room') || 'light';
  spell(l0 === 'en' ? 'en' : 'ja');
  N.greet = N.first = spot === 'top';
  measure();
  if (spot !== 'top') visit(spot, false);
  let across = innerWidth;
  new ResizeObserver(() => { if (turning && innerWidth === across) return; across = innerWidth; turning?.(); measure(); wake(); }).observe(paper);
  document.fonts?.ready.then(() => { measure(); if (spot !== 'top') visit(spot, false); wake(); });
  if (still.matches && N.greet) { N.greet = false; wake(); setTimeout(hello, 60); }
  let parted = false;
  const part = () => { if (!parted) { parted = true; memo.set('met', String(Date.now())); } };
  memo.set('met', String(Date.now()));
  addEventListener('pagehide', part); document.addEventListener('visibilitychange', () => { if (document.hidden) part(); else parted = false; });
  wake(1500); setTimeout(blink, 2600);
})();
