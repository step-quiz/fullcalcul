# STATE — fullcalcul

Memory between sessions. English. Update it in the same delivery as any change. Where it disagrees with `docs/SPEC.md`, this file wins.

## Now (2026-12-26)

Fourteen challenges work from start to end. **The user has not tried them yet; not published.**

| Part | State |
|---|---|
| Formulas, copying, recalculation, cycles, random numbers with a seed | done, 73 checks; 84 results equal to those of LibreOffice |
| Fourteen challenges and their usual mistakes | done, 200 checks |
| Grid, bar, «agafa», fill handle (down and, in `producte`, to the right), keypad, undo, storage, hash routes | done |
| Charts: pie, bars, histogram | done |
| Student texts | draft, not reviewed |
| Look of the Cat family (drawing of the cat, `family.js` selector) | not started |

Verified in Chrome with the CSP of `_headers` (`tests/navegador/prova.py`): the fourteen challenges at 360 px by tapping, and `primera`, `avall` and part of
`edats` on a computer with keyboard and mouse; the usual mistake in each; no console errors, no horizontal scroll. Looked at in light and dark mode. Not
verified: a real phone, a screen reader, Safari, any student.

## Decisions of the user (binding)

- 2026-12-25: the idea, and six challenges to begin with, for session 7 of unit 4 of 1r PRO. Its own repository.
- 2026-12-26: the second block (budgets, conditionals, charts, matrices and one simulation), without showing him the design first; he tries it afterwards.
- 2026-12-26: the repository is called `fullcalcul`. Before that, every document of the project said `fullcat` and FullCat.

## Decisions of the agent (he can change any of them)

- The name on the screen, «Full de càlcul»: he only gave the name of the repository.
- Challenges, no theory chapters (the Cat sites have both).
- The first three belong rather to session 6; without them, session 7 would start too high.
- The second block uses the data of his own student sheets, with the same results.
- Function names of the lessons; Enter does not move down; the error of a cell that takes itself is `#CICLE!`.
- In `errada`, the student says which result will change most before touching anything.
- `$` is explained only in the hints, with another cell as an example.
- `pressupost` wants the VAT taken from its cell: `=B4*1,21`, the formula of the student sheet, gets «he canviat les dades i s'ha equivocat».
- `ajut` uses families by number, not by name.

## What to do next, in order

1. **Ask the user**, once he has tried them, in one dialog: is it right for his sessions?; does he want the look of the Cat sites (cat, selector of the
   family), although «Cat» is no longer in the name, or the look of the new ones?; Excel or Google Sheets in class (the names of the functions depend on it)? Done when he has done the fourteen.
2. **Review of the texts**, sentence by sentence (`js/ui/textos.js`; skill `artifact-revisio`, type `frases`).
3. **Publish.** Repository `step-quiz/fullcalcul`, Cloudflare Pages without build command, `fullcalcul.step-quiz.net`. With his permission: a card in
   `ins/index.html` and a row in the profile README of the organisation.
4. **More challenges**, only the ones he says (SPEC §5). Tell him that JSCat still lacks 12 of its 13 challenges and HTMLCat all of them: maybe those come first.

Known limits: no copy and paste, no inserting rows, no selection of several cells, no functions that fill several cells (`MMULT`).

## History

- **2026-12-26** — Prototype with six challenges.
- **2026-12-26** — Second block: eight more, with charts, random numbers and copying to the right.
