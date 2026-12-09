# Size comparison

Measured on 2026-12-08. Each package was downloaded from npm, then bundled and minified the same way (esbuild 0.25, `--bundle --minify --format=esm --splitting`, React and react-dom left out since the host app supplies them), then gzipped at level 9. CSS is included for all four: each one injects its styles from JavaScript.

| | Loaded on start (gzipped) | Everything (gzipped) | Needs |
| --- | --- | --- | --- |
| **neueface-annotate** 0.0.1 | **11.4 KB** | **11.4 KB** | nothing |
| neueface-annotate core only (no UI) | 3.8 KB | 3.8 KB | nothing |
| [react-grab](https://www.react-grab.com/) 0.2.0 | 50.8 KB | 97.4 KB | React 17+ |
| [agentation](https://www.agentation.com/) 3.1.2 | 104.6 KB | 104.6 KB | React 18+, react-dom |
| [mesurer](https://mesurer.dev/) 0.2.7 | 171 KB | 181 KB, plus `@zumer/snapdom` when it takes screenshots | React 18+, react-dom |

- neueface-annotate as written (not minified) is 15.0 KB gzipped for the UI and core together. The UI imports the core, so the minified figure bundles both. Since the first measurement (9.2 KB) it gained the comment list's search, all pages and Delete all, iframes, keyboard and touch picking, tab sync and safer re-attaching. The table uses the minified size, like the others.
- On a page without React, the other three also need React itself: roughly another 45 KB gzipped.
- Only neueface-annotate's runtime cost has been benchmarked (see the README). The others' speed hasn't been measured, so no speed comparison is claimed.

## They don't do the same job

- **react-grab** reads React's internals to tell an agent which component and source file an element comes from.
- **agentation** is a larger React annotation toolbar.
- **mesurer** also measures, inspects and records the screen.
- **neueface-annotate** only does point, comment and copy, on any page, React or not. It can't name the component or source file behind an element.

## How to re-measure

```sh
mkdir pkgs && cd pkgs
for p in react-grab agentation mesurer; do npm pack $p; done
for f in *.tgz; do mkdir -p "${f%.tgz}" && tar -xzf "$f" -C "${f%.tgz}"; done
# For each entry (react-grab: dist/index.js, agentation: dist/index.mjs, mesurer: dist/index.js, plus ../annotate.js):
npx esbuild@0.25 <entry> --bundle --minify --format=esm --splitting --outdir=out/<name> \
  --external:react --external:react-dom --external:react/jsx-runtime --external:@zumer/snapdom
gzip -9c out/<name>/<entry-name>.js | wc -c   # loaded on start
cat out/<name>/*.js | gzip -9 | wc -c          # everything
```
