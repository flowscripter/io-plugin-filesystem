# io-plugin-filesystem

Bun library: a `file` protocol `IOProviderFactory` plugin for pluggable-io-framework.

## Build and Checks

- `bun run build` runs `tsc -p tsconfig.build.json`: emits `dist/index.js`, `dist/src/**` and `.d.ts` files. It is also the typecheck for `index.ts` and `src/`; `bunx tsc --noEmit` covers the tests.
- `bun test`, `bun lint --max-warnings=0 index.ts src/ tests/`, `bun fmt --check`.
- `tests/FilesystemPlugin.test.ts` runs `bun run build` and loads `dist/index.js` through `LocalFolderPluginRepository`. The build runs in a `beforeAll` with a 120 s timeout, because `tsc` can exceed the 5 s default on slow Windows runners.
- `bunfig.toml` excludes `dist/**` from coverage, so the CI coverage gate measures `src/` only.

## Packaging

- `exports`: `bun` -> `./index.ts`, `types` -> `./dist/index.d.ts`, `default` -> `./dist/index.js`. No bundle.
- `@flowscripter/pluggable-io-framework-api` is a `peerDependency` (also in `devDependencies`). `src/FilesystemPlugin.ts` sets `sharedModules` from that peer range by importing `../package.json` (`resolveJsonModule`; `tsc` copies it to `dist/package.json`, which ships), see ADR 0002. Raise the range only in `peerDependencies` when the plugin starts using newer API features.
- `@flowscripter/pluggable-io-framework-api` dev version is `^3.2.0` for the `getNativeLocator` type; the peer range stays `^3.1.0` because the method is optional and the plugin imports nothing new from the API (ADR 0003).
- Any test that loads the plugin through a `PluginManager` must call `registerSharedModules` for the API package first, or the plugin is rejected as invalid.

## Provider

- `ENOENT` from `getReadableStream`, `getProperties` and `delete` is rethrown as `PermanentIOError` with the Node error as `cause` (`rethrowMissing` in `src/FilesystemIOProvider.ts`); other errors pass through unchanged. `getReadableStream` `stat`s the file first because the Node read stream opens lazily. `PermanentIOError` exists in the API since 3.1.0, so the peer range is unchanged.
- `FilesystemIOProvider.getNativeLocator` returns `resolvePath(rootPath, path)`; with `write: true` it also creates the parent directory, matching `getWritableStream`.

## Docs

- README symbol names link to the API docs (part of .github#189). After changing README docs or exported names, run `bunx typedoc index.ts` then `python3 -I ~/projects/flowscripter/.github/actions/api-doc-links/api_doc_links.py --fix` (see the API Doc Links section of the `.github` README).
