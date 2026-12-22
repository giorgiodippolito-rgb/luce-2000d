// Trasforma i valori calcolati in passaggi concreti sulla EOS 2000D (comandi presi dal manuale Canon).
const Guida = (() => {
  const D = Disegni, X = Motore;
  // c: {E, lente, f, is, scena, cav, raw, alt, Z, wb, stile, aeb, fermo}
  function passi(c) {
    const { E, f } = c, t = X.canon(E.t), N = X.canonF(E.N), T = X.scrivi(E.t), stelle = c.scena === 'stelle', P = [];
    const nome = X.LENTI[c.lente].nome;
    P.push({
      t: 'Prepara l\'obiettivo', v: f + ' mm', d: D.lente({ af: !stelle, is: c.haIS ? !c.fermo : null, acceso: ['zoom', 'af', ...(c.haIS ? ['is'] : [])] }),
      a: [`Monta il ${nome} e togli il tappo.`, `Gira l'anello dello zoom fino a circa ${f}.`, stelle ? 'Sposta la levetta AF/MF su MF: di notte si mette a fuoco a mano.' : 'Sposta la levetta AF/MF su AF.',
        ...(c.haIS ? [c.fermo ? 'Metti lo stabilizzatore su OFF: a macchina ferma non serve e può peggiorare la foto.' : 'Metti lo stabilizzatore su ON.'] : []), ...(c.fermo ? ['Fissa la macchina sul treppiede, o appoggiala su qualcosa di stabile.'] : [])],
      n: ['Se hai già scattato altre volte', 'Fai comunque questo controllo: una levetta spostata nello zaino è l\'errore più comune.']
    });
    P.push({ t: 'Passa in manuale', v: 'M', d: D.macchina(['ghieraM'], ['M']), a: ['Accendi la macchina con la levetta su ON.', 'Gira la ghiera grande in alto finché la M è allineata alla lineetta bianca.'], n: ['Cosa cambia', 'Da ora decidi tu tempo, diaframma e ISO. La macchina non corregge niente da sola: restano come li lasci.'] });
    P.push({ t: 'Imposta gli ISO', v: String(E.iso), d: D.macchina(['su', 'set'], ['ISO ' + E.iso]), a: ['Premi il tasto in alto della croce, con scritto ISO.', `Con i tasti sinistra e destra scegli ${E.iso}.`, 'Premi SET per confermare.'], n: ['Attento', 'Non lasciare AUTO: la macchina cambierebbe la luminosità di nascosto e la tacca non ti aiuterebbe più.'] });
    P.push({
      t: 'Imposta il tempo', v: T, d: D.macchina(['rotella'], [t, 'tempo']) + D.mirino(t, N, E.iso, 0, 't'), a: ['Tocca il pulsante di scatto a metà, così si accendono i numeri.', 'Gira la rotella vicino al pulsante di scatto, da sola, senza premere altro.', `Fermati quando leggi ${t}.`],
      n: ['Come si legge', E.t < .29 ? `Nel mirino la macchina scrive solo ${t}, ma vuol dire ${T} di secondo. Le virgolette invece indicano i secondi: 2" sono due secondi interi.` : `Le virgolette indicano i secondi: ${t} vuol dire ${T}. Senza virgolette sarebbe una frazione: ${Math.round(E.t) || 2} da solo vuol dire 1/${Math.round(E.t) || 2}.`],
      x: E.nd ? 'Con questa luce l\'acqua non diventerà setosa senza un filtro ND. Con il filtro montato, porta il tempo a circa 1".' : ''
    });
    P.push({ t: 'Imposta il diaframma', v: 'f/' + String(E.N).replace('.', ','), d: D.macchina(['av', 'rotella'], ['F' + N, 'diaframma']) + D.mirino(t, N, E.iso, 0, 'f'), a: ['Tieni premuto il tasto Av±, a destra dello schermo, con il pollice.', 'Senza lasciarlo, gira la stessa rotella di prima.', `Fermati quando leggi ${N}, poi lascia il tasto.`], n: ['Se cambia il tempo invece del diaframma', 'Hai lasciato Av± troppo presto. Rimetti il tempo a ' + t + ' e riprova tenendolo ben premuto.'] });
    P.push({ t: 'Scegli il colore della luce', v: c.wb[0], d: D.macchina(['giu', 'set'], [c.wb[0], 'bilanciamento']), a: ['Premi il tasto in basso della croce, con scritto WB.', `Scegli "${c.wb[0]}" con le frecce.`, 'Premi SET.'], n: ['Perché', c.wb[1]] });
    P.push({ t: 'Qualità e stile', v: c.raw ? 'RAW' : 'JPEG', d: D.macchina(['menu', 'set'], [c.raw ? 'RAW' : 'JPEG L', 'stile ' + c.stile]), a: ['Premi MENU e vai alla prima scheda rossa.', c.raw ? 'Apri "Qualità immagine" e scegli RAW, poi SET.' : 'Apri "Qualità immagine" e scegli la L con la curva liscia, poi SET.', `Nella seconda scheda rossa apri "Stile Foto", scegli ${c.stile} e premi SET.`], n: ['Una volta sola', 'La macchina se li ricorda: la prossima volta salta pure questo passo.'] });
    if (c.fermo) P.push({ t: 'Non toccare la macchina', v: '2 secondi', d: D.macchina(['sin', 'set'], ['2 s', 'autoscatto']), a: ['Premi il tasto a sinistra della croce.', 'Scegli l\'orologio con il 2 e premi SET.', 'Quando scatterai, togli subito la mano.'], n: ['Perché', 'Anche solo premere il pulsante fa vibrare la macchina. In due secondi la vibrazione si spegne.'] });
    if (stelle) P.push({
      t: 'Metti a fuoco una stella', v: 'MF', d: D.macchina(['live', 'punto'], ['10x', 'ingrandisci']) + D.lente({ af: false, is: null, acceso: ['ghiera'] }), a: ['Premi il tasto LV: l\'immagine appare sullo schermo.', 'Con la croce sposta il riquadro su una stella luminosa o una luce lontana.', 'Premi due volte il tasto con la lente (+) per arrivare a 10x.', 'Gira piano l\'anello del fuoco finché la stella è un punto minuscolo.', 'Non toccare più l\'anello, nemmeno per lo zoom.'], n: ['Se non vedi stelle', 'Usa un lampione lontano: per l\'obiettivo è alla stessa distanza.']
    });
    else {
      const lontano = c.Z.s > 40, sole = c.scena === 'sole';
      P.push({
        t: 'Metti a fuoco', v: lontano ? 'Lontano' : 'A ' + c.n1(c.Z.s) + (c.n1(c.Z.s) === '1' ? ' metro' : ' metri'), d: D.macchina(['punto', 'set', 'scatto'], ['+', 'punto centrale']) + D.lente({ af: false, is: null, acceso: ['af'] }),
        a: ['Premi il tasto con il + in alto a destra, poi SET, finché si accende solo il punto al centro.', lontano ? 'Metti il punto centrale sul soggetto principale, o su un bordo netto all\'orizzonte.' : `Metti il punto centrale su un sasso o un muretto a circa ${c.n1(c.Z.s)} ${c.n1(c.Z.s) === '1' ? 'metro' : 'metri'} da te.`, 'Premi il pulsante di scatto a metà finché senti il bip.', 'Lascia il pulsante e sposta la levetta dell\'obiettivo su MF: il fuoco resta bloccato lì.', sole ? 'Premi LV e inquadra il panorama solo dallo schermo.' : 'Ora inquadra il panorama come vuoi.'],
        n: ['Perché proprio lì', lontano ? `A ${f} mm il fuoco è delicato: conta solo il soggetto principale.` : `Con questi valori sarà nitido tutto, da ${c.n1(c.Z.vicino)} metri fino all'orizzonte. Se mettessi a fuoco l'orizzonte, perderesti nitidezza davanti.`],
        x: sole ? 'Non guardare mai il sole nel mirino: fallo tenendolo ben fuori dall\'inquadratura.' : c.alt < -4 ? 'Con poca luce può non riuscirci: punta una luce lontana, oppure usa LV, ingrandisci con il tasto + e gira l\'anello del fuoco a mano.' : ''
      });
      P.push({
        t: 'Controlla la tacca', v: 'Verso lo 0', d: D.mirino(t, N, E.iso, 0, 'd'), a: [sole ? 'Con LV acceso, inquadra dallo schermo e premi il pulsante di scatto a metà.' : 'Inquadra la scena e premi il pulsante di scatto a metà.', `Guarda la scala con lo 0 al centro, in basso ${sole ? 'sullo schermo' : 'nel mirino'}, e trova la tacca che si muove.`, 'A sinistra la foto verrà scura, a destra chiara.', 'Gira la rotella del tempo di uno scatto alla volta finché la tacca è vicina allo 0.'],
        n: ['Quanto deve essere precisa', c.scena === 'sole' || (c.alt < 6 && c.alt > -4) ? 'Con questa luce lasciala circa una lineetta grande a sinistra, verso −1: così il cielo non diventa bianco.' : c.scena === 'citta' ? 'Di sera va bene anche tra −1 e 0: il cielo deve restare scuro.' : 'Entro una lineetta piccola dallo 0 va benissimo. Se la scena è quasi tutta cielo, inclina un po\' la macchina verso terra mentre controlli.'],
        x: sole ? 'Tieni il sole inquadrato solo per pochi secondi, poi spegni LV: scalda il sensore.' : c.alt < -9 ? 'Al buio l\'esposimetro non è affidabile: se la tacca non si muove, lascia i valori della guida e giudica dallo scatto di prova.' : c.fermo ? '' : `A mano libera non scendere sotto ${X.scrivi(X.vicino(c.E.limite))}. Se la tacca chiede un tempo più lungo, alza gli ISO.`
      });
    }
    if (c.aeb) P.push({ t: 'Tre scatti di sicurezza', v: '±2', d: D.macchina(['menu', 'rotella', 'set'], ['−2  0  +2', 'AEB']), a: ['Premi MENU e nella seconda scheda rossa apri "Comp.esp./AEB".', 'Gira la rotella finché le tre tacche sono su −2, 0 e +2, poi premi SET.', c.fermo ? 'Scatta: con l\'autoscatto li fa di seguito.' : 'Premi tre volte il pulsante, senza muoverti.', 'Alla fine torna nello stesso menu e rimettile insieme sullo 0.'], n: ['Facoltativo', 'Con il sole basso, cielo e terra hanno luci troppo diverse per una foto sola. Con tre scatti scegli il migliore o li unisci dopo.'] });
    P.push({
      t: 'Scatta e controlla', v: 'Clic', fine: true, d: D.macchina(['scatto', 'play', 'disp'], ['▁▃▆▇▅▂', 'istogramma']), a: ['Trattieni il respiro e premi il pulsante fino in fondo, con dolcezza.', 'Premi il tasto ▶ per rivedere la foto.', 'Premi DISP finché compare il grafico a montagna.', 'Se la montagna è schiacciata a sinistra la foto è scura, se è schiacciata a destra è bruciata.'],
      n: ['Non ti convince?', 'Dimmelo qui sotto: ricalcolo i valori di un terzo di stop, e torni al passo del tempo.']
    });
    return P;
  }
  return { passi };
})();
