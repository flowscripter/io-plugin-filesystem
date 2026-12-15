# 0003: Keep the API Peer Range at ^3.1.0 for getNativeLocator

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

flowscripter/io-plugin-filesystem#49 implements `getNativeLocator`, which `@flowscripter/pluggable-io-framework-api` added in 3.2.0 as an optional `IOProvider` method. ADR 0001 says the peer range is raised when the plugin starts using a newer API feature.

## Decision

The dev dependency moves to `^3.2.0` so the method is type-checked against the interface. The peer range and `sharedModules` stay at `^3.1.0`: the plugin imports nothing new from the API at runtime, and a host on 3.1.x never calls the optional method, so the plugin still works there.

## Consequences

- Hosts on API 3.1.x keep loading the plugin.
- The peer range is raised only when the plugin imports a value or type from the API that 3.1.0 lacks.
