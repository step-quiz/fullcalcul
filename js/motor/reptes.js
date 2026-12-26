/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: js/motor/reptes.js
 * ROL: Els reptes: el full de sortida, què s'hi ha d'aconseguir i com es comprova.
 *   { id, bloc, columnes, files, dades, fixes, objectius, proves, funcions, decimals, … }
 *     bloc       en quin grup surt a la portada (Textos.blocs)
 *     columnes   amplades, d'esquerra a dreta (l'ample total fa uns 290)
 *     dades      { A1: 'Producte', … }, tal com es trobarien escrites
 *     fixes      les cel·les que no es poden canviar. Si no es diu, tots els textos
 *     objectius  [{ cels: ['D2'], formula: '=B2*C2' }]; la fórmula és una de bona, i no es
 *                veu mai. Per a més d'una cel·la, és la de la primera, copiada
 *     proves     canvis a les dades: les cel·les de l'alumne han de donar el mateix que
 *                les bones també amb aquestes altres dades
 *     funcions   tecles de més: noms de funcions o el que s'hagi d'escriure tal com és
 *     decimals   per columna: 2, o '0%' per als percentatges
 *     Si cal: llarg (el full es desplaça) · grafic (js/ui/grafics.js) · inici (la cel·la
 *     triada en obrir) · dreta (es pot copiar cap a la dreta, i $ té els quatre estats) ·
 *     una (totes les cel·les de l'objectiu han de ser còpies de la primera) · textos (el que
 *     es compta als rangs són textos) · exacte (els rangs han d'agafar totes les dades,
 *     encara que surti el mateix) · atzar (hi ha ALEATORI: es pot tornar a tirar)
 *   comprova(repte, full) → { ok } o { ok: false, tipus, cel, que }, amb la primera cel·la
 *                           que falla. Val qualsevol fórmula que doni el mateix.
 * ARQUITECTURA: Pur. Els textos (noms, enunciats, pistes) són a js/ui/textos.js, per id.
 *      errada i busca són reptes sense fórmules per escriure: es comproven a part.
 * DEPENDÈNCIES: js/motor/formula.js, js/motor/full.js
 * ============================================================================
 */
(function (arrel, fabrica) {
    'use strict';
    const node = typeof module === 'object' && module.exports;
    const api = fabrica(node ? require('./formula.js') : arrel.Formula, node ? require('./full.js') : arrel.Full);
    if (node) module.exports = api;
    else arrel.Reptes = api;
})(typeof self !== 'undefined' ? self : this, function (Formula, Full) {
    'use strict';
    const { esErr } = Formula;
    // Mitjana 42,3; mediana 40; moda 38; desviació típica 15,8: les de l'exemple de la sessió 7
    const EDATS = '61 47 45 56 32 38 29 28 45 16 22 19 57 46 17 44 22 38 75 44 25 45 34 57 68 55 28 40 32 69 44 23 31 40 38 34 38 24 40 59 46 35 19 53 21 36 38 43 38 62 45 62 52 35 49 35 34 20 25 47 34 48 27 53 18 38 54 40 46 27 37 56 26 85 63 89 43 65 65 41 42 26 29 57 28 61 73 39 36 22 81 59 22 38 19 35 44 33 59 45 22 75 20 37 47 33 34 38 50 53 16 26 63 32 30 70 47 34 51 53 57 21 63 38 30 72 41 25 40 43 40 25 49 35 41 42 45 24 50 24 16 41 82 41 47 58 63 61 24 65 27 28 64 43 19 36 38 33 33 75 34 38 43 60 45 32 41 26 49 17 36 58 45 34 43 34 47 33 52 63 58 51 70 28 37 59 16 19 32 51 56 31 66 20 51 74 53 68 25 32'.split(' ');
    const NOUS = ['88', '91', '79', '85', '90'];
    const MAL = { cel: 'A137', escrit: '420', bo: '42' };
    const files = (col, a, b) => Array.from({ length: b - a + 1 }, (_, i) => col + (a + i));
    /** Una taula per files → { A1: …, B1: … } */
    const taula = (T, f0) => Object.fromEntries(T.flatMap((F, f) => F.map((v, c) => [Formula.nomCel(c + 1, (f0 || 1) + f), v]).filter(x => x[1] !== '')));
    /** Una llista, cap avall: columna('A', 2, ['Poc', 'Molt']) → { A2: 'Poc', A3: 'Molt' } */
    const columna = (col, f0, v) => Object.fromEntries(v.map((x, i) => [col + (f0 + i), x]));
    const edats = (v, canvis) => Object.assign({ A1: 'Edat' }, Object.fromEntries(v.map((x, i) => ['A' + (i + 2), x])), { C1: 'Mitjana', C2: 'Mediana', C3: 'Moda', C4: 'Desviació típica' }, canvis);
    const titols = d => Object.keys(d).filter(id => Formula.nombre(d[id]) === null && d[id][0] !== '=');

    // La pregunta de l'exemple de la sessió 13: 2, 5, 12 i 6 respostes
    const RESPOSTES = 'Bastant Molt Poc Bastant Bastant Gens Molt Bastant Poc Bastant Molt Bastant Bastant Poc Molt Bastant Gens Bastant Poc Molt Bastant Bastant Poc Molt Bastant'.split(' ');
    const OPCIONS = ['Gens', 'Poc', 'Bastant', 'Molt'];
    // Els ingressos de l'exemple de la sessió 8: 4, 10, 14, 8 i 4 famílies a cada tram
    const INGRESSOS = '1.540 1.120 2.060 1.750 850 1.340 1.500 2.780 1.900 1.240 1.610 2.250 1.820 1.000 1.690 2.400 620 1.940 1.430 1.580 2.000 2.950 1.190 1.720 1.860 1.290 2.320 1.650 740 1.480 1.980 2.500 1.080 2.130 1.790 1.380 2.620 960 2.190 2.470'.split(' ');
    const CASAL = subvencio => ({
        A1: 'Despeses', B1: 'Preu', C1: 'Quants', D1: 'Import',
        A2: 'Monitors', B2: '15', C2: '40', D2: '=B2*C2',
        A3: 'Menjar', B3: '5', C3: '200', D3: '=B3*C3',
        A4: 'Material', B4: '350', C4: '1',
        A5: 'IVA', B5: '21%',
        A6: 'Total',
        A7: 'Ingressos',
        A8: 'Subvenció', D8: subvencio,
        A9: 'Quotes', B9: '40', C9: '20', D9: '=B9*C9',
        A10: 'Total',
        A11: 'Balanç',
    });
    const QUADRE = { D4: '=B4*C4*(1+B5)', D6: '=SUMA(D2:D4)', D10: '=SUMA(D8:D9)', D11: '=D10-D6' };

    const BERENAR = [['Producte', 'Preu', 'Quantitat', 'Cost'], ['Pa', '1,10', '6', ''], ['Llet', '0,95', '8', ''], ['Fruita', '2,40', '5', ''], ['Formatge', '3,10', '4', ''], ['Suc', '1,50', '10', ''], ['Galetes', '1,85', '6', ''], ['Iogurts', '2,20', '7', ''], ['Tovallons', '0,90', '3', '']];
    const PARAMETRES = r => [
        { cels: ['D1'], formula: `=MITJANA(${r})` },
        { cels: ['D2'], formula: `=MEDIANA(${r})` },
        { cels: ['D3'], formula: `=MODA(${r})` },
        { cels: ['D4'], formula: `=DESVEST.P(${r})` },
    ];
    /** Dades que descobreixen un rang mal fet: si en falta o en sobra una, algun dels quatre canvia. */
    function delatores(n) {
        const m = n >> 1,
            v = f => Object.fromEntries(Array.from({ length: n }, (_, i) => ['A' + (i + 2), String(f(i))]));
        return [
            v(i => (i < m ? 0 : i === m && n % 2 ? 50 : 100)), // la mediana és 50 només si hi són totes
            v(i => (i === 0 || i === n - 1 ? 7 : 100 + i)), // la moda és 7 només si hi són la primera i l'última
            { A2: '500' },
            { ['A' + (n + 1)]: '900' },
        ];
    }

    const LLISTA = [
        {
            id: 'primera',
            bloc: 'formules',
            columnes: [84, 60, 80, 66],
            files: 5,
            dades: taula(BERENAR.slice(0, 4)),
            objectius: [{ cels: ['D2'], formula: '=B2*C2' }],
            proves: [{ B2: '2', C2: '10' }, { B2: '0,50' }],
            funcions: [],
            decimals: { D: 2 },
        },
        {
            id: 'avall',
            bloc: 'formules',
            inici: 'D2',
            columnes: [88, 56, 80, 66],
            files: 11,
            dades: Object.assign(taula(BERENAR), { D2: '=B2*C2', A10: 'Total' }),
            objectius: [
                { cels: files('D', 3, 9), formula: '=B3*C3' },
                { cels: ['D10'], formula: '=SUMA(D2:D9)' },
            ],
            proves: [{ B9: '10' }, { B2: '100' }, { C3: '1', B5: '7' }],
            funcions: ['SUMA'],
            decimals: { D: 2 },
        },
        {
            id: 'dolar',
            bloc: 'formules',
            columnes: [100, 90, 100],
            files: 10,
            dades: Object.assign({ A1: 'Ajuda', B1: '40%' }, taula([['Producte', 'Cost', 'Ajuda (€)'], ['Pa', '6,60', ''], ['Llet', '7,60', ''], ['Fruita', '12,00', ''], ['Formatge', '12,40', ''], ['Suc', '15,00', ''], ['Galetes', '11,10', '']], 3)),
            objectius: [{ cels: files('C', 4, 9), formula: '=B4*$B$1' }],
            proves: [{ B1: '50%' }, { B9: '100', B4: '3' }, { B1: '10%', B6: '8' }],
            funcions: [],
            decimals: { C: 2 },
        },
        {
            id: 'edats',
            bloc: 'dades',
            columnes: [54, 20, 134, 82],
            files: 202,
            llarg: true,
            dades: edats(EDATS),
            objectius: PARAMETRES('A2:A201'),
            proves: delatores(200),
            funcions: ['MITJANA', 'MEDIANA', 'MODA', 'DESVEST.P'],
            decimals: { D: 1 },
        },
        {
            id: 'errada',
            bloc: 'dades',
            inici: 'D2',
            columnes: [54, 20, 134, 82],
            files: 202,
            llarg: true,
            dades: edats(EDATS, { [MAL.cel]: MAL.escrit, D1: '=MITJANA(A2:A201)', D2: '=MEDIANA(A2:A201)', D3: '=MODA(A2:A201)', D4: '=DESVEST.P(A2:A201)' }),
            errada: MAL,
            objectius: [],
            proves: [],
            funcions: ['MÀX', 'MÍN'],
            decimals: { D: 1 },
        },
        {
            id: 'nous',
            bloc: 'dades',
            columnes: [54, 20, 134, 82],
            files: 207,
            llarg: true,
            dades: edats([...EDATS, ...NOUS], { D1: '=MITJANA(A2:A201)', D2: '=MEDIANA(A2:A201)', D3: '=MODA(A2:A201)', D4: '=DESVEST.P(A2:A201)' }),
            objectius: PARAMETRES('A2:A206'),
            proves: delatores(205),
            funcions: ['MITJANA', 'MEDIANA', 'MODA', 'DESVEST.P'],
            decimals: { D: 1 },
        },
        {
            id: 'enquesta',
            bloc: 'dades',
            columnes: [84, 12, 72, 64, 58],
            files: 27,
            llarg: true,
            dades: Object.assign({ A1: 'Resposta', C1: 'Opció', D1: 'Quants', E1: '%', C6: 'Total' }, columna('A', 2, RESPOSTES), columna('C', 2, OPCIONS)),
            fixes: ['A1', 'C1', 'D1', 'E1', 'C2', 'C3', 'C4', 'C5', 'C6'],
            objectius: [
                { cels: files('D', 2, 5), formula: '=COMPTA.SI(A$2:A$26;C2)' },
                { cels: ['D6'], formula: '=SUMA(D2:D5)' },
                { cels: files('E', 2, 5), formula: '=D2/D$6' },
            ],
            // si a una fórmula li falta la primera resposta o l'última, es nota; i si divideix per 25, també
            proves: [...OPCIONS.flatMap(o => [{ A2: o }, { A26: o }]), { A10: '' }],
            textos: true,
            funcions: ['COMPTA.SI', 'SUMA'],
            decimals: { E: '0%' },
            grafic: { tipus: 'sectors', noms: files('C', 2, 5), valors: files('D', 2, 5) },
        },
        {
            id: 'histograma',
            bloc: 'dades',
            columnes: [86, 12, 64, 74, 54],
            files: 42,
            llarg: true,
            dades: Object.assign({ A1: 'Ingressos', C1: 'Criteri', D1: 'Quantes', E1: 'Tram', E2: '=D2' }, columna('A', 2, INGRESSOS), columna('C', 2, ['<1000', '<1500', '<2000', '<2500', '<3000'])),
            objectius: [
                { cels: files('D', 2, 6), formula: '=COMPTA.SI(A$2:A$41;C2)' },
                { cels: files('E', 3, 6), formula: '=D3-D2' },
            ],
            proves: [{ A2: '100', A3: '200', A4: '300', A5: '400', A6: '450' }, { A41: '100' }, { A30: '2.700', A12: '700' }],
            funcions: ['COMPTA.SI'],
            decimals: {},
            grafic: { tipus: 'histograma', limits: [500, 1000, 1500, 2000, 2500, 3000], valors: files('E', 2, 6) },
        },
        {
            id: 'ajut',
            bloc: 'decidir',
            columnes: [104, 92, 94],
            files: 13,
            dades: Object.assign({ A1: 'Límit', B1: '15.000', A12: 'Quants «Sí»' }, taula([['Família', 'Renda (€)', 'Ajut'], ...['12.400', '18.200', '15.000', '9.800', '21.500', '14.990', '15.010', '7.600'].map((x, i) => ['Família ' + (i + 1), x, ''])], 3)),
            objectius: [
                { cels: files('C', 4, 11), formula: '=SI(B4<=$B$1;"Sí";"No")' },
                { cels: ['C12'], formula: '=COMPTA.SI(C4:C11;"Sí")' },
            ],
            proves: [{ B1: '9.800' }, { B1: '30.000' }, { B4: '20.000', B11: '16.000' }],
            funcions: ['SI', 'COMPTA.SI', '"Sí"', '"No"', '<', '>'],
            decimals: {},
        },
        {
            id: 'pressupost',
            bloc: 'decidir',
            columnes: [88, 56, 66, 80],
            files: 12,
            dades: CASAL('1.500'),
            objectius: Object.entries(QUADRE).map(([cel, formula]) => ({ cels: [cel], formula })),
            proves: [{ B5: '10%' }, { B4: '100' }, { B2: '20', B3: '6' }, { D8: '900', B9: '55' }],
            funcions: ['SUMA'],
            decimals: { D: 2 },
        },
        {
            id: 'quadra',
            bloc: 'decidir',
            columnes: [88, 56, 66, 80],
            files: 12,
            dades: Object.assign(CASAL('1.100'), QUADRE),
            fixes: Object.keys(Object.assign(CASAL('1.100'), QUADRE)).filter(id => id !== 'B9'),
            busca: { cel: 'B9', balanc: 'D11', bo: 47 },
            inici: 'B9',
            objectius: [],
            proves: [],
            funcions: [],
            decimals: { D: 2 },
        },
        {
            id: 'hores',
            bloc: 'matrius',
            columnes: [42, 42, 42, 24, 48, 24, 66],
            files: 6,
            dades: Object.assign(taula([['3', '2', '1', '', '2'], ['1', '4', '2', '', '1'], ['2', '1', '3', '', '1']])),
            objectius: [
                { cels: files('G', 1, 3), formula: '=A1*E$1+B1*E$2+C1*E$3' },
                { cels: ['G5'], formula: '=SUMA(G1:G3)' },
            ],
            proves: [{ E1: '3' }, { A1: '5', E3: '4' }, { B2: '0', C3: '7', E2: '6' }],
            funcions: ['SUMA'],
            decimals: {},
        },
        {
            id: 'producte',
            bloc: 'matrius',
            columnes: [36, 36, 22, 36, 36, 22, 50, 50],
            files: 4,
            dades: taula([['3', '2', '', '2', '10'], ['1', '4', '', '1', '8']]),
            objectius: [{ cels: ['G1', 'H1', 'G2', 'H2'], formula: '=$A1*D$1+$B1*D$2' }],
            proves: [{ A1: '7' }, { A2: '5', D2: '6' }, { B1: '9', E1: '3' }, { B2: '8', E2: '1', D1: '4' }],
            una: true,
            dreta: true,
            funcions: [],
            decimals: {},
        },
        {
            id: 'dosdaus',
            bloc: 'atzar',
            columnes: [62, 62, 20, 72, 74],
            files: 202,
            llarg: true,
            dades: Object.assign({ A1: 'Tirada', B1: 'Suma', D1: 'Suma', E1: 'Quantes' }, columna('A', 2, Array.from({ length: 200 }, (_, i) => String(i + 1))), columna('D', 2, Array.from({ length: 11 }, (_, i) => String(i + 2)))),
            objectius: [
                { cels: files('B', 2, 201), formula: '=ALEATORI.ENTRE(1;6)+ALEATORI.ENTRE(1;6)' },
                { cels: files('E', 2, 12), formula: '=COMPTA.SI(B$2:B$201;D2)' },
            ],
            proves: [],
            exacte: true,
            atzar: true,
            funcions: ['ALEATORI.ENTRE', 'COMPTA.SI'],
            decimals: {},
            grafic: { tipus: 'barres', noms: files('D', 2, 12), valors: files('E', 2, 12) },
        },
    ];
    LLISTA.forEach(r => {
        r.fixes = r.fixes || titols(r.dades);
        r.metes = r.objectius.flatMap(o => o.cels);
        r.inici = r.inici || r.metes[0];
    });

    // ── Comprovar ───────────────────────────────────────────────────────────
    /** Els textos, sense mirar majúscules ni accents: «si» també és «Sí». */
    const pla = t => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const iguals = (a, b) => (esErr(a) || esErr(b) ? esErr(a) && esErr(b) && a.err === b.err : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)) : typeof a === 'string' && typeof b === 'string' ? pla(a) === pla(b) : a === b);
    /** El full amb les fórmules bones. */
    function solucio(r, llavor) {
        const f = new Full(r.dades, llavor);
        r.objectius.forEach(o => {
            f.posa(o.cels[0], o.formula);
            f.copia(o.cels[0], o.cels.slice(1));
        });
        if (r.errada) f.posa(r.errada.cel, r.errada.bo);
        if (r.busca) f.posa(r.busca.cel, String(r.busca.bo));
        return f;
    }
    const dadesDe = r => Object.fromEntries(Object.entries(r.dades).filter(([id, t]) => t[0] !== '=' && !r.metes.includes(id)));

    function comprova(r, full) {
        if (r.errada) return comprovaErrada(r, full);
        if (r.busca) return comprovaBusca(r, full);
        const bo = solucio(r, full.llavor),
            dades = dadesDe(r),
            meu = full.clona(dades); // les dades, les del principi, encara que hagi fet proves
        for (const cel of r.metes) if (!meu.text(cel)) return { ok: false, tipus: 'buida', cel };
        // un nombre o un text escrit, on hi anava una fórmula
        for (const cel of r.metes) if (!meu.esFormula(cel)) return { ok: false, tipus: typeof meu.valor(cel) === 'number' ? 'nombre' : 'escrit', cel };
        const casos = [{}, ...r.proves].map(p => {
            const canvis = Object.fromEntries(Object.entries(p).filter(([id]) => id in dades));
            return [meu.clona(canvis), bo.clona(canvis)];
        });
        // quants nombres agafa una fórmula; si hi ha COMPTA.SI, només als rangs, i si es compten textos, sense el títol
        const compta = (f, cel) =>
            f
                .agafa(cel)
                .filter(x => x.rang || !(r.textos || r.exacte))
                .reduce((s, x) => s + x.cels.filter(id => (r.textos ? id !== 'A1' : typeof f.valor(id) === 'number')).length, 0);
        for (const cel of r.metes) {
            const v = meu.valor(cel);
            if (esErr(v) && v.err === '#CICLE!') return { ok: false, tipus: 'cicle', cel };
            const cas = casos.findIndex(([m, b]) => !iguals(m.valor(cel), b.valor(cel))),
                rangs = bo.agafa(cel).some(x => x.rang),
                [te, calen] = rangs ? [compta(meu, cel), compta(bo, cel)] : [0, 0];
            if (cas < 0 && !(r.exacte && te !== calen)) continue;
            if (typeof v === 'number' && iguals(v, 100 * bo.valor(cel)) && r.decimals[cel[0]] === '0%') return { ok: false, tipus: 'percent', cel };
            // què agafa que no toca: la primera cel·la buida o amb un text, si la fórmula bona no l'agafa
            const bones = bo.agafa(cel).filter(x => !x.rang),
                vaDeTextos = bones.some(x => typeof bo.valor(x.nom) === 'string'),
                seves = meu.agafa(cel).filter(x => !x.rang && !bones.some(y => y.nom === x.nom));
            const mal = seves.find(x => !meu.text(x.nom)) || (!vaDeTextos && seves.find(x => typeof meu.valor(x.nom) === 'string'));
            if (mal) return { ok: false, tipus: meu.text(mal.nom) ? 'agafaText' : 'agafaBuida', cel, que: mal.nom };
            if (te !== calen) return { ok: false, tipus: te < calen ? 'falten' : 'sobren', cel, que: [te, calen] };
            return { ok: false, tipus: cas > 0 ? 'canvi' : 'valor', cel };
        }
        if (r.una)
            for (const o of r.objectius) {
                const a = Formula.posicio(o.cels[0]);
                const altra = o.cels.find(cel => {
                    const p = Formula.posicio(cel);
                    return Formula.desplaca(meu.text(o.cels[0]), p.c - a.c, p.f - a.f) !== meu.text(cel);
                });
                if (altra) return { ok: false, tipus: 'copia', cel: altra, que: o.cels[0] };
            }
        return { ok: true };
    }
    /** El repte de l'edat mal escrita: només ha de canviar aquella cel·la. */
    function comprovaErrada(r, full) {
        const { cel, bo } = r.errada,
            v = full.valor(cel);
        const altra = Object.keys(dadesDe(r)).find(id => id !== cel && full.valor(id) !== new Full({ A1: r.dades[id] }).valor('A1'));
        if (altra) return { ok: false, tipus: 'altra', cel: altra, que: r.dades[altra] };
        if (v === Formula.nombre(bo)) return Object.keys(r.dades).every(id => r.dades[id][0] !== '=' || full.text(id) === r.dades[id]) ? { ok: true } : { ok: false, tipus: 'formules', cel: 'D1' };
        return { ok: false, tipus: v === Formula.nombre(r.errada.escrit) ? 'encara' : 'altreValor', cel: null };
    }
    /** El pressupost que s'ha de quadrar canviant una sola cel·la: el nombre enter més petit que serveix. */
    function comprovaBusca(r, full) {
        const { cel, balanc, bo } = r.busca,
            v = full.valor(cel);
        if (v === null) return { ok: false, tipus: 'buida', cel };
        if (typeof v !== 'number' || !Number.isInteger(v)) return { ok: false, tipus: 'centims', cel };
        if (full.valor(balanc) < 0) return { ok: false, tipus: 'negatiu', cel: balanc, que: full.valor(balanc) };
        return v === bo ? { ok: true } : { ok: false, tipus: 'massa', cel };
    }

    /** Fins on arriba «copia-la»: { avall, dreta }, cadascun una cel·la o null. Si la cel·la és d'un
     *  objectiu amb més d'una, fins a l'última; si no, mentre la columna del costat tingui dades. */
    function finsOn(full, id, r) {
        const { c, f } = Formula.posicio(id),
            grup = ((r.objectius.find(o => o.cels.includes(id)) || {}).cels || []).map(Formula.posicio);
        const ultima = (mateixa, altra) => {
            const v = grup.filter(mateixa).map(altra);
            return v.length ? Math.max(...v) : 0;
        };
        let k = f;
        if (grup.length > 1) k = ultima(p => p.c === c, p => p.f);
        else while (k + 1 <= r.files && full.text(Formula.nomCel(c > 1 ? c - 1 : c + 1, k + 1))) k++;
        const d = r.dreta ? ultima(p => p.f === f, p => p.c) : 0;
        return { avall: k > f ? Formula.nomCel(c, k) : null, dreta: d > c ? Formula.nomCel(d, f) : null };
    }
    return { LLISTA, per: id => LLISTA.find(r => r.id === id) || null, solucio, comprova, finsOn, files };
});
