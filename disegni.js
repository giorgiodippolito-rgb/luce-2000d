// Tutti i disegni: paesaggio, macchina, obiettivo, mirino, diaframma. Solo testo SVG, nessun accesso alla pagina.
const Disegni = (() => {
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
  // altezza del sole: alto cielo, metà cielo, orizzonte, mare, costa lontana, costa vicina
  const CIELI = [
    [-18, '#040a1f', '#0a1738', '#1b2f5c', '#0a1530', '#081027', '#03060f'],
    [-9, '#0b1a48', '#2c3a7a', '#8a5f93', '#1a2550', '#131b3e', '#070b1c'],
    [-4, '#1b3170', '#74548f', '#f58a72', '#4b3f70', '#2b2650', '#110f26'],
    [1, '#27477f', '#c9706b', '#ffb65c', '#8a5866', '#4c2f4a', '#1e1326'],
    [9, '#1b5790', '#6fa6c4', '#ffe0a3', '#3b7c98', '#2f5a6c', '#12262f'],
    [28, '#0f5596', '#3b9ad6', '#c5ebf7', '#0f86a6', '#1f6277', '#0b2a35']];
  function tinte(alt, nubi = 0) {
    let i = 1; while (i < CIELI.length - 1 && CIELI[i][0] < alt) i++;
    const A = CIELI[i - 1], B = CIELI[i], k = Math.max(0, Math.min(1, (alt - A[0]) / (B[0] - A[0])));
    const c = A.slice(1).map((v, j) => mix(v, B[j + 1], k)), g = mix('#141b2b', '#8796a1', Math.max(0, Math.min(1, (alt + 8) / 16))), n = Math.min(1, nubi) ** 2 * .6;
    return [mix(c[0], mix(g, '#1c2c3c', .5), n), mix(c[1], g, n), mix(c[2], g, n), mix(c[3], g, n * .7), mix(c[4], g, n * .4), c[5]];
  }
  let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  const STELLE = Array.from({ length: 130 }, () => [caso(), caso(), caso()]);
  const NUVOLE = [[.2, .5, 1.1], [.72, .34, 1.4], [.5, .7, .9], [.93, .62, 1], [.05, .27, 1.2], [.4, .22, 1.3]];
  const fermo = (o, c, a = 1) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;

  // o: {W, H, id, sole:{alt,ora}, luna, nubi, orizzonte, percorso}
  function paesaggio(o) {
    const { W, H, id, sole: S } = o, nubi = Math.min(1, o.nubi || 0), hz = H * (o.orizzonte || .58), [c1, c2, c3, mare, lontano, vicino] = tinte(S.alt, nubi);
    const u = Math.min(H / 640, 1.15), x = q => W / 2 + q / 180 * W * .56, y = a => hz - a / 75 * hz * .82;
    const sx = x(S.ora), sy = y(S.alt), caldo = S.alt < 12 ? '#ffb45e' : '#fff2c2', forza = Math.max(0, Math.min(1, (S.alt + 7) / 7)) * (1 - nubi * .7);
    const buio = Math.max(0, Math.min(1, (-S.alt - 5) / 9)) * (1 - nubi);
    let s = `<defs><linearGradient id="${id}c" x2="0" y2="1">${fermo(0, c1)}${fermo(.55, c2)}${fermo(1, c3)}</linearGradient>
      <linearGradient id="${id}m" x2="0" y2="1">${fermo(0, mix(mare, c3, .5))}${fermo(.25, mare)}${fermo(1, mix(mare, vicino, .75))}</linearGradient>
      <radialGradient id="${id}a">${fermo(0, caldo, .95)}${fermo(.25, caldo, .42)}${fermo(1, caldo, 0)}</radialGradient>
      <radialGradient id="${id}n">${fermo(0, mix(c3, '#ffffff', S.alt > 0 ? .55 : .1), .75)}${fermo(1, c3, 0)}</radialGradient>
      <linearGradient id="${id}t" x2="0" y2="1">${fermo(0, mix(vicino, c2, .22))}${fermo(.4, vicino)}</linearGradient>
      <clipPath id="${id}s"><rect width="${W}" height="${hz}"/></clipPath></defs>
      <rect width="${W}" height="${hz + 1}" fill="url(#${id}c)"/>`;
    if (buio > 0) s += `<g fill="#fff" opacity="${buio}">` + STELLE.map(([a, b, r]) => `<circle cx="${(a * W).toFixed(1)}" cy="${(b * hz * .92).toFixed(1)}" r="${(.4 + r * r * 1.3).toFixed(2)}" opacity="${(.35 + r * .65).toFixed(2)}"/>`).join('') + '</g>';
    if (o.percorso) s += `<path d="${o.percorso.map((p, i) => (i ? 'L' : 'M') + x(p.ora).toFixed(1) + ' ' + y(p.alt).toFixed(1)).join('')}" clip-path="url(#${id}s)" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>`;
    const L = o.luna;
    if (L && L.alt > 0 && S.alt < 4) {
      const lx = x(L.ora), ly = Math.max(y(L.alt), H * (o.percorso ? .27 : .1)), r = 15 * u, w = r * Math.abs(1 - 2 * L.luce), piena = L.luce > .5;
      s += `<g transform="translate(${lx} ${ly}) ${L.cresce ? '' : 'scale(-1 1)'}" opacity="${1 - nubi * .7}"><circle r="${r * 3.4}" fill="url(#${id}n)" opacity="${.5 * L.luce}"/><circle r="${r}" fill="#fff" opacity=".12"/><path d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${w} ${r} 0 0 ${piena ? 1 : 0} 0 ${-r}Z" fill="#fdf6e0"/></g>`;
    }
    if (forza > 0) s += `<g clip-path="url(#${id}s)"><circle cx="${sx}" cy="${sy}" r="${210 * u}" fill="url(#${id}a)" opacity="${forza}"/>${S.alt > -1.5 ? `<circle cx="${sx}" cy="${sy}" r="${25 * u}" fill="${S.alt < 8 ? '#fff0c9' : '#fffdf2'}" opacity="${1 - nubi * .6}"/>` : ''}</g>`;
    const quante = Math.round(nubi * NUVOLE.length + (nubi > .05 ? 1 : 0));
    s += NUVOLE.slice(0, quante).map(([a, b, k]) => [[0, 0, 95, 15], [-42, 7, 62, 11], [48, 8, 74, 11], [8, -8, 48, 13]].map(([dx, dy, rx, ry]) => `<ellipse cx="${a * W + dx * k * u}" cy="${b * hz + dy * k * u}" rx="${rx * k * u}" ry="${ry * k * u}" fill="url(#${id}n)"/>`).join('')).join('');
    // costa lontana, mare e riflesso
    s += `<path d="M0 ${hz}V${hz - 34 * u}Q${W * .12} ${hz - 46 * u} ${W * .24} ${hz - 22 * u}T${W * .46} ${hz}Z" fill="${mix(lontano, c3, .45)}"/><path d="M${W} ${hz}V${hz - 20 * u}Q${W * .9} ${hz - 24 * u} ${W * .8} ${hz - 8 * u}T${W * .66} ${hz}Z" fill="${mix(lontano, c3, .6)}"/>
      <rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#${id}m)"/>`;
    const fonte = forza > .05 ? [sx, caldo, forza] : L && L.alt > 0 ? [x(L.ora), '#e8ecff', L.luce * .7 * (1 - nubi)] : null;
    s += '<g class="onde">';
    if (fonte) for (let i = 0; i < 17; i++) { const p = i / 17, w = (14 + p * 62 + STELLE[i][0] * 26) * u; s += `<rect x="${fonte[0] - w / 2 + (STELLE[i][1] - .5) * 26 * p}" y="${hz + 3 + p * p * (H - hz) * .62 + i * 2}" width="${w}" height="${1.4 + p * 2.6}" rx="2" fill="${fonte[1]}" opacity="${(fonte[2] * (.85 - p * .55)).toFixed(2)}"/>`; }
    for (let i = 20; i < 44; i++) { const p = STELLE[i][1]; s += `<rect x="${STELLE[i][0] * W}" y="${hz + 6 + p * (H - hz) * .5}" width="${(12 + p * 46) * u}" height="1.4" rx="1" fill="#fff" opacity="${.05 + .1 * STELLE[i][2]}"/>`; }
    s += '</g>';
    // faraglioni
    const lato = sx > W * .6 ? 1 : -1, fx = W * .7;
    s += `<g transform="translate(${fx} ${hz + 26 * u}) scale(${u})"><path d="M-30 0L-24 -46Q-19 -66 -8 -70Q4 -72 9 -54L17 -30L22 0Z" fill="${lontano}"/><path d="${lato > 0 ? 'M22 0L17 -30L9 -54Q4 -72 -4 -70L2 -40L-2 0Z' : 'M-30 0L-24 -46Q-19 -66 -12 -69L-13 -36L-8 0Z'}" fill="${mix(lontano, c3, .35)}"/><path d="M34 3L38 -22Q44 -36 52 -30L58 -12L62 3Z" fill="${lontano}"/><ellipse cx="6" cy="3" rx="64" ry="3" fill="${mix(mare, '#ffffff', .25)}" opacity=".5"/></g>`;
    // scogliera con torre costiera e pino
    const g = H * (o.costa || .74), T = `url(#${id}t)`;
    s += `<g fill="${mix(vicino, lontano, .35)}" transform="translate(${W * .17} ${g + 2 * u}) scale(${u})"><path d="M-25 8L-19 -58H19L25 8Z"/><path d="M-23 -58V-70H-15V-64H-8V-70H0V-64H7V-70H15V-64H23V-58Z"/><path d="${lato > 0 ? 'M25 8L19 -58H8L10 8Z' : 'M-25 8L-19 -58H-9L-12 8Z'}" fill="${mix(lontano, c3, .3)}"/><rect x="-4" y="-40" width="7" height="12" fill="${vicino}"/></g>
      <path d="M0 ${g}Q${W * .16} ${g - 12 * u} ${W * .3} ${g + 8 * u}T${W * .56} ${g + 44 * u}T${W} ${g + 26 * u}V${H}H0Z" fill="${T}"/>`;
    if (!o.senzaPino) s += `<g transform="translate(${W * .9} ${g + 44 * u}) scale(${u})" fill="${vicino}"><path d="M-5 0Q-1 -54 -16 -100L-9 -104Q-4 -84 2 -76Q6 -92 18 -108L24 -104Q8 -78 7 0Z"/><path d="M-66 -104Q-62 -128 -34 -130Q-22 -150 4 -146Q34 -152 44 -132Q68 -128 72 -106Q40 -96 4 -102Q-34 -94 -66 -104Z"/><path d="M-60 -108Q-54 -124 -32 -127Q-20 -145 4 -142Q30 -147 42 -130Q20 -136 4 -130Q-34 -126 -60 -108Z" fill="${mix(vicino, c2, .3)}"/></g>`;
    return s;
  }

  const SOLE = '#ffd24a';
  // Retro della macchina, schema semplificato. acceso: elenco di comandi da evidenziare; schermo: righe da mostrare.
  function macchina(acceso, schermo = []) {
    const on = k => acceso.includes(k), B = k => on(k) ? SOLE : 'var(--tasto)', T = k => on(k) ? '#10202e' : 'var(--scritta)';
    const anello = (k, x, y, r) => on(k) ? `<circle class="anello" cx="${x}" cy="${y}" r="${r + 5}" fill="none" stroke="${SOLE}" stroke-width="3"/>` : '';
    const tasto = (k, x, y, t, r = 13) => `${anello(k, x, y, r)}<circle cx="${x}" cy="${y}" r="${r}" fill="${B(k)}"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="${t.length > 3 ? 8.5 : 11}" font-weight="700" fill="${T(k)}">${t}</text>`;
    const croce = (k, x, y, t) => `${anello(k, x, y, 14)}<rect x="${x - 15}" y="${y - 12}" width="30" height="24" rx="8" fill="${B(k)}"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${T(k)}">${t}</text>`;
    return `<svg viewBox="0 0 360 262" role="img" aria-label="Schema del retro della macchina con il comando da usare evidenziato">
      <path d="M8 84Q8 62 30 62H92L108 28Q112 20 122 20H168Q178 20 182 28L198 62H330Q352 62 352 84V232Q352 254 330 254H30Q8 254 8 232Z" fill="var(--corpo)"/>
      <rect x="112" y="32" width="66" height="32" rx="7" fill="var(--schermo)"/>
      ${anello('ghieraM', 236, 47, 22)}<rect x="212" y="38" width="48" height="26" rx="5" fill="${B('ghieraM')}"/><text x="236" y="57" text-anchor="middle" font-size="17" font-weight="800" fill="${T('ghieraM')}">M</text>
      ${anello('rotella', 296, 50, 20)}<rect x="274" y="42" width="44" height="22" rx="5" fill="${B('rotella')}"/><path d="M281 44V62M288 44V62M296 44V62M304 44V62M311 44V62" stroke="${T('rotella')}" stroke-width="2"/>
      ${anello('scatto', 336, 46, 13)}<rect x="323" y="40" width="26" height="22" rx="9" fill="${B('scatto')}"/>
      <rect x="24" y="84" width="196" height="146" rx="8" fill="var(--schermo)"/>
      ${schermo.map((r, i) => `<text x="122" y="${schermo.length > 1 ? 140 + i * 34 : 168}" text-anchor="middle" font-size="${i ? 15 : r.length > 9 ? 21 : 36}" font-weight="${i ? 500 : 800}" fill="${i ? '#b9c6d4' : '#fff'}">${r}</text>`).join('')}
      ${tasto('live', 240, 88, 'LV', 11)}${tasto('stella', 304, 86, '*', 10)}${tasto('punto', 332, 86, '+', 11)}
      ${tasto('av', 244, 118, 'Av±')}${tasto('q', 288, 114, 'Q', 11)}${tasto('disp', 330, 116, 'DISP')}
      ${croce('su', 288, 148, 'ISO')}${croce('giu', 288, 204, 'WB')}${croce('sin', 255, 176, 'timer'.slice(0, 0) + '◷')}${croce('des', 321, 176, 'AF')}
      ${anello('set', 288, 176, 13)}<circle cx="288" cy="176" r="14" fill="${B('set')}"/><text x="288" y="180" text-anchor="middle" font-size="10" font-weight="800" fill="${T('set')}">SET</text>
      ${tasto('play', 246, 232, '▶', 12)}${tasto('menu', 330, 232, 'MENU')}</svg>`;
  }

  // Obiettivo di lato con le due levette. o: {af:bool, is:null|bool, acceso:[...]}
  function lente(o) {
    const on = k => o.acceso.includes(k), c = k => on(k) ? SOLE : 'var(--tasto)', tc = k => on(k) ? '#10202e' : 'var(--scritta)';
    const leva = (k, y, a, b, prima) => `${on(k) ? `<rect class="anello" x="67" y="${y - 7}" width="106" height="42" rx="12" fill="none" stroke="${SOLE}" stroke-width="3"/>` : ''}<rect x="72" y="${y}" width="96" height="28" rx="8" fill="var(--schermo)"/><rect x="${prima ? 74 : 121}" y="${y + 2}" width="45" height="24" rx="6" fill="${c(k)}"/><text x="96" y="${y + 19}" text-anchor="middle" font-size="13" font-weight="800" fill="${prima ? tc(k) : '#8fa0b2'}">${a}</text><text x="144" y="${y + 19}" text-anchor="middle" font-size="13" font-weight="800" fill="${prima ? '#8fa0b2' : tc(k)}">${b}</text>`;
    const righe = (x, n, k) => Array.from({ length: n }, (_, i) => `<path d="M${x + i * 7} 40V200" stroke="${on(k) ? '#10202e' : 'var(--corpo)'}" stroke-width="2.5"/>`).join('');
    return `<svg viewBox="0 0 360 240" role="img" aria-label="Schema dell'obiettivo visto di lato"><rect x="10" y="66" width="30" height="108" rx="4" fill="#8b97a4"/><path d="M36 44H190V196H36Z" fill="var(--corpo)"/>
      <rect x="190" y="34" width="66" height="172" rx="6" fill="${c('zoom')}"/>${righe(200, 7, 'zoom')}<rect x="256" y="42" width="24" height="156" fill="var(--corpo)"/>
      <rect x="280" y="32" width="44" height="176" rx="6" fill="${c('ghiera')}"/>${righe(288, 5, 'ghiera')}<rect x="324" y="40" width="16" height="160" rx="5" fill="var(--corpo)"/>
      <text x="120" y="66" text-anchor="middle" font-size="12" fill="var(--scritta)">Messa a fuoco</text>${leva('af', 78, 'AF', 'MF', o.af)}
      ${o.is === null ? '' : `<text x="120" y="135" text-anchor="middle" font-size="12" fill="var(--scritta)">Stabilizzatore</text>${leva('is', 148, 'ON', 'OFF', o.is)}`}
      <text x="223" y="226" text-anchor="middle" font-size="13" fill="var(--soft)">zoom</text><text x="302" y="226" text-anchor="middle" font-size="13" fill="var(--soft)">fuoco</text></svg>`;
  }

  // Riga dei dati nel mirino, con la tacca dell'esposizione (d in stop).
  function mirino(t, f, iso, d, acceso = '') {
    const X0 = 178, P = 26, k = Math.max(-2.25, Math.min(2.25, d)), fuori = Math.abs(d) > 2.1, c = a => a === acceso ? SOLE : '#7ff0c0';
    let s = `<svg viewBox="0 0 360 86" role="img" aria-label="Dati nel mirino: tempo ${t.replace('"', ' secondi ')}, diaframma ${f}, ISO ${iso}"><rect width="360" height="86" rx="14" fill="#06100f"/><g font-weight="700" font-size="23" text-anchor="middle"><text x="40" y="50" fill="${c('t')}">${t}</text><text x="93" y="50" fill="${c('f')}">${f}</text><text x="318" y="50" fill="${c('i')}" font-size="20">${iso}</text></g><g font-size="12" fill="#93a8a2" text-anchor="middle"><text x="40" y="72">tempo</text><text x="93" y="72">diafr.</text><text x="318" y="72">ISO</text></g><g fill="#7ff0c0">`;
    for (let i = -6; i <= 6; i++) s += `<rect x="${X0 + 26 + i * P / 3 - 1}" y="${i % 3 ? 34 : 29}" width="2" height="${i % 3 ? 7 : 12}"/>`;
    s += `</g><g font-size="12" font-weight="700" fill="#7ff0c0" text-anchor="middle">${[-2, -1, 0, 1, 2].map(i => `<text x="${X0 + 26 + i * P}" y="24">${i === 0 ? '0' : i > 0 ? '+' + i : '−' + -i}</text>`).join('')}</g>`;
    const xx = X0 + 26 + k * P, col = acceso === 'd' ? SOLE : '#7ff0c0';
    return s + (fuori ? `<path d="${d > 0 ? `M${xx - 2} 45l9 7l-9 7z` : `M${xx + 2} 45l-9 7l9 7z`}" fill="${col}"/>` : `<rect x="${xx - 2.5}" y="45" width="5" height="14" rx="1.5" fill="${col}"/>`) + '</svg>';
  }

  // Lamelle del diaframma: foro proporzionale all'apertura.
  function iride(N) {
    const r = Math.max(5, 44 * 3.5 / N), p = a => [50 + r * Math.cos(a), 50 + r * Math.sin(a)], n = 6;
    const v = Array.from({ length: n }, (_, i) => p(i * Math.PI * 2 / n + .3));
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="var(--corpo)"/>${v.map((a, i) => { const g = i * Math.PI * 2 / n + .3 - 1.05; return `<path d="M${a[0]} ${a[1]}L${50 + 48 * Math.cos(g)} ${50 + 48 * Math.sin(g)}" stroke="var(--scritta)" stroke-opacity=".55" stroke-width="1.5"/>`; }).join('')}<path d="M${v.map(a => a.map(z => z.toFixed(1)).join(' ')).join('L')}Z" fill="${SOLE}"/></svg>`;
  }

  const ICONE = {
    panorama: '<path d="M3 24L12 10l6 9 4-5 7 10z"/><circle cx="24" cy="8" r="3"/>',
    sole: '<circle cx="16" cy="17" r="6"/><path d="M16 3v5M4 17h4M24 17h4M7.500 8.500l3.500 3.500M24.500 8.500L21 12M3 27h26"/>',
    acqua: '<path d="M3 10q4-4 8 0t8 0 8 0M3 17q4-4 8 0t8 0 8 0M3 24q4-4 8 0t8 0 8 0"/>',
    citta: '<path d="M4 27V14h7v13M11 27V6h9v21M20 27V11h8v16M14 11h3M14 16h3M23 16h2"/>',
    stelle: '<path d="M13 4l2.500 6.500L22 13l-6.500 2.500L13 22l-2.500-6.500L4 13l6.500-2.500zM25 18l1.200 3 3 1.200-3 1.200L25 27l-1.200-3.600-3-1.200 3-1.200z"/>',
    scatta: '<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="5"/>', imposta: '<path d="M4 9h12M24 9h4M4 23h4M16 23h12"/><circle cx="20" cy="9" r="4"/><circle cx="12" cy="23" r="4"/>', impara: '<path d="M16 8Q10 4 3 6v19q7-2 13 2 6-4 13-2V6q-7-2-13 2zv19"/>'
  };
  const icona = k => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${ICONE[k]}</svg>`;
  return { tinte, paesaggio, macchina, lente, mirino, iride, icona };
})();
