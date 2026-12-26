/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: js/ui/app.js
 * ROL: El controlador: la portada i cada repte. A dins d'un repte hi ha el full, la barra
 *      on s'escriu, la radiografia (d'on surt el nombre de la cel·la triada), el gràfic, si
 *      n'hi ha, el teclat i «Comprova». Desa fullcalcul:v1:estat = { versio: 1, fets, fulls,
 *      prediccio, llavors }; de cada full, només les cel·les que l'alumne ha canviat.
 * ARQUITECTURA: S'escriu sempre a la barra, com a Excel. Mentre s'escriu una fórmula, si al
 *      cursor hi pot anar una cel·la, tocar-ne una l'hi posa (i tocar-ne una altra la canvia);
 *      si no, s'accepta el que hi ha i es tria la nova. A diferència d'Excel, Enter no baixa:
 *      la cel·la continua triada, i se'n veu la radiografia.
 * DEPENDÈNCIES: tots els altres scripts (vegeu l'ordre a index.html).
 * ============================================================================
 */
(function () {
    'use strict';
    const { $, el, frase, avis, anuncia, llegeix, desa, escriu } = window.Comu;
    const { Formula: F, Full, Reptes: R, Graella, Grafics, Textos: T } = window;
    const CLAU = 'fullcalcul:v1:estat';
    const tactil = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    const E = { versio: 1, fets: {}, fulls: {}, prediccio: {}, llavors: {} };
    const llavorNova = () => (window.crypto && crypto.getRandomValues ? 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 1e9 : 1 + (Date.now() % 1e9));
    {
        const o = llegeix(CLAU);
        if (o && o.versio === 1)
            R.LLISTA.forEach(r => {
                const canvis = o.fulls && o.fulls[r.id];
                if (canvis && typeof canvis === 'object')
                    try {
                        const bons = Object.fromEntries(Object.entries(canvis).filter(([id, t]) => F.posicio(id) && !r.fixes.includes(id) && typeof t === 'string' && t.length <= 120));
                        new Full(Object.assign({}, r.dades, bons)); // que es pugui llegir
                        E.fulls[r.id] = bons;
                    } catch (e) {
                        // una fórmula desada que no es pot llegir: el full comença de nou
                    }
                if (o.fets && o.fets[r.id] === true) E.fets[r.id] = true;
                if (o.prediccio && Number.isInteger(o.prediccio[r.id])) E.prediccio[r.id] = o.prediccio[r.id];
                if (o.llavors && Number.isInteger(o.llavors[r.id]) && o.llavors[r.id] > 0) E.llavors[r.id] = o.llavors[r.id];
            });
        // cada alumne, els seus daus; queden desats amb el primer canvi
        R.LLISTA.filter(r => r.atzar && !E.llavors[r.id]).forEach(r => (E.llavors[r.id] = llavorNova()));
    }
    const guarda = () => desa(CLAU, E);
    /** «D1, D2 i D3» */
    const llista = v => (v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' i ' + v[v.length - 1]);

    // ── Marc comú ───────────────────────────────────────────────────────────
    let vist = false;
    function mostra(nom, ...nodes) {
        const cos = $('cos');
        cos.replaceChildren(...nodes.flat(Infinity).filter(Boolean));
        $('torna').hidden = !nom;
        $('nom').textContent = nom || T.titol;
        window.scrollTo(0, 0);
        const t = cos.querySelector('h1');
        if (t && vist) t.focus({ preventScroll: true });
        vist = true;
    }
    const boto = (text, quan, classe) => el('button', { type: 'button', class: 'boto ' + (classe || ''), onclick: quan }, text);
    const botoText = (text, quan) => el('button', { type: 'button', class: 'boto-text', onclick: quan }, text);
    const p = (text, classe) => el('p', { class: classe }, frase(text.replace(/ %/g, '\u00a0%')));

    function portada() {
        const targa = r =>
            el(
                'li',
                {},
                el(
                    'button',
                    { type: 'button', class: 'targa', onclick: () => navega(r.id) },
                    el('span', { class: 'ordre' }, String(R.LLISTA.indexOf(r) + 1)),
                    el('span', {}, T.reptes[r.id].nom),
                    E.fets[r.id] ? el('em', {}, '✓', el('span', { class: 'sr' }, ' ' + T.inici.fet)) : null
                )
            );
        mostra(
            null,
            el('h1', { tabindex: -1 }, T.inici.titol),
            p(T.inici.lema),
            Object.entries(T.blocs).map(([id, nom]) => [el('h2', { class: 'bloc' }, nom), el('ol', { class: 'targes' }, R.LLISTA.filter(r => r.bloc === id).map(targa))])
        );
    }

    /** Frases per triar. bona = null: és una predicció i val qualsevol. */
    function pregunta(text, opcions, errors, bona, quanMal, quanBe) {
        const caixa = el('div', { class: 'opcions' });
        opcions.forEach((o, i) =>
            caixa.append(
                el(
                    'button',
                    {
                        type: 'button',
                        class: 'opcio',
                        onclick(ev) {
                            if (caixa.classList.contains('fet')) return;
                            const be = bona === null || i === bona;
                            ev.currentTarget.classList.add(be ? 'be' : 'mal');
                            if (!be) return quanMal(errors[i]);
                            caixa.classList.add('fet');
                            quanBe(i);
                        },
                    },
                    o
                )
            )
        );
        return [p(text, 'pregunta'), caixa];
    }

    // ── Un repte ────────────────────────────────────────────────────────────
    const TECLES = [
        ['=', '7', '8', '9', '(', ')', '$', '⌫'],
        [':', '4', '5', '6', '*', '/', ';', ','],
        ['0', '1', '2', '3', '+', '−', '✓'],
    ].flat();

    function obre(r) {
        const t = T.reptes[r.id];
        if (r.errada && E.prediccio[r.id] === undefined) return abans(r, t);

        let full = new Full(Object.assign({}, r.dades, E.fulls[r.id]), E.llavors[r.id]),
            sel = null,
            edita = null, // el text d'abans de començar a escriure; null: no s'està escrivint
            darrera = null, // [inici, final] de l'última cel·la posada tocant-la
            arrossega = null,
            formules = false,
            hist = [];

        const caixa = el('div', { class: 'avis' });
        const di = (tipus, text) => {
            avis(caixa, tipus, text ? frase(text.replace(/ %/g, '\u00a0%')) : null);
            anuncia(caixa.textContent);
            if (text) caixa.scrollIntoView({ block: 'nearest' });
        };
        const quina = el('label', { class: 'quina', for: 'barra' });
        const barra = el('input', { 'id': 'barra', 'class': 'camp', 'type': 'text', 'inputmode': tactil ? 'none' : 'text', 'autocomplete': 'off', 'autocapitalize': 'none', 'spellcheck': 'false', 'maxlength': 120 });
        const radio = el('p', { 'class': 'radio', 'aria-live': 'polite' });
        const bCopia = ['avall', 'dreta'].map(on => boto('', () => copia(R.finsOn(full, sel, r)[on]), 'segon curt'));
        const grafic = r.grafic ? Grafics.munta(r.grafic) : null;
        const bFormules = boto(T.boto.formules, () => {
            formules = !formules;
            bFormules.setAttribute('aria-pressed', String(formules));
            pinta();
        }, 'segon curt');
        bFormules.setAttribute('aria-pressed', 'false');
        const bDesfes = el('button', { 'type': 'button', 'class': 'boto segon curt icona', 'aria-label': T.boto.desfes, 'title': T.boto.desfes, 'onclick': desfes }, '↶');
        const accions = el('div', {});
        function pinta() {
            graella.pinta(full, formules);
            if (grafic) grafic.pinta(full);
        }

        const graella = Graella.munta(r, {
            quanAbans(e, id) {
                if (!esperaCel()) return;
                e.preventDefault(); // la barra no perd el focus
                arrossega = id;
            },
            quanPassa(id) {
                if (!arrossega || id === arrossega || edita === null) return;
                const [a, b] = [F.posicio(arrossega), F.posicio(id)];
                posaCel(F.nomCel(Math.min(a.c, b.c), Math.min(a.f, b.f)) + ':' + F.nomCel(Math.max(a.c, b.c), Math.max(a.f, b.f)));
            },
            quanToca(id) {
                arrossega = null;
                if (esperaCel()) return posaCel(id);
                if (accepta()) tria(id, true);
            },
            quanEstira: copia,
            limit: () => Math.min(window.innerHeight, tactil ? moll.getBoundingClientRect().top : Infinity),
            quanTecla,
        });

        // ── Triar i mirar ───────────────────────────────────────────────────
        function tria(id, enfoca) {
            sel = id;
            graella.tria(id, enfoca);
            quina.textContent = id;
            barra.setAttribute('aria-label', T.barra(id));
            barra.value = full.text(id);
            mira();
        }
        /** Què hi ha a dins d'una cel·la o d'un rang. */
        function contingut(x) {
            if (!x.rang) {
                if (!full.text(x.nom)) return T.buida;
                const v = full.valor(x.nom);
                return typeof v === 'string' ? T.agafa.text : full.esFormula(x.nom) ? Graella.mostra(v) : full.text(x.nom);
            }
            const n = x.cels.filter(id => typeof full.valor(id) === 'number').length,
                caben = (x.b.c - x.a.c + 1) * (x.b.f - x.a.f + 1);
            return T.agafa.nombres(n, x.cels.length - n, Number.isFinite(caben) ? caben - x.cels.length : 0);
        }
        const xip = (x, i) => el('span', { class: 'xip c' + (i % 4) }, el('b', {}, x.nom), ' ' + contingut(x));
        /** La radiografia de la cel·la triada, o de la fórmula que s'està escrivint. */
        function mira() {
            const escrivint = edita !== null;
            const L = escrivint ? (barra.value.trim()[0] === '=' ? full.resum(F.rangs(barra.value)) : []) : full.agafa(sel);
            graella.colors(L);
            graella.edita(escrivint);
            const v = full.valor(sel);
            let nodes = [];
            if (L.length) nodes = [T.agafa.agafa(sel), ...L.map(xip)];
            else if (escrivint) nodes = [];
            else if (full.esFormula(sel)) nodes = [T.agafa.res(sel)];
            else if (full.text(sel) && !r.fixes.includes(sel)) {
                const qui = full.laFanServir(sel);
                nodes = [qui.length ? T.agafa.servir(sel, llista(qui), qui.length > 1) : T.agafa.ningu(sel)];
            }
            if (!escrivint && F.esErr(v) && T.valors[v.err]) nodes.push(el('span', { class: 'perque' }, T.valors[v.err]));
            radio.replaceChildren(...nodes);
            const fins = escrivint || !full.esFormula(sel) || r.fixes.includes(sel) ? {} : R.finsOn(full, sel, r);
            bCopia.forEach((b, i) => {
                const id = i ? fins.dreta : fins.avall;
                b.hidden = !id;
                if (id) b.textContent = T.copia(id);
            });
            graella.copiable(!escrivint && !!full.text(sel) && !r.fixes.includes(sel));
            bDesfes.disabled = !hist.length;
        }
        function canviat(abansDelCanvi) {
            hist.push(abansDelCanvi);
            if (hist.length > 60) hist.shift();
            deso();
            pinta();
        }
        function deso() {
            const ara = full.cels();
            E.fulls[r.id] = Object.fromEntries([...new Set([...Object.keys(ara), ...Object.keys(r.dades)])].filter(id => (ara[id] || '') !== (r.dades[id] || '')).map(id => [id, ara[id] || '']));
            guarda();
        }

        // ── Escriure ────────────────────────────────────────────────────────
        function comenca(text) {
            if (r.fixes.includes(sel)) {
                di('info', T.fixa);
                barra.blur();
                return false;
            }
            if (edita === null) edita = full.text(sel);
            darrera = null;
            if (text !== undefined) barra.value = text;
            di();
            mira();
            return true;
        }
        function acabaDescriure() {
            edita = darrera = arrossega = null;
            barra.value = full.text(sel);
            mira();
        }
        function accepta() {
            if (edita === null) return true;
            const text = barra.value.trim();
            if (text !== edita) {
                const abansDelCanvi = full.cels();
                try {
                    full.posa(sel, text);
                } catch (e) {
                    if (!e.codi) throw e;
                    di('mal', T.formula[e.codi](e.que));
                    barra.focus({ preventScroll: true });
                    return false;
                }
                canviat(abansDelCanvi);
            }
            di();
            acabaDescriure();
            return true;
        }
        function esborra() {
            if (r.fixes.includes(sel)) return di('info', T.fixa);
            if (!full.text(sel)) return;
            const abansDelCanvi = full.cels();
            full.posa(sel, '');
            canviat(abansDelCanvi);
            acabaDescriure();
        }
        function desfes() {
            if (edita !== null) return acabaDescriure();
            if (!hist.length) return;
            full = new Full(hist.pop(), full.llavor);
            deso();
            pinta();
            di();
            tria(sel);
        }
        function copia(fins) {
            if (!fins || !accepta()) return;
            const a = F.posicio(sel),
                b = F.posicio(fins),
                tots = b.f === a.f ? Array.from({ length: b.c - a.c }, (_, i) => F.nomCel(a.c + 1 + i, a.f)) : R.files(F.lletra(a.c), a.f + 1, b.f),
                destins = tots.filter(id => !r.fixes.includes(id));
            if (!destins.length) return;
            const abansDelCanvi = full.cels();
            full.copia(sel, destins);
            canviat(abansDelCanvi);
            mira();
            di('info', T.copiat(destins[0], destins[destins.length - 1]));
        }

        // ── Tocar cel·les mentre s'escriu una fórmula ───────────────────────
        function esperaCel() {
            if (edita === null || barra.value.trim()[0] !== '=') return false;
            return !!darrera || /[=(;:+\-−–*·×/÷^&<>]$/.test(barra.value.slice(0, barra.selectionStart).trimEnd());
        }
        function posaCel(nom) {
            const [i, j] = darrera || [barra.selectionStart, barra.selectionEnd];
            barra.value = barra.value.slice(0, i) + nom + barra.value.slice(j);
            darrera = [i, i + nom.length];
            barra.focus({ preventScroll: true });
            barra.setSelectionRange(darrera[1], darrera[1]);
            mira();
        }

        // ── Teclat propi, teclat de debò ────────────────────────────────────
        function prem(k) {
            if (k === '✓') {
                if (!accepta()) return;
                barra.blur(); // si no, tocar la barra per corregir la fórmula no tornaria a començar
                return graella.tria(sel, !tactil); // i torna a ensenyar la cel·la
            }
            if (k === '⌫' && edita === null) return esborra();
            if (edita === null && !comenca('')) return;
            if (k === '$') {
                const f = F.fixa(barra.value, barra.selectionStart, r.dreta);
                if (f) {
                    barra.value = f.text;
                    barra.focus({ preventScroll: true });
                    barra.setSelectionRange(f.cursor, f.cursor);
                    darrera = null;
                    return mira();
                }
            }
            const funcio = !!F.NOMS[k];
            if (k === '⌫') escriu(barra, { acc: 'esborra' });
            else escriu(barra, { t: (funcio && !barra.value ? '=' : '') + k + (funcio ? '(' : '') });
        }
        barra.addEventListener('focus', () => edita === null && comenca());
        barra.addEventListener('pointerdown', () => (darrera = null));
        barra.addEventListener('input', () => {
            if (edita === null) comenca();
            darrera = null;
            di();
            mira();
        });
        barra.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                if (accepta()) graella.tria(sel, true);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                di();
                acabaDescriure();
                graella.tria(sel, true);
            } else if (e.key === 'F4') {
                e.preventDefault();
                prem('$');
            } else if (e.key.startsWith('Arrow')) darrera = null;
        });
        /** Amb el focus al full: moure's, escriure directament, esborrar, desfer. */
        function quanTecla(e) {
            const { c, f } = F.posicio(sel);
            const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], PageUp: [0, -8], PageDown: [0, 8] }[e.key];
            if (d) {
                e.preventDefault();
                let [x, y] = [c + d[0], f + d[1]];
                // Ctrl i una fletxa: fins a l'última cel·la plena
                if ((e.ctrlKey || e.metaKey) && d[1]) {
                    y = f;
                    while (y + d[1] >= 1 && y + d[1] <= r.files && full.text(F.nomCel(c, y + d[1]))) y += d[1];
                }
                return void (accepta() && tria(F.nomCel(Math.max(1, Math.min(r.columnes.length, x)), Math.max(1, Math.min(r.files, y))), true));
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                return desfes();
            }
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                return esborra();
            }
            const lletra = e.key.length === 1;
            if (!lletra && e.key !== 'Enter' && e.key !== 'F2') return;
            e.preventDefault();
            if (!comenca(lletra ? e.key : undefined)) return;
            barra.focus({ preventScroll: true });
            barra.setSelectionRange(barra.value.length, barra.value.length);
        }

        const teclat = el(
            'div',
            { class: 'tecles', role: 'group', 'aria-label': 'Teclat' },
            TECLES.map(k => el('button', { 'type': 'button', 'class': k === '✓' ? 'accepta' : null, 'aria-label': { '⌫': T.boto.esborra, '✓': T.boto.accepta }[k], 'onpointerdown': e => e.preventDefault(), 'onmousedown': e => e.preventDefault(), 'onclick': () => prem(k) }, k))
        );
        const xips = r.funcions.length ? el('div', { class: 'funcions' }, r.funcions.map(k => el('button', { type: 'button', onmousedown: e => e.preventDefault(), onclick: () => prem(k) }, k))) : null;
        // el teclat del mòbil només surt si es demana: taparia el full
        const lletres = tactil
            ? el(
                  'button',
                  {
                      'type': 'button',
                      'class': 'boto segon curt icona',
                      'aria-label': T.boto.teclat,
                      'onclick'() {
                          barra.setAttribute('inputmode', 'text');
                          barra.blur();
                          barra.focus();
                      },
                  },
                  T.boto.lletres
              )
            : null;

        const moll = el('div', { class: 'moll' }, el('div', { class: 'eines' }, bFormules, bDesfes, lletres, bCopia), xips, teclat);
        /** F9, a Excel: tots els nombres a l'atzar, un altre cop. */
        const bTira = r.atzar
            ? boto(
                  T.boto.tira,
                  () => {
                      if (!accepta()) return;
                      full.sorteja((E.llavors[r.id] = llavorNova()));
                      guarda();
                      pinta();
                      mira();
                  },
                  'segon'
              )
            : null;

        // ── Comprovar ───────────────────────────────────────────────────────
        const bComprova = boto(T.boto.comprova, comprova);
        function comprova() {
            if (!accepta()) return;
            const x = R.comprova(r, full);
            if (!x.ok) {
                if (x.cel) tria(x.cel);
                const seu = x.tipus === 'valor' && t.valor && (t.valor[x.cel] || t.valor[x.cel[0]]), // el missatge propi d'aquella cel·la o columna
                    que = x.que === undefined ? [] : [].concat(x.que).map(y => (typeof y === 'number' ? Graella.mostra(y, x.tipus === 'negatiu' ? 2 : undefined) : y));
                return di('mal', seu ? seu(x.cel) : T.comprova[x.tipus](x.cel, ...que, t.unitat || T.unitat));
            }
            di('be', t.be);
            if (t.pregunta) {
                const M = el('div', { class: 'avis' });
                accions.replaceChildren(
                    ...pregunta(
                        t.pregunta,
                        t.opcions,
                        t.errors,
                        t.bona,
                        text => avis(M, 'mal', frase(text)),
                        () => {
                            avis(M, 'be', frase(t.final));
                            fet();
                        }
                    ),
                    M
                );
                accions.scrollIntoView({ block: 'nearest' });
            } else {
                accions.replaceChildren(...(r.errada ? comparacio(r, t, full) : []));
                fet();
            }
        }
        function fet() {
            E.fets[r.id] = true;
            guarda();
            bComprova.classList.add('segon');
            const seg = R.LLISTA[R.LLISTA.indexOf(r) + 1];
            const b = boto(seg ? T.boto.seguent : T.boto.tots, () => navega(seg ? seg.id : ''));
            accions.append(b);
            b.focus({ preventScroll: true });
            b.scrollIntoView({ block: 'nearest' });
        }
        const pista = el('p', { class: 'pista', hidden: true }, frase(t.pista));
        const bPista = botoText(T.boto.pista, () => {
            pista.hidden = false;
            bPista.hidden = true;
        });

        mostra(
            t.nom,
            el('h1', { tabindex: -1, class: 'sr' }, t.nom),
            p(t.enunciat),
            el('div', { class: 'barra' }, quina, barra),
            radio,
            graella.node,
            grafic ? grafic.node : null,
            bTira,
            moll,
            caixa,
            bComprova,
            accions,
            pista,
            el('div', { class: 'separats' }, bPista, botoText(T.boto.denou, () => {
                delete E.fulls[r.id];
                delete E.prediccio[r.id];
                guarda();
                obre(r);
            }))
        );
        pinta();
        tria(r.inici);
    }

    /** L'edat impossible: primer, què canviarà més. */
    function abans(r, t) {
        const f = new Full(r.dades);
        mostra(
            t.nom,
            el('h1', { tabindex: -1, class: 'sr' }, t.nom),
            p(t.enunciat),
            el('table', { class: 'compara' }, el('tbody', {}, t.resultats.map((nom, i) => el('tr', {}, el('th', { scope: 'row' }, nom), el('td', {}, Graella.mostra(f.valor('D' + (i + 1)), 1)))))),
            pregunta(t.abans, t.opcions, null, null, null, i => {
                E.prediccio[r.id] = i;
                guarda();
                obre(r);
            })
        );
    }
    function comparacio(r, t, full) {
        const f = new Full(r.dades);
        return [
            el(
                'table',
                { class: 'compara' },
                el('thead', {}, el('tr', {}, el('td', {}, ''), t.columnes.map(c => el('th', { scope: 'col' }, c)))),
                el('tbody', {}, t.resultats.map((nom, i) => el('tr', {}, el('th', { scope: 'row' }, nom), [f, full].map(x => el('td', {}, Graella.mostra(x.valor('D' + (i + 1)), 1))))))
            ),
            p(t.final),
            E.prediccio[r.id] === undefined ? null : p(t.havies(t.opcions[E.prediccio[r.id]]), 'suau'),
        ].filter(Boolean);
    }

    // ── Engegada: l'adreça mana ─────────────────────────────────────────────
    let on = null;
    function ruta(id) {
        const r = R.per(id),
            nou = r ? id : '';
        if (nou === on) return;
        on = nou;
        if (r) obre(r);
        else portada();
    }
    function navega(id) {
        try {
            location.hash = id;
        } catch (e) {
            // sense adreça també funciona
        }
        ruta(id);
    }
    const deAdreca = () => {
        try {
            return decodeURIComponent(location.hash.slice(1));
        } catch (e) {
            return '';
        }
    };
    $('torna').textContent = T.torna;
    $('torna').addEventListener('click', () => navega(''));
    window.addEventListener('hashchange', () => ruta(deAdreca()));
    ruta(deAdreca());
})();
