# neueface-annotate

A tiny inspect-and-comment layer for any interface. It's [Mesurer](https://mesurer.dev) with only the comments kept: point at an element, leave a note, and copy every note for your coding agent.

- **One file, no dependencies, no build.** `annotate.js` is a plain ES module with its CSS inside. It's 13.3 KB gzipped as written, 10.5 KB minified: [5–17× smaller than react-grab, agentation and Mesurer](COMPARISON.md). Works in React, Vue, Svelte or plain HTML.
- **No toolbar to fit into your UI.** You give it a trigger (your own button, `M`, or a call to `toggle()`).
- **Its styles can't clash with yours.** Everything renders in a shadow root, so page CSS doesn't leak in or out. Light and dark follow the system.
- **Done comments get out of the way.** Resolved comments are hidden by default. The comment list shows open, resolved or all of them, from every page, and you can search it.
- **Comments stay put.** Pins follow their element as the page scrolls and changes, including inside shadow roots and same-origin iframes. A comment re-attaches to an element with the same tag and text (numbers and a changed ending are allowed), so it doesn't jump to a neighbour when the page changes. Pins hide when their element is scrolled out of view, including out of a scrolled panel or iframe. Comments are saved in localStorage and stay in sync across tabs.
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

In React, create it once in an effect. It needs `window` and `document`, so with server rendering (Next.js and others) call it only in the browser, in an effect or a `"use client"` component. Importing the module on the server is fine:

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
| Click | Opens a comment box on that element. The page's own click does not go through. On touch screens, tap; a touch that scrolls does nothing |
| `Tab`, then `Enter` | Comments on the focused element, without a mouse. Focus goes back to it after you send |
| `Enter` / `Shift+Enter` | Sends the comment / adds a new line |
| Click a pin | Opens the thread. Reply, resolve it, or use the menus to edit messages, copy the selector or delete |
| Comments button (bar) | Opens the comment list, newest first, from every page (like `⌘K`). Show **Open** (default), **Resolved** or **All**; the choice also decides which pins are on the page. Search messages and selectors. Click a comment to scroll to it and open its thread, or to go to its page. "Not found on page" marks a comment whose element is gone. **Delete all** deletes the listed comments (`⌘Z` brings them back) |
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
| `author` | `"You"` | Name saved on new messages and shown on them. Messages keep the name they were written with |
| `onChange(comments)` | | Called whenever you change comments. Use it to save them to your backend. Not called for `setComments` or for changes from another tab |
| `onToggle(enabled)` | | Called when annotate mode turns on or off |

## Instance

```ts
annotate.enable() / disable() / toggle() / enabled
annotate.getComments() / setComments(list) / clear()
annotate.copy()     // Promise<boolean>
annotate.format()   // the agent text, without copying it
annotate.destroy()
```

To load comments from a backend, call `setComments(list)`. It replaces every comment, saves them to localStorage and clears undo history, but doesn't call `onChange`, so it can't echo back to the server. `getComments()` and `setComments()` copy, so changing the array you get or pass has no effect.

## Data

Comments are plain JSON, the same shape as Mesurer's, so threads move between the two. `annotate.d.ts` has the full types.

```js
{
  id, status: "open" | "resolved", createdAt, updatedAt,   // times are Date.now() ms
  messages: [{ id, role: "user", text, createdAt, author? }],
  target: {
    url, viewport: { width, height },
    selector, shadowPath,   // shadowPath: selectors of the shadow hosts and iframes on the way, outermost first
    tagName, textSnippet,   // checked when re-attaching: same tag, same text (Mesurer's format)
    htmlPreview, attributes, styles, rect, anchor, documentPoint,
  },
}
```

A comment is shown on the page whose URL matches its `target.url`, ignoring the `#hash`.

## Benchmark

Open `bench.html` from any static server. It loads `annotate.js` as written (not minified) on a page with 2,000 elements and 100 pinned comments. Fast operations are measured in batches of hundreds and averaged. Below is the median of 5 runs in headless Chromium. Timings vary by about ±30% with machine load, so compare versions in the same session, cross-origin isolated so timings are precise to 5 µs:

```
size                 39.0 KB · 13.3 KB gz
createAnnotate()     15 µs     (overlay not built until first enable)
first enable()       1.4 ms    (builds the overlay)
enable()/disable()   13 µs
hover event          0.49 µs
hover frame          51 µs avg · 75 µs p95
setComments(100)     0.18 ms   (first call: 0.56 ms)
scroll frame         61 µs avg · 85 µs p95   (100 pins)
idle, on, pins       0 frames/s
format(100)          51 µs
```

It's fast because:
- **Nothing runs while it's off.** Only the toggle shortcut and the trigger click are listened to, and the overlay is out of the page. It isn't built until first use.
- **No hit testing of its own.** Hover and click use the element the browser already found to deliver the pointer event. Calling `elementFromPoint` again would cost Chrome over 100 µs on the first call after each frame.
- **The frame loop sleeps.** It runs only while something moves. It stops after 30 still frames, and scrolling, resizing, the pointer, DOM changes and CSS animations wake it.
- **No layout thrashing.** Each frame reads every position first, then writes only the values that changed.
- **Pins out of view cost nothing.** An IntersectionObserver tells which commented elements are out of view, also inside scrolled panels and iframes, so their positions aren't read each frame.
- **Scrolling is one write.** Pins sit at page coordinates in a layer that follows the scroll. Only pins whose page position changed (on a fixed header, in a scrolled panel) are moved, and pins off screen are hidden and left alone. Pins move with `translate`, which needs no layout.
- **Pointer moves only touch the highlight.** Pins are re-measured only after something that can move them: a scroll, a resize, a DOM change or an animation.
- **Contained.** The overlay host has `contain: strict`, so its style and layout never spill into the page's.
- **Missing elements aren't searched for every frame.** A comment whose element isn't found is looked up again only after the DOM changes, at most 5 times a second.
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

The tests pass in Chromium, WebKit and Firefox (headless, through Playwright). Touch was checked with real taps in mobile Chromium only.

Modules need a server, not `file://`. Any static server works, for example `python3 -m http.server` in this folder, then http://localhost:8000.
