/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: tests/motor.test.js
 * ROL: El motor del full: que calcula com un full de càlcul de debò (les taules OR i OR2
 *      surten de LibreOffice), que copia, que detecta cicles i que l'atzar no està trucat.
 *      Els reptes són a tests/reptes.test.js.
 * ÚS: node tests/motor.test.js
 * ============================================================================
 */
'use strict';
const { suite, ok, eq, finish } = require('./harness');
const F = require('../js/motor/formula.js');
const Full = require('../js/motor/full.js');
const T = require('../js/ui/textos.js');

const DADES = { A1: 'Edat', A2: '10', A3: '20', A4: '30', A5: '40', A6: '20', A8: '35', B1: '0,4', B2: '-3', B3: 'hola', B4: '2,5' };
// Calculat amb LibreOffice, fila per fila, amb les mateixes dades (A7 és buida)
const OR = [
    ['=A2+A3*2', 50],
    ['=(A2+A3)*2', 60],
    ['=-2^2', 4],
    ['=2^3^2', 64],
    ['=-A2^2', 100],
    ['=10-4-3', 3],
    ['=100/5/2', 10],
    ['=15%*200', 30],
    ['=50%+50%', 1],
    ['=A2/A7', '#DIV/0!'],
    ['=A7+1', 1],
    ['=A1+1', '#VALOR!'],
    ['=A1*0', '#VALOR!'],
    ['=SUMA(A1:A8)', 155],
    ['=SUMA(A2;A3;5)', 35],
    ['=MITJANA(A1:A8)', 25.8333333333333],
    ['=MEDIANA(A1:A8)', 25],
    ['=MEDIANA(A2:A5)', 25],
    ['=MODA(A1:A8)', 20],
    ['=DESVEST.P(A1:A8)', 10.1721296797781],
    ['=DESVEST(A1:A8)', 11.1430097669645],
    ['=COMPTA(A1:A8)', 6],
    ['=COMPTA(A1;5;A7)', 1],
    ['=MÀX(A1:B4)', 30],
    ['=MÍN(A1:B4)', -3],
    ['=PRODUCTE(A2:A4)', 6000],
    ['=ARREL(2)', 1.4142135623731],
    ['=ABS(B2)', 3],
    ['=ARRODONEIX(2,345;2)', 2.35],
    ['=ARRODONEIX(2,5;0)', 3],
    ['=ARRODONEIX(-2,5;0)', -3],
    ['=ARRODONEIX(1234;-2)', 1200],
    ['=SI(A2>5;"si";"no")', 'si'],
    ['=SI(A2>50;"si";"no")', 'no'],
    ['=SI(A7=0;1;2)', 1],
    ['=SI(A7="";1;2)', 1],
    ['=COMPTA.SI(A1:A8;">=20")', 5],
    ['=COMPTA.SI(A1:A8;20)', 2],
    ['=COMPTA.SI(B1:B4;"hola")', 1],
    ['=COMPTA.SI(A1:A8;"<>20")', 6],
    ['=A2&B3', '10hola'],
    ['=A2=10', true],
    ['=A1>A2', true],
    ['=A2<>A3', true],
    ['=SUMA(A1:A8)/COMPTA(A1:A8)', 25.8333333333333],
    ['=MITJANA(A7:A7)', '#DIV/0!'],
    ['=SUMA(A7:A7)', 0],
    ['=MÀX(A7:A7)', 0],
    ['=1/3', 0.333333333333333],
    ['=2*A2%', 0.2],
    ['=B1*B4', 1],
    ['=-B2', 3],
    ['=--B2', -3],
    ['=A2>=10', true],
    ['=DESVEST.P(A2:A2)', 0],
    ['=DESVEST(A2:A2)', '#DIV/0!'],
    ['=(1+2)*(3-4)/2^2', -0.75],
    ['=A3-A2-A4', -20],
    ['=A7', 0],
    ['=A7&"x"', 'x'],
    ['=SUMA(B1:B4)*2', -0.2],
    ['=SI(A2;1;0)', 1],
    ['=SI(A7;1;0)', 0],
];
suite('Calcula com LibreOffice');
{
    const mal = OR.filter(([t, r]) => {
        const v = new Full(Object.assign({ Z1: t }, DADES)).valor('Z1');
        const w = F.esErr(v) ? v.err : v;
        return typeof r === 'number' ? !(typeof w === 'number' && Math.abs(w - r) < 1e-12 * Math.max(1, Math.abs(r)) * 100) : w !== r;
    });
    eq(`${OR.length} fórmules`, mal.map(x => x[0]).join(' '), '');
    const val = t => {
        const v = new Full(Object.assign({ Z1: t }, DADES)).valor('Z1');
        return F.esErr(v) ? v.err : v;
    };
    // on LibreOffice i Excel no diuen el mateix, com Excel
    eq('moda sense cap valor repetit: #N/D', val('=MODA(A2:A5)'), '#N/D');
    eq('mediana de res: #NUM!', val('=MEDIANA(A7:A7)'), '#NUM!');
    eq('arrel d’un negatiu: #NUM!', val('=ARREL(B2)'), '#NUM!');
    eq('els textos es comparen sense mirar majúscules', val('=A1="EDAT"'), true);
    eq('la columna sencera', val('=SUMA(A:A)'), 155);
    eq('en anglès i en castellà també', [val('=AVERAGE(A1:A8)'), val('=promedio(A1:A8)')].map(x => x.toFixed(3)).join(), '25.833,25.833');
    eq('× · ÷ i − també valen', [val('=A2×2'), val('=A2·2'), val('=A2÷2'), val('=A2−2')].join(), '20,20,5,8');
}

// Un segon full, amb criteris escrits en cel·les i textos: els resultats també són de LibreOffice
const DADES2 = { A1: 'Gens', A2: 'Poc', A3: 'Bastant', A4: 'Molt', A5: 'poc', A7: 'Bastant', B1: '1000', B2: '1499,99', B3: '1500', B4: '620', B5: '2000', C1: '<1000', C2: '<1500', C3: '<=1500', C4: '>1500', C5: '<>1500', C6: 'Poc', C7: 'Bastant', D1: '15000', D2: '0,21' };
const OR2 = [
    ['=COMPTA.SI(A1:A7;C6)', 2],
    ['=COMPTA.SI(A1:A7;C7)', 2],
    ['=COMPTA.SI(A1:A7;"POC")', 2],
    ['=COMPTA.SI(B1:B7;C1)', 1],
    ['=COMPTA.SI(B1:B7;C2)', 3],
    ['=COMPTA.SI(B1:B7;C3)', 4],
    ['=COMPTA.SI(B1:B7;C4)', 1],
    ['=COMPTA.SI(B1:B7;C5)', 6],
    ['=COMPTA.SI(A1:A7;A6)', 0],
    ['=COMPTA.SI(A1:A7;"")', 1],
    ['=COMPTA.SI(A1:A7;"<>")', 6],
    ['=SI(B1<=D1;"Sí";"No")', 'Sí'],
    ['=SI(B1<B1;"Sí";"No")', 'No'],
    ['=SI(B1>=1000;SI(B1<2000;"mig";"alt");"baix")', 'mig'],
    ['=B4*1*(1+D2)', 750.2],
    ['=B4+B4*D2', 750.2],
    ['=COMPTA.SI(B1:B5;"<1500")-COMPTA.SI(B1:B5;"<1000")', 2],
    ['=COMPTA.SI(A1:A7;C6)/COMPTA.SI(A1:A7;"<>")', 1 / 3],
    ['=ALEATORI.ENTRE(3;3)', 3],
    ['=ALEATORI.ENTRE(1;6)>=1', true],
    ['=ALEATORI()<1', true],
];
suite('Criteris, textos i atzar');
{
    const val = (t, llavor) => {
        const v = new Full(Object.assign({ Z1: t }, DADES2), llavor).valor('Z1');
        return F.esErr(v) ? v.err : v;
    };
    eq(`${OR2.length} fórmules més, com LibreOffice`, OR2.filter(([t, r]) => (typeof r === 'number' ? Math.abs(val(t) - r) > 1e-12 : val(t) !== r)).map(x => x[0]).join(' '), '');
    eq('les cometes dels mòbils també valen', val('=SI(B1<=D1;“Sí”;“No”)'), 'Sí');
    eq('de 6 a 1 no hi ha cap nombre', val('=ALEATORI.ENTRE(6;1)'), '#NUM!');
    eq('en anglès i en castellà', [val('=RANDBETWEEN(4;4)'), val('=ALEATORIO.ENTRE(4;4)')].join(), '4,4');
    // l'atzar depèn només de la llavor i de la cel·la
    const daus = Object.fromEntries(Array.from({ length: 2000 }, (_, i) => ['A' + (i + 1), '=ALEATORI.ENTRE(1;6)']));
    const f = new Full(daus, 11),
        vals = g => Object.keys(daus).map(id => g.valor(id));
    const abans = vals(f).join();
    f.posa('B1', '3');
    eq('no canvia si s’escriu en una altra cel·la', vals(f).join(), abans);
    eq('un altre full amb la mateixa llavor dona el mateix', vals(new Full(daus, 11)).join(), abans);
    f.sorteja(12);
    ok('amb una altra llavor, no', vals(f).join() !== abans);
    // khi quadrat amb 5 graus de llibertat: 20,5 només es passa 1 cop de cada 1.000
    const khi = v => [1, 2, 3, 4, 5, 6].reduce((s, k) => s + (v.filter(x => x === k).length - v.length / 6) ** 2 / (v.length / 6), 0);
    const K = Array.from({ length: 30 }, (_, i) => { f.sorteja(100 + i); return khi(vals(f)); });
    ok('els daus no estan trucats', Math.max(...K) < 20.5 && K.filter(x => x > 11.07).length <= 5, K.map(x => x.toFixed(1)).join(' '));
    // dos ALEATORI a la mateixa cel·la són independents: la suma fa el triangle, no una ratlla plana
    const dos = Object.fromEntries(Object.keys(daus).map(id => [id, '=ALEATORI.ENTRE(1;6)+ALEATORI.ENTRE(1;6)'])),
        g = new Full(dos, 5),
        n = k => Object.keys(dos).filter(id => g.valor(id) === k).length;
    const khi2 = Array.from({ length: 11 }, (_, i) => [n(i + 2), (2000 * (6 - Math.abs(i - 5))) / 36]).reduce((s, [o, e]) => s + (o - e) ** 2 / e, 0);
    ok('la suma de dos daus surt com toca', khi2 < 29.6, khi2.toFixed(1));
}

suite('El que hi ha escrit en una cel·la');
[['1,20', 1.2], ['1.250', 1250], ['1.250,5', 1250.5], ['40%', 0.4], ['−3', -3], ['0.95', 0.95], ['1.5', 1.5], ['Pa', null], ['12 kg', null], ['', null], ['3-2', null]].forEach(([t, v]) => eq(`«${t}»`, F.nombre(t), v));

suite('Fórmules mal escrites');
{
    const M = {
        '=': 'nomesIgual', '=SUMA(A1': 'parentesi', '=(A1': 'parentesi', '=A1)': 'sobra', '=A1+': 'falta', '=*3': 'falta', '=SUMA(;)': 'falta', '=()': 'buit', '=A1 A2': 'seguides', '=3 4': 'seguides', '=2A1': 'seguides',
        '=SUMA(A1,A2)': 'coma', '=A1;A2': 'puntcoma', '=A2:': 'rang', '=:A2': 'rang', '=MITJANES(A1)': 'funcio', '=PREU*2': 'nom', '=SUMA': 'parentesiFuncio', '=SUMA()': 'arguments', '=ARREL(1;2)': 'arguments', '="a': 'cometes', '=A1#': 'caracter',
    };
    Object.entries(M).forEach(([t, codi]) => {
        let r = 'cap error';
        try {
            F.llegeix(t);
        } catch (e) {
            r = e.codi;
        }
        eq(`«${t}»`, r, codi);
    });
    const sense = [...new Set(Object.values(M))].filter(c => typeof T.formula[c] !== 'function');
    eq('cada error té el seu missatge', sense.join(), '');
}

suite('Copiar, $ i qui agafa qui');
{
    eq('cap avall', F.desplaca('=B2*C2', 0, 1), '=B3*C3');
    eq('amb $', F.desplaca('=B4*$B$1', 0, 3), '=B7*$B$1');
    eq('mig fixa', F.desplaca('=B$4*$B1', 1, 3), '=C$4*$B4');
    eq('un rang', F.desplaca('=SUMA(A2:A5; 3)', 1, 1), '=SUMA(B3:B6; 3)');
    eq('fora del full', F.desplaca('=A1', 0, -1), '=#REF!');
    eq('un text no es toca', F.desplaca('B2', 0, 1), 'B2');
    eq('entre cometes tampoc', F.desplaca('="B2"&B2', 0, 1), '="B2"&B3');
    eq('F4 posa els $', F.fixa('=B4*B1', 6).text, '=B4*$B$1');
    eq('F4 els treu', F.fixa('=B4*$B$1', 7).text, '=B4*B1');
    eq('F4 enlloc', F.fixa('=3+4', 2), null);
    eq('F4 en un rang: els dos caps', F.fixa('=COMPTA.SI(A2:A26', 17).text, '=COMPTA.SI($A$2:$A$26');
    eq('i també des del primer cap', F.fixa('=SUMA(A2:A26)', 7).text, '=SUMA($A$2:$A$26)');
    eq('F4 amb els quatre estats', ['=F5', '=$F$5', '=F$5', '=$F5'].map(t => F.fixa(t, 2, true).text).join(), '=$F$5,=F$5,=$F5,=F5');
    const f = new Full({ A1: '2', B1: '=A1*2', C1: '=B1+A1+A1', D1: '=SUMA(A1:C1)' });
    eq('en cadena', f.valor('D1'), 2 + 4 + 8);
    f.posa('A1', '3');
    eq('i es recalcula sol', f.valor('D1'), 3 + 6 + 12);
    eq('C1 agafa B1 i A1, un cop cada una', f.agafa('C1').map(x => x.nom).join(), 'B1,A1');
    eq('A1 la fan servir B1, C1 i D1', f.laFanServir('A1').join(), 'B1,C1,D1');
    f.posa('A1', '=D1');
    eq('un cicle no penja res', f.valor('B1').err, '#CICLE!');
    ok('i diu per on passa', /^A1,(.+,)?D1,A1$|^A1,D1.*A1$/.test(f.cicle('A1').join()), String(f.cicle('A1')));
    f.posa('A1', '1');
    eq('es desfà en canviar-la', f.valor('D1'), 1 + 2 + 4);
    const g = new Full({ D2: '1', D3: '2', D4: '=SUMA(D2:D4)' });
    eq('un total que s’inclou a ell mateix', g.cicle('D4').join(), 'D4,D4');
    // l'ordre en què s'escriuen no hi té res a veure
    const cadena = Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['A' + (40 - i), i === 39 ? '1' : `=A${39 - i}+1`]));
    eq('quaranta fórmules, escrites al revés', new Full(cadena).valor('A40'), 40);
}

finish('MOTOR');
