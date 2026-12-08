# neueface-annotate

A tiny inspect-and-comment layer for any interface. It's [Mesurer](https://mesurer.dev) with only the comments kept: point at an element, leave a note, and copy every note for your coding agent.

- **One file, no dependencies, no build.** `annotate.js` is a plain ES module with its CSS inside. It's 11.2 KB gzipped as written, 9.2 KB minified: [5–19× smaller than react-grab, agentation and Mesurer](COMPARISON.md). Works in React, Vue, Svelte or plain HTML.
- **No toolbar to fit into your UI.** You give it a trigger (your own button, `M`, or a call to `toggle()`).
- **Its styles can't clash with yours.** Everything renders in a shadow root, so page CSS doesn't leak in or out. Light and dark follow the system.
- **Done comments get out of the way.** Resolved comments are hidden by default; the comment list shows open, resolved or all of them.
- **Comments stay put.** Pins follow their element as the page scrolls and changes. Comments are saved in localStorage.
- **Same commands and export as Mesurer.** Comments are grouped by URL and viewport, with each element's selector and text.
- **Fast.** No listeners and no DOM until it's first turned on. See [Benchmark](#benchmark).

## Use it

Copy `annotate.js` into your project, or install it:

```bash
npm install neueface-annotate
```

```html
<button id="feedback">Comment</button>
<script type="module">
  import { createAnnotate } from "./annotate.js" // or "neueface-annotate"
  createAnnotate({ trigger: "#feedback" })
</script>
```

From a CDN, with no install. jsDelivr minifies any file when you ask for its `.min.js` name:

```js
import { createAnnotate } from "https://cdn.jsdelivr.net/npm/neueface-annotate/annotate.min.js"
```

In React, create it once in an effect:

```jsx
useEffect(() => {
  const annotate = createAnnotate({ trigger: "#feedback" })
  return () => annotate.destroy()
}, [])
```

`annotate.d.ts` has the types, for TypeScript and editor autocomplete. Plain JavaScript doesn't need it.

## Commands

These are Mesurer's comment commands. Hover or focus a control to see its tooltip and any keyboard shortcut. Use the keyboard icon to see all shortcuts, or click it to keep the list open. Hovering a pin previews its comment.

| Shortcut | Action |
| --- | --- |
| `M` | Toggle annotate mode (ignored while you're typing in a field) |
| Hover | Highlights the element |
| Click | Opens a comment box on that element. The page's own click does not go through |
| `Enter` / `Shift+Enter` | Sends the comment / adds a new line |
| Click a pin | Opens the thread. Reply, resolve it, or use the menus to edit messages, copy the selector or delete |
| Comments button (bar) | Opens the comment list. Show **Open** (default), **Resolved** or **All**; the choice also decides which pins are on the page. Click a comment to scroll to it and open its thread |
| `⌘K` / `Ctrl+K` | Copies the open comments for an agent, in Mesurer's format. Like Mesurer, it works whenever there are comments, even with annotate mode off or while typing |
| `⇧⌘K` / `Ctrl+Shift+K` | Resolves all open comments |
| `Backspace` / `Delete` | Deletes the open thread when focus is outside a text field |
| `⌘Z` / `⇧⌘Z` or `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / redo comment changes when focus is outside a text field |
| `Esc` | Closes one layer at a time: the shortcut list, a delete confirmation or menu, an edit, the comment box or thread, the comment list, then annotate mode |

## Options

| Option | Default | |
| --- | --- | --- |
| `trigger` | — | Element or selector; clicking it toggles annotate mode |
| `shortcut` | `"m"` | Single key that toggles annotate mode. `false` turns it off |
| `storageKey` | `"neueface-annotate"` | localStorage key; `false` keeps comments in memory only |
| `accentColor` | `#0d99ff` (light), `#0c8ce9` (dark) | Colour of highlights, pins and buttons |
| `onChange(comments)` | | Called whenever comments change. Use it to sync them to your backend |
| `onToggle(enabled)` | | Called when annotate mode turns on or off |

## Instance

```ts
annotate.enable() / disable() / toggle() / enabled
annotate.getComments() / setComments(list) / clear()
annotate.copy()     // Promise<boolean>
annotate.format()   // the agent text, without copying it
annotate.destroy()
```

## Benchmark

Open `bench.html` from any static server. It loads `annotate.js` as written (not minified) on a page with 2,000 elements and 100 pinned comments. Fast operations are measured in batches of hundreds and averaged. Below is the median of 5 runs in headless Chromium. Timings vary by about ±30% with machine load, so compare versions in the same session, cross-origin isolated so timings are precise to 5 µs:

```
size                 32.5 KB · 11.2 KB gz
createAnnotate()     11 µs     (overlay not built until first enable)
first enable()       1.2 ms    (builds the overlay)
enable()/disable()   22 µs
hover event          0.33 µs
hover frame          47 µs avg · 75 µs p95
setComments(100)     0.15 ms   (first call: 0.65 ms)
scroll frame         0.15 ms avg · 0.25 ms p95   (100 pins)
idle, on, pins       0 frames/s
format(100)          0.11 ms
```

It's fast because:
- **Nothing runs while it's off.** Only the toggle shortcut and the trigger click are listened to, and the overlay is out of the page. It isn't built until first use.
- **No hit testing of its own.** Hover and click use the element the browser already found to deliver the pointer event. Calling `elementFromPoint` again would cost Chrome over 100 µs on the first call after each frame.
- **The frame loop sleeps.** It runs only while something moves. It stops after 30 still frames, and scrolling, resizing, the pointer, DOM changes and CSS animations wake it.
- **No layout thrashing.** Each frame reads every position first, then writes only the values that changed.
- **Scrolling is one write.** Pins sit at page coordinates in a layer that follows the scroll. Only pins whose page position changed (on a fixed header, in a scrolled panel) are moved, and pins off screen are hidden and left alone. Pins move with `translate`, which needs no layout.
- **Pointer moves only touch the highlight.** Pins are re-measured only after something that can move them: a scroll, a resize, a DOM change or an animation.
- **Contained.** The overlay host has `contain: strict`, so its style and layout never spill into the page's.
- **Cheap renders.** The overlay is parsed from one template, and one listener handles every control. Pins are re-rendered only when a comment changes.

## Files

| File | |
| --- | --- |
| `annotate.js` | The whole library |
| `annotate.d.ts` | Types (optional) |
| `index.html` | Playground |
| `test.html` | Tests: open it, results show on the page |
| `bench.html` | Benchmark: open it, results show on the page |
| `COMPARISON.md` | Size against react-grab, agentation and Mesurer |

Modules need a server, not `file://`. Any static server works, for example `python3 -m http.server` in this folder, then http://localhost:8000.
