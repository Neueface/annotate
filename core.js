/*! @neueface/annotate · Copyright (c) 2026 Julien Thibeaut · MIT License: https://github.com/neueface/annotate/blob/main/LICENSE */
// Headless parts to build an annotation UI from: a comment store, an element picker and a pin tracker.
// annotate.js is the ready-made UI, built only from these.
const d = globalThis.document
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
const uid = () => Math.random().toString(36).slice(2)
const snip = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 240)
// Same text, give or take numbers and an edited ending ("Cart (3)" → "Cart (4)").
const near = (a, b, i = 0) => {
  a = a.replace(/\d+/g, 0)
  b = b.replace(/\d+/g, 0)
  while (i < a.length && a[i] == b[i]) i++
  return i * 2 >= Math.max(a.length, b.length)
}
const listen = (on, types, fn, to) => types.split(" ").map((t) => (on ? to.addEventListener : to.removeEventListener).call(to, t, fn, true))

/** The URL without its #hash: comments belong to the page they were left on. */
export const pageOf = (url = location.href) => url.split("#")[0]

export const getElementSelector = (el) => {
  const parts = []
  const tag = el.tagName.toLowerCase()
  for (let n = el; n && n != n.ownerDocument.documentElement; n = n.parentElement) {
    const t = n.tagName.toLowerCase()
    if (n.id) {
      parts.unshift(`${t}#${CSS.escape(n.id)}`)
      break
    }
    const same = [...(n.parentElement || n.getRootNode()).children].filter((s) => s.tagName == n.tagName)
    parts.unshift(same.length > 1 ? `${t}:nth-of-type(${same.indexOf(n) + 1})` : t)
  }
  return parts.join(" > ") || tag
}

// Same shape as Mesurer's, so comments move between the two.
export const captureTarget = (el, { x, y }) => {
  const { left, top, width, height } = el.getBoundingClientRect()
  const w = el.ownerDocument.defaultView
  const attributes = {}
  const shadowPath = []
  for (const a of el.attributes) if (!/^on|^style$/.test(a.name)) attributes[a.name] = a.value.slice(0, 240)
  // Shadow hosts and same-origin iframes between this document and the element; not the frames
  // this document itself sits in, which resolveTarget, starting here, could never find.
  for (let n = el; (n = n.getRootNode().host || (n.ownerDocument != d && n.ownerDocument.defaultView?.frameElement)); ) shadowPath.unshift(getElementSelector(n))
  return {
    url: location.href,
    viewport: { width: innerWidth, height: innerHeight },
    selector: getElementSelector(el),
    shadowPath,
    tagName: el.localName,
    textSnippet: snip(el),
    htmlPreview: el.cloneNode().outerHTML,
    attributes,
    styles: "",
    rect: { left, top, width, height },
    anchor: { x: width ? clamp((x - left) / width, 0, 1) : 0.5, y: height ? clamp((y - top) / height, 0, 1) : 0.5 },
    documentPoint: { x: x + w.scrollX, y: y + w.scrollY },
  }
}

const find = (root, s) => (root.host && [...root.children].find((n) => n.matches(s))) || root.querySelector(s)

export const resolveTarget = (t) => {
  try {
    let root = d
    for (const h of t.shadowPath || []) if (!(root = find(root, h)) || !(root = root.shadowRoot || root.contentDocument)) return null
    const s = t.textSnippet || ""
    const el = find(root, t.selector)
    const ok = el?.localName == t.tagName
    if (ok && snip(el) == s) return el
    // nth-of-type drifts when siblings come and go: first look for the same tag with the same text.
    return (s && [...root.querySelectorAll(CSS.escape(t.tagName))].find((n) => snip(n) == s)) || (ok && near(snip(el), s) ? el : null)
  } catch {
    return null
  }
}

// Mesurer's text, character for character: comments grouped under the page and window size they were left in.
export const formatCommentsForAgent = (comments, url = "", viewport) => {
  const groups = new Map()
  let n = 0
  for (const c of comments) {
    const u = c.target.url ?? url
    const v = c.target.viewport ?? viewport
    const place = [u ? "URL: " + u : "", v ? `Viewport: ${v.width} × ${v.height} CSS px` : ""].filter(Boolean).join("\n")
    groups.set(place, [...(groups.get(place) || []), c])
  }
  return [...groups]
    .flatMap(([place, list]) => [
      place,
      ...list.map(
        ({ messages: m, target: t }) =>
          `${++n}. ${m.length == 1 ? m[0].text : m.map((x) => "- " + x.text).join("\n")}\n[<${t.tagName}>${t.textSnippet || ""}</${t.tagName}> selector: \`${t.selector}\`]`,
      ),
    ])
    .filter(Boolean)
    .join("\n\n")
}

/** An element's rect in this window's viewport, through same-origin iframes inside it. */
export const rectOf = (el) => {
  const r = el.getBoundingClientRect()
  if (el.ownerDocument == d) return r
  let { left, top, width, height } = r
  for (let f = el.ownerDocument.defaultView?.frameElement, o; f; f = f.ownerDocument != d && f.ownerDocument.defaultView?.frameElement)
    (o = f.getBoundingClientRect()), (left += o.left + f.clientLeft), (top += o.top + f.clientTop)
  return { left, top, width, height }
}

/** Copies text. The async Clipboard API needs a secure, focused page; else execCommand, from a node put in `into`. */
export const copyText = async (text, into = d.body) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const t = d.createElement("textarea")
    t.value = text
    into.append(t)
    t.select()
    const ok = d.execCommand("copy")
    t.remove()
    return ok
  }
}

// Runs bind(on, doc, window) for the page and every same-origin iframe in it, also ones that load later.
const everyDoc = (bind) => {
  const docs = new Set()
  const onLoad = (e) => e.target.localName == "iframe" && hook(e.target.contentDocument)
  const hook = (doc) => {
    if (!doc?.defaultView || docs.has(doc)) return
    docs.add(doc)
    bind(1, doc, doc.defaultView)
    listen(1, "load", onLoad, doc)
    for (const f of doc.querySelectorAll("iframe")) hook(f.contentDocument)
  }
  return {
    on: () => hook(d),
    off() {
      for (const doc of docs) if (doc.defaultView) bind(0, doc, doc.defaultView), listen(0, "load", onLoad, doc)
      docs.clear()
    },
  }
}

/**
 * Comments, undo and redo, saved to localStorage and kept in sync across tabs.
 * `comments` is replaced, never changed in place, so it works with React's useSyncExternalStore.
 */
export function createStore({ storageKey = "neueface-annotate", author } = {}) {
  const subs = new Set()
  const load = () => {
    try {
      const v = storageKey && JSON.parse(localStorage.getItem(storageKey))
      return (Array.isArray(v) ? v : v?.comments) || []
    } catch {
      return []
    }
  }
  let comments = load()
  let past = []
  let future = []
  const replace = (next, origin) => {
    comments = next
    try {
      origin != "storage" && storageKey && localStorage.setItem(storageKey, JSON.stringify(comments))
    } catch {}
    subs.forEach((fn) => fn(comments, origin))
  }
  const commit = (next) => {
    past = [...past.slice(-99), comments]
    future = []
    replace(next, "user")
  }
  const update = (id, patch) => commit(comments.flatMap((t) => (t.id != id ? [t] : (t = patch(t)) ? [{ ...t, updatedAt: Date.now() }] : [])))
  const travel = (from, to) => !!from.length && (to.push(comments), replace(from.pop(), "undo"), true)
  // Another tab saved (or cleared storage): take its comments. Undo here would now undo that tab's work, so it goes.
  const onStorage = (e) => {
    if (storageKey && (e.key ?? storageKey) == storageKey) {
      past = []
      future = []
      replace(load(), "storage")
    }
  }
  globalThis.addEventListener?.("storage", onStorage)
  const message = (text) => ({ id: uid(), role: "user", text, createdAt: Date.now(), ...(author && { author }) })
  const open = () => comments.filter((t) => t.status == "open")
  const format = () => formatCommentsForAgent(open(), location.href, { width: innerWidth, height: innerHeight })
  return {
    get comments() {
      return comments
    },
    subscribe: (fn) => (subs.add(fn), () => subs.delete(fn)),
    add(target, text) {
      const now = Date.now()
      const t = { id: uid(), target, messages: [message(text)], status: "open", createdAt: now, updatedAt: now }
      commit([...comments, t])
      return t
    },
    reply: (id, text) => update(id, (t) => ({ ...t, messages: [...t.messages, message(text)] })),
    edit: (id, i, text) => update(id, (t) => ({ ...t, messages: t.messages.map((m, j) => (j == i ? { ...m, text } : m)) })),
    remove: (id, i) => update(id, (t) => (i == null || t.messages.length < 2 ? null : { ...t, messages: t.messages.filter((_, j) => j != i) })),
    removeMany(ids) {
      ids = new Set(ids)
      const next = comments.filter((t) => !ids.has(t.id))
      const n = comments.length - next.length
      n && commit(next)
      return n
    },
    setStatus: (id, status) => update(id, (t) => ({ ...t, status })),
    resolveAll() {
      const n = open().length
      n && commit(comments.map((t) => (t.status == "open" ? { ...t, status: "resolved", updatedAt: Date.now() } : t)))
      return n
    },
    clear: () => commit([]),
    undo: () => travel(past, future),
    redo: () => travel(future, past),
    set(list) {
      past = []
      future = []
      replace(structuredClone(list), "set")
    },
    open,
    onPage(url = location.href) {
      const here = pageOf(url)
      return comments.filter((t) => (t.target.url ? pageOf(t.target.url) == here : 1))
    },
    format,
    copy: async () => !!open().length && copyText(format()),
    destroy() {
      subs.clear()
      globalThis.removeEventListener?.("storage", onStorage)
    },
  }
}

/**
 * Turns the page into a target: hover, click, tap or Tab+Enter picks an element; the page's own clicks don't go through.
 * Events inside elements with a `data-annotate-ui` attribute (your UI) are left alone.
 */
export function createPicker({ onHover, onPick, onKeyDown, ignore, cursor = "crosshair" } = {}) {
  let active, touch
  const styles = new Map()
  const skip = (e) => e.composedPath().some((n) => n.hasAttribute?.("data-annotate-ui")) || !!ignore?.(e)
  const block = (e) => {
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  // The browser already hit-tested the target; elementFromPoint would cost 100+ µs a frame.
  const pick = (n) => (n == n.ownerDocument?.body || n == n.ownerDocument?.documentElement ? null : n)
  const target = (e) => pick(e.composedPath()[0])
  const hover = (e) => onHover?.(skip(e) ? null : target(e), e)
  const press = (e) => onPick?.(e.button ? null : target(e), { x: e.clientX, y: e.clientY }, e)
  // A touch may start a scroll, so touch acts on the click that only a tap fires.
  const onDown = (e) => skip(e) || ((touch = e.pointerType == "touch") ? e.stopImmediatePropagation() : (block(e), press(e)))
  const onClick = (e) => skip(e) || (block(e), touch && press(e))
  const swallow = (e) => skip(e) || block(e)
  const onKey = (e) => {
    const el = e.composedPath()[0]
    if (e.key != "Enter" || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || skip(e) || !pick(el)) return
    const r = el.getBoundingClientRect()
    if (onPick?.(el, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, e) !== false) block(e)
  }
  const docs = everyDoc((on, doc, w) => {
    if (on) {
      const s = doc.createElement("style")
      s.textContent = `[data-annotating],[data-annotating] :not([data-annotate-ui],[data-annotate-ui] *){cursor:${cursor}!important;user-select:none!important}`
      ;(doc.head || doc.documentElement).append(s)
      styles.set(doc, s)
    } else styles.get(doc)?.remove()
    doc.documentElement.toggleAttribute("data-annotating", on)
    listen(on, "pointermove focusin", hover, w)
    listen(on, "pointerdown", onDown, w)
    listen(on, "click", onClick, w)
    listen(on, "pointerup mousedown mouseup dblclick auxclick contextmenu", swallow, w)
    listen(on, "keydown", onKey, w)
    // Keys typed inside iframes never reach the page's window; hand them over.
    if (doc != d && onKeyDown) listen(on, "keydown", onKeyDown, w)
  })
  return {
    start: () => active || ((active = 1), docs.on()),
    stop: () => active && ((active = 0), docs.off()),
    get active() {
      return !!active
    },
  }
}

/**
 * Finds each comment's element again and reports where its pin goes, every frame something moves.
 * Pins near each other are spread out. The loop sleeps when nothing moves.
 */
export function createTracker({ threads, onFrame }) {
  const els = new Map()
  let out = new WeakSet()
  let pins = []
  let running, frame, still, measure, retryTimer
  // Elements out of view, also inside a scrolled panel or iframe; the browser works that out off the frame loop.
  const io = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? out.delete(e.target) : out.add(e.target)
    wake()
  })
  // Misses are cached until the DOM changes, so a missing target isn't searched for every frame.
  const element = (t) => {
    let el = els.get(t.id)
    if (el === undefined || (el && !el.isConnected)) els.set(t.id, (el = resolveTarget(t.target))), el && io.observe(el)
    return el
  }
  // measure: false when only the pointer moved, which can't move pins.
  const wake = (all = true) => {
    still = 0
    if (all) measure = 30
    frame ||= running && requestAnimationFrame(tick)
  }
  // Looking for a missing element can be costly, so after DOM changes it's retried at most 5 times a second.
  const observer = new MutationObserver(() => {
    retryTimer ||= setTimeout(() => ((retryTimer = 0), els.forEach((v, k) => v || els.delete(k)), wake()), 200)
    wake()
  })
  const docs = everyDoc((on, doc, w) => listen(on, "scroll resize animationstart transitionrun", wake, w))
  const at = (r, a) => [r.left + r.width * (a?.x ?? 1), r.top + r.height * (a?.y ?? 0)]
  function tick() {
    frame = 0
    const measured = measure > 0
    const list = measured && threads()
    let changed = measured && list.length != pins.length
    if (measured) {
      const W = innerWidth
      const H = innerHeight
      const groups = new Map()
      const next = []
      for (let k = 0; k < list.length; k++) {
        const thread = list[k]
        const el = element(thread)
        const o = pins[k]
        let p = o
        // Out of view: nothing to measure, and usually nothing new to say.
        if (!el || out.has(el)) {
          if (o?.thread != thread || o.element != el || o.visible) p = { thread, element: el, visible: false }
        } else {
          let g = groups.get(el)
          if (!g) groups.set(el, (g = { r: rectOf(el), a: [] }))
          let [x, y] = at(g.r, thread.target.anchor)
          const i = g.a.filter(([u, v]) => Math.abs(x - u) < 24 && Math.abs(y - v) < 24).length
          g.a.push([x, y])
          const [dx, dy] = [[0, 0], [18, 0], [-18, 0], [0, 18], [0, -18], [18, 18], [-18, 18], [18, -18], [-18, -18]][i] ?? [0, 18 * Math.ceil(i / 2)]
          x += dx
          y += dy
          p = { thread, element: el, x, y, visible: x > -12 && x < W + 12 && y > -12 && y < H + 12 }
        }
        changed ||= p != o && (!o || o.thread != thread || o.x !== p.x || o.y !== p.y || o.visible != p.visible)
        next.push(p)
      }
      // Unchanged pins keep the same array, so a UI can skip work by comparing references.
      if (changed) pins = next
      measure = changed ? 30 : measure - 1
    }
    const moved = onFrame?.(pins, measured)
    still = changed || moved ? 0 : still + 1
    if (running && still < 30) frame = requestAnimationFrame(tick)
  }
  return {
    start() {
      if (running) return
      running = 1
      docs.on()
      observer.observe(d.documentElement, { subtree: true, childList: true, attributes: true, characterData: true })
      wake()
    },
    stop() {
      running = 0
      cancelAnimationFrame(frame)
      frame = 0
      docs.off()
      observer.disconnect()
      io.disconnect()
      els.clear()
      out = new WeakSet()
      pins = []
    },
    wake,
    element,
    get pins() {
      return pins
    },
  }
}
