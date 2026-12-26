#!/usr/bin/env python3
"""
PROJECTE: fullcalcul (Step Quiz, vanilla JS)
FITXER: tests/navegador/prova.py
ROL: Fa els catorze reptes en un navegador de debò, amb la CSP de _headers, en un mòbil, amb
     el dit i el teclat de la pàgina; i uns quants, en un ordinador, amb el teclat de debò i
     el ratolí. A cada un, primer l'errada de sempre.
     No és a tests/run-all.js: necessita Playwright i Chrome.

ÚS (des de l'arrel del repositori):
    python3 tests/navegador/prova.py [carpeta per a les captures]
"""
import functools
import http.server
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ARREL = pathlib.Path(__file__).resolve().parent.parent.parent
CSP = next(l.split(':', 1)[1].strip() for l in (ARREL / '_headers').read_text().split('\n') if 'Content-Security-Policy' in l)
FOTOS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None


class Servidor(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy', CSP)
        super().end_headers()

    def log_message(self, *a):
        pass


def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Servidor, directory=str(ARREL)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_port}/index.html'
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

        class Pagina:
            def __init__(self, nom, **mides):
                self.nom = nom
                self.ample = mides['viewport']['width']
                ctx = b.new_context(**mides)
                ctx.add_init_script("window['clau' + 'de'] = Object.freeze({ visor: true })")
                self.g = g = ctx.new_page()
                g.set_default_timeout(5000)
                g.on('pageerror', lambda e: errors.append(f'{nom}, excepció: {e}'))
                g.on('console', lambda m: errors.append(f'{nom}, consola: {m.text}') if m.type == 'error' and 'favicon' not in m.text else None)

            def foto(self, nom):
                ample = self.g.evaluate('document.documentElement.scrollWidth')
                if ample > self.ample:
                    errors.append(f'{self.nom} {nom}: cal desplaçar-se de costat ({ample} px)')
                if FOTOS:
                    FOTOS.mkdir(parents=True, exist_ok=True)
                    self.g.screenshot(path=str(FOTOS / f'{self.nom}-{nom}.png'), full_page=True)

            def boto(self, text):
                self.g.get_by_role('button', name=text, exact=True).last.click()

            def cel(self, id):
                return self.g.locator(f'td[data-c="{id}"]')

            def tecla(self, *claus):
                for k in claus:
                    if len(k) > 1 and k[0].isalpha() and k[-1].isdigit():
                        self.cel(k).click()
                    else:
                        t = k.replace('"', '\\"')
                        self.g.locator(f'.tecles button:text-is("{t}"), .funcions button:text-is("{t}")').first.click()

            def espera(self, text, on):
                if text not in self.g.inner_text('#cos').replace('\u00a0', ' '):
                    errors.append(f'{self.nom} {on}: no surt «{text}»; es veu: {self.g.inner_text("#cos")[-420:]!r}')

            def val(self, id, valor):
                if self.cel(id).inner_text().strip().replace('\u00a0', ' ') != valor:
                    errors.append(f'{self.nom}: {id} diu «{self.cel(id).inner_text()}» i no «{valor}»')

            def barra(self, valor):
                if self.g.locator('#barra').input_value() != valor:
                    errors.append(f'{self.nom}: la barra diu «{self.g.locator("#barra").input_value()}» i no «{valor}»')

        # ── Mòbil: dit i teclat de la pàgina ────────────────────────────────
        m = Pagina('mobil', viewport={'width': 360, 'height': 740}, has_touch=True, is_mobile=True, device_scale_factor=2)
        g = m.g
        g.goto(url)
        m.foto('portada')
        g.locator('.targa').first.click()
        m.boto('Comprova')
        m.espera('A D2 encara no hi ha res', '1 buit')
        m.tecla('6', ',', '6', '✓')
        m.boto('Comprova')
        m.espera('hi ha un nombre escrit', '1 nombre')
        m.foto('1a')
        m.tecla('=', 'B2', '*')
        m.foto('1b')
        m.tecla('✓')
        m.espera('No està acabada', '1 a mitges')
        m.tecla('C3', 'C2')  # se n'ha equivocat i en toca una altra
        m.barra('=B2*C2')
        m.tecla('✓')
        m.val('D2', '6,60')
        m.espera('D2 agafa', '1 radiografia')
        # corregir una fórmula ja acceptada: tocant la barra es continua, no es comença de nou
        g.locator('#barra').click()
        g.locator('#barra').press('End')
        m.tecla('+', '0', '✓')
        m.barra('=B2*C2+0')
        m.boto('Comprova')
        m.espera('Ara canvia el preu del pa', '1 bé')
        m.foto('1c')
        m.cel('B2').click()
        m.espera('B2: l’agafa D2', '1 qui l’agafa')
        m.tecla('2', '✓')
        m.val('D2', '12,00')
        m.boto('Repte següent')
        # 2
        m.boto('Copia fins a D9')
        m.espera('Copiada fins a D9', '2 copia')
        m.cel('D5').click()
        m.espera('D5 agafa', '2 radiografia')
        m.foto('2a')
        m.cel('D10').click()
        m.tecla('SUMA', 'D2', ':', 'D10', ')', '✓')
        m.espera('S’agafa a ella mateixa', '2 cicle')
        m.boto('Comprova')
        m.espera('D10 s’agafa a ella mateixa', '2 cicle')
        m.foto('2b')
        m.boto('Desfés')
        m.val('D10', '')
        m.tecla('SUMA', 'D2', ':', 'D9', ')', '✓')
        m.val('D10', '82,80')
        m.boto('Comprova')
        m.espera('cada còpia agafa', '2 bé')
        m.boto('Fórmules')
        m.val('D7', '=B7*C7')
        m.foto('2c')
        m.boto('Repte següent')
        # 3
        m.tecla('=', 'B4', '*', 'B1', '✓')
        m.boto('Copia fins a C9')
        m.val('C5', '0,00')
        m.val('C6', '#VALOR!')
        m.val('C7', '81,84')
        m.boto('Comprova')
        m.espera('C5 agafa B2, que és buida', '3 sense $')
        m.foto('3a')
        m.cel('C6').click()
        m.espera('Vol calcular amb un text', '3 error')
        m.foto('3b')
        m.boto('Una pista')
        m.espera('$F$5 sempre és F5', '3 pista')
        m.cel('C4').click()
        m.tecla('=', 'B4', '*', 'B1', '$', '✓')
        m.barra('=B4*$B$1')
        # estirant el quadradet amb el dit
        g.evaluate('window.scrollTo(0, 130)')
        n, d = g.locator('.nansa').bounding_box(), m.cel('C9').bounding_box()
        g.mouse.move(n['x'] + 13, n['y'] + 13)
        g.mouse.down()
        g.mouse.move(d['x'] + 20, d['y'] + 12, steps=8)
        m.foto('3c')
        g.mouse.up()
        m.val('C9', '4,44')
        m.boto('Comprova')
        m.espera('Totes les còpies agafen B1', '3 bé')
        m.boto('Repte següent')
        # 4
        for k, nom in enumerate(('MITJANA', 'MEDIANA', 'MODA', 'DESVEST.P'), 1):
            m.cel(f'D{k}').click()
            m.tecla(nom, 'A2', ':')
            m.tecla('A200' if k == 1 else 'A201')
            m.tecla(')', '✓')
        m.boto('Comprova')
        m.espera('A D1, el rang agafa 199 nombres, i n’hi ha 200', '4 rang')
        m.foto('4a')
        m.cel('D1').click()
        m.tecla('MITJANA', 'A2', ':', 'A201', ')', '✓')
        for id, v in (('D1', '42,3'), ('D2', '40,0'), ('D3', '38,0'), ('D4', '15,8')):
            m.val(id, v)
        m.boto('Comprova')
        g.locator('.opcio').nth(0).click()
        m.espera('en tenen molts, 42?', '4 pregunta mal')
        g.locator('.opcio').nth(2).click()
        m.espera('molt escampades', '4 bé')
        m.foto('4b')
        m.boto('Repte següent')
        # 5
        m.foto('5a')
        g.locator('.opcio').nth(0).click()
        m.boto('Comprova')
        m.espera('Encara hi és', '5 encara')
        m.cel('A137').click()
        m.espera('A137: l’agafen D1, D2, D3 i D4', '5 qui l’agafa')
        m.foto('5b')
        m.tecla('4', '2', '✓')
        m.boto('Comprova')
        m.espera('Tu havies dit: «La mitjana»', '5 bé')
        m.foto('5c')
        m.boto('Repte següent')
        # 6
        m.cel('A202').click()
        m.espera('A202: cap fórmula no l’agafa', '6 ningú')
        m.foto('6a')
        m.boto('Comprova')
        m.espera('agafa 200 nombres, i n’hi ha 205', '6 rang')
        for k, nom in enumerate(('MITJANA', 'MEDIANA', 'MODA', 'DESVEST.P'), 1):
            m.cel(f'D{k}').click()
            m.tecla(nom, 'A2', ':', 'A206', ')', '✓')
        m.boto('Comprova')
        m.espera('fins on arriba el rang', '6 bé')
        m.foto('6b')
        m.boto('Repte següent')
        # 7 · Què ha dit la classe?
        m.espera('El gràfic sortirà quan', '7 sense gràfic')
        m.foto('7a')
        m.tecla('COMPTA.SI', 'A2', ':', 'A26', ';', 'C2', ')', '✓')
        m.boto('Copia fins a D5')
        m.cel('D6').click()
        m.tecla('SUMA', 'D2', ':', 'D5', ')', '✓')
        m.cel('E2').click()
        m.tecla('=', 'D2', '/', 'D6', '$', '*', '1', '0', '0', '✓')
        m.boto('Copia fins a E5')
        m.boto('Comprova')
        m.espera('A D3, el rang agafa 24 respostes, i n’hi ha 25', '7 sense $')
        m.foto('7b')
        m.cel('D2').click()
        m.tecla('COMPTA.SI', 'A2', ':', 'A26', '$', ';', 'C2', ')', '✓')
        m.barra('=COMPTA.SI($A$2:$A$26;C2)')
        m.boto('Copia fins a D5')
        m.val('D6', '25')
        m.val('E3', '2.000 %')
        m.boto('Comprova')
        m.espera('ja posa el %', '7 per cent')
        m.tecla('=', 'D2', '/', 'D6', '$', '✓')
        m.boto('Copia fins a E5')
        for id, v in (('E2', '8 %'), ('E3', '20 %'), ('E4', '48 %'), ('E5', '24 %')):
            m.val(id, v)
        m.boto('Comprova')
        g.locator('.opcio').nth(0).click()
        m.espera('Quin tros del gràfic', '7 pregunta')
        g.locator('.opcio').nth(1).click()
        m.espera('fan un 72 %', '7 bé')
        m.foto('7c')
        m.boto('Repte següent')
        # 8 · Ingressos per trams
        m.tecla('COMPTA.SI', 'A2', ':', 'A41', '$', ';', 'C2', ')', '✓')
        m.boto('Copia fins a D6')
        m.cel('E3').click()
        m.tecla('=', 'D2', '−', 'D3', '✓')
        m.boto('Copia fins a E6')
        m.boto('Comprova')
        m.espera('no arriben al següent', '8 al revés')
        m.tecla('=', 'D3', '−', 'D2', '✓')
        m.boto('Copia fins a E6')
        for k, v in zip(range(2, 7), (4, 10, 14, 8, 4)):
            m.val(f'E{k}', str(v))
        m.boto('Comprova')
        g.locator('.opcio').nth(1).click()
        m.espera('no es fa un histograma', '8 bé')
        m.foto('8')
        m.boto('Repte següent')
        # 9 · A qui li toca l'ajut?
        m.tecla('SI', 'B4', '<', 'B1', '$', ';', '"Sí"', ';', '"No"', ')', '✓')
        m.val('C4', 'Sí')
        m.boto('Copia fins a C11')
        m.cel('C12').click()
        m.tecla('COMPTA.SI', 'C4', ':', 'C11', ';', '"Sí"', ')', '✓')
        m.val('C12', '4')
        m.boto('Comprova')
        m.espera('C6 no diu el que toca', '9 el límit')
        m.foto('9a')
        m.cel('C4').click()
        m.tecla('SI', 'B4', '<', '=', 'B1', '$', ';', '"Sí"', ';', '"No"', ')', '✓')
        m.boto('Copia fins a C11')
        m.boto('Comprova')
        m.espera('només has de tocar B1', '9 bé')
        m.foto('9b')
        m.boto('Repte següent')
        # 10 · El pressupost
        m.foto('10a')
        m.tecla('=', 'B4', '*', 'B5', '✓')
        m.cel('D6').click()
        m.tecla('SUMA', 'D2', ':', 'D4', ')', '✓')
        m.cel('D10').click()
        m.tecla('=', 'D8', '+', 'D9', '✓')
        m.cel('D11').click()
        m.tecla('=', 'D6', '−', 'D10', '✓')
        m.boto('Comprova')
        m.espera('el preu i també l’IVA', '10 IVA')
        m.tecla('=', 'B4', '*', '(', '1', '+', 'B5', ')', '✓')
        m.boto('Comprova')
        m.espera('el que entra menys el que surt', '10 balanç')
        m.tecla('=', 'D10', '−', 'D6', '✓')
        m.val('D6', '2.023,50')
        m.val('D11', '276,50')
        m.boto('Comprova')
        m.espera('sobren 276,50 €', '10 bé')
        m.foto('10b')
        m.boto('Repte següent')
        # 11 · Fes-lo quadrar
        m.val('D11', '−123,50')
        m.tecla('4', '6', '✓')
        m.boto('Comprova')
        m.espera('encara és negatiu: −3,50 €', '11 encara')
        m.cel('B9').click()
        m.tecla('5', '0', '✓')
        m.boto('Comprova')
        m.espera('una quota més baixa', '11 massa')
        m.cel('D8').click()
        m.tecla('9')
        m.espera('no es pot canviar', '11 només la quota')
        m.cel('B9').click()
        m.tecla('4', '7', '✓')
        m.boto('Comprova')
        m.espera('faltaven 3,50 €', '11 bé')
        m.foto('11')
        m.boto('Repte següent')
        # 12 · Hores de cada usuari
        m.tecla('=', 'A1', '*', 'E1', '+', 'B1', '*', 'E2', '+', 'C1', '*', 'E3', '✓')
        m.boto('Copia fins a G3')
        m.cel('G5').click()
        m.tecla('SUMA', 'G1', ':', 'G3', ')', '✓')
        m.boto('Comprova')
        m.espera('G2 agafa E4, que és buida', '12 sense $')
        m.foto('12a')
        m.cel('G1').click()
        m.tecla('=', 'A1', '*', 'E1', '$', '+', 'B1', '*', 'E2', '$', '+', 'C1', '*', 'E3', '$', '✓')
        m.boto('Copia fins a G3')
        m.val('G5', '25')
        m.boto('Comprova')
        m.espera('Sí: 25 hores', '12 bé')
        m.foto('12b')
        m.boto('Repte següent')
        # 13 · El producte de dues matrius: cada $ al seu lloc
        m.tecla('=', 'A1', '$', '$', '$', '*', 'D1', '$', '$', '+', 'B1', '$', '$', '$', '*', 'D2', '$', '$')
        m.barra('=$A1*D$1+$B1*D$2')
        m.tecla('✓')
        # cap a la dreta, amb el dit, i cap avall amb el botó
        g.evaluate('window.scrollTo(0, 60)')
        n, d = g.locator('.nansa').bounding_box(), m.cel('H1').bounding_box()
        g.mouse.move(n['x'] + 13, n['y'] + 13)
        g.mouse.down()
        g.mouse.move(d['x'] + 30, d['y'] + 20, steps=8)
        m.foto('13a')
        g.mouse.up()
        m.val('H1', '46')
        m.boto('Copia fins a G2')
        m.cel('H1').click()
        m.boto('Copia fins a H2')
        for id, v in (('G1', '8'), ('G2', '6'), ('H2', '42')):
            m.val(id, v)
        m.boto('Comprova')
        m.espera('la fórmula es copia igual', '13 bé')
        m.foto('13b')
        m.boto('Repte següent')
        # 14 · Dos daus, 200 vegades
        m.tecla('ALEATORI.ENTRE', '2', ';', '1', '2', ')', '✓')
        m.boto('Copia fins a B201')
        m.cel('E2').click()
        m.tecla('COMPTA.SI', 'B2', ':', 'B201', '$', ';', 'D2', ')', '✓')
        m.boto('Copia fins a E12')
        m.boto('Comprova')
        m.espera('Quants nombres a l’atzar surten quan en tires dos?', '14 de 2 a 12')
        m.foto('14a')
        m.cel('B2').click()
        m.tecla('=', 'ALEATORI.ENTRE', '1', ';', '6', ')', '+', 'ALEATORI.ENTRE', '1', ';', '6', ')', '✓')
        m.barra('=ALEATORI.ENTRE(1;6)+ALEATORI.ENTRE(1;6)')
        m.boto('Copia fins a B201')
        quants = lambda: [int(m.cel(f'E{k}').inner_text()) for k in range(2, 13)]
        abans = quants()
        if sum(abans) != 200:
            errors.append(f'mòbil 14: no sumen 200 {abans}')
        m.cel('E2').click()
        if quants() != abans:
            errors.append('mòbil 14: l’atzar canvia sol')
        m.boto('Torna a tirar')
        if quants() == abans or sum(quants()) != 200:
            errors.append('mòbil 14: «Torna a tirar» no fa res')
        ara = quants()
        m.boto('Comprova')
        g.locator('.opcio').nth(1).click()
        m.espera('són sis maneres', '14 bé')
        m.foto('14b')
        m.boto('Torna als reptes')
        m.foto('portada-feta')
        g.reload()
        if g.locator('.targa em').count() != 14:
            errors.append('mòbil: no s’han desat els catorze')
        g.goto(url + '#dosdaus')
        g.reload()
        if quants() != ara:
            errors.append('mòbil 14: en tornar-hi, els daus han canviat')
        # un altre alumne no té els mateixos daus
        n2 = Pagina('mobil2', viewport={'width': 360, 'height': 740}, has_touch=True, is_mobile=True)
        n2.g.goto(url + '#dosdaus')
        if n2.g.evaluate("(() => { try { return JSON.parse(localStorage.getItem('fullcalcul:v1:estat')) } catch (e) { return 0 } })()"):
            errors.append('mòbil 14: es desa sense haver fet res')
        n2.tecla('ALEATORI.ENTRE', '1', ';', '6', ')', '+', 'ALEATORI.ENTRE', '1', ';', '6', ')', '✓')
        n2.boto('Copia fins a B201')
        L = [[p.cel(f'B{k}').inner_text() for k in range(2, 22)] for p in (m, n2)]
        if L[0] == L[1]:
            errors.append('mòbil 14: dos alumnes tenen els mateixos daus')
        g.goto(url + '#quadra')
        g.reload()
        m.val('D11', '16,50')
        m.foto('11b')
        g.goto(url + '#dolar')
        g.reload()
        m.val('C9', '4,44')
        m.boto('Comença de nou')
        m.val('C9', '')

        # ── Ordinador: teclat i ratolí ──────────────────────────────────────
        o = Pagina('ordinador', viewport={'width': 1100, 'height': 800})
        g = o.g
        g.goto(url + '#primera')
        g.keyboard.press('Tab')
        o.cel('D2').click()
        g.keyboard.type('=')
        o.cel('B2').click()
        g.keyboard.type('*C2')
        g.keyboard.press('Enter')
        o.val('D2', '6,60')
        g.keyboard.press('ArrowLeft')
        o.barra('6')
        g.keyboard.type('10')
        g.keyboard.press('Escape')
        o.val('D2', '6,60')
        g.keyboard.type('10')
        g.keyboard.press('Enter')
        o.val('D2', '11,00')
        g.keyboard.press('Control+z')
        o.val('D2', '6,60')
        g.keyboard.press('ArrowUp')
        g.keyboard.type('x')
        o.espera('no es pot canviar', 'cel·la fixa')
        o.boto('Comprova')
        o.espera('Ara canvia el preu', '1 bé')
        g.goto(url + '#avall')
        g.reload()
        # estirar amb el ratolí, i un rang arrossegant
        n, d = g.locator('.nansa').bounding_box(), o.cel('D9').bounding_box()
        g.mouse.move(n['x'] + 13, n['y'] + 13)
        g.mouse.down()
        g.mouse.move(d['x'] + 20, d['y'] + 12, steps=8)
        g.mouse.up()
        o.val('D9', '2,70')
        o.cel('D10').click()
        g.keyboard.type('=SUMA(')
        c, d = o.cel('D2').bounding_box(), o.cel('D9').bounding_box()
        g.mouse.move(c['x'] + 20, c['y'] + 10)
        g.mouse.down()
        g.mouse.move(d['x'] + 20, d['y'] + 10, steps=12)
        g.mouse.up()
        o.barra('=SUMA(D2:D9')
        g.keyboard.type(')')
        g.keyboard.press('Enter')
        o.val('D10', '82,80')
        o.boto('Comprova')
        o.espera('cada còpia agafa', '2 bé')
        o.foto('2')
        g.goto(url + '#edats')
        g.reload()
        o.cel('A2').click()
        g.keyboard.press('Control+ArrowDown')
        o.barra('32')
        if g.locator('.quina').inner_text() != 'A201':
            errors.append('ordinador: Ctrl i fletxa avall no va a A201')
        o.cel('D1').click()
        for t, diu in (('=MITJANES(A2:A201)', 'No conec la funció MITJANES'), ('=MITJANA(A2,A201)', 'fes servir el punt i coma'), ('=average(a2:a201', 'Falta tancar un parèntesi')):
            g.locator('#barra').fill(t)
            g.keyboard.press('Enter')
            o.espera(diu, t)
        g.keyboard.type(')')
        g.keyboard.press('Enter')
        o.val('D1', '42,3')
        o.foto('4')
        b.close()
    srv.shutdown()
    print('Els catorze reptes:', 'cap error' if not errors else f'{len(errors)} errors')
    for e in errors[:20]:
        print('  ✗', e)
    sys.exit(1 if errors else 0)


if __name__ == '__main__':
    main()
