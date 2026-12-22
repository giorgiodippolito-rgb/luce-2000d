{
  const $ = i => document.getElementById(i), X = Motore, D = Disegni, CHIAVE = 'luce2000d';
  const LUOGHI = [['Taranto', 40.47, 17.23], ['Bari', 41.12, 16.87], ['Matera', 40.67, 16.6], ['Gravina in Puglia', 40.82, 16.42], ['Polignano a Mare', 41, 17.22], ['Ostuni', 40.73, 17.58], ['Alberobello', 40.78, 17.24], ['Martina Franca', 40.7, 17.34], ['Lecce', 40.35, 18.17], ['Otranto', 40.15, 18.49], ['Santa Maria di Leuca', 39.8, 18.36], ['Gallipoli', 40.06, 17.99], ['Vieste', 41.88, 16.18], ['Napoli', 40.85, 14.27], ['Roma', 41.9, 12.5], ['Firenze', 43.77, 11.26], ['Milano', 45.46, 9.19]];
  const SCENE = [['panorama', 'Panorama'], ['sole', 'Sole nella foto'], ['acqua', 'Acqua setosa'], ['citta', 'Città di sera'], ['stelle', 'Stelle']];
  const NUBI = [['auto', 'Dal meteo'], ['0', 'Sereno'], ['0.55', 'Velato'], ['0.85', 'Coperto'], ['1.1', 'Molto scuro']];
  const OPZ = [['cav', 'Treppiede'], ['raw', 'Scatto in RAW'], ['vicino', 'Primo piano vicino'], ['is18', '18-55 con sigla IS'], ['is75', '75-300 con sigla IS']];

  let st = { nome: 'Taranto', lat: 40.47, lon: 17.23, lente: 'a', f: { a: 10, b: 18, c: 100 }, scena: 'panorama', scopo: 'tutto', nubi: 'auto', cav: false, raw: true, vicino: false, is18: false, is75: false, meteo: null };
  try { st = { ...st, ...JSON.parse(localStorage.getItem(CHIAVE) || '{}') }; } catch (e) {}
  const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(st)); } catch (e) {} };

  let scelto = null, passo = 0, vista = 'scatta', PASSI = [], ultimo = '', corr = 0, foto = null, msgMeteo = '';   // scelto = null: segue l'orologio
  const istante = () => scelto ?? Date.now();
  const hm = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const mezzanotte = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const n1 = x => (x < 10 ? x.toFixed(1) : String(Math.round(x))).replace('.', ',').replace(',0', '');
  const VENTI = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
  const verso = a => VENTI[Math.round(((a % 360) + 360) % 360 / 45) % 8];

  // Previsione per l'ora scelta, solo se riguarda questo luogo ed è vicina nel tempo.
  function previsione(t) {
    const m = st.meteo;
    if (!m || Math.abs(m.lat - st.lat) + Math.abs(m.lon - st.lon) > .2) return null;
    let k = -1, d = 3600001;
    m.time.forEach((s, i) => { const x = Math.abs(s * 1000 - t); if (x < d) { d = x; k = i; } });
    if (k < 0 || m.basse[k] == null) return null;
    return { nubi: Math.max(m.basse[k], .85 * m.medie[k], .35 * m.alte[k]) / 100, tot: m.tot[k], vis: m.vis[k], raffica: m.raffica[k], pioggia: m.pioggia[k], presa: m.presa };
  }

  function bottoni(id, voci, attivo, su) {
    const b = $(id);
    if (b.children.length !== voci.length) b.replaceChildren(...voci.map(([k]) => { const x = document.createElement('button'); x.dataset.k = k; return x; }));
    voci.forEach(([k, n, ic], i) => { const x = b.children[i]; if (x.dataset.n !== n) { x.dataset.n = n; x.textContent = n; if (ic) x.insertAdjacentHTML('afterbegin', D.icona(ic)); } x.setAttribute('aria-pressed', attivo(k)); x.onclick = () => su(k); });
  }
  const para = (box, testi, cls) => box.replaceChildren(...testi.map(t => { const p = document.createElement('p'); p.textContent = t; if (cls) p.className = cls; return p; }));

  const larghezza = () => { const r = $('eroe').getBoundingClientRect(); return [Math.round(r.width) || innerWidth, Math.round(r.height) || 700]; };
  let percorso = [], chiaveP = '';
  function cielo(t, S, nub) {
    if (vista !== 'scatta') return;
    const [W, H] = larghezza(), k = mezzanotte(t) + '|' + st.lat + '|' + st.lon, svg = $('cielo');
    if (k !== chiaveP) { chiaveP = k; percorso = Array.from({ length: 97 }, (_, i) => X.sole(mezzanotte(t) + i * 900000, st.lat, st.lon)).sort((a, b) => a.ora - b.ora); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = D.paesaggio({ W, H, id: 'e', sole: S, luna: X.luna(t, st.lat, st.lon), nubi: nub, percorso, orizzonte: .54, costa: .665 });
  }
  function nomeFase(S, mattina) {
    const a = S.alt;
    return a > 25 ? 'Luce alta e dura' : a > 6 ? 'Luce di giorno' : a > -.8 ? 'Luce dorata' : a > -4 ? (mattina ? 'Sta per sorgere il sole' : 'Appena dopo il tramonto') : a > -6.5 ? 'Ora blu' : a > -12 ? 'Crepuscolo' : a > -18 ? 'Quasi notte' : 'Notte piena';
  }

  function disegna() {
    const t = istante(), S = X.sole(t, st.lat, st.lon), m0 = mezzanotte(t), p = previsione(t), L = X.LENTI[st.lente], f = st.f[st.lente];
    document.documentElement.classList.toggle('notte', S.alt < -4);
    $('luogo').textContent = st.nome;
    $('orologio').textContent = hm(t);
    $('fase').textContent = nomeFase(S, S.ora < 0) + (m0 === mezzanotte(Date.now()) ? '' : ', ' + new Date(t).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }));
    const dt = new Date(t);
    $('minuti').value = dt.getHours() * 60 + dt.getMinutes();
    $('minuti').setAttribute('aria-valuetext', hm(t));
    $('giorno').value = [dt.getFullYear(), String(dt.getMonth() + 1).padStart(2, '0'), String(dt.getDate()).padStart(2, '0')].join('-');

    // Fasi della luce
    const q = a => X.passaggi(m0, st.lat, st.lon, a), alba = q(-.83), oro = q(6), blu1 = q(-4), blu2 = q(-6), notte = q(-18);
    const fasi = [['Ora blu', blu2.sale, blu1.sale], ['Alba', alba.sale], ['Luce dorata', alba.sale, oro.sale], ['Luce dorata', oro.scende, alba.scende], ['Tramonto', alba.scende], ['Ora blu', blu1.scende, blu2.scende]].filter(x => x[1] && (x.length < 3 || x[2]));
    bottoni('fasi', [['ora', 'Adesso'], ...fasi.map((x, i) => [String(i), x[0] + ' ' + hm(x[1]) + (x[2] ? '-' + hm(x[2]) : '')])], k => k === 'ora' && scelto === null, k => {
      if (k === 'ora') vai(null); else { const x = fasi[+k]; vai(x[2] ? (x[1] + x[2]) / 2 : x[1]); }
    });

    // Luce disponibile
    const nub = st.nubi === 'auto' ? (p ? p.nubi : 0) : +st.nubi;
    cielo(t, S, nub);
    const usaFoto = foto && Math.abs(t - foto.quando) < 20 * 60000;
    const ev = (usaFoto ? foto.ev : X.evCielo(S.alt, nub)) + corr / 3;
    const is = st.lente === 'a' || (st.lente === 'b' ? st.is18 : st.is75);
    const haIS = is;
    const E = X.esponi({ ev, lente: st.lente, f, scena: st.scena, cav: st.cav, is, vicino: st.vicino });
    $('vN').textContent = 'f/' + String(E.N).replace('.', ',');
    $('vT').textContent = X.scrivi(E.t);
    $('vI').textContent = E.iso;
    $('fonte').textContent = (st.scena === 'stelle' ? 'Valori fissi per il cielo stellato, da rifinire con uno scatto di prova.'
      : usaFoto ? 'Misurati con la foto delle ' + hm(foto.quando) + '.'
      : 'Stima da posizione del sole' + (st.nubi !== 'auto' ? ' e cielo scelto da te' : p ? ' e meteo' : ', cielo considerato sereno (meteo non disponibile)') + '. Può sbagliare di circa uno stop: fai uno scatto di prova.')
      + (corr && st.scena !== 'stelle' ? ' Correzione tua: ' + (corr > 0 ? 'più scura' : 'più chiara') + ' di ' + Math.abs(corr) + '/3 di stop.' : '');

    // Avvisi
    const av = []; let consiglio = '';
    if (st.scena === 'sole' && S.alt > -1) av.push('Non guardare il sole nel mirino: rischi danni agli occhi. Inquadra con lo schermo (Live View) e solo per pochi secondi' + (st.lente === 'c' ? '. Con il 75-300 evita del tutto il sole se non è già basso e velato: può danneggiare anche il sensore.' : '.'));
    if (st.scena === 'sole' && S.alt <= -1) av.push('A quest\'ora il sole è sotto l\'orizzonte: per questo cielo usa "Panorama".');
    if (E.nd) av.push('C\'è troppa luce per avere l\'acqua setosa: a f/16 il tempo più lungo è ' + X.scrivi(E.t) + '. Ti serve un filtro ND da almeno ' + E.nd + ' stop (ND' + 2 ** E.nd + ') e un tempo di circa 1 secondo, oppure torna dopo il tramonto.');
    if (E.mosso) av.push(st.scena === 'stelle' || st.scena === 'acqua' ? 'Per questa foto serve un treppiede o un appoggio stabile.' : 'A mano libera verrebbe mossa: usa un treppiede, o appoggia la macchina e scatta con l\'autoscatto.');
    if (E.buio) av.push('È troppo buio anche per 30 secondi: la foto verrà scura. Prova "Stelle".');
    if (st.scena === 'stelle' && S.alt > -15) av.push('Il cielo non è ancora abbastanza buio per le stelle' + (notte.scende ? ': aspetta dopo le ' + hm(notte.scende) + '.' : '.'));
    if (st.scena === 'stelle' && st.lente === 'c') av.push('Per le stelle monta il 10-18 o il 18-55: con il 75-300 diventano strisce in pochi istanti.');
    const Lu = X.luna(t, st.lat, st.lon);
    if (st.scena === 'stelle' && Lu.alt > 0 && Lu.luce > .4) av.push('La luna è illuminata al ' + Math.round(Lu.luce * 100) + '% e schiarisce il cielo: si vedranno meno stelle. Prova a darle le spalle.');
    if (st.scena === 'panorama' && S.alt > 0 && S.alt < 25) consiglio = 'Per avere rilievo e colori pieni, dai un fianco al sole: è a ' + verso(S.az) + ', quindi guarda verso ' + verso(S.az + 90) + ' o ' + verso(S.az - 90) + '.';
    if (p && p.pioggia >= 50) av.push('Pioggia probabile al ' + p.pioggia + '%: la 2000D non è protetta dall\'acqua.');
    if (p && p.raffica >= 35 && (st.cav || st.lente === 'c')) av.push('Raffiche fino a ' + Math.round(p.raffica) + ' km/h: tieni basso il treppiede e controlla che le foto non siano mosse.');
    if (p && p.vis != null && p.vis < 8000) av.push('Visibilità di circa ' + n1(p.vis / 1000) + ' km: gli sfondi lontani saranno sbiaditi.');
    para($('avvisi'), av, 'avviso');
    if (consiglio) { const p = document.createElement('p'); p.className = 'nota'; p.textContent = consiglio; $('avvisi').append(p); }

    // Scelte
    const scegli = (k, v) => { st[k] = v; salva(); disegna(); };
    bottoni('scene', SCENE.map(([k, n]) => [k, n, k]), k => k === st.scena, k => scegli('scena', k));
    bottoni('lenti', Object.entries(X.LENTI).map(([k, l]) => [k, l.nome + ' mm']), k => k === st.lente, k => scegli('lente', k));
    bottoni('opzioni', OPZ, k => !!st[k], k => scegli(k, !st[k]));
    bottoni('nubi', NUBI, k => k === st.nubi, k => scegli('nubi', k));
    const F = $('focale'); F.min = L.min; F.max = L.max; F.value = f; $('vF').textContent = f + ' mm';

    // Perché questi valori
    const Z = X.fuoco(f, E.N), fermo = st.cav || E.t >= .5, stelle = st.scena === 'stelle', lim = X.scrivi(X.vicino(E.limite));
    const perche = [
      ['f/' + String(E.N).replace('.', ','), stelle ? 'Il foro più grande che questo obiettivo permette, per raccogliere tutta la luce delle stelle.' : E.nd || E.N >= 16 ? 'Un foro molto piccolo, per far durare di più lo scatto e ammorbidire l\'acqua.' : E.N >= 11 ? (st.scena === 'sole' ? 'Un foro piccolo: il sole diventa una stella a raggi e il paesaggio resta nitido.' : 'Un foro piccolo, per avere nitido anche ciò che hai vicino.') : E.N >= 8 ? 'Un foro medio-piccolo: rende nitido il panorama ed è dove questi obiettivi lavorano bene.' : 'Più aperto del solito, perché la luce è poca.'],
      [X.scrivi(E.t), stelle ? 'Il massimo prima che le stelle diventino strisce, dato che la Terra gira.' : fermo ? 'La macchina è ferma, quindi il tempo può essere lungo quanto serve.' : 'È il tempo che fa entrare la luce giusta. A mano, a ' + f + ' mm, ti serve almeno ' + lim + ' per non avere la foto mossa.'],
      ['ISO ' + E.iso, E.iso === 100 ? 'Il valore più pulito, senza grana.' : E.iso <= 400 ? 'Un piccolo aiuto alla luce, con grana quasi invisibile.' : 'La luce è poca e serve amplificarla. Vedrai un po\' di grana, meglio di una foto mossa.']];
    $('perche').innerHTML = perche.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');

    // Guida (la 2000D non permette di scegliere i Kelvin, solo le preimpostazioni)
    const wb = stelle ? ['Fluorescente', 'Toglie il giallo delle luci lontane e lascia il cielo blu scuro. In RAW lo rifinisci dopo.'] : st.scena === 'citta' && S.alt < -4 ? ['Auto', 'Di sera ci sono lampioni di colori diversi: lascia fare alla macchina.'] : S.alt < -1 ? ['Luce diurna', 'Lascia al cielo il suo blu. In automatico la macchina proverebbe a toglierlo.'] : S.alt < 6 ? ['Nuvoloso', 'Scalda i toni e fa risaltare l\'oro della luce bassa. In automatico si spegnerebbe.'] : nub > .7 ? ['Nuvoloso', 'Con il cielo coperto la luce è fredda: questa impostazione la riscalda un po\'.'] : ['Luce diurna', 'È fatto per il sole pieno e dà gli stessi colori in tutti gli scatti.'];
    const cons = Guida.consiglia({ scena: st.scena, scopo: st.scopo, alt: S.alt, vis: p ? p.vis : null, cav: st.cav, vicino: st.vicino });
    obiettivo(cons, S, nub, scegli); $('conlente').textContent = 'Con il ' + L.nome + ' a ' + f + ' mm' + (cons.l === st.lente ? '' : '. Ti consiglio il ' + cons.nome);
    PASSI = Guida.passi({ E, cons, f, lente: st.lente, haIS, scena: st.scena, raw: st.raw, alt: S.alt, Z, wb, n1, fermo, stile: st.raw || S.alt < -4 ? 'Standard' : 'Paesaggio', aeb: st.scena === 'sole' || (st.scena === 'panorama' && S.alt < 6 && S.alt > -4) });
    guida();

    $('azzera').hidden = !corr;
    $('togli').hidden = !foto;
    if (foto) $('msgfoto').textContent = usaFoto ? 'Foto letta: ' + X.scrivi(X.vicino(foto.t)) + ', f/' + foto.N.toFixed(1).replace('.', ',') + ', ISO ' + foto.iso + '. I valori in alto partono da questa misura per 20 minuti.' : 'La misura delle ' + hm(foto.quando) + ' non vale per l\'ora mostrata: uso la stima. Rifai la foto se serve.';
    $('meteo').textContent = p ? 'Per le ' + hm(t) + ': nuvole ' + p.tot + '%, raffiche ' + Math.round(p.raffica) + ' km/h, pioggia ' + p.pioggia + '%. Scaricato ' + new Date(p.presa).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '.' : msgMeteo || 'Nessuna previsione per questo luogo e quest\'ora. Scegli il cielo qui sopra.';
  }

  // Stesso disegno, tagliato quanto taglia ogni focale.
  let chiaveV = '';
  function obiettivo(c, S, nub, scegli) {
    const V = [['tutto', 'Tutto il panorama', 540], ['soggetto', 'Un soggetto nel paesaggio', 165], ['lontano', 'Un dettaglio lontano', 46]], k = [Math.round(S.alt), Math.round(S.ora / 4), nub.toFixed(1)].join();
    $('domanda').hidden = st.scena === 'stelle';
    if (!$('viste').children.length) $('viste').innerHTML = V.map(([q, n]) => `<button data-k="${q}"><svg aria-hidden="true"></svg><span>${n}</span></button>`).join('');
    if (k !== chiaveV && vista === 'scatta') {
      chiaveV = k;
      V.forEach(([, , w], i) => { const s = $('viste').children[i].firstChild, h = Math.min(w, 400), cx = i ? 381 : 270, cy = i === 2 ? 207 : i ? 215 : 200; s.setAttribute('viewBox', `${cx - h / 2} ${cy - h / 2} ${h} ${h}`); s.innerHTML = D.paesaggio({ W: 540, H: 400, id: 'v' + i, sole: S, nubi: nub, orizzonte: .56, costa: .8 }); });
    }
    [...$('viste').children].forEach(b => { b.setAttribute('aria-pressed', b.dataset.k === st.scopo); b.onclick = () => scegli('scopo', b.dataset.k); });
    const gia = st.lente === c.l && Math.abs(st.f[c.l] - c.f) <= 2;
    $('cons').innerHTML = `<div class="soft">Monta il</div><div class="grande">${c.nome} a ${c.f} mm</div><p>${c.perche}</p><h3>Come comporre</h3><p>${c.trucco}</p><h3>Perché non gli altri</h3>${c.altri.map(([a, b]) => `<p><strong>${a}:</strong> ${b}</p>`).join('')}<button class="${gia ? '' : 'forte'}" ${gia ? 'disabled' : ''}>${gia ? 'I valori sono già per questo' : 'Usa questo e ricalcola'}</button>`;
    $('cons').lastChild.onclick = () => { st.f[c.l] = c.f; scegli('lente', c.l); };
  }

  function guida() {
    passo = Math.min(passo, PASSI.length - 1);
    const p = PASSI[passo];
    $('conta').textContent = 'Passo ' + (passo + 1) + ' di ' + PASSI.length;
    $('barra').innerHTML = PASSI.map((_, i) => `<i class="${i <= passo ? 'ok' : ''}"></i>`).join('');
    const h = `<h2>${p.t}</h2><p class="valore">${p.v}</p><div class="fig">${p.d}</div><ol>${p.a.map(a => `<li><span>${a}</span></li>`).join('')}</ol><div class="nota"><b>${p.n[0]}</b>${p.n[1]}</div>${p.x ? `<div class="avviso" style="margin-bottom:12px">${p.x}</div>` : ''}${passo === 0 ? '<p class="soft">I disegni sono schemi semplificati: sulla macchina cerca il simbolo, la posizione può essere un po\' diversa.</p>' : ''}`;
    if (h !== ultimo) { ultimo = h; $('passo').innerHTML = h; }
    $('ritocco').hidden = !p.fine;
    $('indietro').disabled = !passo; $('indietro').style.opacity = passo ? 1 : .4;
    $('avanti').textContent = p.fine ? 'Finito' : 'Fatto, avanti';
  }
  const gira = n => { passo = n; guida(); scrollTo(0, 0); };
  function mostra(v) {
    vista = v;
    for (const k of ['scatta', 'imposta', 'impara']) $('v-' + k).hidden = k !== v;
    [...$('tab').children].forEach(b => b.dataset.k === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    scrollTo(0, 0); disegna(); if (v === 'impara') palestra();
  }
  $('tab').innerHTML = [['scatta', 'Scatta'], ['imposta', 'Imposta'], ['impara', 'Impara']].map(([k, n]) => `<button data-k="${k}">${D.icona(k)}${n}</button>`).join('');
  [...$('tab').children].forEach(b => b.onclick = () => mostra(b.dataset.k));
  $('via').onclick = () => { passo = 0; mostra('imposta'); };
  $('indietro').onclick = () => { if (passo) gira(passo - 1); };
  $('avanti').onclick = () => { if (passo < PASSI.length - 1) gira(passo + 1); else { passo = 0; mostra('scatta'); } };

  // Palestra: scena all'ora blu, EV 7. La foto è giusta quando lo scarto è zero.
  const FF = [3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22], II = [100, 200, 400, 800, 1600, 3200, 6400], EVS = 7;
  const via0 = () => ({ n: FF.indexOf(8), t: X.TEMPI.findIndex(x => Math.abs(x - 1 / 30) < 1e-9), i: 2 });
  let sim = via0(), fatte = [false, false, false], disegnata = false;
  const PROVE = [['Porta la tacca sullo 0, come preferisci', () => true], ['Acqua setosa: almeno 1 secondo, con la tacca sullo 0', t => t >= 1], ['A mano libera: 1/60 o più veloce, con la tacca sullo 0', t => t <= 1 / 59]];
  function palestra() {
    const N = FF[sim.n], t = X.TEMPI[sim.t], iso = II[sim.i], d = Math.log2(t / X.tempo(EVS, N, iso)), ok = Math.abs(d) < .4;
    if (!disegnata) { $('scenasim').setAttribute('viewBox', '0 0 540 360'); $('scenasim').innerHTML = `<filter id="sf" x="-10%" width="120%"><feGaussianBlur stdDeviation="0 0"/></filter><g id="tutto">${D.paesaggio({ W: 540, H: 360, id: 's', sole: { alt: -3, ora: 62 }, nubi: .3, orizzonte: .6, costa: .8 })}</g>`; disegnata = true; }
    $('scenasim').style.filter = `brightness(${Math.min(6, 2 ** (d * .62)).toFixed(3)})`;
    const onde = $('scenasim').querySelector('.onde'); onde.style.filter = t >= .3 ? `blur(${Math.min(9, 2 + t * 2)}px)` : 'none';
    $('scenasim').querySelector('feGaussianBlur').setAttribute('stdDeviation', t > 1 / 50 && t < .3 ? '3 1' : t >= .3 ? '0 0' : '0 0');
    $('tutto').setAttribute('filter', t > 1 / 50 && t < .3 ? 'url(#sf)' : '');
    $('grana').style.opacity = [0, .04, .12, .25, .42, .62, .85][sim.i];
    $('tacca').innerHTML = D.mirino(X.canon(t), X.canonF(N), iso, d, 'd');
    const m = t <= 1 / 50 ? 'Il tempo è abbastanza veloce per la mano.' : t < .3 ? 'A mano verrebbe mossa.' : 'L\'acqua si ammorbidisce, ma serve il treppiede.';
    $('esito').textContent = (ok ? 'Luce giusta. ' : d < 0 ? 'Troppo scura' + (d < -2 ? ', la tacca è uscita a sinistra. ' : '. ') : 'Troppo chiara' + (d > 2 ? ', la tacca è uscita a destra. ' : '. ')) + m + (iso >= 1600 ? ' Con questi ISO si vede la grana.' : '');
    if (ok) PROVE.forEach((p, i) => { if (p[1](t)) fatte[i] = true; });
    $('missioni').innerHTML = PROVE.map((p, i) => `<li class="${fatte[i] ? 'ok' : ''}">${p[0]}${fatte[i] ? '<strong>. Fatta</strong>' : ''}</li>`).join('');
    const righe = [['n', 'Diaframma', 'f/' + String(N).replace('.', ','), 'foro più grande', 'foro più piccolo', FF.length], ['t', 'Tempo', X.scrivi(t), 'più lungo', 'più veloce', X.TEMPI.length], ['i', 'ISO', iso, 'meno', 'più', II.length]];
    if (!$('manopole').children.length) { $('manopole').innerHTML = righe.map(([k, n, , a, b]) => `<div><button data-k="${k}" data-d="-1" aria-label="${n}, ${a}">−</button><span><b></b><span class="soft">${n}</span></span><button data-k="${k}" data-d="1" aria-label="${n}, ${b}">+</button></div>`).join(''); $('manopole').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, L = { n: FF, t: X.TEMPI, i: II }[k].length; sim[k] = Math.max(0, Math.min(L - 1, sim[k] + +b.dataset.d)); palestra(); }; }
    righe.forEach((r, i) => { $('manopole').children[i].querySelector('b').textContent = r[2]; });
  }
  $('ricomincia').onclick = () => { sim = via0(); fatte = [false, false, false]; palestra(); };
  $('d1').innerHTML = D.iride(8);
  $('d2').innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="var(--corpo)"/><path d="M50 50V8A42 42 0 0 1 90 63Z" fill="var(--sole)"/><path d="M50 50V14M50 50L78 58" stroke="#10202e" stroke-width="5" stroke-linecap="round"/></svg>';
  $('d3').innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="var(--corpo)"/>' + [16, 26, 38, 52].map((h, i) => `<rect x="${22 + i * 15}" y="${76 - h}" width="11" height="${h}" rx="3" fill="var(--sole)" opacity="${.45 + i * .18}"/>`).join('') + '</svg>';
  const nastro = (t, v, a, b, inv) => `<h3 style="font-size:16px;margin-top:14px">${t}</h3><div class="nastro">${v.map((x, i) => { const k = i / (v.length - 1), q = inv ? 1 - k : k; return `<span style="background:color-mix(in srgb,#ffd24a ${Math.round(q * 100)}%,#17405c);color:${q > .45 ? '#10202e' : '#fff'}">${x}</span>`; }).join('')}</div><div class="estremi"><span>${a}</span><span>${b}</span></div>`;
  $('nastri').innerHTML = nastro('Diaframma', ['f/16', 'f/11', 'f/8', 'f/5,6', 'f/4'], 'meno luce, più nitido', 'più luce') + nastro('Tempo', ['1/500', '1/250', '1/125', '1/60', '1/30'], 'meno luce, blocca', 'più luce, rischio mosso') + nastro('ISO', ['100', '200', '400', '800', '1600'], 'più scura, pulita', 'più chiara, con grana');

  const vai = t => { scelto = t; corr = 0; disegna(); };

  async function meteo() {
    const { lat, lon } = st;
    if (st.meteo && Math.abs(st.meteo.lat - lat) + Math.abs(st.meteo.lon - lon) > .2) st.meteo = null;
    msgMeteo = 'Scarico il meteo…'; disegna();
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,wind_gusts_10m,precipitation_probability&timeformat=unixtime&timezone=GMT&forecast_days=7`);
      if (!r.ok) throw 0;
      const h = (await r.json()).hourly;
      if (lat !== st.lat || lon !== st.lon) return;
      st.meteo = { lat, lon, presa: Date.now(), time: h.time, tot: h.cloud_cover, basse: h.cloud_cover_low, medie: h.cloud_cover_mid, alte: h.cloud_cover_high, vis: h.visibility, raffica: h.wind_gusts_10m, pioggia: h.precipitation_probability };
      msgMeteo = ''; salva();
    } catch (e) { msgMeteo = 'Meteo non raggiungibile. Scegli il cielo qui sopra guardando in alto.'; }
    disegna();
  }
  const luogo = (nome, lat, lon) => { Object.assign(st, { nome, lat, lon }); foto = null; corr = 0; $('msgfoto').textContent = ''; salva(); meteo(); };

  function gps(silenzioso) {
    if (!navigator.geolocation) { if (!silenzioso) $('msgluogo').textContent = 'Posizione non disponibile: cerca il posto qui sotto.'; return; }
    $('msgluogo').textContent = 'Cerco la posizione…';
    navigator.geolocation.getCurrentPosition(p => { $('msgluogo').textContent = 'Posizione trovata.'; st.gps = true; luogo('La mia posizione', +p.coords.latitude.toFixed(3), +p.coords.longitude.toFixed(3)); },
      () => { $('msgluogo').textContent = 'Non riesco a leggere la posizione. Controlla il permesso in Impostazioni, oppure cerca il posto qui sotto.'; }, { timeout: 12000, maximumAge: 300000 });
  }

  let attesa, giro = 0;
  $('cerca').oninput = () => {
    const s = $('cerca').value.trim(), mio = ++giro; clearTimeout(attesa);
    const mostra = v => { $('trovati').replaceChildren(...v.slice(0, 6).map(([n, a, o, d]) => { const b = document.createElement('button'); b.textContent = n + (d ? ', ' + d : ''); b.onclick = () => { st.gps = false; luogo(n, a, o); $('trovati').replaceChildren(); $('cerca').value = ''; $('msgluogo').textContent = 'Luogo impostato: ' + n + '.'; }; return b; })); };
    if (!s) return mostra([]);
    const c = /^(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)$/.exec(s);
    if (c && Math.abs(c[1]) <= 90 && Math.abs(c[2]) <= 180) return mostra([[c[1] + ', ' + c[2], +c[1], +c[2]]]);
    const qui = LUOGHI.filter(l => l[0].toLowerCase().includes(s.toLowerCase())); mostra(qui);
    if (s.length > 2) attesa = setTimeout(async () => {
      try {
        const j = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=it&name=' + encodeURIComponent(s))).json();
        if (mio === giro && j.results) mostra(j.results.map(r => [r.name, r.latitude, r.longitude, r.admin1 || r.country || '']));
      } catch (e) { if (mio === giro && !qui.length) $('msgluogo').textContent = 'Ricerca non disponibile senza rete: scrivi le coordinate.'; }
    }, 400);
  };
  $('cambia').onclick = () => { const p = $('pannello'); p.hidden = !p.hidden; $('cambia').setAttribute('aria-expanded', !p.hidden); $('cambia').textContent = p.hidden ? 'Luogo e cielo' : 'Chiudi'; if (!p.hidden) p.scrollIntoView({ block: 'start' }); };
  $('gps').onclick = () => gps(false);
  $('adesso').onclick = () => vai(null);
  $('minuti').oninput = e => { const d = new Date(istante()); d.setHours(0, +e.target.value, 0, 0); vai(d.getTime()); };
  $('giorno').onchange = e => { const [a, m, g] = e.target.value.split('-').map(Number); if (!g) return; const d = new Date(istante()); d.setFullYear(a, m - 1, g); vai(d.getTime()); };
  $('focale').oninput = e => { st.f[st.lente] = +e.target.value; salva(); disegna(); };
  $('scura').onclick = () => { corr = Math.max(-9, corr - 1); disegna(); };
  $('chiara').onclick = () => { corr = Math.min(9, corr + 1); disegna(); };
  $('azzera').onclick = () => { corr = 0; disegna(); };
  $('aggiorna').onclick = meteo;
  $('togli').onclick = () => { foto = null; $('msgfoto').textContent = ''; disegna(); };
  // Su iPhone l'evento può mancare al ritorno dalla fotocamera: si ricontrolla anche quando la pagina torna visibile.
  let leggo = false, aperta = false;
  const dopo = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('tempo scaduto')), ms))]);
  async function leggiFoto() {
    const inp = $('foto'), file = inp.files[0];
    if (!file || leggo) return;
    leggo = true; aperta = false; foto = null;
    $('msgfoto').textContent = 'Leggo la foto…';
    let msg = '', x = null;
    try {
      const buf = await dopo(new Promise((si, no) => { const r = new FileReader(); r.onload = () => si(r.result); r.onerror = () => no(r.error || new Error('lettura fallita')); r.readAsArrayBuffer(file); }), 20000);
      x = X.exif(buf);
      if (!x) msg = 'Foto ricevuta (' + (file.type || 'tipo ignoto') + ', ' + Math.round(file.size / 1024) + ' KB), ma senza i dati di scatto. Scattala con l\'app Fotocamera, poi sceglila dalla libreria.';
      else if (!x.quando) x.quando = Date.now();
      if (x && Date.now() - x.quando > 20 * 60000) msg = 'Questa foto è vecchia (' + new Date(x.quando).toLocaleString('it-IT') + '): la luce sarà cambiata. Scattane una adesso.';
    } catch (e) { msg = 'Foto ricevuta, ma non riesco a leggerla (' + (e && e.message || 'errore') + ').'; }
    inp.value = ''; leggo = false;
    if (!msg) { foto = x; corr = 0; scelto = null; }
    $('msgfoto').textContent = msg; disegna();
  }
  const ritorno = () => setTimeout(() => {
    if ($('foto').files.length) leggiFoto();
    else if (aperta && !leggo && !document.hidden) { aperta = false; $('msgfoto').textContent = 'Non ho ricevuto nessuna foto. Scattala con l\'app Fotocamera, poi sceglila dalla libreria.'; }
  }, 2500);
  $('foto').onclick = () => { aperta = true; $('msgfoto').textContent = 'In attesa della foto…'; };
  $('foto').onchange = $('foto').oninput = leggiFoto;
  $('foto').addEventListener('cancel', ritorno);
  addEventListener('focus', ritorno);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ritorno(); });

  mostra('scatta'); if (st.gps) gps(true); meteo();
  setInterval(() => { if (scelto === null) disegna(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { disegna(); if (!st.meteo || Date.now() - st.meteo.presa > 3600000) meteo(); } });
  const ro = new ResizeObserver(() => { if (vista === 'scatta') disegna(); }); ro.observe($('eroe'));
  if ('serviceWorker' in navigator) try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
