# kirimoji

| | |
|---|---|
| Package | `@johnmorrisdotca/kirimoji` |
| Repo | `johnmorrisdotca/kirimoji` (public) |
| Board | `modules` |
| Title prefix and `--area` | `kirimoji` |
| Ports | 9425 to 9449 |
| Checks | `pnpm run data`, `pnpm run model` once, then `pnpm check`, `pnpm docs:check`, `pnpm test:usage`; `pnpm dev` serves the demo on 9425 |

## Rules

- **No runtime dependencies.** `src/` reads a model file it is given.
- **Own methods**, from published papers. No other package's source is opened.
- **Answers first.** `split` is held to the slow version in `test/slow.ts`.
- **The dictionary's notice travels with every model** (UniDic, BSD): copyright, conditions and disclaimer.
- **Choose on GSD dev, report on GSD test, PUD and KNBC.** No model is built from the corpora.
- `data/` and `models/` are not committed: `pnpm run data`, then `pnpm run model`.
- **The models are the same on any computer:** the word counts are in `counts/`, and `scripts/model.sha256` records the
  models they give. A change that gives other models needs every figure measured again.
- Comparison files beyond `pnpm run data`: `sh scripts/fetch-compare.sh`.
