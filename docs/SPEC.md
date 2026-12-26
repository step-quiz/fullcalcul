# SPEC — fullcalcul

Audience: a Claude (or a developer) with no context. On 2026-12-25 the user approved the idea, starting with six challenges for session 7 of unit 4 of 1r of
Batxillerat PRO; on 2026-12-26 he asked for the second block (budgets, conditionals, charts, matrices and one simulation), eight more. The choices below
are the agent's, except where it says so. Where this file and `docs/STATE.md` disagree, STATE wins.

## 1. Why

The spreadsheet is in the title of 8 sessions of the Batxillerat PRO programmes, and the books of 3r and 4t use it too, but nothing in Step Quiz
teaches it. The session is «Automatitzar el càlcul amb el full de càlcul» (`pd/contingut/batxillerat/1r/pro/Ud4.md`, session 7; the student sheet is
`tex/ud4/1bat-ud4-7.tex` next to it), and session 6 is the first contact. Its two golden rules are: choose the range well, and interpret what comes out.

A normal spreadsheet hides two things, and the site shows them:

- **Where a number comes from.** Under the formula bar: «D5 agafa **B5** 3,10 **C5** 4», in the same colours as the cells of the sheet; for a range, how
  many numbers, texts and empty cells it holds. For a piece of data, which formulas take it, or «cap fórmula no l'agafa».
- **What breaks when a formula is copied badly.** The copies that fail say which cell they take.

## 2. The fourteen challenges (`js/motor/reptes.js`)

In five groups on the home page. The data and the results of the second block are those of the student sheets of the course (repository `pd`,
`contingut/batxillerat`), so that a class can do the session with this site and get the numbers of the sheet.

| Id | Session | The student | What he finds |
|---|---|---|---|
| **Les primeres fórmules** | | | |
| `primera` | 1r PRO 4.6 | writes the cost of the bread in D2 | a formula, not a number: when the price changes, it computes itself |
| `avall` | 1r PRO 4.6 | copies it down to D9 and adds everything up in D10 | each copy takes the cells of its own row; a first range |
| `dolar` | 1r PRO 4.6 | applies the 40 % of B1 to six rows | without `$`, C5 takes an empty cell (0,00), C6 takes a text (#VALOR!) and C7 gives an absurd number that looks fine |
| **Moltes dades** | | | |
| `edats` | 1r PRO 4.7 | writes mean, median, mode and standard deviation of 200 ages | the range; then, what those numbers say (42,3; 40; 38; 15,8, those of the example of the session) |
| `errada` | 1r PRO 4.7 | says which result will change most, then finds an age typed as 420 and corrects it | the standard deviation goes from 31,0 to 15,8; median and mode do not move |
| `nous` | 1r PRO 4.7 | five more people at the bottom: the formulas do not see them | the end of the range |
| `enquesta` | 1r PRO 4.13 | counts 25 answers with `COMPTA.SI`, adds them up, percentages | the range must not move; the counts must add up to 25; the pie chart draws itself |
| `histograma` | 1r PRO 4.8 | counts 40 incomes under each limit, then subtracts to get each interval | grouping data; why the bars of a histogram touch |
| **Decidir amb nombres** | | | |
| `ajut` | — | «Sí» or «No» with `SI`, for incomes of 15.000 € or less; counts the «Sí» | one income is exactly the limit: `<` and `<=` are not the same |
| `pressupost` | 1r PRO 5.13 | VAT, two totals and the balance of a summer camp | everything hangs from the data: 276,50 € |
| `quadra` | 1r PRO 5.13 | the grant has been cut: finds the lowest fee, in whole euros, that balances the budget | trying scenarios; 46 € is 3,50 € short |
| **Matrius** | | | |
| `hores` | 2n PRO 1.12 | the hours of three users: a 3 × 3 matrix by a column, with the same cells as in the sheet (A1:C3, E1:E3, G1, G5) | the column has to stay |
| `producte` | 2n PRO 1.8, 1.12 | a 2 × 2 product with one formula, copied to the right and down | `$` before the letter or before the number |
| **Atzar** | | | |
| `dosdaus` | — | 200 throws of two dice with `ALEATORI.ENTRE`, and how many times each sum comes out | `ALEATORI.ENTRE(2;12)` is not two dice: the chart is flat |

All open from the start. No formula is ever shown: neither in the hint nor after failing.

**How they are checked.** `comprova` takes the student's formulas, puts back the original data, changes them as `proves` says and compares each target cell
with the good sheet. So any equivalent formula passes, and a typed number or a missing cell does not. The changes of `edats` and `nous` are built so that a
range with one cell too few changes the median or the mode (`delatores`). Three exceptions: `producte` also wants the four cells to be copies of the first
(`una`); `dosdaus` also wants the ranges to take the 200 throws, even when the count comes out right by chance (`exacte`); `errada` and `quadra` have no
formulas to write and are checked apart.

## 3. How the sheet behaves

- **Writing is always in the bar**, as in Excel. While a formula is being written, if a cell fits at the cursor, tapping one puts it there, and
  tapping another replaces it; with the mouse, dragging puts a range. Otherwise, tapping another cell accepts what is written.
- **Enter does not move down** (in Excel it does): the cell stays selected, so that the student sees what it takes.
- Copying: dragging the little square, or the button «Copia fins a D9», which goes to the last cell that has to be filled or, if there is none, as far as the
  column next to it has data (Excel does it with a double click on the square). Only down, except in `producte`, where it also goes to the right (`dreta`).
- `$` with the cursor on a cell, or on either end of a range, puts or removes both `$` (F4 in Excel, here with two states; in `producte`, with the four of
  Excel).
- A column can show percentages: 0,48 is written «48 %». Whoever also multiplies by 100 sees «4.800 %», as in Excel, and is told so.
- **Random numbers do not change by themselves.** `ALEATORI` depends on a seed and on the cell; the button «Torna a tirar» changes the seed (F9 in Excel, where any
  change also does it). The seed is saved: the sheet is the same the next day.
- **Charts** (`js/ui/grafics.js`) draw themselves under the sheet while the numbers come out, right or wrong, and say which cells they take. The student does not
  insert them: that is a matter of menus, and each program has its own.
- On touch screens the bar does not open the phone's keyboard: the page has its own keypad, docked at the bottom; «abc» opens the other one.
- Titles cannot be changed; the data can, and that is the point of `primera`.
- Decimal comma, `;` between arguments, thousands with a dot, also in the results; `40%`. Numbers written by the student stay as he wrote them.

**Engine.** Recursive descent parser, no `eval`. After each change everything is computed again in topological order; whatever is left depends on itself
and is worth `#CICLE!` (a name of ours: Excel shows a warning, Google Sheets `#REF!`). Whole columns (`A:A`) work. Functions: SUMA, MITJANA, MEDIANA,
MODA, DESVEST.P, DESVEST, COMPTA, MÀX, MÍN, PRODUCTE, ARREL, ABS, ARRODONEIX, SI, COMPTA.SI, ALEATORI, ALEATORI.ENTRE. There is no `MMULT` (it fills several cells
at once, and the engine has one value per cell): the sheet of session 12 gives it as an alternative.

**Text inside a range is skipped**, as in every spreadsheet: `=MITJANA(A1:A201)` with a title in A1 gives the same as `A2:A201`. The student sheet of session
6 says the opposite in a solved exercise; the user has been told (2026-12-26). Do not build a challenge on that mistake.

## 4. To add a challenge

1. In `js/motor/reptes.js`: `id`, `bloc`, `columnes` (widths that add up to about 290, to fit 360 px), `files`, `dades`, `objectius` with one good formula,
   `proves` with changes that would reveal the usual mistakes, `funcions` for the keypad, `decimals`. The header of the file lists the rest.
2. In `js/ui/textos.js`, under `reptes`: `nom`, `enunciat`, `pista`, `be`; if it helps, `valor` (what to say when that cell or column is wrong) and a final
   question (`pregunta`, `opcions`, `errors`, `bona`, `final`).
3. In `tests/reptes.test.js`, «Errades de sempre»: what a student would do wrong and the message he should get. Watch out for data that make a wrong
   formula right: 1,2 · 6 and 1,2 + 6 give the same.

## 5. Challenges to come (not designed)

- **The binomial and the normal**: 2n PRO, unit 5, sessions 7 and 12: `DISTR.BINOM.N(k; n; p; FALS)` with a bar chart, and `DISTR.NORM.N`.
- **Margin of error and size of the sample**: 2n PRO, unit 6, session 7.
- **Sum of matrices and a scalar**: 2n PRO, unit 1, session 11; `producte` already has everything it needs.

## 6. Acceptance criteria

- `node tests/run-all.js` green; `tests/navegador/prova.py` without errors.
- The fourteen challenges can be done with a finger at 360 px, and without the mouse on a computer.
- For every formula cell, the site says which cells it takes.
