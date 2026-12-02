# Vendored anti-slop rules

Source: <https://github.com/dmmulroy/anti-slop>, commit `63dbb09f73438e550a6991dc6d778f979ffbf183` (the `main` branch head on 2026-12-02). The license is MIT, and `LICENSE` in this folder is anti-slop's license file, copied unchanged.

anti-slop has no npm package. This folder holds files copied by hand from the commit's `src/` folder, so this project owns them from now on. The project did not run anti-slop's `install-anti-slop` skill, because that skill copies and rewrites files on its own.

## Rules taken (6)

Each rule below is one that `@cloudflare/oxlint-config` 0.2.0 does not have, so this project turns it on in `oxlint.config.ts`:

- `no-module-mocking` (`rules/no-module-mocking.ts`): rejects Vitest and Jest module mocking in favor of real dependency seams.
- `no-runtime-typeof` (`rules/no-runtime-typeof.ts`): rejects ad hoc `typeof` narrowing instead of decoding input at its boundary.
- `no-shape-in-symbol-names` (`rules/no-shape-in-symbol-names.ts`): rejects the substring "shape" in names this project owns.
- `no-unknown-parameters` (`rules/no-unknown-parameters.ts`, with `shared/function-parameters.ts`): rejects `unknown` on function inputs.
- `require-readable-spacing` (`rules/require-readable-spacing.ts`, with `vendor/eslint-stylistic/`): requires blank lines between declarations and control flow.
- `require-safety-comment-for-type-assertion` (`rules/require-safety-comment-for-type-assertion.ts`): requires a `SAFETY:` comment on each non-const type assertion.

`shared/scope.ts` is used by `no-module-mocking`. `vendor/eslint-stylistic/` holds the padding-line rule that `require-readable-spacing` wraps, with its own `LICENSE` and `UPSTREAM.md`.

## Rules not taken

- Twelve generic rules that the preset already has, so turning on the anti-slop copies would duplicate them: `no-array-filter-map`, `no-reduce-accumulator-copy`, `no-chained-type-assertions`, `no-conditional-empty-object-spread`, `no-known-value-widening`, `no-object-parameters`, `no-reflect-apply`, `no-reflect-get`, `no-unknown-returns`, `no-unknown-type-aliases`, `no-unsafe-dictionary-type` and `no-widen-then-assert`.
- Five Effect rules (`src/effect/`): this project does not use Effect, and anti-slop's README enables them only in projects that depend on Effect.

## Files left out

- Test files (`src/**/*.test.ts`), which need anti-slop's `tsx` test runner.
- `src/index.ts` as a whole, which registers all eighteen generic rules. `index.ts` in this folder registers only the six rules above.
- The install skill, its assets and its scripts, and anti-slop's own `package.json`, `tsconfig.json` and CI files.

## Differences from upstream

- `no-runtime-typeof`: restored verbatim from upstream, including its `allowInTypeGuards` option. The config enables it with `{ allowInTypeGuards: true }` because the tests read JSON that pi writes and must check it at runtime; the checks live in type predicates at the point where the JSON is parsed.
- `require-safety-comment-for-type-assertion`: the upstream `markers` option is removed, with the helpers only it used. This project's config sets no options, so the rule reports the same as upstream does with its defaults.
- `no-shape-in-symbol-names`: the exported constant is named `noShapeInSymbolNamesRule` instead of upstream's `noForbiddenTermInSymbolNamesRule`, so it matches the file and the rule id.
- The other copied files are unchanged. Their relative imports (`../shared/`, `../vendor/`) still work because this folder keeps upstream's layout.
- `index.ts` is new: it imports the six rules and registers them under the names listed above.
- Upstream pins `oxlint` and `@oxlint/plugins` at 1.78.0. This project pins 1.96.0 for both, so the copied rules run on the newer plugin API. `npm run lint` loads all six rules on that version.

## Updating

To take a newer anti-slop commit, compare each copied file against the new upstream file, port only the changes that matter, keep the edits listed under "Differences from upstream" or drop them deliberately, and update the commit hash at the top of this file.
