/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: js/ui/grafics.js
 * ROL: El gràfic que surt a sota del full, a mesura que s'hi calculen els nombres.
 *   munta({ tipus, noms, valors, limits }) → { node, pinta(full) }
 *     tipus    'sectors', 'barres' o 'histograma'
 *     noms     ['C2', 'C3'…]: les cel·les amb el nom de cada tros (histograma: limits)
 *     valors   ['D2', 'D3'…]
 * ARQUITECTURA: SVG de 330 d'ample; els colors, a css/web.css. Sota el gràfic es diu quines
 *      cel·les agafa, com a la radiografia. Cada tros porta el seu nombre: no depèn del color.
 * DEPENDÈNCIES: js/ui/comu.js, js/ui/textos.js, js/ui/graella.js
 * ============================================================================
 */
(function () {
    'use strict';
    const { el, svg, frase } = window.Comu;
    const T = window.Textos.grafic;
    const { mostra } = window.Graella;
    const W = 330;
    const de = v => (v.length > 1 ? `${v[0]}:${v[v.length - 1]}` : v[0]);
    const text = (x, y, t, classe, ancora) => svg('text', { x, y, 'class': classe || 'num', 'text-anchor': ancora || 'middle' }, String(t));

    /** Un cercle repartit, començant a dalt. La llista de noms i percentatges, al costat. */
    function sectors(noms, v) {
        const total = v.reduce((a, b) => a + b, 0),
            [X, Y, R] = [92, 92, 80];
        let a = 0;
        const punt = t => `${(X + R * Math.sin(2 * Math.PI * t)).toFixed(2)} ${(Y - R * Math.cos(2 * Math.PI * t)).toFixed(2)}`;
        const tall = (x, i) => {
            const b = a + x / total,
                d = `M${X} ${Y}L${punt(a)}A${R} ${R} 0 ${b - a > 0.5 ? 1 : 0} 1 ${punt(b)}Z`;
            a = b;
            if (!x) return null;
            return x === total ? svg('circle', { class: 's' + i, cx: X, cy: Y, r: R }) : svg('path', { class: 's' + i, d });
        };
        return svg(
            'svg',
            { viewBox: `0 0 ${W} 184` },
            v.map(tall),
            noms.map((n, i) => [svg('rect', { class: 's' + i, x: 196, y: 38 + 30 * i, width: 15, height: 15, rx: 3 }), text(219, 51 + 30 * i, `${n}: ${mostra(v[i] / total, '0%')}`, 'num', 'start')])
        );
    }
    /** Barres separades, amb el nom a sota de cada una; o juntes, amb els límits a sota (histograma). */
    function barres(noms, v, limits) {
        const [BASE, ALT] = [142, 116],
            n = v.length,
            marge = limits ? 22 : 0,
            C = (W - 2 * marge) / n,
            aire = limits ? 0 : 3,
            mes = Math.max(...v);
        return svg(
            'svg',
            { viewBox: `0 0 ${W} 166` },
            v.map((x, i) => {
                const h = (ALT * x) / mes,
                    [x0, x1, y] = [marge + i * C + aire, marge + (i + 1) * C - aire, BASE - h],
                    r = Math.min(4, h);
                return [
                    svg('path', { class: 'columna', d: `M${x0} ${BASE}V${y + r}Q${x0} ${y} ${x0 + r} ${y}H${x1 - r}Q${x1} ${y} ${x1} ${y + r}V${BASE}Z` }),
                    text((x0 + x1) / 2, y - 5, x),
                    limits ? null : text((x0 + x1) / 2, BASE + 17, noms[i], 'num suau'),
                ];
            }),
            svg('line', { class: 'eix', x1: 0, x2: W, y1: BASE, y2: BASE }),
            limits ? limits.map((l, i) => text(marge + i * C, BASE + 17, mostra(l), 'num suau')) : null
        );
    }

    function munta(g) {
        const node = el('figure', { class: 'grafic' });
        function pinta(full) {
            const v = g.valors.map(id => full.valor(id)),
                bons = v.map(x => (typeof x === 'number' && x >= 0 ? x : 0)),
                noms = (g.noms || g.valors).map(id => mostra(full.valor(id)));
            // els sectors, només quan hi són tots: un cercle amb la meitat dels trossos enganyaria
            const llest = bons.some(x => x > 0) && (g.tipus !== 'sectors' || v.every(x => typeof x === 'number'));
            let dibuix = el('p', { class: 'espera' }, T.espera(de(g.valors)));
            if (llest) {
                dibuix = g.tipus === 'sectors' ? sectors(noms, bons) : barres(noms, bons, g.limits);
                dibuix.setAttribute('role', 'img');
                const nom = i => (g.limits ? T.tram(mostra(g.limits[i]), mostra(g.limits[i + 1])) : noms[i]);
                dibuix.setAttribute('aria-label', bons.map((x, i) => `${nom(i)}: ${mostra(x)}`).join('; '));
            }
            node.replaceChildren(dibuix, el('figcaption', {}, frase(T.agafa((g.noms ? [de(g.noms)] : []).concat(de(g.valors))))));
        }
        return { node, pinta };
    }
    window.Grafics = { munta };
})();
