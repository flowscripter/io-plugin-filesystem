# io-plugin-filesystem

[![version](https://raw.githubusercontent.com/flowscripter/io-plugin-filesystem/badges/version.svg)](https://github.com/flowscripter/io-plugin-filesystem/releases)
[![build](https://github.com/flowscripter/io-plugin-filesystem/actions/workflows/release-bun-library.yml/badge.svg?branch=main)](https://github.com/flowscripter/io-plugin-filesystem/actions/workflows/release-bun-library.yml?query=branch%3Amain+is%3Asuccess)
[![coverage](https://raw.githubusercontent.com/flowscripter/io-plugin-filesystem/badges/coverage.svg)](https://github.com/flowscripter/io-plugin-filesystem/blob/badges/coverage.md)
[![docs](https://raw.githubusercontent.com/flowscripter/io-plugin-filesystem/badges/docs.svg)](https://flowscripter.github.io/io-plugin-filesystem/index.html)
[![license](https://raw.githubusercontent.com/flowscripter/io-plugin-filesystem/badges/license.svg)](https://github.com/flowscripter/io-plugin-filesystem/blob/main/LICENSE)

> Local filesystem source/sink plugin for [pluggable-io-framework](https://github.com/flowscripter/pluggable-io-framework)

## Key Features

- Implements the [`IOProviderFactory`](https://flowscripter.github.io/pluggable-io-framework-api/interfaces/IOProviderFactory.html)/[`IOProvider`](https://flowscripter.github.io/pluggable-io-framework-api/interfaces/IOProvider.html) contract from
  [pluggable-io-framework-api](https://github.com/flowscripter/pluggable-io-framework-api)
  for the local filesystem - both source and sink.
- Factory for the `file` protocol with the `js` payload kind. Locations are
  `file:` URLs (`file:///foo` or `file:/foo`) or bare paths, validated by
  [`filesystemLocationSchema`](https://flowscripter.github.io/io-plugin-filesystem/variables/filesystemLocationSchema.html) (`path`, plus an optional `filename` for a
  single entry or a glob `pattern` for matching entries). `toProviderInputs`
  joins `path` and `filename` with the OS path separator into a
  [`LocationTarget`](https://flowscripter.github.io/pluggable-io-framework-api/types/LocationTarget.html).
- Config: `{ rootPath?: string }` (validated with Zod) - `rootPath` is
  optional, defaulting to `""`. All paths passed to provider methods are
  resolved and sandboxed against `rootPath` - a path that would escape it is
  rejected. `rootPath: ""` (or omitted) is an explicit sentinel for "no
  restriction" (full filesystem access), since POSIX `"/"` isn't a
  meaningful "everything" root on Windows (multiple drive letters, no
  single filesystem root). Locations parsed from strings always use the
  unrestricted config.
- `list` (recursive, regex-filterable), `getProperties`
  (size/lastModified/isContainer plus a `mode` extension property),
  `setProperties` (`lastModified` plus a `mode` property validated by
  [`filesystemSettablePropertySchema`](https://flowscripter.github.io/io-plugin-filesystem/variables/filesystemSettablePropertySchema.html)), `delete`, `createContainer` and
  `joinKey`.
- A missing entry (`ENOENT`) on `getReadableStream`, `getProperties` or
  `delete` throws [`PermanentIOError`](https://flowscripter.github.io/pluggable-io-framework-api/classes/PermanentIOError.html) with the original Node error as
  `cause`, so consumers such as `io-gateway-http` can tell "not found" apart
  from other failures. Other errors keep their original type.
- Readable handles implement [`RangeReadable`](https://flowscripter.github.io/pluggable-io-framework-api/interfaces/RangeReadable.html) (`readRange(start, end)` with
  an exclusive `end`). Writable handles implement [`ResumableWritable`](https://flowscripter.github.io/pluggable-io-framework-api/interfaces/ResumableWritable.html):
  resuming appends from the file's current size, reported as `startOffset`.
- Multipart writes (concurrent byte-range parts written directly to file
  offsets via a single shared file handle) at a caller-supplied part size -
  `getPartSizeConstraints` reports unconstrained bounds with an 8MB default,
  since the local filesystem imposes no real part-size limits.
- `canDirectTransfer`/`directCopy`/`directMove`: two [`FilesystemIOProvider`](https://flowscripter.github.io/io-plugin-filesystem/classes/FilesystemIOProvider.html)
  instances with the same `rootPath` copy/move directly (`cp`/`rename`, with
  an `EXDEV` cross-device fallback to recursive copy+delete) instead of
  streaming. `supportsRecursiveDirectTransfer` is `true` - a directory
  `sourcePath` is copied/moved recursively in one `directCopy`/`directMove`
  call, preserving empty subdirectories.
- `getNativeLocator(path, { write? })`: returns the entry's absolute local
  path, so a native tool (ffprobe, mediainfo, exiftool, ...) can open the
  file itself instead of reading it through a stream or `io-gateway-http`.
  The path is sandboxed against `rootPath` like every other method, so a
  path that escapes the root (lexically or through a symlink) is rejected.
  With `write: true` the parent directory is created first and the returned
  path is where the tool should write. `expiresInSec` is ignored, since a
  local path does not expire.
- Published as `tsc` output (`dist/index.js` plus `.d.ts` declarations),
  loaded by `dynamic-plugin-framework` via `import()` - proven end to end in
  this repo's tests via a real [`LocalFolderPluginRepository`](https://flowscripter.github.io/dynamic-plugin-framework/classes/LocalFolderPluginRepository.html), not just
  type-checking. Bun consumers import the TypeScript source through the
  `bun` export condition.
- `@flowscripter/pluggable-io-framework-api` is a `peerDependency` (`^3.1.0`)
  supplied by the host, and the plugin declares the same range in its
  `sharedModules`, read at build time from `package.json`. A host registers the API package with
  [`registerSharedModules`](https://flowscripter.github.io/dynamic-plugin-framework/functions/registerSharedModules.html) (or an import map in a browser) before loading
  the plugin, so `instanceof` checks on API classes such as
  [`PermanentIOError`](https://flowscripter.github.io/pluggable-io-framework-api/classes/PermanentIOError.html) work across the plugin boundary. A host that has not
  registered it gets `isValidPlugin: false` from `loadPlugin`.
- Discoverable via [`NpmPluginRepository`](https://flowscripter.github.io/dynamic-plugin-framework/classes/NpmPluginRepository.html) (the mechanism behind
  `dynamic-cli-framework`'s `plugin add`/`plugin list` commands): the
  package.json `pluggable-io-framework` field declares this package's
  extension points, so once installed into a CLI's local plugin store it is
  found without the consuming CLI needing a direct npm dependency on it -
  also proven end to end in this repo's tests, not just type-checking.

## String and Structured Locations

A `file` location can be given in two forms:

- A string: a `file:` URL (`file:///foo` or `file:/foo`, no host) or a bare
  path. `parseLocationString` returns only `{ path }`, so a string always
  addresses the whole `path` as a `container` target. Strings are the
  convenient form for code holding a path or URL, and the form other
  providers use when they resolve a `file` location.
- A structured location object, `{ path, filename?, pattern? }`, validated
  by [`filesystemLocationSchema`](https://flowscripter.github.io/io-plugin-filesystem/variables/filesystemLocationSchema.html) directly. It is needed to address a single
  file (`filename`, an `entry` target) or the files matching a glob
  (`pattern`, a `pattern` target), which a string cannot express.

## Usage

Loaded as a [dynamic-plugin-framework](https://github.com/flowscripter/dynamic-plugin-framework)
plugin - see that project's
[Shared Modules](https://github.com/flowscripter/dynamic-plugin-framework/blob/main/README/implementation-details.md#shared-modules)
docs for how a host supplies `@flowscripter/pluggable-io-framework-api`.
Direct usage, where `registry` is a pluggable-io-framework
`ProviderRegistry` (or any [`ProviderResolver`](https://flowscripter.github.io/pluggable-io-framework-api/interfaces/ProviderResolver.html)):

```typescript
import { filesystemIOProviderFactory } from "@flowscripter/io-plugin-filesystem";

const provider = await filesystemIOProviderFactory.createProvider(
  { rootPath: "/data" },
  { resolver: registry },
);
```

## Development

Install dependencies:

`bun install`

Test:

`bun test`

Build `dist/` (JS and declarations, also the typecheck):

`bun run build`

Format:

`bun fmt`

Format check:

`bun fmt --check`

Lint (warnings fail the check):

`bun lint --max-warnings=0 index.ts src/ tests/`

Formatting and linting use Bun's built-in `bun fmt` and `bun lint` with their default style and rules. Lint warnings fail the check, as they do in CI.

Generate HTML API Documentation:

`bunx typedoc index.ts`

## Documentation

### Overview

Refer to
[pluggable-io-framework-api](https://github.com/flowscripter/pluggable-io-framework-api)
and
[pluggable-io-framework](https://github.com/flowscripter/pluggable-io-framework)
for the contract and orchestration this plugin implements.

### API

Link to auto-generated API docs:

[API Documentation](https://flowscripter.github.io/io-plugin-filesystem/index.html)

## Design Records

- [Architecture decision records](design/adr/) for decisions specific to this repo
- [Change specs and plans](design/changes/) from the agentic development workflow

## License

MIT © Flowscripter
