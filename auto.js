// The drop-in script: <script src="https://neueface.com/annotate.js"></script>
// Starts annotate (press M) and puts it on window.annotate. Options come from data-* attributes on the tag:
// data-trigger="#feedback" data-shortcut="c" data-storage-key="my-key" data-author="Ana" data-accent-color="#f60" data-toolbar="false"
// Everything else in annotate.js and core.js is on window.Annotate.
import { createAnnotate } from "./annotate.js"
export * from "./annotate.js"

const o = { ...document.currentScript?.dataset }
for (const k in o) if (o[k] == "false") o[k] = false
globalThis.annotate = createAnnotate(o)
