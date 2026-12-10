# 0001: API Peer Range and Bun Export Condition

- **Status:** Accepted
- **Date:** 2026-12-10

## Context

flowscripter/io-plugin-filesystem#48 moves the plugin to a `tsc` build with `@flowscripter/pluggable-io-framework-api` as a `peerDependency` and declared in the plugin's `sharedModules`. It did not fix the semver range, or whether Bun consumers load the source or the emitted JS.

## Decision

- The peer range and the `sharedModules` range are both `^3.1.0`, the oldest API release with the resume support (`ResumeToken`, `MultipartWriter`) the plugin uses. They are not pinned to the exact dev version, so a host on any 3.x release from 3.1.0 accepts the plugin.
- `exports` has a `bun` condition pointing at `./index.ts`, as in `example-cli-plugin`, so `src` and `index.ts` are published. Other runtimes and type-checkers use `dist`.

## Consequences

- The peer range is raised by hand when the plugin starts using a newer API feature. `sharedModules` reads it from `package.json` (ADR 0002).
