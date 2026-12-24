# kirimoji

| | |
|---|---|
| Package | `@johnmorrisdotca/kirimoji` (private, not published) |
| Repo | none yet |
| Board | `modules` |
| Title prefix and `--area` | `kirimoji` |
| Ports | 9425 to 9449 |
| Checks | `pnpm run build`, `pnpm test`, `pnpm run lint` |

## Rules

- **No runtime dependencies.** `src/` reads a model file it is given.
- **Own methods**, from published papers. No other package's source is opened.
- **Answers first.** `split` is held to the slow version in `test/slow.ts`.
- **The dictionary's notice travels with every model** (UniDic, BSD): copyright, conditions and disclaimer.
- **Choose on GSD dev, report on GSD test, PUD and KNBC.** No model is built from the corpora.
- `data/` and `models/` are not committed: `pnpm run data`, then `pnpm run model`.
