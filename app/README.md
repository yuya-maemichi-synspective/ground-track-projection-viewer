# Ground-track viewer (SPA)

Single-page viewer for satellite ground tracks on the Peirce quincuncial tiling. It is a port of `../viewer.html` to Vite, TypeScript and React; the projection, tiling rules and metrics are those of `../handoff.md`.

Developed with Node 26.13.1 and npm 11.20.0; run the commands from this directory.

```sh
npm install
npm run dev      # development server
npm test         # unit tests (Vitest)
npm run bench    # timings of the worker's stages
npm run build    # type-check and production build into dist/
npm run preview  # serve the production build
npm run lint     # lint (oxlint)
```

Unit tests sit at the bottom of the source files in `if (import.meta.vitest)` blocks; tests that need extra dependencies or fixtures are separate `*.test.ts` files, and benchmarks are `*.bench.ts` files.

Documentation:

- [docs/architecture.md](docs/architecture.md): threads, messages, chunks, rendering, the React boundary and the source layout.
- [docs/measurements.md](docs/measurements.md): dated measurements the design rests on.
- [docs/backlog.md](docs/backlog.md): deferred work and known limits.
