# Ground-track viewer (SPA)

Single-page viewer for satellite ground tracks on two conformal maps that tile the plane: Peirce quincuncial and Lee's tetrahedral map in an oblique aspect. It began as a port of `../proto/viewers/peirce.html` to Vite, TypeScript and React. The Peirce projection and its tiling rules are those of `../README.md`; the oblique Lee map and the metrics are those of the [monograph](https://github.com/yuya-maemichi-synspective/ground-track-projection/blob/HEAD/report.md).

Developed with Node 26.13.1 and npm 11.20.0; Node 22.12 or later and Node 24 also work. Run the commands from this directory.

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

`../.github/workflows/pages.yml` lints, tests and builds the viewer and deploys it to <https://yuya-maemichi-synspective.github.io/ground-track-projection-viewer/> on every push to `main`. It can also be started by hand from the Actions tab.

Documentation:

- [docs/architecture.md](docs/architecture.md): threads, messages, chunks, rendering, the React boundary and the source layout.
- [docs/measurements.md](docs/measurements.md): dated measurements the design rests on.
- [docs/backlog.md](docs/backlog.md): deferred work and known limits.
