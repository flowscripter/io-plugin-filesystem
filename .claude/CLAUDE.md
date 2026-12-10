# io-plugin-filesystem

Bun library: a `file` protocol `IOProviderFactory` plugin for pluggable-io-framework.

## Build and Checks

- `bun run build` runs `tsc -p tsconfig.build.json`: emits `dist/index.js`, `dist/src/**` and `.d.ts` files. It is also the typecheck for `index.ts` and `src/`; `bunx tsc --noEmit` covers the tests.
- `bun test`, `bunx oxlint index.ts src/ tests/`, `bunx oxfmt --check`.
- `tests/FilesystemPlugin.test.ts` runs `bun run build` and loads `dist/index.js` through `LocalFolderPluginRepository`.
- `bunfig.toml` excludes `dist/**` from coverage, so the CI coverage gate measures `src/` only.

## Packaging

- `exports`: `bun` -> `./index.ts`, `types` -> `./dist/index.d.ts`, `default` -> `./dist/index.js`. No bundle.
- `@flowscripter/pluggable-io-framework-api` is a `peerDependency` (also in `devDependencies`). `src/FilesystemPlugin.ts` sets `sharedModules` from that peer range by importing `../package.json` (`resolveJsonModule`; `tsc` copies it to `dist/package.json`, which ships), see ADR 0002. Raise the range only in `peerDependencies` when the plugin starts using newer API features.
- Any test that loads the plugin through a `PluginManager` must call `registerSharedModules` for the API package first, or the plugin is rejected as invalid.
