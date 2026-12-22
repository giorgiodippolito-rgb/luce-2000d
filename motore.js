// Calcoli puri: sole, esposizione, fuoco, lettura EXIF. Nessun accesso alla pagina.
const Motore = (() => {
  const R = Math.PI / 180, GIORNO = 86400000;

  // Posizione del sole (formule astronomiche a bassa precisione, errore di pochi centesimi di grado).
  function sole(ms, lat, lon) {
    const d = ms / GIORNO + 2440587.5 - 2451545;
    const M = R * (357.5291 + 0.98560028 * d);
    const L = M + R * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + R * 102.9372 + Math.PI;
    const e = R * 23.4397;
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
    const H = R * (280.16 + 360.9856235 * d) + R * lon - ra, f = R * lat;
    const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(dec) * Math.cos(f));
    return { alt: alt / R, az: ((az / R + 180) % 360 + 360) % 360, ora: ((H / R + 180) % 360 + 360) % 360 - 180 };
  }

  // Luna: altezza, angolo orario e parte illuminata (formule semplificate, bastano per un disegno e un consiglio).
  function luna(ms, lat, lon) {
    const d = ms / GIORNO + 2440587.5 - 2451545, e = R * 23.4397;
    const L = R * (218.316 + 13.176396 * d), M = R * (134.963 + 13.064993 * d), F = R * (93.272 + 13.22935 * d);
    const l = L + R * 6.289 * Math.sin(M), b = R * 5.128 * Math.sin(F);
    const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
    const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
    const H = R * (280.16 + 360.9856235 * d) + R * lon - ra, f = R * lat;
    const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
    const Ms = R * (357.5291 + 0.98560028 * d), ls = Ms + R * (1.9148 * Math.sin(Ms)) + R * 102.9372 + Math.PI;
    const el = ((l - ls) / R % 360 + 360) % 360;
    return { alt: alt / R, ora: ((H / R + 180) % 360 + 360) % 360 - 180, luce: (1 - Math.cos(el * R)) / 2, cresce: el < 180 };
  }

  // Istanti della giornata in cui il sole attraversa una certa altezza.
  function passaggi(inizio, lat, lon, quota) {
    const r = { sale: null, scende: null }, P = 120000;
    let a = sole(inizio, lat, lon).alt - quota;
    for (let t = inizio + P; t <= inizio + GIORNO; t += P) {
      const b = sole(t, lat, lon).alt - quota;
      if (a < 0 && b >= 0) r.sale = t - P * b / (b - a);
      if (a >= 0 && b < 0) r.scende = t - P * b / (b - a);
      a = b;
    }
    return r;
  }

  // Luce di un paesaggio (EV a ISO 100) con cielo sereno, per altezza del sole.
  const TAB = [[-18, -5], [-15, -3], [-12, -1], [-10, 1], [-8, 3.5], [-6, 6], [-4, 9], [-0.8, 12], [5, 13], [10, 14], [15, 14.5], [30, 15]];
  function evSereno(alt) {
    if (alt <= -18) return -5;
    if (alt >= 30) return 15;
    let i = 1; while (TAB[i][0] < alt) i++;
    const [x0, y0] = TAB[i - 1], [x1, y1] = TAB[i];
    return y0 + (y1 - y0) * (alt - x0) / (x1 - x0);
  }
  const evCielo = (alt, nubi) => evSereno(alt) - 3 * nubi * nubi;

  const LENTI = {
    a: { nome: '10-18', min: 10, max: 18, std: 10, ap: [[10, 4.5], [12, 5], [15, 5.6]] },
    b: { nome: '18-55', min: 18, max: 55, std: 18, ap: [[18, 3.5], [24, 4], [29, 4.5], [39, 5], [47, 5.6]] },
    c: { nome: '75-300', min: 75, max: 300, std: 100, ap: [[75, 4], [90, 4.5], [130, 5], [180, 5.6]] }
  };
  const apertura = (l, f) => LENTI[l].ap.filter(x => x[0] <= f).pop()[1];

  const TEMPI = [30, 25, 20, 15, 13, 10, 8, 6, 5, 4, 3.2, 2.5, 2, 1.6, 1.3, 1, .8, .6, .5, .4, .3]
    .concat([4, 5, 6, 8, 10, 13, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000].map(x => 1 / x));
  const vicino = t => TEMPI.reduce((a, b) => Math.abs(Math.log2(b / t)) < Math.abs(Math.log2(a / t)) ? b : a);
  const scrivi = t => t < .29 ? '1/' + Math.round(1 / t) : String(t).replace('.', ',') + ' s';
  // Come il tempo appare nel mirino della Canon: 250 vuol dire 1/250, 0"5 mezzo secondo, 2" due secondi.
  const canon = t => t < .29 ? String(Math.round(1 / t)) : String(Math.floor(t)) + '"' + (t % 1 ? String(Math.round(t % 1 * 10)) : '');
  const canonF = N => N < 10 ? N.toFixed(1) : String(N);
  // f/8, f/11 e simili sono nomi arrotondati: per i conti serve il valore vero.
  const vero = N => Math.pow(2, Math.round(6 * Math.log2(N)) / 6);
  const tempo = (ev, N, iso) => vero(N) ** 2 / Math.pow(2, ev) * 100 / iso;

  // o: {ev, lente, f, scena, cav, is, vicino}
  function esponi(o) {
    const w = apertura(o.lente, o.f), av = [], N0 = o.vicino ? 11 : 8, W = Math.max(5.6, w);
    let ev = o.ev, prove, limite;
    if (o.scena === 'stelle') {
      const t = vicino(Math.min(20, 300 / (1.6 * o.f)));
      const iso = o.f <= 24 ? 3200 : 6400;
      return { N: w, t, iso, limite: t, av, w, mosso: !o.cav };
    }
    if (o.scena === 'citta') ev = Math.max(ev, 3);
    if (o.scena === 'sole') ev += 1;
    if (o.scena === 'acqua') {
      for (const N of [N0, 11, 16]) {
        const t = tempo(ev, N, 100);
        if (N >= N0 && t >= .8 && t <= 30.5) return { N, t: vicino(t), iso: 100, av, w, limite: 30, mosso: !o.cav };
      }
      if (tempo(ev, 16, 100) < .8) {
        const t = tempo(ev, 16, 100), nd = Math.ceil(Math.log2(1 / t));
        return { N: 16, t: vicino(t), iso: 100, av, w, limite: 30, nd, mosso: !o.cav && t > 1 / (1.6 * o.f) };
      }
    }
    const N1 = o.scena === 'sole' ? 11 : N0;
    if (o.cav || o.scena === 'acqua') {
      limite = 30.5;
      prove = [[N1, 100], [8, 100], [W, 100], [w, 100], [w, 200], [w, 400], [w, 800], [w, 1600], [w, 3200], [w, 6400]];
    } else {
      // Regola del reciproco con crop 1,6; allo stabilizzatore accredito solo 2 stop.
      limite = Math.min(1 / 15, (o.is ? 4 : 1) / (1.6 * o.f));
      prove = [[N1, 100], [N1, 200], [N1, 400], [8, 400], [W, 400], [W, 800], [W, 1600], [W, 3200], [w, 3200], [w, 6400]];
    }
    let s;
    for (const [N, iso] of prove) {
      const t = tempo(ev, N, iso);
      s = { N, iso, t: vicino(Math.min(30, t)), grezzo: t };
      if (t <= limite * 1.1) break;
    }
    return { ...s, av, w, limite, buio: s.grezzo > 33, mosso: !o.cav && s.grezzo > limite * 1.1 };
  }

  // Iperfocale in metri, cerchio di confusione 0,019 mm (APS-C Canon).
  function fuoco(f, N) {
    const H = (f * f / (vero(N) * .019) + f) / 1000, s = H * 1.5;
    return { H, s, vicino: s * (H - f / 1000) / (H + s - 2 * f / 1000) };
  }

  // Cerca il blocco Exif in un JPEG o HEIC e ne ricava la luce della scena.
  function exif(buf) {
    const u = new Uint8Array(buf), v = new DataView(buf);
    for (let i = 0; i + 14 < u.length; i++) {
      if (u[i] !== 69 || u[i + 1] !== 120 || u[i + 2] !== 105 || u[i + 3] !== 102 || u[i + 4] || u[i + 5]) continue;
      try {
        const b = i + 6, le = u[b] === 73;
        if (!(le && u[b + 1] === 73) && !(u[b] === 77 && u[b + 1] === 77)) continue;
        if (v.getUint16(b + 2, le) !== 42) continue;
        const ifd = p => {
          const m = {}, n = v.getUint16(b + p, le);
          for (let k = 0; k < n; k++) {
            const q = b + p + 2 + k * 12, tag = v.getUint16(q, le), tipo = v.getUint16(q + 2, le), num = v.getUint32(q + 4, le);
            if (tipo === 3) m[tag] = v.getUint16(q + 8, le);
            else if (tipo === 4) m[tag] = v.getUint32(q + 8, le);
            else if (tipo === 5 || tipo === 10) {
              const z = b + v.getUint32(q + 8, le), g = tipo === 5 ? 'getUint32' : 'getInt32';
              m[tag] = v[g](z, le) / v[g](z + 4, le);
            } else if (tipo === 2 && num > 4) m[tag] = String.fromCharCode(...u.subarray(b + v.getUint32(q + 8, le), b + v.getUint32(q + 8, le) + num - 1));
          }
          return m;
        };
        const m0 = ifd(v.getUint32(b + 4, le));
        if (!m0[0x8769]) continue;
        const m = ifd(m0[0x8769]), t = m[0x829a], N = m[0x829d], iso = m[0x8827];
        if (!(t > 0 && N > 0 && iso > 0)) continue;
        const d = /^(\d+):(\d+):(\d+) (\d+):(\d+):(\d+)/.exec(m[0x9003] || '');
        return {
          t, N, iso, modello: m0[0x110] || '',
          ev: Math.log2(N * N / t) - Math.log2(iso / 100) + (Number.isFinite(m[0x9204]) ? m[0x9204] : 0),
          quando: d ? new Date(d[1], d[2] - 1, d[3], d[4], d[5], d[6]).getTime() : null
        };
      } catch (e) { /* falso positivo: continua a cercare */ }
    }
    return null;
  }

  return { sole, luna, passaggi, TEMPI, tempo, evSereno, evCielo, LENTI, apertura, esponi, fuoco, exif, scrivi, canon, canonF, vicino };
})();
if (typeof module !== 'undefined') module.exports = Motore;
