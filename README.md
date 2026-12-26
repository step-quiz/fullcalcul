# fullcalcul

Static site (`fullcalcul.step-quiz.net`), «Full de càlcul»: short challenges with a real spreadsheet inside the page. It shows what a normal spreadsheet hides: which
cells each number comes from, and what goes wrong when a formula is copied badly. For Batxillerat PRO first; also 3r and 4t. Catalan UI.

**Status: prototype. Fourteen challenges, complete, with draft texts**: first formulas, many data, budgets and conditions, matrices and one simulation. The user
has approved the ideas, not yet the screens. What is left: `docs/STATE.md`.

| Read | For |
|---|---|
| `CLAUDE.md` | rules of every Step Quiz repository, commands, constraints |
| `docs/SPEC.md` | what each challenge teaches, how the sheet behaves, how to add a challenge, the ones to come |
| `docs/STATE.md` | what works, decisions, work left with its «done when» |

## Files

| File | Role |
|---|---|
| `js/motor/atzar.js` | seeded random numbers |
| `js/motor/formula.js` | reads a formula, knows which cells it takes, moves them when it is copied, computes it |
| `js/motor/full.js` | the sheet: contents, values, who takes whom, recalculation in topological order, cycles |
| `js/motor/reptes.js` | the fourteen challenges (data) and how each one is checked |
| `js/ui/textos.js` | every string a student sees, error messages included |
| `js/ui/comu.js` | DOM helpers, shared by the sites started in December 2026 |
| `js/ui/graella.js` | the grid: selected cell, colours, fill handle |
| `js/ui/grafics.js` | pie, bars and histogram under the sheet |
| `js/ui/app.js` | controller: home, formula bar, «D2 agafa…», keypad, check, storage, hash routes |
| `css/tokens.css`, `css/base.css`, `css/web.css` | colours, common layout, what is only of this site |
| `tools/versio.py`, `tools/un_fitxer.py` | `?v=` of CSS and JS; everything in one HTML, to show it as an artifact |

`/#primera`, `#avall`, `#dolar`, `#edats`, `#errada`, `#nous`, `#enquesta`, `#histograma`, `#ajut`, `#pressupost`, `#quadra`, `#hores`, `#producte` and
`#dosdaus` open each challenge.

## Run and test

Open `index.html` with a double click. No server, no build, no dependencies, no network requests.

```
node tests/run-all.js                  # results against LibreOffice, copying, cycles, every challenge and its usual mistakes
python3 tests/navegador/prova.py       # the fourteen challenges in Chrome (needs Playwright)
```

Storage: `fullcalcul:v1:estat` in `localStorage` (of each sheet, only the cells the student has changed), validated on load. Nothing leaves the
computer.

<!-- atribucio-centre:inici -->

---

Material desenvolupat per **David Arso Civil** per al Departament de Matemàtiques de l'INS Miquel Tarradell.
Contingut sota CC BY-NC-SA 4.0, codi sota llicència MIT. Vegeu [`LLICENCIA.md`](LLICENCIA.md).

<!-- atribucio-centre:final -->
