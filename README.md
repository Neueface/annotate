# annotate

The smallest annotate tool. Point at any element, leave a comment, copy them all for your coding agent.

**11.4 KB** gzipped. **3.8 KB** headless. No dependencies, no framework, no build. [4–16× smaller](COMPARISON.md) than react-grab, agentation and Mesurer.

```html
<script src="https://neueface.com/annotate.js"></script>
```

Press `M`, click anything, type, `Enter`. `⌘K` copies every comment for your agent, in Mesurer's format.

Options go on the tag: `data-trigger="#feedback"`, `data-within="main"`, `data-shortcut`, `data-storage-key`, `data-author`, `data-accent-color`, `data-toolbar="false"`. The instance is `window.annotate`.

Or install it:

```sh
npm i @neueface/annotate
```

```js
import { createAnnotate } from "@neueface/annotate"
createAnnotate({ trigger: "#feedback" })
```

Without a bundler: `import … from "https://neueface.com/annotate.mjs"`. To pin a version: `https://cdn.jsdelivr.net/npm/@neueface/annotate@0.1.0/dist/annotate.js`.

## Own the code

No package, no script tag: two files in your repo, yours to change. Give your coding agent this prompt:

```text
Add the annotate tool (github.com/neueface/annotate) to this project by copying its source. Don't install a package.

1. Download these files unchanged into one folder in the project's source, such as src/lib/annotate/:
   https://raw.githubusercontent.com/neueface/annotate/main/core.js
   https://raw.githubusercontent.com/neueface/annotate/main/annotate.js
   If the project uses TypeScript, also core.d.ts and annotate.d.ts from the same place.
   annotate.js imports "./core.js", so keep them side by side. Keep the license comment at the top of each file.
2. Start it once, in the browser, in development only:
   import { createAnnotate } from "./lib/annotate/annotate.js"
   const annotate = createAnnotate()
   Call annotate.destroy() on cleanup. With server rendering (Next.js and the like), do this in an effect in a
   client component in the root layout, never on the server.
3. Add no dependencies and don't rewrite the files.
4. Tell me how to try it: press M, click an element, type a comment, press Enter. ⌘K copies all comments for you.
```

## Build your own

The UI is built from three headless parts. Use them for yours.

```js
import { createStore, createPicker, createTracker, captureTarget } from "@neueface/annotate/core"

const store = createStore() // comments, undo, localStorage, tab sync
const picker = createPicker({
  onPick(el, point) {
    const text = el && prompt("Comment")
    if (text) store.add(captureTarget(el, point), text)
  },
})
const tracker = createTracker({ threads: () => store.onPage(), onFrame: (pins) => {/* draw each pin at p.x, p.y */} })
picker.start()
tracker.start()
```

A full custom UI in 40 lines: [examples/minimal.html](examples/minimal.html). Types: [core.d.ts](core.d.ts), [annotate.d.ts](annotate.d.ts).

## Fast

Nothing runs while it's off or while nothing moves. 0.06 ms per scroll frame with 100 pins, 0.05 ms per hover frame.

MIT
