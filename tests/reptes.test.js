/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: tests/reptes.test.js
 * ROL: Que cada repte es pot fer, que hi cap, que els nombres són els de les sessions del
 *      curs, i que enxampa les errades de sempre amb el missatge que toca.
 * ÚS: node tests/reptes.test.js
 * ============================================================================
 */
'use strict';
const { suite, ok, eq, finish } = require('./harness');
const Full = require('../js/motor/full.js');
const R = require('../js/motor/reptes.js');
const T = require('../js/ui/textos.js');

suite('Els reptes es poden fer');
R.LLISTA.forEach(r => {
    eq(`${r.id}: la solució val`, JSON.stringify(R.comprova(r, R.solucio(r))), '{"ok":true}');
    ok(`${r.id}: tal com es dona, no`, !R.comprova(r, new Full(r.dades)).ok);
    ok(`${r.id}: té nom, enunciat, pista i final`, ['nom', 'enunciat', 'pista', 'be'].every(k => typeof T.reptes[r.id][k] === 'string'));
    ok(`${r.id}: la pista no diu la fórmula`, !r.objectius.some(o => T.reptes[r.id].pista.includes(o.formula.slice(1))));
    const ample = r.columnes.reduce((a, b) => a + b);
    ok(`${r.id}: hi cap a 360 px`, ample >= 280 && ample <= 292, String(ample));
});
{
    const blocs = [...new Set(R.LLISTA.map(r => r.bloc))];
    eq('els grups de la portada, en el mateix ordre que els reptes', blocs.join(), Object.keys(T.blocs).join());
    ok('els reptes d’un grup van seguits', blocs.join() === R.LLISTA.map(r => r.bloc).filter((b, i, L) => b !== L[i - 1]).join());
    const graf = R.LLISTA.filter(r => r.grafic).every(r => [...(r.grafic.noms || []), ...r.grafic.valors].every(id => R.solucio(r, 1).text(id)) && (!r.grafic.limits || r.grafic.limits.length === r.grafic.valors.length + 1));
    ok('els gràfics agafen cel·les plenes', graf);
    const pregunten = R.LLISTA.filter(r => T.reptes[r.id].pregunta);
    ok('les preguntes tenen una de bona i un missatge per a cada errada', pregunten.every(({ id }) => { const t = T.reptes[id]; return t.opcions.length === t.errors.length && t.errors.every((e, i) => !e === (i === t.bona)) && t.final; }));
}
{
    const dona = (id, cels) => { const f = R.solucio(R.per(id), 1); return cels.map(c => { const x = f.valor(c); return typeof x === 'number' ? +x.toFixed(4) : x; }).join(); };
    eq('1r, unitat 4, sessió 13: 2, 5, 12 i 6 de 25', dona('enquesta', ['D2', 'D3', 'D4', 'D5', 'D6', 'E2', 'E3', 'E4', 'E5']), '2,5,12,6,25,0.08,0.2,0.48,0.24');
    eq('1r, unitat 4, sessió 8: 4, 10, 14, 8 i 4 famílies', dona('histograma', ['E2', 'E3', 'E4', 'E5', 'E6', 'D6']), '4,10,14,8,4,40');
    eq('1r, unitat 5, sessió 13: despeses, ingressos i balanç', dona('pressupost', ['D4', 'D6', 'D10', 'D11']), '423.5,2023.5,2300,276.5');
    eq('2n, unitat 1, sessió 12: 9, 8, 8 i 25 hores', dona('hores', ['G1', 'G2', 'G3', 'G5']), '9,8,8,25');
    eq('2n, unitat 1, sessió 8: (8 46; 6 42)', dona('producte', ['G1', 'H1', 'G2', 'H2']), '8,46,6,42');
    eq('l’ajut: el límit exacte hi entra', dona('ajut', ['C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12']), 'Sí,No,Sí,Sí,No,Sí,No,Sí,5');
    // el pressupost sense la subvenció sencera: 46 € encara no arriba, 47 € sí, i no hi ha cap quota més baixa
    const q = R.per('quadra'), f = new Full(q.dades), quota = v => { f.posa('B9', String(v)); return f.valor('D11'); };
    ok('fes-lo quadrar: el primer enter que serveix', quota(q.busca.bo - 1) < 0 && quota(q.busca.bo) >= 0 && quota(40) < 0);
    eq('i el text diu quant faltava amb un euro menys', T.reptes.quadra.be.includes('3,50'), Math.abs(quota(46) + 3.5) < 1e-9);
}
{
    const v = R.solucio(R.per('edats'));
    eq('les 200 edats donen els nombres de la sessió 7', ['D1', 'D2', 'D3', 'D4'].map(c => v.valor(c).toFixed(1)).join(), '42.3,40.0,38.0,15.8');
    eq('i són 200', v.agafa('D1')[0].cels.length, 200);
}

suite('Errades de sempre');
/** Escriu, copia i mira què diu. canvis: { D2: '=…' } o { 'C4:C9': '=…' } (escrita a la primera i copiada) */
function amb(id, canvis) {
    const r = R.per(id),
        f = new Full(r.dades, 4);
    Object.entries(canvis).forEach(([on, t]) => {
        const [a, b] = on.split(':');
        f.posa(a, t);
        if (!b) return;
        const files = R.files(a[0], Number(a.slice(1)) + 1, Number(b.slice(1)));
        f.copia(a, a[0] === b[0] ? files : R.files(b[0], Number(a.slice(1)), Number(b.slice(1))).concat(files)); // un bloc de dues columnes
    });
    const x = R.comprova(r, f);
    return x.ok ? 'bé' : [x.tipus, x.cel, x.que].filter(y => y !== undefined && y !== null).join(' ');
}
{
    const P = { D1: '=MITJANA(A2:A201)', D2: '=MEDIANA(A2:A201)', D3: '=MODA(A2:A201)', D4: '=DESVEST.P(A2:A201)' };
    const posa = o => Object.assign({}, P, o);
    // Cada repte, ben fet; «posa» hi canvia el que es vol provar
    const base = o => c => {
        const lletra = k => k.split(':')[0];
        return Object.assign(Object.fromEntries(Object.entries(o).filter(([k]) => !Object.keys(c).some(q => lletra(q) === lletra(k)))), c);
    };
    const N = base({ 'D2:D5': '=COMPTA.SI($A$2:$A$26;C2)', 'D6': '=SUMA(D2:D5)', 'E2:E5': '=D2/$D$6' }),
        H = base({ 'D2:D6': '=COMPTA.SI($A$2:$A$41;C2)', 'E3:E6': '=D3-D2' }),
        J = base({ 'C4:C11': '=SI(B4<=$B$1;"Sí";"No")', 'C12': '=COMPTA.SI(C4:C11;"Sí")' }),
        P2 = base({ D4: '=B4*C4*(1+B5)', D6: '=SUMA(D2:D4)', D10: '=SUMA(D8:D9)', D11: '=D10-D6' }),
        M = base({ 'G1:G3': '=A1*$E$1+B1*$E$2+C1*$E$3', 'G5': '=SUMA(G1:G3)' }),
        D = base({ 'B2:B201': '=ALEATORI.ENTRE(1;6)+ALEATORI.ENTRE(1;6)', 'E2:E12': '=COMPTA.SI(B$2:B$201;D2)' });
    const Q = Object.fromEntries(Object.entries(P).map(([k, t]) => [k, t.replace('201', '206')]));
    [
        ['primera', { D2: '6,6' }, 'nombre D2'],
        ['primera', { D2: '=1,1*6' }, 'canvi D2'],
        ['primera', { D2: '=B2+C2' }, 'valor D2'],
        ['primera', { D2: '=B2*C3' }, 'valor D2'],
        ['primera', { D2: '=B1*C2' }, 'agafaText D2 B1'],
        ['primera', { D2: '=PRODUCTE(B2:C2)' }, 'bé'],
        ['primera', { D2: '=C2*B2', B2: '9' }, 'bé'], // ha fet proves amb el preu
        ['avall', { 'D2:D9': '=B2*C2' }, 'buida D10'],
        ['avall', { 'D2:D9': '=B2*C2', 'D10': '=SUMA(D2:D10)' }, 'cicle D10'],
        ['avall', { 'D2:D9': '=B2*C2', 'D10': '=SUMA(D3:D9)' }, 'falten D10 7,8'],
        ['avall', { 'D2:D9': '=B2*C2', 'D10': '=SUMA(C2:C9)' }, 'valor D10'],
        ['avall', { 'D2:D9': '=B2*C2', 'D10': '82,8' }, 'nombre D10'],
        ['avall', { 'D2:D9': '=B2*C2', 'D10': '=D2+D3+D4+D5+D6+D7+D8+D9' }, 'bé'],
        ['dolar', { 'C4:C9': '=B4*B1' }, 'agafaBuida C5 B2'],
        ['dolar', { 'C4:C9': '=B4*0,4' }, 'canvi C4'],
        ['dolar', { 'C4:C9': '=B4*40%' }, 'canvi C4'],
        ['dolar', { 'C4:C9': '=B4*$B$1' }, 'bé'],
        ['dolar', { 'C4:C9': '=$B$1*B4' }, 'bé'],
        ['dolar', { 'C4:C9': '=B4*B$1' }, 'bé'],
        ['dolar', { 'C4:C9': '=$B$4*$B$1' }, 'valor C5'],
        ['edats', posa({ D1: '42,3' }), 'nombre D1'],
        ['edats', posa({ D1: '=MITJANA(A2:A200)' }), 'falten D1 199,200'],
        ['edats', posa({ D2: '=MEDIANA(A3:A201)' }), 'falten D2 199,200'],
        ['edats', posa({ D3: '=MODA(A3:A201)' }), 'falten D3 199,200'],
        ['edats', posa({ D4: '=DESVEST(A2:A201)' }), 'valor D4'],
        ['edats', posa({ D2: '=MITJANA(A2:A201)' }), 'valor D2'],
        ['edats', posa({ D1: '=SUMA(A2:A201)/COMPTA(A2:A201)', D4: '=STDEV.P(A1:A201)' }), 'bé'],
        ['edats', posa({ D1: '=MITJANA(A:A)' }), 'bé'],
        ['edats', { 'D1:D4': '=MITJANA(A2:A201)' }, 'falten D2 199,200'],
        ['errada', {}, 'encara'],
        ['errada', { A137: '42' }, 'bé'],
        ['errada', { A137: '43' }, 'altreValor'],
        ['errada', { A137: '' }, 'altreValor'],
        ['errada', { A137: '42', A50: '10' }, 'altra A50 38'],
        ['nous', {}, 'falten D1 200,205'],
        ['nous', { D1: Q.D1 }, 'falten D2 200,205'],
        ['nous', Q, 'bé'],
        ['nous', Object.assign({}, Q, { D3: '=MODA(A:A)' }), 'bé'],
        ['nous', Object.assign({}, Q, { D3: '=MODA(A3:A206)' }), 'falten D3 204,205'],
        // Què ha dit la classe?
        ['enquesta', N({ 'D2:D5': '=COMPTA.SI(A2:A26;C2)' }), 'falten D3 24,25'],
        ['enquesta', N({ 'D2:D5': '=COMPTA.SI($A$2:$A$25;C2)' }), 'falten D2 24,25'],
        ['enquesta', N({ 'D2:D5': '=COMPTA.SI($A$2:$A$26;$C$2)' }), 'valor D3'],
        ['enquesta', N({ 'D2:D5': '=COMPTA.SI($A$2:$A$26;"Gens")' }), 'valor D3'],
        ['enquesta', N({ D2: '=COMPTA.SI(A2:A26;"Gens")', D3: '=COMPTA.SI(A2:A26;"poc")', D4: '=COUNTIF(A:A;C4)', D5: '=COMPTA.SI(A1:A26;C5)' }), 'bé'],
        ['enquesta', Object.assign(N({}), { D2: '2' }), 'nombre D2'],
        ['enquesta', N({ D6: '=SUMA(D2:D6)' }), 'cicle D6'],
        ['enquesta', N({ D6: '=COMPTA.SI(A2:A26;"<>")' }), 'bé'],
        ['enquesta', N({ 'E2:E5': '=D2/D6' }), 'agafaBuida E3 D7'],
        ['enquesta', N({ 'E2:E5': '=D2/25' }), 'canvi E2'],
        ['enquesta', N({ 'E2:E5': '=D2/$D$6*100' }), 'percent E2'],
        ['enquesta', N({ 'E2:E5': '=D2/SUMA(D$2:D$5)' }), 'bé'],
        // Ingressos per trams
        ['histograma', H({ 'D2:D6': '=COMPTA.SI(A2:A41;C2)' }), 'falten D3 39,40'],
        ['histograma', H({ 'D2:D6': '=COMPTA.SI($A$2:$A$41;"<1000")' }), 'valor D3'],
        ['histograma', H({ 'D2:D6': '=COMPTA.SI($A$2:$A$41;$C$2)' }), 'valor D3'],
        ['histograma', H({ 'D2:D6': '=COMPTA.SI($A$3:$A$41;C2)' }), 'falten D2 39,40'],
        ['histograma', H({ 'E3:E6': '=D2-D3' }), 'valor E3'],
        ['histograma', H({ 'E3:E6': '=D3-$D$2' }), 'valor E4'],
        ['histograma', H({ 'E3:E6': '=D3-SUMA(E$2:E2)' }), 'bé'],
        ['histograma', H({}), 'bé'],
        // A qui li toca l'ajut?
        ['ajut', J({ 'C4:C11': '=SI(B4<$B$1;"Sí";"No")' }), 'valor C6'],
        ['ajut', J({ 'C4:C11': '=SI(B4<=B1;"Sí";"No")' }), 'agafaBuida C5 B2'],
        ['ajut', J({ 'C4:C11': '=SI(B4<=15000;"Sí";"No")' }), 'canvi C4'],
        ['ajut', J({ 'C4:C11': '=SI(B4>$B$1;"No";"Sí")' }), 'bé'],
        ['ajut', J({ 'C4:C11': '=SI(B4<=$B$1;"sí";"NO")' }), 'bé'],
        ['ajut', J({ 'C4:C11': '=SI(B4<=$B$1;"si";"no")' }), 'valor C12'], // «si» i «Sí» són dos textos
        ['ajut', J({ 'C4:C11': '=SI(B4<=$B$1;"si";"no")', 'C12': '=COMPTA.SI(C4:C11;"si")' }), 'bé'],
        ['ajut', J({ 'C4:C11': '=SI(B4>$B$1;"Sí";"No")' }), 'valor C4'],
        ['ajut', Object.assign(J({}), { C4: 'Sí' }), 'escrit C4'],
        ['ajut', J({ C12: '5' }), 'nombre C12'],
        ['ajut', J({ C12: '=COMPTA.SI(B4:B11;"<="&B1)' }), 'bé'],
        ['ajut', J({ C12: '=COMPTA.SI(C4:C11;"No")' }), 'valor C12'],
        // El pressupost
        ['pressupost', P2({ D4: '=B4*C4*B5' }), 'valor D4'],
        ['pressupost', P2({ D4: '=B4*1,21' }), 'canvi D4'],
        ['pressupost', P2({ D4: '=B4*C4+B4*C4*B5' }), 'bé'],
        ['pressupost', P2({ D4: '=B4*(1+B5)' }), 'bé'], // la quantitat és 1: no cal agafar-la
        ['pressupost', P2({ D4: '=B4*C4+B5' }), 'valor D4'],
        ['pressupost', P2({ D6: '=SUMA(D2:D5)' }), 'bé'],
        ['pressupost', P2({ D6: '=SUMA(D2:D6)' }), 'cicle D6'],
        ['pressupost', P2({ D6: '=SUMA(D2:D3)' }), 'falten D6 2,3'],
        ['pressupost', P2({ D10: '=D8+D9' }), 'bé'],
        ['pressupost', P2({ D10: '=SUMA(D2:D9)' }), 'sobren D10 6,2'],
        ['pressupost', P2({ D11: '=D6-D10' }), 'valor D11'],
        // Fes-lo quadrar
        ['quadra', {}, 'negatiu D11 -123.5'],
        ['quadra', { B9: '46' }, 'negatiu D11 -3.5'],
        ['quadra', { B9: '46,2' }, 'centims B9'],
        ['quadra', { B9: '48' }, 'massa B9'],
        ['quadra', { B9: '47' }, 'bé'],
        ['quadra', { B9: '=40+7' }, 'bé'],
        ['quadra', { B9: '' }, 'buida B9'],
        // Matrius
        ['hores', M({ 'G1:G3': '=A1*E1+B1*E2+C1*E3' }), 'agafaBuida G2 E4'],
        ['hores', M({ 'G1:G3': '=A1*$E$1+B1*$E$2+C1*$E$3' }), 'bé'],
        ['hores', M({ 'G1:G3': '=A1*2+B1*1+C1*1' }), 'canvi G1'],
        ['hores', M({ 'G1:G3': '=A1*$E$1+B1*$E$2' }), 'valor G1'],
        ['hores', M({ 'G1:G3': '=SUMA(A1:C1)*$E$1' }), 'valor G1'],
        ['hores', M({ G5: '=G1+G2+G3' }), 'bé'],
        ['hores', M({ G5: '25' }), 'nombre G5'],
        ['producte', { 'G1:H2': '=$A1*D$1+$B1*D$2' }, 'bé'],
        ['producte', { 'G1:H2': '=D$1*$A1+D$2*$B1' }, 'bé'],
        ['producte', { 'G1:H2': '=A1*D1+B1*D2' }, 'agafaBuida H1 C1'],
        ['producte', { 'G1:H2': '=$A$1*$D$1+$B$1*$D$2' }, 'valor H1'],
        ['producte', { 'G1:H2': '=$A1*$D$1+$B1*$D$2' }, 'valor H1'],
        ['producte', { G1: '=A1*D1+B1*D2', H1: '=A1*E1+B1*E2', G2: '=A2*D1+B2*D2', H2: '=A2*E1+B2*E2' }, 'copia H1 G1'],
        ['producte', { 'G1:H2': '=$A1*D$1' }, 'valor G1'],
        // Dos daus
        ['dosdaus', D({ 'B2:B201': '=ALEATORI.ENTRE(2;12)' }), /^valor B\d+$/],
        ['dosdaus', D({ 'B2:B201': '=2*ALEATORI.ENTRE(1;6)' }), /^valor B\d+$/],
        ['dosdaus', D({ 'B2:B201': '=ALEATORI.ENTRE(1;6)' }), /^valor B\d+$/],
        ['dosdaus', D({ 'E2:E12': '=COMPTA.SI(B2:B201;D2)' }), 'falten E3 199,200'],
        ['dosdaus', D({ 'E2:E12': '=COMPTA.SI(B$2:B$200;D2)' }), 'falten E2 199,200'],
        ['dosdaus', D({ 'E2:E12': '=COMPTA.SI(B:B;D2)' }), 'bé'],
        ['dosdaus', D({ 'E2:E12': '=COMPTA.SI(B$2:B$201;$D$2)' }), /^valor E\d+$/],
        ['dosdaus', Object.assign(D({}), { B2: '7' }), 'nombre B2'],
    ].forEach(([id, canvis, diu]) => {
        const x = amb(id, canvis);
        ok(`${id} ${JSON.stringify(canvis).slice(0, 70)} → ${x}`, diu instanceof RegExp ? diu.test(x) : x === diu, `esperat ${diu}`);
    });
    const tipus = ['buida', 'nombre', 'escrit', 'cicle', 'agafaBuida', 'agafaText', 'falten', 'sobren', 'canvi', 'valor', 'percent', 'copia', 'altra', 'encara', 'altreValor', 'formules', 'negatiu', 'massa', 'centims'];
    eq('cada resultat té el seu missatge', tipus.filter(t => typeof T.comprova[t] !== 'function').join(), '');
    const fins = (id, cel) => {
        const x = R.finsOn(new Full(R.per(id).dades), cel, R.per(id));
        return `${x.avall || '-'} ${x.dreta || '-'}`;
    };
    eq('copia-la: fins a l’última fila amb dades', [fins('avall', 'D2'), fins('dolar', 'C4'), fins('avall', 'D10'), fins('edats', 'D1')].join(', '), 'D9 -, C9 -, - -, D4 -');
    eq('o fins a l’última que s’ha d’omplir', [fins('enquesta', 'D2'), fins('enquesta', 'D6'), fins('histograma', 'E3'), fins('ajut', 'C4'), fins('hores', 'G1'), fins('dosdaus', 'B2')].join(', '), 'D5 -, - -, E6 -, C11 -, G3 -, B201 -');
    eq('i en una matriu, també cap a la dreta', [fins('producte', 'G1'), fins('producte', 'H1'), fins('producte', 'G2')].join(', '), 'G2 H1, H2 -, - H2');
    const propi = R.LLISTA.flatMap(r => Object.keys(T.reptes[r.id].valor || {}).filter(k => !r.metes.some(c => c === k || c[0] === k)).map(k => r.id + ' ' + k));
    eq('els missatges propis són de cel·les que s’han d’omplir', propi.join(), '');
}
finish('REPTES');
