# Contributing

```sh
pnpm install
pnpm run data    # the dictionary and test data
pnpm build
pnpm run model
pnpm check
```

- The package has no runtime dependencies.
- Methods are our own, worked out from published papers. No other package's source is copied or read for it.
- A change to how text is split or read is judged on GSD dev and the everyday test; the other test sets are only
  reported.
- Every figure in the guides comes from `compare/figures.json`. Measure again, then `node scripts/tables.mjs` and
  `node scripts/charts.mjs`.
- Guides are in English (`docs/guides`) and Japanese (`docs/guides/ja`).
