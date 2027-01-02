# Contributing to Marrow

Requires **Node.js ≥ 24**.

```bash
git clone https://github.com/raiz-toff/Marrow.git
cd Marrow
npm install
npm run compile
npm test
```

Optional vendor icon packs (`aws`, `azure`, `gcp`) are fetched on demand (`npm run marrow -- icons fetch --yes`) and are never committed — see [icon-packs/LICENSES.md](icon-packs/LICENSES.md).

## Rules for changes

1. **Deterministic builds:** Output must be reproducible byte-for-byte with zero nondeterministic timestamps, ordering, or random IDs.
2. **Machine-readable diagnostics:** Validation errors carry a stable code, path, line/column, fix hint, and `did-you-mean` suggestions.
3. **Never hand-edit generated artifacts:** Do not edit `output/`, `**/dist/`, `docs/public/r/`, or fetched vendor SVGs.
4. **Docs & schema parity:** Update `docs/content/docs/(marrow)/reference/` in the same PR when modifying schema keys, CLI flags, or diagnostics.
5. **AI disclosure & ownership:** AI coding tools are welcome, provided you understand, verify, and stand behind every submitted line.

## Submitting a pull request

Keep pull requests focused on one logical change, ensure `npm run compile && npm test` passes with zero errors, and summarize your change using the 3-point (`Before`, `Change`, `Future`) PR template.

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
