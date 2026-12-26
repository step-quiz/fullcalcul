/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: js/motor/full.js
 * ROL: El full: el que hi ha escrit a cada cel·la, el valor de cada una i qui agafa
 *      qui.
 *   new Full(cels, llavor)  cels = { A1: 'Preu', B2: '1,20', D2: '=B2*C2' }
 *   posa(id, text)          llança ErrorFormula si la fórmula no es pot llegir
 *   text(id)  valor(id)  esFormula(id)
 *   agafa(id)               el que fa servir la fórmula: [{ nom, rang, a, b, cels }], cada cosa
 *                           un cop; cels són les cel·les no buides
 *   laFanServir(id)         les fórmules que agafen aquesta cel·la
 *   cicle(id)               ['D2', 'E2', 'D2'] si s'agafa a ella mateixa; si no, null
 *   copia(id, destins)      com estirar el quadradet: les cel·les sense $ també es mouen
 *   sorteja(llavor)         torna a tirar els ALEATORI de tot el full (F9, a Excel)
 * ARQUITECTURA: Després de cada canvi es torna a calcular tot en ordre topològic: primer
 *      les fórmules que no depenen de cap altra. Les que queden, depenen d'elles mateixes
 *      i valen #CICLE!. Amb els fulls d'aquí (unes 30 fórmules, 200 dades) no es nota.
 *      ALEATORI depèn només de la llavor i de la cel·la: la mateixa fórmula a la mateixa
 *      cel·la dona el mateix, i res no canvia si ningú no ho demana. Per això es poden
 *      comparar dos fulls amb atzar.
 * DEPENDÈNCIES: js/motor/formula.js, js/motor/atzar.js
 * ============================================================================
 */
(function (arrel, fabrica) {
    'use strict';
    const node = typeof module === 'object' && module.exports;
    const api = fabrica(node ? require('./formula.js') : arrel.Formula, node ? require('./atzar.js') : arrel.Atzar);
    if (node) module.exports = api;
    else arrel.Full = api;
})(typeof self !== 'undefined' ? self : this, function (Formula, Atzar) {
    'use strict';
    const { posicio, nomCel, nombre } = Formula;
    const dins = (p, r) => p.c >= r.a.c && p.c <= r.b.c && p.f >= r.a.f && p.f <= r.b.f;

    class Full {
        constructor(cels, llavor) {
            this.C = new Map(); // id → { text, c, f, arbre, refs, v }
            this.llavor = llavor || 1;
            Object.entries(cels || {}).forEach(([id, t]) => this._escriu(id, t));
            this._calcula();
        }
        _escriu(id, text) {
            const t = String(text).trim();
            if (!t) return void this.C.delete(id);
            const x = Object.assign({ text: t }, posicio(id));
            if (t[0] === '=') Object.assign(x, Formula.llegeix(t));
            else x.v = nombre(t) === null ? t : nombre(t);
            this.C.set(id, x);
        }
        posa(id, text) {
            this._escriu(id, text);
            this._calcula();
        }
        text(id) {
            const x = this.C.get(id);
            return x ? x.text : '';
        }
        valor(id) {
            const x = this.C.get(id);
            return x ? x.v : null;
        }
        esFormula(id) {
            const x = this.C.get(id);
            return !!x && !!x.arbre;
        }
        cels() {
            return Object.fromEntries([...this.C].map(([id, x]) => [id, x.text]));
        }
        clona(canvis) {
            return new Full(Object.assign(this.cels(), canvis || {}), this.llavor);
        }
        sorteja(llavor) {
            this.llavor = llavor;
            this._calcula();
        }

        // ── Qui agafa qui ───────────────────────────────────────────────────
        agafa(id) {
            const x = this.C.get(id);
            return x && x.refs ? this.resum(x.refs) : [];
        }
        /** El mateix, per a una fórmula a mig escriure: resum(Formula.rangs(text)). */
        resum(refs) {
            const vistos = new Map();
            refs.forEach(r => {
                const nom = r.t === 'cel' ? nomCel(r.a.c, r.a.f) : r.b.f === Infinity ? `${Formula.lletra(r.a.c)}:${Formula.lletra(r.b.c)}` : `${nomCel(r.a.c, r.a.f)}:${nomCel(r.b.c, r.b.f)}`;
                if (!vistos.has(nom)) vistos.set(nom, { nom, rang: r.t === 'rang', a: r.a, b: r.b, cels: [...this.C].filter(([, y]) => dins(y, r)).map(([k]) => k) });
            });
            return [...vistos.values()];
        }
        _depen(x, y) {
            return x.refs.some(r => dins(y, r));
        }
        laFanServir(id) {
            const p = posicio(id);
            return [...this.C].filter(([, x]) => x.refs && this._depen(x, p)).map(([k]) => k);
        }
        cicle(id) {
            const F = [...this.C].filter(([, x]) => x.refs);
            const vist = new Set();
            const cerca = (k, cami) => {
                for (const [q, y] of F) {
                    if (!this._depen(this.C.get(k), y)) continue;
                    if (q === id) return [...cami, q];
                    if (vist.has(q)) continue;
                    vist.add(q);
                    const r = cerca(q, [...cami, q]);
                    if (r) return r;
                }
                return null;
            };
            return this.esFormula(id) ? cerca(id, [id]) : null;
        }

        // ── Càlcul ──────────────────────────────────────────────────────────
        _calcula() {
            const F = [...this.C.values()].filter(x => x.refs);
            const surten = new Map(F.map(x => [x, F.filter(y => this._depen(y, x))])); // qui espera x
            const falten = new Map(F.map(x => [x, 0]));
            surten.forEach(L => L.forEach(y => falten.set(y, falten.get(y) + 1)));
            const dona = (c, f) => this.valor(nomCel(c, f));
            dona.rang = (a, b) => [...this.C.values()].filter(y => dins(y, { a, b })).map(y => y.v);
            let g = null; // el generador de la cel·la que s'està calculant
            dona.atzar = () => g.real();
            const cua = F.filter(x => !falten.get(x));
            const fets = new Set();
            while (cua.length) {
                const x = cua.shift();
                g = Atzar.crea(`${this.llavor}:${nomCel(x.c, x.f)}`);
                x.v = Formula.calcula(x.arbre, dona);
                if (x.v === null) x.v = 0; // =B9 amb B9 buida val 0
                fets.add(x);
                surten.get(x).forEach(y => {
                    falten.set(y, falten.get(y) - 1);
                    if (!falten.get(y)) cua.push(y);
                });
            }
            F.forEach(x => fets.has(x) || (x.v = { err: '#CICLE!' }));
        }

        copia(id, destins) {
            const o = posicio(id),
                t = this.text(id);
            destins.forEach(d => {
                const p = posicio(d);
                this._escriu(d, Formula.desplaca(t, p.c - o.c, p.f - o.f));
            });
            this._calcula();
        }
    }
    return Full;
});
