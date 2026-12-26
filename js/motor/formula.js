/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: js/motor/formula.js
 * ROL: Les fórmules d'un full de càlcul: llegir-les, saber quines cel·les agafen,
 *      moure-les quan es copien i calcular-les.
 *   llegeix(text)            → { arbre, refs } o llança ErrorFormula { codi, que }
 *   calcula(arbre, dona)     → el valor; dona(c, f) és el valor de la cel·la, dona.rang(a, b) els
 *                              de les cel·les plenes d'un rang, i dona.atzar() un nombre de [0, 1)
 *   desplaca(text, dc, df)   → el text de la fórmula copiada dc columnes i df files més enllà
 *   fixa(text, on, mig)      → posa o treu els $ de la cel·la (o del rang) on hi ha el cursor, com
 *                              F4. Amb mig, els quatre estats: F5, $F$5, F$5, $F5
 * Un valor és: nombre, text, cert/fals, null (cel·la buida) o { err: '#DIV/0!' }.
 * ARQUITECTURA: Pur, sense DOM ni eval. Analitzador descendent. Fa el mateix que Excel,
 *      Google Sheets i LibreOffice en tot el que hi ha aquí (tests/motor.test.js):
 *      −2^2 és 4, i SUMA o MITJANA d'un rang se salten els textos i les cel·les buides.
 *      Noms de funció en català, i també en anglès i en castellà.
 *      Els missatges d'error són a js/ui/textos.js, per codi.
 * DEPENDÈNCIES: cap
 * ============================================================================
 */
(function (arrel, fabrica) {
    'use strict';
    const api = fabrica();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else arrel.Formula = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    class ErrorFormula extends Error {
        constructor(codi, que) {
            super(codi + (que ? ': ' + que : ''));
            this.codi = codi;
            this.que = que || '';
        }
    }
    const err = e => ({ err: e });
    const esErr = v => !!v && typeof v === 'object' && 'err' in v;

    // ── Noms de les cel·les ─────────────────────────────────────────────────
    const lletra = c => (c > 26 ? String.fromCharCode(64 + Math.floor((c - 1) / 26)) : '') + String.fromCharCode(65 + ((c - 1) % 26));
    const columna = s => [...s].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0);
    const nomCel = (c, f) => lletra(c) + f;
    function posicio(id) {
        const m = /^([A-Z]{1,2})(\d{1,5})$/.exec(id);
        return m ? { c: columna(m[1]), f: Number(m[2]) } : null;
    }

    // ── Paraules ────────────────────────────────────────────────────────────
    const REF = /^(\$?)([A-Za-z]{1,2})(\$?)([1-9]\d{0,4})(?![\w.À-ÖØ-öø-ÿ(])/;
    const COL = /^(\$?)([A-Za-z]{1,2})\s*:\s*(\$?)([A-Za-z]{1,2})(?![\w.À-ÖØ-öø-ÿ($])/; // A:A, la columna sencera
    function paraules(text) {
        const P = [];
        let i = 1; // el primer caràcter és «=»
        while (i < text.length) {
            const s = text.slice(i);
            let m;
            if ((m = /^\s+/.exec(s))) i += m[0].length;
            else if ((m = COL.exec(s))) {
                P.push({ t: 'cols', a: columna(m[2].toUpperCase()), b: columna(m[4].toUpperCase()), fa: !!m[1], fb: !!m[3], i, n: m[0].length });
                i += m[0].length;
            } else if ((m = REF.exec(s))) {
                P.push({ t: 'ref', c: columna(m[2].toUpperCase()), f: Number(m[4]), ac: !!m[1], af: !!m[3], i, n: m[0].length });
                i += m[0].length;
            } else if ((m = /^(\d+(?:[.,]\d+)?|[.,]\d+)/.exec(s))) {
                P.push({ t: 'num', v: Number(m[0].replace(',', '.')), i });
                i += m[0].length;
            } else if ((m = /^["“”]([^"“”]*)["“”]/.exec(s))) {
                // “així” les escriuen alguns mòbils
                P.push({ t: 'text', v: m[1], i });
                i += m[0].length;
            } else if (/^["“”]/.test(s)) throw new ErrorFormula('cometes');
            else if ((m = /^[A-Za-zÀ-ÖØ-öø-ÿ][\w.À-ÖØ-öø-ÿ]*/.exec(s))) {
                P.push({ t: 'nom', v: m[0].toUpperCase(), i });
                i += m[0].length;
            } else if ((m = /^(<=|>=|<>|[-+*/^&=<>()%;:,]|[−–·×÷])/.exec(s))) {
                P.push({ t: { '−': '-', '–': '-', '·': '*', '×': '*', '÷': '/' }[m[0]] || m[0], i });
                i += m[0].length;
            } else throw new ErrorFormula('caracter', s[0]);
        }
        return P;
    }

    // ── Arbre ───────────────────────────────────────────────────────────────
    function llegeix(text) {
        const P = paraules(text);
        const refs = [];
        let k = 0;
        const ve = t => k < P.length && P[k].t === t;
        const menja = t => ve(t) && P[k++];
        function binari(signes, sota) {
            return () => {
                let a = sota();
                while (k < P.length && signes.includes(P[k].t)) {
                    const o = P[k++].t;
                    a = { t: 'op', o, a, b: sota() };
                }
                return a;
            };
        }
        const potencia = binari(['^'], signe);
        const producte = binari(['*', '/'], potencia);
        const suma = binari(['+', '-'], producte);
        const enllac = binari(['&'], suma);
        const expressio = binari(['=', '<>', '<', '>', '<=', '>='], enllac);
        // el signe lliga més que la potència: −2^2 = 4, com a tots els fulls
        function signe() {
            if (menja('-')) return { t: 'menys', a: signe() };
            if (menja('+')) return signe();
            let a = atom();
            while (menja('%')) a = { t: 'cent', a };
            return a;
        }
        function atom() {
            const p = P[k];
            if (!p) throw new ErrorFormula('falta');
            k++;
            if (p.t === 'num' || p.t === 'text') return p;
            if (p.t === 'cols') {
                const r = { t: 'rang', a: { c: Math.min(p.a, p.b), f: 1 }, b: { c: Math.max(p.a, p.b), f: Infinity } };
                refs.push(r);
                return r;
            }
            if (p.t === 'ref') {
                if (menja(':')) {
                    const q = menja('ref');
                    if (!q) throw new ErrorFormula('rang');
                    const r = { t: 'rang', a: { c: Math.min(p.c, q.c), f: Math.min(p.f, q.f) }, b: { c: Math.max(p.c, q.c), f: Math.max(p.f, q.f) } };
                    refs.push(r);
                    return r;
                }
                const r = { t: 'cel', a: { c: p.c, f: p.f }, b: { c: p.c, f: p.f } };
                refs.push(r);
                return r;
            }
            if (p.t === '(') {
                const a = expressio();
                if (!menja(')')) tanca();
                return a;
            }
            if (p.t === 'nom') {
                if (!menja('(')) {
                    if (p.v === 'CERT' || p.v === 'TRUE') return { t: 'boolea', v: true };
                    if (p.v === 'FALS' || p.v === 'FALSE') return { t: 'boolea', v: false };
                    throw new ErrorFormula(NOMS[p.v] ? 'parentesiFuncio' : 'nom', p.v);
                }
                const nom = NOMS[p.v];
                if (!nom) throw new ErrorFormula('funcio', p.v);
                const args = [];
                if (!menja(')')) {
                    do args.push(expressio());
                    while (menja(';'));
                    if (!menja(')')) tanca();
                }
                const [min, max] = FUNCIONS[nom].args;
                if (args.length < min || args.length > max) throw new ErrorFormula('arguments', p.v);
                return { t: 'fn', nom, args };
            }
            if (p.t === ')') throw new ErrorFormula(k > 1 && P[k - 2].t === '(' ? 'buit' : 'falta');
            throw new ErrorFormula(p.t === ':' ? 'rang' : p.t === ',' ? 'coma' : 'falta');
        }
        /** Aquí hi anava un «)»: si hi ha una altra cosa, digues quina. */
        function tanca() {
            if (k >= P.length) throw new ErrorFormula('parentesi');
            throw new ErrorFormula(P[k].t === ',' ? 'coma' : P[k].t === ':' ? 'rang' : 'seguides');
        }
        if (!P.length) throw new ErrorFormula('nomesIgual');
        const arbre = expressio();
        if (k < P.length) throw new ErrorFormula({ ')': 'sobra', ',': 'coma', ';': 'puntcoma', ':': 'rang' }[P[k].t] || 'seguides');
        return { arbre, refs };
    }

    // ── Funcions ────────────────────────────────────────────────────────────
    const prou = (v, n) => (v.length < n ? err('#DIV/0!') : null);
    const total = v => v.reduce((s, x) => s + x, 0);
    const variancia = v => {
        const m = total(v) / v.length;
        return total(v.map(x => (x - m) ** 2));
    };
    /** f rep la llista de nombres: dels rangs i les cel·les, només els nombres. */
    const FUNCIONS = {
        'SUMA': { args: [1, 99], llista: total },
        'MITJANA': { args: [1, 99], llista: v => prou(v, 1) || total(v) / v.length },
        'MEDIANA': {
            args: [1, 99],
            llista(v) {
                if (!v.length) return err('#NUM!');
                const o = v.slice().sort((a, b) => a - b),
                    m = o.length >> 1;
                return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
            },
        },
        'MODA': {
            args: [1, 99],
            llista(v) {
                const n = new Map();
                v.forEach(x => n.set(x, (n.get(x) || 0) + 1));
                const mes = Math.max(0, ...n.values());
                return mes < 2 ? err('#N/D') : [...n].find(x => x[1] === mes)[0];
            },
        },
        'DESVEST.P': { args: [1, 99], llista: v => prou(v, 1) || Math.sqrt(variancia(v) / v.length) },
        'DESVEST': { args: [1, 99], llista: v => prou(v, 2) || Math.sqrt(variancia(v) / (v.length - 1)) },
        'COMPTA': { args: [1, 99], llista: v => v.length },
        'MÀX': { args: [1, 99], llista: v => (v.length ? Math.max(...v) : 0) },
        'MÍN': { args: [1, 99], llista: v => (v.length ? Math.min(...v) : 0) },
        'PRODUCTE': { args: [1, 99], llista: v => v.reduce((p, x) => p * x, 1) },
        'ARREL': { args: [1, 1], nombres: x => (x < 0 ? err('#NUM!') : Math.sqrt(x)) },
        'ABS': { args: [1, 1], nombres: Math.abs },
        'ARRODONEIX': {
            args: [1, 2],
            nombres(x, d) {
                const k = 10 ** Math.trunc(d || 0);
                return (Math.sign(x) * Math.round(Math.abs(x) * k * (1 + 1e-15))) / k;
            },
        },
        'SI': { args: [2, 3] },
        'COMPTA.SI': { args: [2, 2] },
        'ALEATORI': { args: [0, 0] },
        'ALEATORI.ENTRE': { args: [2, 2] },
    };
    const NOMS = {};
    Object.entries({
        'SUMA': 'SUM',
        'MITJANA': 'AVERAGE PROMEDIO',
        'MEDIANA': 'MEDIAN',
        'MODA': 'MODE MODE.SNGL MODA.UN MODA.UNO',
        'DESVEST.P': 'STDEV.P STDEVP DESVESTP',
        'DESVEST': 'STDEV STDEV.S DESVEST.S DESVEST.M',
        'COMPTA': 'COUNT COMPT CONTAR',
        'MÀX': 'MAX MÁX',
        'MÍN': 'MIN',
        'PRODUCTE': 'PRODUCT PRODUCTO',
        'ARREL': 'SQRT ARRELQ RAIZ',
        'ABS': '',
        'ARRODONEIX': 'ROUND ARROD REDONDEAR',
        'SI': 'IF',
        'COMPTA.SI': 'COUNTIF COMPTASI CONTAR.SI',
        'ALEATORI': 'RAND ALEATORIO',
        'ALEATORI.ENTRE': 'RANDBETWEEN ALEATORIO.ENTRE',
    }).forEach(([nom, altres]) => [nom, ...altres.split(' ')].forEach(x => x && (NOMS[x] = nom)));

    // ── Càlcul ──────────────────────────────────────────────────────────────
    function aNombre(v) {
        if (esErr(v) || typeof v === 'number') return v;
        if (v === null) return 0;
        if (typeof v === 'boolean') return v ? 1 : 0;
        const n = nombre(v);
        return n === null ? err('#VALOR!') : n;
    }
    const aText = v => (v === null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : v === true ? 'CERT' : v === false ? 'FALS' : v);

    function calcula(arbre, dona) {
        const cels = n => dona.rang(n.a, n.b); // els valors de les cel·les no buides
        function val(n) {
            switch (n.t) {
                case 'num':
                case 'text':
                case 'boolea':
                    return n.v;
                case 'cel':
                    return dona(n.a.c, n.a.f);
                case 'rang':
                    return err('#VALOR!'); // un rang sol no és cap nombre
                case 'menys': {
                    const a = aNombre(val(n.a));
                    return esErr(a) ? a : -a;
                }
                case 'cent': {
                    const a = aNombre(val(n.a));
                    return esErr(a) ? a : a / 100;
                }
                case 'op':
                    return operacio(n.o, val(n.a), val(n.b));
                default:
                    return funcio(n);
            }
        }
        function funcio(n) {
            const F = FUNCIONS[n.nom];
            if (F.llista) {
                const v = [];
                for (const a of n.args) {
                    if (a.t === 'cel' || a.t === 'rang') {
                        for (const x of cels(a)) {
                            if (esErr(x)) return x;
                            if (typeof x === 'number') v.push(x);
                        }
                    } else {
                        const x = aNombre(val(a));
                        if (esErr(x)) return x;
                        v.push(x);
                    }
                }
                return F.llista(v);
            }
            if (F.nombres) {
                const v = n.args.map(a => aNombre(val(a)));
                return v.find(esErr) || F.nombres(...v);
            }
            if (n.nom === 'ALEATORI') return dona.atzar();
            if (n.nom === 'ALEATORI.ENTRE') {
                const [a, b] = n.args.map(x => aNombre(val(x)));
                if (esErr(a)) return a;
                if (esErr(b)) return b;
                const [x, y] = [Math.ceil(a), Math.floor(b)];
                return x > y ? err('#NUM!') : x + Math.floor(dona.atzar() * (y - x + 1));
            }
            if (n.nom === 'SI') {
                const c = val(n.args[0]);
                if (esErr(c)) return c;
                if (typeof c === 'string') return err('#VALOR!');
                return c ? val(n.args[1]) : n.args[2] ? val(n.args[2]) : false;
            }
            // COMPTA.SI(rang; criteri)
            const [r, q] = n.args;
            if (r.t !== 'cel' && r.t !== 'rang') return err('#VALOR!');
            const c = val(q);
            if (esErr(c)) return c;
            const m = /^(<=|>=|<>|=|<|>)?(.*)$/.exec(c === null ? '0' : aText(c)), // un criteri buit val 0
                o = m[1] || '=',
                x = nombre(m[2]);
            const conta = signe => cels(r).filter(v => !esErr(v) && (x === null ? operacio(signe, aText(v), m[2]) : typeof v === 'number' && operacio(signe, v, x)) === true).length;
            // «<>» compta tota la resta del rang, també les cel·les buides i els textos
            const caben = (r.b.c - r.a.c + 1) * (r.b.f - r.a.f + 1);
            // "" compta les buides, i "<>", les plenes
            if (!m[2]) {
                const plenes = cels(r).filter(v => v !== null && v !== '').length;
                return o === '<>' ? plenes : o === '=' && Number.isFinite(caben) ? caben - plenes : 0;
            }
            return o === '<>' && Number.isFinite(caben) ? caben - conta('=') : conta(o);
        }
        return val(arbre);
    }
    function operacio(o, a, b) {
        if (esErr(a)) return a;
        if (esErr(b)) return b;
        if (o === '&') return aText(a) + aText(b);
        if ('+-*/^'.includes(o)) {
            const x = aNombre(a),
                y = aNombre(b);
            if (esErr(x)) return x;
            if (esErr(y)) return y;
            if (o === '/' && y === 0) return err('#DIV/0!');
            const r = o === '+' ? x + y : o === '-' ? x - y : o === '*' ? x * y : o === '/' ? x / y : x ** y;
            return Number.isFinite(r) ? r : err('#NUM!');
        }
        // comparacions: una cel·la buida val 0 o «»; un text sempre és més gran que un nombre
        const net = (u, w) => (u === null ? (typeof w === 'string' ? '' : typeof w === 'boolean' ? false : 0) : typeof u === 'string' ? u.toLowerCase() : u);
        const x = net(a, b),
            y = net(b, a),
            ordre = v => ({ number: 0, string: 1, boolean: 2 })[typeof v],
            d = ordre(x) !== ordre(y) ? ordre(x) - ordre(y) : x < y ? -1 : x > y ? 1 : 0;
        return { '=': d === 0, '<>': d !== 0, '<': d < 0, '>': d > 0, '<=': d <= 0, '>=': d >= 0 }[o];
    }

    // ── Text d'una cel·la ───────────────────────────────────────────────────
    /** «1,20», «1.250», «40%», «−3» → nombre; qualsevol altra cosa, null. */
    function nombre(t) {
        const m = /^\s*([-−+]?)(\d{1,3}(?:\.\d{3})+|\d+)?(?:([.,])(\d+))?\s*(%?)\s*$/.exec(String(t));
        if (!m || (m[2] === undefined && m[4] === undefined)) return null;
        const x = Number((m[2] || '0').replace(/\./g, '') + '.' + (m[4] || '0'));
        return ((m[1] === '-' || m[1] === '−' ? -1 : 1) * x) / (m[5] ? 100 : 1);
    }

    // ── Copiar i fixar ──────────────────────────────────────────────────────
    const escriuRef = (c, f, ac, af) => (ac ? '$' : '') + lletra(c) + (af ? '$' : '') + f;
    function trossos(text) {
        try {
            return paraules(text).filter(p => p.t === 'ref' || p.t === 'cols');
        } catch (e) {
            return [];
        }
    }
    /** Les cel·les i els rangs que ja es llegeixen en una fórmula a mig escriure. */
    function rangs(text) {
        let P;
        try {
            P = paraules(text);
        } catch (e) {
            return [];
        }
        const r = [];
        for (let i = 0; i < P.length; i++) {
            const p = P[i],
                q = P[i + 2];
            if (p.t === 'cols') r.push({ t: 'rang', a: { c: Math.min(p.a, p.b), f: 1 }, b: { c: Math.max(p.a, p.b), f: Infinity } });
            else if (p.t === 'ref' && q && q.t === 'ref' && P[i + 1].t === ':') {
                r.push({ t: 'rang', a: { c: Math.min(p.c, q.c), f: Math.min(p.f, q.f) }, b: { c: Math.max(p.c, q.c), f: Math.max(p.f, q.f) } });
                i += 2;
            } else if (p.t === 'ref') r.push({ t: 'cel', a: { c: p.c, f: p.f }, b: { c: p.c, f: p.f } });
        }
        return r;
    }
    function canvia(text, P, nou) {
        let r = '',
            i = 0;
        P.forEach(p => {
            r += text.slice(i, p.i) + nou(p);
            i = p.i + p.n;
        });
        return r + text.slice(i);
    }
    function desplaca(text, dc, df) {
        if (text[0] !== '=') return text;
        return canvia(text, trossos(text), p => {
            if (p.t === 'cols') {
                const [a, b] = [p.fa ? p.a : p.a + dc, p.fb ? p.b : p.b + dc];
                return a < 1 || b < 1 ? '#REF!' : (p.fa ? '$' : '') + lletra(a) + ':' + (p.fb ? '$' : '') + lletra(b);
            }
            const c = p.ac ? p.c : p.c + dc,
                f = p.af ? p.f : p.f + df;
            return c < 1 || f < 1 ? '#REF!' : escriuRef(c, f, p.ac, p.af);
        });
    }
    /** El que fa F4. Torna { text, cursor } o null si al cursor no hi ha cap cel·la.
     *  En dos estats, B1 ↔ $B$1; amb mig, en els quatre d'Excel. Els dos caps d'un rang, alhora. */
    function fixa(text, on, mig) {
        const P = trossos(text).filter(q => q.t === 'ref'),
            k = P.findIndex(q => q.i <= on && on <= q.i + q.n);
        if (k < 0) return null;
        const units = (a, b) => a && b && /^\s*:\s*$/.test(text.slice(a.i + a.n, b.i));
        const L = units(P[k], P[k + 1]) ? [P[k], P[k + 1]] : units(P[k - 1], P[k]) ? [P[k - 1], P[k]] : [P[k]];
        const { ac, af } = P[k];
        const [c, f] = !mig ? [!(ac && af), !(ac && af)] : !ac && !af ? [true, true] : ac && af ? [false, true] : af ? [true, false] : [false, false];
        const nou = L.map(p => escriuRef(p.c, p.f, c, f));
        let r = '',
            i = 0,
            cursor = 0;
        L.forEach((p, j) => {
            r += text.slice(i, p.i) + nou[j];
            i = p.i + p.n;
            cursor = r.length;
        });
        return { text: r + text.slice(i), cursor };
    }
    return { ErrorFormula, NOMS, FUNCIONS, esErr, lletra, columna, nomCel, posicio, llegeix, calcula, nombre, desplaca, fixa, rangs };
});
