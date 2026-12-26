/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: js/ui/graella.js
 * ROL: El full a la pantalla: la taula de cel·les, la cel·la triada, els colors del que
 *      agafa una fórmula i el quadradet que s'estira per copiar.
 *   munta(repte, op) → {
 *     node,
 *     pinta(full, formules)   escriu tots els valors (o les fórmules)
 *     tria(id, enfoca)        marca la cel·la i l'ensenya
 *     colors(llista)          llista = [{ a, b }]: la primera, blava; la segona, taronja…
 *     edita(si)               contorn discontinu mentre s'escriu
 *     copiable(si)            ensenya o amaga el quadradet
 *   }
 *   op: quanToca(id)  quanAbans(e, id)  quanPassa(id)  quanEstira(id)  quanTecla(e)
 *       limit()  fins on es veu el full, en píxels de la finestra (a sota hi ha el teclat)
 * ARQUITECTURA: Una <table> amb role="grid" i un sol element amb tabindex 0. Les amplades
 *      van a <col width>, perquè la CSP no deixa posar cap atribut style.
 * DEPENDÈNCIES: js/ui/comu.js, js/ui/textos.js, js/motor/formula.js
 * ============================================================================
 */
(function () {
    'use strict';
    const { el } = window.Comu;
    const T = window.Textos;
    const { lletra, nomCel, posicio, esErr } = window.Formula;

    /** 6.6 → «6,60» amb 2 decimals; 0.48 → «48 %» amb '0%'; sense format, fins a 4 decimals i sense
     *  zeros de més. Punt als milers: 2023.5 → «2.023,50». */
    function mostra(v, decimals) {
        if (v === null) return '';
        if (esErr(v)) return v.err;
        if (v === true) return 'CERT';
        if (v === false) return 'FALS';
        if (typeof v !== 'number') return v;
        const cent = typeof decimals === 'string', // '0%'
            t = decimals === undefined ? String(Number(v.toFixed(4))) : (cent ? 100 * v : v).toFixed(parseInt(decimals, 10)),
            [enters, resta] = t.split('.');
        return enters.replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace('-', '−') + (resta ? ',' + resta : '') + (cent ? '\u00a0%' : '');
    }

    function munta(repte, op) {
        const C = repte.columnes.length;
        const cels = new Map();
        const cos = el('tbody', {});
        for (let f = 1; f <= repte.files; f++) {
            const fila = el('tr', {}, el('th', { scope: 'row' }, String(f)));
            for (let c = 1; c <= C; c++) {
                const id = nomCel(c, f);
                const td = el('td', { 'role': 'gridcell', 'data-c': id, 'tabindex': -1, 'class': repte.fixes.includes(id) ? 'fixa' : null });
                cels.set(id, td);
                fila.append(td);
            }
            cos.append(fila);
        }
        const taula = el(
            'table',
            { 'class': 'full', 'role': 'grid', 'aria-label': T.full },
            el('colgroup', {}, el('col', { width: 36 }), repte.columnes.map(w => el('col', { width: w }))),
            el('thead', {}, el('tr', {}, el('th', {}, ''), repte.columnes.map((_, i) => el('th', { scope: 'col' }, lletra(i + 1))))),
            cos
        );
        const nansa = el('span', { 'class': 'nansa', 'aria-hidden': 'true', 'title': T.nansa });
        const node = el('div', { class: 'finestra' + (repte.llarg ? ' llarga' : '') }, taula);
        let triada = null,
            estira = null;

        const sota = e => {
            const x = e.target.closest ? e.target.closest('td') : null;
            return x && node.contains(x) ? x.dataset.c : null;
        };
        // abans que el focus canviï: qui mana pot dir que no (preventDefault)
        taula.addEventListener('mousedown', e => sota(e) && !e.target.closest('.nansa') && op.quanAbans(e, sota(e)));
        taula.addEventListener('mouseover', e => e.buttons === 1 && !estira && sota(e) && op.quanPassa(sota(e)));
        taula.addEventListener('click', e => sota(e) && !e.target.closest('.nansa') && op.quanToca(sota(e)));
        taula.addEventListener('keydown', op.quanTecla);

        // ── Estirar per copiar: cap avall i, si el repte ho diu (dreta), cap a la dreta ──
        // La fila surt de l'alçada del dit, encara que en aquell punt hi hagi el teclat a sobre.
        const fins = (x, y) => {
            const a = cos.rows[0].getBoundingClientRect(),
                p = posicio(triada),
                f = Math.min(repte.files, 1 + Math.floor((y - a.top) / a.height));
            let c = p.c;
            if (repte.dreta) while (c < C && x > cels.get(nomCel(c, 1)).getBoundingClientRect().right) c++;
            const avall = (f - p.f) * a.height,
                dreta = c > p.c ? x - cels.get(triada).getBoundingClientRect().right : 0;
            return dreta > avall ? nomCel(c, p.f) : f > p.f ? nomCel(p.c, f) : null;
        };
        /** Mentre s'estira a prop de la vora de baix, el full (o la pàgina) es va desplaçant. */
        function empeny() {
            if (!estira) return;
            const { x, y } = estira,
                caixa = node.getBoundingClientRect();
            if (repte.llarg && y > caixa.bottom - 26) node.scrollTop += 5;
            else if (y > op.limit() - 26 && caixa.bottom > op.limit()) window.scrollBy(0, 5);
            ombra((estira.fins = fins(x, y)));
            requestAnimationFrame(empeny);
        }
        const ombra = id => {
            const [a, b] = id ? [posicio(triada), posicio(id)] : [];
            cels.forEach((td, k) => {
                const p = posicio(k);
                td.classList.toggle('desti', !!id && k !== triada && p.c >= a.c && p.c <= b.c && p.f >= a.f && p.f <= b.f);
            });
        };
        nansa.addEventListener('pointerdown', e => {
            e.preventDefault();
            estira = { fins: null, x: e.clientX, y: e.clientY };
            nansa.setPointerCapture(e.pointerId);
            requestAnimationFrame(empeny);
        });
        nansa.addEventListener('pointermove', e => estira && Object.assign(estira, { x: e.clientX, y: e.clientY }));
        ['pointerup', 'pointercancel'].forEach(t =>
            nansa.addEventListener(t, e => {
                const id = estira && t === 'pointerup' ? fins(e.clientX, e.clientY) : null;
                estira = null;
                ombra(null);
                if (id) op.quanEstira(id);
            })
        );

        return {
            node,
            pinta(full, formules) {
                cels.forEach((td, id) => {
                    const v = full.valor(id),
                        t = full.text(id),
                        f = full.esFormula(id);
                    // les dades, tal com s'han escrit; els resultats, amb els decimals del repte
                    const text = !t ? '' : f ? (formules ? t : mostra(v, repte.decimals[id.replace(/\d+/, '')])) : t;
                    let n = td.firstChild;
                    if (!n || n.nodeType !== 3) td.prepend((n = document.createTextNode('')));
                    if (n.data !== text) n.data = text;
                    td.classList.toggle('nombre', typeof v === 'number' && !(f && formules));
                    td.classList.toggle('error', esErr(v));
                    td.classList.toggle('formula', f && formules);
                    td.setAttribute('aria-label', T.cel(id, text || T.buida));
                });
            },
            tria(id, enfoca) {
                if (triada) {
                    const a = cels.get(triada);
                    a.classList.remove('triada', 'editant');
                    a.tabIndex = -1;
                    a.removeAttribute('aria-selected');
                }
                triada = id;
                const td = cels.get(id);
                td.classList.add('triada');
                td.tabIndex = 0;
                td.setAttribute('aria-selected', 'true');
                if (enfoca) td.focus({ preventScroll: true });
                // que es vegi, però sense moure la pàgina
                const cap = taula.tHead.offsetHeight,
                    y = td.offsetTop;
                if (y - cap < node.scrollTop) node.scrollTop = y - cap;
                else if (y + td.offsetHeight > node.scrollTop + node.clientHeight) node.scrollTop = y + td.offsetHeight - node.clientHeight + 4;
            },
            colors(llista) {
                cels.forEach((td, id) => {
                    const p = posicio(id);
                    const k = llista.findIndex(r => p.c >= r.a.c && p.c <= r.b.c && p.f >= r.a.f && p.f <= r.b.f);
                    [0, 1, 2, 3].forEach(i => td.classList.toggle('c' + i, k >= 0 && k % 4 === i));
                });
            },
            edita: si => triada && cels.get(triada).classList.toggle('editant', si),
            copiable(si) {
                if (si) cels.get(triada).append(nansa);
                else nansa.remove();
            },
        };
    }
    window.Graella = { munta, mostra };
})();
