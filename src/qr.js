/* Едулька QR: свой минимальный QR-энкодер (byte mode, уровень коррекции M, версии 1–40).
   Без внешних библиотек. Возвращает SVG-строку. */
const QR = (() => {
  // Позиции выравнивающих шаблонов (версии 1..40)
  const ALIGN = [
    [], [6,18], [6,22], [6,26], [6,30], [6,34], [6,22,38], [6,24,42], [6,26,46], [6,28,50],
    [6,30,54], [6,32,58], [6,34,62], [6,26,46,66], [6,26,48,70], [6,26,50,74], [6,30,54,78], [6,30,56,82], [6,30,58,86], [6,34,62,90],
    [6,28,50,72,94], [6,26,50,74,98], [6,30,54,78,102], [6,28,54,80,106], [6,32,58,84,110], [6,30,58,86,114], [6,34,62,90,118], [6,26,50,74,98,122], [6,30,54,78,102,126], [6,26,52,78,104,130],
    [6,30,56,82,108,134], [6,34,60,86,112,138], [6,30,58,86,114,142], [6,34,62,90,118,146], [6,30,54,78,102,126,150], [6,24,50,76,102,128,154], [6,28,54,80,106,132,158], [6,32,58,84,110,136,162], [6,26,54,82,110,138,166], [6,30,58,86,114,142,170]
  ];
  // RS-блоки для уровня M: [total, data] пары (версии 1..40)
  const RS_M = [
    [1,26,16], [1,44,28], [1,70,44], [2,50,32], [2,67,43], [4,43,27], [4,49,31], [2,60,38,2,61,39], [3,58,36,2,59,37], [4,69,43,1,70,44],
    [1,80,50,4,81,51], [6,58,36,2,59,37], [8,59,37,1,60,38], [4,64,40,5,65,41], [5,65,41,5,66,42], [7,73,45,3,74,46], [10,74,46,1,75,47], [9,69,43,4,70,44], [3,70,44,11,71,45], [3,67,41,13,68,42],
    [17,68,42], [17,74,46], [4,75,47,14,76,48], [6,73,45,14,74,46], [8,75,47,13,76,48], [19,74,46,4,75,47], [22,73,45,3,74,46], [3,73,45,23,74,46], [21,73,45,7,74,46], [19,75,47,10,76,48],
    [2,74,46,29,75,47], [10,74,46,23,75,47], [14,74,46,21,75,47], [14,74,46,23,75,47], [12,75,47,26,76,48], [6,75,47,34,76,48], [29,74,46,14,75,47], [13,74,46,32,75,47], [40,75,47,7,76,48], [18,75,47,31,76,48]
  ];
  const EC_M_BITS = 0; // уровень M = 00b

  // --- GF(256), полином 0x11D ---
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const gmul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

  function rsGen(deg) {
    let g = [1];
    for (let i = 0; i < deg; i++) {
      const ng = new Array(g.length + 1).fill(0);
      const c = EXP[i];
      for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= gmul(g[j], c); }
      g = ng;
    }
    return g;
  }
  function rsEncode(data, ecLen) {
    const g = rsGen(ecLen), res = new Array(ecLen).fill(0);
    for (const b of data) {
      const f = b ^ res[0];
      res.shift(); res.push(0);
      if (f) for (let j = 0; j < ecLen; j++) res[j] ^= gmul(g[j + 1], f);
    }
    return res;
  }

  function rsBlocks(v) {
    const t = RS_M[v - 1], out = [];
    for (let i = 0; i < t.length; i += 3) for (let k = 0; k < t[i]; k++) out.push({ total: t[i + 1], data: t[i + 2] });
    return out;
  }
  function capacity(v) { return rsBlocks(v).reduce((a, b) => a + b.data, 0); }

  const utf8 = s => {
    const out = [];
    for (const ch of unescape(encodeURIComponent(s))) out.push(ch.charCodeAt(0));
    return out;
  };

  // Кодируем данные -> итоговая последовательность кодовых слов (с интерливингом)
  function encodeData(bytes, v) {
    const blocks = rsBlocks(v), cap = capacity(v);
    let bits = [];
    const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); // byte mode
    put(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(b => put(b, 8));
    const maxBits = cap * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const cw = [];
    for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; cw.push(b); }
    const pad = [0xEC, 0x11];
    for (let i = 0; cw.length < cap; i++) cw.push(pad[i % 2]);
    // разбиваем по блокам
    let off = 0;
    const dbl = [], ebl = [];
    for (const bl of blocks) {
      const d = cw.slice(off, off + bl.data); off += bl.data;
      dbl.push(d); ebl.push(rsEncode(d, bl.total - bl.data));
    }
    const out = [];
    const maxD = Math.max(...dbl.map(x => x.length)), maxE = Math.max(...ebl.map(x => x.length));
    for (let i = 0; i < maxD; i++) for (const d of dbl) if (i < d.length) out.push(d[i]);
    for (let i = 0; i < maxE; i++) for (const e of ebl) if (i < e.length) out.push(e[i]);
    return out;
  }

  // Форматная информация (BCH(15,5), маска 0x5412)
  function formatBits(ecBits, mask) {
    const d = (ecBits << 3) | mask;
    let r = d << 10;
    for (let i = 4; i >= 0; i--) if ((r >>> (i + 10)) & 1) r ^= 0x537 << i;
    return ((d << 10) | r) ^ 0x5412;
  }
  // Информация о версии (v>=7, BCH(18,6), полином 0x1F25)
  function versionBits(v) {
    let r = v << 12;
    for (let i = 5; i >= 0; i--) if ((r >>> (i + 12)) & 1) r ^= 0x1F25 << i;
    return (v << 12) | r;
  }

  const maskFn = [
    (r, c) => (r + c) % 2 == 0,
    (r, c) => r % 2 == 0,
    (r, c) => c % 3 == 0,
    (r, c) => (r + c) % 3 == 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 == 0,
    (r, c) => ((r * c) % 2 + (r * c) % 3) == 0,
    (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) == 0,
    (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) == 0
  ];

  function build(v, cw) {
    const n = v * 4 + 17;
    const M = [], F = []; // модули и признак «функциональный»
    for (let r = 0; r < n; r++) { M.push(new Uint8Array(n)); F.push(new Uint8Array(n)); }
    const set = (r, c, val) => { if (r >= 0 && c >= 0 && r < n && c < n) { M[r][c] = val ? 1 : 0; F[r][c] = 1; } };
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const in_ = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark = in_ && ((r == 0 || r == 6 || c == 0 || c == 6) || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        set(r0 + r, c0 + c, dark);
      }
    };
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
    // выравнивание (рисуем ДО тайминга: на больших версиях шаблоны стоят на строках/столбцах тайминга)
    const pos = ALIGN[v - 1];
    for (let i = 0; i < pos.length; i++) for (let j = 0; j < pos.length; j++) {
      const r0 = pos[i], c0 = pos[j];
      if (F[r0][c0]) continue;
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(r0 + r, c0 + c, Math.max(Math.abs(r), Math.abs(c)) != 1);
    }
    // тайминг (только свободные клетки)
    for (let i = 8; i < n - 8; i++) { if (!F[6][i]) { M[6][i] = (i % 2 == 0) ? 1 : 0; F[6][i] = 1; } if (!F[i][6]) { M[i][6] = (i % 2 == 0) ? 1 : 0; F[i][6] = 1; } }
    // тёмный модуль + резерв под формат
    set(n - 8, 8, 1);
    for (let i = 0; i <= 8; i++) { if (!F[8][i]) { F[8][i] = 1; } if (!F[i][8]) { F[i][8] = 1; } }
    for (let i = 0; i < 8; i++) { F[8][n - 1 - i] = 1; F[n - 1 - i][8] = 1; }
    // версия (v>=7): блоки 6x3 внизу слева и сверху справа — функциональные, ДО раскладки данных
    if (v >= 7) {
      const vb = versionBits(v);
      for (let i = 0; i < 18; i++) {
        const b = (vb >>> i) & 1;
        set(Math.floor(i / 3), n - 11 + (i % 3), b);
        set(n - 11 + (i % 3), Math.floor(i / 3), b);
      }
    }
    // данные
    let bi = 0, bit = 7, up = true;
    for (let c = n - 1; c > 0; c -= 2) {
      if (c == 6) c--;
      for (let k = 0; k < n; k++) {
        const r = up ? n - 1 - k : k;
        for (let cc = 0; cc < 2; cc++) {
          const col = c - cc;
          if (F[r][col]) continue;
          let d = 0;
          if (bi < cw.length) d = (cw[bi] >>> bit) & 1;
          M[r][col] = d;
          if (--bit < 0) { bit = 7; bi++; }
        }
      }
      up = !up;
    }
    return { M, F, n };
  }

  function applyMask(m, mask) {
    const { M, F, n } = m, f = maskFn[mask];
    const out = M.map(r => Uint8Array.from(r));
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!F[r][c] && f(r, c)) out[r][c] ^= 1;
    return out;
  }
  function putFormat(M, n, mask) {
    const bits = formatBits(EC_M_BITS, mask);
    // вокруг верхнего левого
    for (let i = 0; i < 15; i++) {
      const b = (bits >>> i) & 1;
      if (i < 6) M[i][8] = b; else if (i < 8) M[i + 1][8] = b; else M[n - 15 + i][8] = b;
      if (i < 8) M[8][n - i - 1] = b; else if (i == 8) M[8][7] = b; else M[8][15 - i - 1] = b;
    }
    M[n - 8][8] = 1;
  }
  function penalty(M, n) {
    let p = 0;
    // правило 1: серии одинаковых модулей >=5
    for (let i = 0; i < n; i++) {
      for (const dir of [0, 1]) {
        let run = 1, prev = -1;
        for (let j = 0; j < n; j++) {
          const v = dir ? M[j][i] : M[i][j];
          if (v === prev) run++; else { if (run >= 5) p += 3 + (run - 5); run = 1; prev = v; }
        }
        if (run >= 5) p += 3 + (run - 5);
      }
    }
    // правило 2: блоки 2x2
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
      const v = M[r][c];
      if (v === M[r][c + 1] && v === M[r + 1][c] && v === M[r + 1][c + 1]) p += 3;
    }
    // правило 3: шаблон 1:1:3:1:1 + 4 светлых
    const pat1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    const match = (get, at) => {
      let a = true, b = true;
      for (let k = 0; k < 11; k++) { const v = get(at + k); if (v !== pat1[k]) a = false; if (v !== pat2[k]) b = false; }
      return a || b;
    };
    for (let i = 0; i < n; i++) for (let j = 0; j <= n - 11; j++) {
      if (match(k => M[i][k], j)) p += 40;
      if (match(k => M[k][i], j)) p += 40;
    }
    // правило 4: доля тёмных
    let dark = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) dark += M[r][c];
    const pct = dark * 100 / (n * n);
    p += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return p;
  }

  function matrix(text) {
    const bytes = utf8(text);
    let v = 1;
    while (v <= 40 && capacity(v) < bytes.length + (v < 10 ? 2 : 3)) v++;
    if (v > 40) throw new Error('QR: слишком много данных');
    const cw = encodeData(bytes, v);
    const m0 = build(v, cw);
    let best = null, bestP = Infinity, bestMask = 0;
    for (let mask = 0; mask < 8; mask++) {
      const M = applyMask(m0, mask);
      putFormat(M, m0.n, mask);
      const p = penalty(M, m0.n);
      if (p < bestP) { bestP = p; best = M; bestMask = mask; }
    }
    return { M: best, n: m0.n, v };
  }

  function svg(text, opts = {}) {
    const { M, n } = matrix(text);
    const quiet = opts.quiet ?? 3, dark = opts.dark || '#111', light = opts.light || '#fff';
    // рисуем сплошными горизонтальными полосами (компактный path)
    let d = '';
    for (let r = 0; r < n; r++) {
      let c = 0;
      while (c < n) {
        if (!M[r][c]) { c++; continue; }
        let e = c;
        while (e < n && M[r][e]) e++;
        d += `M${c + quiet} ${r + quiet}h${e - c}v1h-${e - c}z`;
        c = e;
      }
    }
    const size = n + quiet * 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR-код"><rect width="${size}" height="${size}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
  }

  return { matrix, svg, capacity };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = QR;
