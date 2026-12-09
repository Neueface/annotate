# neueface-annotate

The smallest annotate tool. Point at any element, leave a comment, copy them all for your coding agent.

**11.4 KB** gzipped. **3.8 KB** headless. No dependencies, no framework, no build. [4–16× smaller](COMPARISON.md) than react-grab, agentation and Mesurer.

Drop `annotate.js` and `core.js` into your project:

```html
<script type="module">
  import { createAnnotate } from "./annotate.js"
  createAnnotate()
</script>
```

Press `M`, click anything, type, `Enter`. `⌘K` copies every comment for your agent, in Mesurer's format.

## Build your own

The UI is built from three headless parts. Use them for yours.

```js
import { createStore, createPicker, createTracker, captureTarget } from "./core.js"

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
