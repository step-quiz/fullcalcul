/**
 * ============================================================================
 * PROJECTE: fullcalcul (Step Quiz, vanilla JS)
 * FITXER: js/ui/textos.js
 * ROL: Tots els textos que veu l'alumne. Curts (≤ 40 paraules, ho comprova
 *      tests/repo.test.js), en segona persona, i sense dir mai la fórmula bona.
 *      ESBORRANY: l'usuari els ha de revisar frase per frase (docs/STATE.md).
 * ARQUITECTURA: Dades pures. formula i valors van per codi d'error de js/motor/formula.js;
 *      comprova, pel tipus que torna Reptes.comprova; reptes, per id. Dins d'un repte, valor és
 *      el missatge propi d'una cel·la o d'una columna quan el resultat no és el que toca.
 * DEPENDÈNCIES: cap
 * ============================================================================
 */
(function (arrel, fabrica) {
    'use strict';
    const api = fabrica();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else arrel.Textos = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    const quants = (n, un, molts) => (n === 1 ? `1 ${un}` : `${n} ${molts}`);
    return {
        titol: 'Full de càlcul',
        torna: '‹ Reptes',
        inici: { titol: 'Tria un repte', lema: 'Escriu fórmules de debò i mira d’on surt cada nombre.', fet: 'fet' },
        blocs: { formules: 'Les primeres fórmules', dades: 'Moltes dades', decidir: 'Decidir amb nombres', matrius: 'Matrius', atzar: 'Atzar' },
        boto: { comprova: 'Comprova', pista: 'Una pista', desfes: 'Desfés', formules: 'Fórmules', seguent: 'Repte següent', tots: 'Torna als reptes', denou: 'Comença de nou', accepta: 'Accepta', esborra: 'Esborra', lletres: 'abc', teclat: 'Teclat de lletres', tira: 'Torna a tirar' },
        full: 'Full de càlcul',
        barra: id => `Contingut de ${id}`,
        cel: (id, v) => `${id}: ${v}`,
        buida: 'buida',
        nansa: 'Estira’l per copiar',
        copia: fins => `Copia fins a ${fins}`,
        copiat: (de, a) => `Copiada fins a ${a}. Toca ${de} i mira què agafa.`,
        grafic: {
            espera: cels => `El gràfic sortirà quan hi hagi nombres a ${cels}.`,
            agafa: L => `El gràfic agafa **${[].concat(L).join('** i **')}**.`,
            tram: (a, b) => `de ${a} a ${b}`,
        },
        unitat: 'nombres',
        fixa: 'Aquesta cel·la no es pot canviar.',
        // La radiografia: d'on surt el nombre de la cel·la triada
        agafa: {
            agafa: id => `${id} agafa`,
            res: id => `${id} no agafa cap cel·la.`,
            text: 'un text',
            nombres: (n, t, b) => [n || !(t || b) ? quants(n, 'nombre', 'nombres') : '', t ? quants(t, 'text', 'textos') : '', b ? quants(b, 'buida', 'buides') : ''].filter(Boolean).join(', '),
            servir: (id, L, molts) => `${id}: ${molts ? 'l’agafen' : 'l’agafa'} ${L}.`,
            ningu: id => `${id}: cap fórmula no l’agafa.`,
        },
        valors: {
            '#VALOR!': 'Vol calcular amb un text.',
            '#DIV/0!': 'Divideix entre 0, o entre una cel·la buida.',
            '#N/D': 'Cap valor no es repeteix.',
            '#CICLE!': 'S’agafa a ella mateixa.',
            '#NUM!': 'Aquest càlcul no es pot fer.',
        },
        formula: {
            nomesIgual: () => 'Després del signe = hi va la fórmula.',
            parentesi: () => 'Falta tancar un parèntesi.',
            sobra: () => 'Sobra un parèntesi.',
            buit: () => 'Hi ha un parèntesi buit.',
            falta: () => 'No està acabada: falta un nombre o una cel·la.',
            seguides: () => 'Falta un signe entre dues coses seguides.',
            coma: () => 'La coma és per als decimals. Per separar, fes servir el punt i coma (;).',
            puntcoma: () => 'El punt i coma només va a dins del parèntesi d’una funció.',
            rang: () => 'Un rang va d’una cel·la a una altra, amb dos punts al mig.',
            funcio: que => `No conec la funció ${que}.`,
            nom: que => `No sé què és ${que}.`,
            parentesiFuncio: que => `Després de ${que} hi va un parèntesi.`,
            arguments: que => `Mira què hi ha a dins del parèntesi de ${que}.`,
            cometes: () => 'Falten unes cometes.',
            caracter: que => `Aquí no hi pot anar «${que}».`,
        },
        comprova: {
            buida: cel => `A ${cel} encara no hi ha res.`,
            nombre: cel => `A ${cel} hi ha un nombre escrit. Si canvien les dades, no canviarà.`,
            escrit: cel => `A ${cel} hi ha un text escrit. Si canvien les dades, no canviarà.`,
            cicle: cel => `${cel} s’agafa a ella mateixa. Mira on s’acaba el rang.`,
            agafaBuida: (cel, que) => `${cel} agafa ${que}, que és buida.`,
            agafaText: (cel, que) => `${cel} agafa ${que}, que és un text.`,
            falten: (cel, te, n, que) => `A ${cel}, el rang agafa ${te} ${que}, i n’hi ha ${n}.`,
            sobren: (cel, te, n, que) => `A ${cel}, el rang agafa ${te} ${que}, i n’hi ha ${n}.`,
            percent: cel => `La cel·la ${cel} ja posa el %. No cal multiplicar per 100.`,
            copia: (cel, de) => `${cel} dona el que toca, però no és una còpia de ${de}. Prova-ho amb una sola fórmula, copiada.`,
            canvi: cel => `${cel} ara va bé, però he canviat les dades i s’ha equivocat. Quina cel·la hi falta?`,
            valor: cel => `${cel} no dona el que toca. Mira què agafa.`,
            altra: (cel, que) => `A ${cel} hi havia ${que}, i estava bé.`,
            encara: () => 'Encara hi és. Busca l’edat que no pot ser.',
            altreValor: () => 'Has trobat la cel·la, però aquella persona té 42 anys.',
            formules: () => 'Les fórmules de la columna D estaven bé: desfés el canvi.',
            negatiu: (cel, v) => `El balanç encara és negatiu: ${v} €.`,
            massa: () => 'Ara quadra, però es pot demanar una quota més baixa.',
            centims: () => 'Escriu la quota en euros justos, sense cèntims.',
        },
        reptes: {
            primera: {
                nom: 'La primera fórmula',
                enunciat: 'El casal compra el berenar. A D2 hi va el que costa el pa: el preu per la quantitat. Escriu-hi una fórmula, no el resultat.',
                pista: 'Una fórmula comença amb =. Per posar-hi una cel·la, toca-la. Per multiplicar, fes servir *.',
                be: 'Sí. Ara canvia el preu del pa, a B2: el cost es calcula sol.',
            },
            avall: {
                nom: 'Copia-la avall',
                enunciat: 'La fórmula del pa ja hi és. Copia-la fins a D9, sense tornar-la a escriure. Després, a D10, suma tots els costos.',
                pista: 'Tria D2 i estira el quadradet de la cantonada cap avall. Per sumar: =SUMA(A1:A5) va de la A1 a la A5.',
                be: 'Sí. Quan copies una fórmula cap avall, cada còpia agafa les cel·les de la seva fila.',
            },
            dolar: {
                nom: 'La que no s’ha de moure',
                enunciat: 'L’ajuntament paga el 40 % de cada cosa. Escriu la fórmula a C4, fent servir la cel·la B1, i copia-la fins a C9.',
                pista: 'En copiar cap avall, totes les cel·les de la fórmula baixen una fila. Si una no s’ha de moure, posa-hi $. Per exemple, $F$5 sempre és F5.',
                be: 'Sí. Totes les còpies agafen B1. Si canvia l’ajuda, només has de tocar una cel·la.',
            },
            edats: {
                nom: 'Dues-centes edats',
                enunciat: 'A la columna A hi ha les edats de 200 persones. Escriu les quatre fórmules que falten, de D1 a D4.',
                pista: 'Un rang s’escriu amb dos punts: B1:B9 va de la B1 a la B9. Baixa i mira quina és l’última edat.',
                be: 'Sí. Quatre fórmules, i les 200 dades llegides.',
                pregunta: 'Què diuen aquests nombres?',
                opcions: ['Que la majoria té 42 anys.', 'Que tothom té entre 38 i 42 anys.', 'Que la meitat té 40 anys o menys, i que hi ha edats molt diferents.'],
                errors: ['Busca-ho a la columna A: en tenen molts, 42?', 'Mira la columna A: hi ha algú de 20? I de 80?', ''],
                bona: 2,
                final: 'Sí. La mediana és 40, i una desviació típica de 15,8 anys vol dir que les edats estan molt escampades.',
            },
            errada: {
                nom: 'L’edat impossible',
                enunciat: 'Algú s’ha equivocat en teclejar una edat. Troba-la i corregeix-la: aquella persona té 42 anys.',
                pista: 'Escriu =MÀX(A2:A201) en una cel·la buida: et dirà l’edat més gran de totes.',
                be: 'Fet. Mira què ha canviat amb una sola dada:',
                abans: 'Abans de buscar-la: quan la corregeixis, què canviarà més?',
                opcions: ['La mitjana', 'La mediana', 'La moda', 'La desviació típica'],
                resultats: ['Mitjana', 'Mediana', 'Moda', 'Desviació típica'],
                columnes: ['Amb l’errada', 'Corregida'],
                final: 'La desviació típica és la que canvia més. La mediana i la moda no s’han mogut.',
                havies: t => `Tu havies dit: «${t}».`,
            },
            nous: {
                nom: 'Cinc persones més',
                enunciat: 'Han arribat cinc persones més: són les últimes de la columna A. Els quatre resultats encara són els d’abans. Arregla les fórmules.',
                pista: 'Toca A202 i mira quina fórmula l’agafa.',
                be: 'Sí. Quan afegeixis dades, mira sempre fins on arriba el rang.',
            },
            enquesta: {
                nom: 'Què ha dit la classe?',
                unitat: 'respostes',
                enunciat: 'Com de segur et sents a l’institut? A la columna A hi ha 25 respostes. A D2, compta amb **COMPTA.SI** quantes són com C2, i copia-la. Suma-ho tot a D6 i, a la columna E, calcula els percentatges.',
                pista: '=COMPTA.SI(F1:F9;G1) compta quantes cel·les del rang diuen el mateix que G1. En copiar-la, el rang no s’ha de moure: posa-hi $.',
                valor: { E: () => 'Quina part de les 25 respostes és?' },
                be: 'Sí. Els recomptes sumen 25 i els percentatges, 100 %. Comprova-ho sempre.',
                pregunta: 'Quina d’aquestes frases surt del gràfic?',
                opcions: ['La meitat se sent molt segura.', 'Uns tres de cada quatre se senten bastant o molt segurs.', 'Ningú no se sent insegur.'],
                errors: ['Quin tros del gràfic és «Molt»?', '', 'Quants han dit «Gens» o «Poc»?'],
                bona: 1,
                final: 'Sí: 48 % i 24 % fan un 72 %. I encara n’hi ha 7 de 25 que diuen «Gens» o «Poc».',
            },
            histograma: {
                nom: 'Ingressos per trams',
                enunciat: 'La columna A té els ingressos de 40 famílies. A D2, compta quantes en tenen menys de 1.000 €, amb el criteri de C2, i copia-la. A E3, calcula quantes n’hi ha de 1.000 a 1.500 €, i copia-la.',
                pista: 'El criteri de COMPTA.SI pot ser una cel·la que digui <1000. Per saber quantes n’hi ha en un tram, resta dos recomptes.',
                valor: { E: () => 'A cada tram hi van les famílies que passen d’un límit i no arriben al següent.', D: cel => `${cel} no dona el que toca. Mira quin criteri agafa.` },
                be: 'Sí. Amb la columna E surt l’histograma.',
                pregunta: 'En aquest gràfic les barres es toquen. Per què?',
                opcions: ['Perquè hi ha moltes famílies.', 'Perquè on s’acaba un tram comença el següent.', 'Perquè totes les barres són iguals.'],
                errors: ['Amb deu famílies, com serien els trams?', '', 'Són iguals d’altes?'],
                bona: 1,
                final: 'Sí: entre dos ingressos sempre n’hi pot haver un altre. En canvi, entre «Poc» i «Bastant» no hi ha res, i per això amb aquelles respostes no es fa un histograma.',
            },
            ajut: {
                nom: 'A qui li toca l’ajut?',
                enunciat: 'L’ajut de menjador és per a les famílies amb una renda de 15.000 € o menys. Fes que C4 digui «Sí» o «No», i copia-la fins a C11. A C12, compta quants «Sí» hi ha.',
                pista: '=SI(F1>5;"gran";"petit") escriu «gran» si F1 passa de 5, i si no, «petit». Els textos van entre cometes.',
                valor: { C: cel => `${cel} no diu el que toca. Compara aquesta renda amb el límit.`, C12: () => 'C12 no dona el que toca. Quants «Sí» veus a la columna?' },
                be: 'Sí. Si l’any que ve canvia el límit, només has de tocar B1.',
            },
            pressupost: {
                nom: 'El pressupost del casal',
                enunciat: 'Falten quatre fórmules: el material amb l’IVA de B5 (a D4), el total de despeses (D6), el total d’ingressos (D10) i el balanç (D11), que és el que entra menys el que surt.',
                pista: 'El material costa el seu preu més l’IVA. L’IVA és el 21 % del preu, i el 21 % ja és escrit en una cel·la.',
                valor: { D4: () => 'A D4 hi va el que es paga pel material: el preu i també l’IVA.', D6: () => 'D6 no dona el que toca. Quins imports són despeses?', D10: () => 'D10 no dona el que toca. Quins imports són ingressos?', D11: () => 'El balanç és el que entra menys el que surt.' },
                be: 'Sí: sobren 276,50 €. Ara canvia una dada, per exemple la quota, i mira el balanç.',
            },
            quadra: {
                nom: 'Fes-lo quadrar',
                enunciat: 'L’ajuntament ha rebaixat la subvenció a 1.100 €, i ara falten diners. Només pots canviar la quota de cada infant, a B9. Quina és la més baixa, en euros justos, que fa quadrar el pressupost?',
                pista: 'Quadra quan el balanç no és negatiu. Prova una quota i mira què fa D11.',
                be: 'Sí. Amb 46 € encara faltaven 3,50 €. Provar-ho no costa res: tot el full es torna a calcular sol.',
            },
            hores: {
                nom: 'Hores de cada usuari',
                enunciat: 'A les files de A1:C3 hi ha les sessions que fan tres usuaris. A E1:E3, les hores que dura cada mena de sessió. Calcula a G1 les hores del primer usuari i copia la fórmula. A G5, suma-les totes.',
                pista: 'Cada sessió, per les seves hores: el primer nombre de la fila amb el primer de la columna, el segon amb el segon… Quan copiïs, les hores no s’han de moure.',
                valor: { G: cel => `${cel} no dona el que toca. Quantes hores fa aquest usuari de cada mena?`, G5: () => 'G5 ha de sumar les hores dels tres usuaris.' },
                be: 'Sí: 25 hores. Ara posa un 3 a E1 i mira què canvia: és el producte d’una matriu per una columna.',
            },
            producte: {
                nom: 'El producte de dues matrius',
                enunciat: 'A les files de A1:B2 hi ha les sessions de dos usuaris. A D1:E2, les hores i el preu de cada mena de sessió. Fes-ne el producte a G1:H2, amb una sola fórmula, copiada.',
                pista: 'Cap a la dreta canvien les lletres; cap avall, els números. El $ només atura el que ve després: $F5 no canvia de columna, i F$5 no canvia de fila. Prem $ més d’un cop.',
                valor: { G: () => 'Cada casella surt d’una fila de la primera matriu i una columna de la segona.', H: () => 'Cada casella surt d’una fila de la primera matriu i una columna de la segona.' },
                be: 'Sí. La primera columna són hores, i la segona, euros. Amb matrius més grans, la fórmula es copia igual.',
            },
            dosdaus: {
                nom: 'Dos daus, 200 vegades',
                unitat: 'tirades',
                enunciat: 'A B2, fes la suma de dos daus: dos nombres a l’atzar de l’1 al 6. Copia-la fins a B201. A E2, compta quantes vegades ha sortit la suma de D2, i copia-la.',
                pista: '=ALEATORI.ENTRE(1;9) dona un nombre a l’atzar de l’1 al 9. Cada vegada que l’escrius, en dona un altre.',
                valor: { B: cel => `${cel} no fa el mateix que dos daus. Quants nombres a l’atzar surten quan en tires dos?`, E: cel => `${cel} no dona el que toca. Mira què compta.` },
                be: 'Sí. Prem «Torna a tirar» unes quantes vegades i mira què canvia i què no.',
                pregunta: 'Per què surt més el 7 que el 2?',
                opcions: ['Perquè és al mig.', 'Perquè el 7 es pot fer de més maneres.', 'Per casualitat.'],
                errors: ['I per què surten més els del mig?', '', 'Torna a tirar unes quantes vegades: guanya sempre el 2?'],
                bona: 1,
                final: 'Sí: amb 1 i 6, 2 i 5, 3 i 4, i a l’inrevés, són sis maneres. El 2 només surt amb 1 i 1.',
            },
        },
    };
});
