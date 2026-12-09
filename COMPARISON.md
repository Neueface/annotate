# Comparison

neueface-annotate against the other annotate tools for coding agents. Measured on 2026-12-09.

## Size

| | Gzipped | Dependencies, as the package declares them |
| --- | --- | --- |
| **neueface-annotate** | **11.4 KB** | none |
| neueface-annotate, headless core | 3.8 KB | none |
| [react-grab](https://www.react-grab.com/) 0.2.0 | 50.8 KB on start, 97.4 KB in all | `bippy`, `@react-grab/cli`; React 17+ as an optional peer |
| [agentation](https://www.agentation.com/) 3.1.2 | 104.6 KB | React 18+ and react-dom as optional peers |
| [Mesurer](https://mesurer.dev/) 0.2.7 | 171 KB on start, 181 KB in all | `@zumer/snapdom` (for screenshots, not counted); React 18+ and react-dom as peers |

React itself isn't counted for any of them. Where a page has to load it for the tool, that's about 45 KB more.

## What each does

- **neueface-annotate:** point, comment, copy for an agent in Mesurer's format. Comment list, undo, tab sync, iframes, keyboard and touch. A headless core (store, picker, tracker) to build your own UI.
- **react-grab:** picks elements and sends their context to an agent, including the React component and source file behind them, which neueface-annotate can't do. Also ships `core` and `primitives` entry points.
- **agentation:** visual feedback for coding agents, as an annotation toolbar.
- **Mesurer:** inspect, measure, annotate and record any live interface. neueface-annotate is Mesurer's comment feature on its own, in the same data format.

## Speed

neueface-annotate, from `bench.html` (headless Chromium, 2,000-element page, 100 pins):

| | |
| --- | --- |
| While off | no listeners, no DOM |
| While on, nothing moving | 0 frames/s |
| Hover frame | 0.05 ms |
| Scroll frame, 100 pins | 0.06 ms |

The other tools' speed hasn't been measured, so no speed comparison is made here.

## How sizes were measured

Each package was downloaded from npm, bundled and minified the same way, and gzipped at level 9. React and react-dom were left out, since the host app supplies them. CSS is included for all four, since each injects its styles from JavaScript.

```sh
mkdir pkgs && cd pkgs
for p in react-grab agentation mesurer; do npm pack $p; done
for f in *.tgz; do mkdir -p "${f%.tgz}" && tar -xzf "$f" -C "${f%.tgz}"; done
# Entries: react-grab dist/index.js, agentation dist/index.mjs, mesurer dist/index.js, ../annotate.js, ../core.js
npx esbuild@0.25 <entry> --bundle --minify --format=esm --splitting --outdir=out/<name> \
  --external:react --external:react-dom --external:react/jsx-runtime --external:@zumer/snapdom
gzip -9c out/<name>/<entry-name>.js | wc -c   # on start
cat out/<name>/*.js | gzip -9 | wc -c          # in all
```
