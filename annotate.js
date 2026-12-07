// neueface-annotate · MIT
const d = globalThis.document
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
const esc = (s) => s.replace(/[&<"]/g, (c) => `&#${c.charCodeAt()};`)
const name = (tag, id, cls) => tag + (id ? "#" + id : cls?.trim() ? "." + cls.trim().split(/\s/)[0] : "")
const page = (url) => url.split("#")[0]
const uid = () => Math.random().toString(36).slice(2)

export const getElementSelector = (el) => {
  const parts = []
  for (; el && el != d.documentElement; el = el.parentElement) {
    if (el.id) {
      parts.unshift(`${el.localName}#${CSS.escape(el.id)}`)
      break
    }
    const same = [...(el.parentElement || el.getRootNode()).children].filter((s) => s.localName == el.localName)
    parts.unshift(same.length > 1 ? `${el.localName}:nth-of-type(${same.indexOf(el) + 1})` : el.localName)
  }
  return parts.join(" > ")
}

// Same shape as Mesurer's, so comments move between the two.
export const captureTarget = (el, { x, y }) => {
  const { left, top, width, height } = el.getBoundingClientRect()
  const attributes = {}
  const shadowPath = []
  for (const a of el.attributes) if (!/^on|^style$/.test(a.name)) attributes[a.name] = a.value.slice(0, 240)
  for (let r = el.getRootNode(); r.host; r = r.host.getRootNode()) shadowPath.unshift(getElementSelector(r.host))
  return {
    url: location.href,
    viewport: { width: innerWidth, height: innerHeight },
    selector: getElementSelector(el),
    shadowPath,
    tagName: el.localName,
    textSnippet: (el.textContent || "").slice(0, 2000).replace(/\s+/g, " ").trim().slice(0, 240),
    htmlPreview: el.cloneNode().outerHTML,
    attributes,
    styles: "",
    rect: { left, top, width, height },
    anchor: { x: width ? clamp((x - left) / width, 0, 1) : 0.5, y: height ? clamp((y - top) / height, 0, 1) : 0.5 },
    documentPoint: { x: x + scrollX, y: y + scrollY },
  }
}

const find = (root, s) => (root.host && [...root.children].find((n) => n.matches(s))) || root.querySelector(s)

export const resolveTarget = (t) => {
  try {
    let root = d
    for (const h of t.shadowPath || []) if (!(root = find(root, h)?.shadowRoot)) return null
    const el = find(root, t.selector)
    return el?.localName == t.tagName ? el : null
  } catch {
    return null
  }
}

export const formatCommentsForAgent = (comments, url = "", viewport) => {
  const groups = {}
  let n = 0
  for (const c of comments) {
    const { url: u = url, viewport: v = viewport } = c.target
    ;(groups[[u && "URL: " + u, v && `Viewport: ${v.width} × ${v.height} CSS px`].filter(Boolean).join("\n")] ||= []).push(c)
  }
  return Object.entries(groups)
    .flatMap(([place, list]) => [
      place,
      ...list.map(
        ({ messages: m, target: t }) =>
          `${++n}. ${m.length == 1 ? m[0].text : m.map((x) => "- " + x.text).join("\n")}\n[<${t.tagName}>${t.textSnippet}</${t.tagName}> selector: \`${
            t.shadowPath?.length ? t.shadowPath.join(" >>> ") + " >>> " : ""
          }${t.selector}\`]`,
      ),
    ])
    .filter(Boolean)
    .join("\n\n")
}

const CSS_TEXT = `:host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}
.R{position:fixed;inset:0;pointer-events:none;font:12px/1.5 system-ui,sans-serif;color-scheme:light dark;color:CanvasText}
button{font:inherit;color:inherit;background:none;border:0;height:26px;padding:0 8px;border-radius:6px;cursor:pointer}
button:hover{background:#8882}:focus-visible{outline:2px solid var(--a)}
.b,.p,.o{position:absolute;left:0;top:0}
.b{border:1px solid var(--a);background:color-mix(in oklab,var(--a) 8%,transparent)}
.b span{position:absolute;left:-1px;bottom:100%;margin:4px 0;padding:0 5px;border-radius:4px;background:var(--a);color:#fff;font:11px/16px ui-monospace,monospace;white-space:nowrap}
.b .y{bottom:auto;top:100%}
.p{width:24px;height:24px;padding:0;border:2px solid #fff;border-radius:99px 99px 99px 2px;background:var(--a)!important;color:#fff;font-size:11px;font-weight:600;pointer-events:auto;transform-origin:2px 22px;transition:scale .1s}
.p:hover,.p.s{scale:1.12}.p.v{opacity:.5}
.o,.w{pointer-events:auto;background:Canvas;border-radius:10px;box-shadow:0 0 0 .5px #0005,0 4px 16px #0002}
.o{width:280px;padding:8px}
.h{display:flex;align-items:center;font-weight:600}
code{flex:1;margin-left:6px;font-size:11px;opacity:.6;overflow:hidden;text-overflow:ellipsis}
.m{max-height:300px;overflow:auto}
p{margin:6px 2px 8px;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
textarea{display:block;width:100%;field-sizing:content;min-height:34px;max-height:128px;resize:none;padding:7px 9px;border:1px solid #8885;border-radius:6px;background:none;color:inherit;font:13px/18px system-ui,sans-serif;outline:0}
textarea:focus{border-color:var(--a)}
.w{position:absolute;left:50%;bottom:16px;translate:-50%;display:flex;align-items:center;gap:2px;padding:4px 4px 4px 14px;border-radius:99px;white-space:nowrap}
.w span{opacity:.6;margin-right:6px}`

export function createAnnotate({ trigger, shortcut = "m", storageKey = "neueface-annotate", accentColor = "oklch(.62 .18 255)", onChange, onToggle } = {}) {
  shortcut &&= shortcut.toLowerCase()
  const mod = /Mac|iP/.test(navigator.platform) ? "⌘" : "Ctrl+"
  const els = new Map()
  let comments = []
  let visible = []
  let past = []
  let future = []
  let enabled, hover, overPin, draft, sel, host, box, label, pins, pop, bar, style, trig, frame, still, moved, flashTimer, pinKey, pinFrames, pinEls
  let href = location.href

  try {
    const v = storageKey && JSON.parse(localStorage.getItem(storageKey))
    comments = (Array.isArray(v) ? v : v?.comments) || []
  } catch {}

  const replace = (next) => {
    comments = next
    try {
      storageKey && localStorage.setItem(storageKey, JSON.stringify(comments))
    } catch {}
    onChange?.(comments)
    render()
  }
  const commit = (next) => {
    past = [...past.slice(-99), comments]
    future = []
    replace(next)
  }
  const update = (id, patch) =>
    commit(comments.flatMap((t) => (t.id != id ? [t] : (t = patch(t)) ? [{ ...t, updatedAt: Date.now() }] : [])))
  const travel = (from, to) => {
    if (from.length) {
      to.push(comments)
      draft = null
      replace(from.pop())
    }
  }
  const open = () => comments.filter((t) => t.status == "open")
  const elementFor = (t) => {
    let el = els.get(t.id)
    if (!el?.isConnected) els.set(t.id, (el = resolveTarget(t.target)))
    return el
  }

  const flash = (text) => {
    if (!host) return
    bar.firstChild.textContent = text
    clearTimeout(flashTimer)
    flashTimer = setTimeout(render, 1600)
  }
  const resolveAll = () => {
    const n = open().length
    if (n) {
      commit(comments.map((t) => (t.status == "open" ? { ...t, status: "resolved", updatedAt: Date.now() } : t)))
      flash(`Resolved ${n}`)
    }
  }
  const remove = () => {
    update(sel, () => null)
    flash(`Deleted · ${mod}Z to undo`)
  }

  function render() {
    if (!host) return
    const here = page(location.href)
    visible = enabled ? comments.filter((t) => page(t.target.url ?? here) == here) : []
    const i = visible.findIndex((t) => t.id == sel)
    const t = visible[i]
    if (!t) sel = null
    const key = JSON.stringify(visible.map((t) => [t.id, t.status, t.id == sel, t.messages[0].text]))
    if (key != pinKey) {
      pinKey = key
      pins.innerHTML = visible
        .map((t, i) => `<button class="p${t.status == "open" ? "" : " v"}${t.id == sel ? " s" : ""}" data-id="${esc(t.id)}" title="${esc(t.messages[0].text)}">${i + 1}</button>`)
        .join("")
      pinEls = [...pins.children]
    }
    if (!draft) {
      pop.hidden = !t
      pop.innerHTML = t
        ? `<div class=h>#${i + 1}<code>${esc(name(t.target.tagName, t.target.attributes?.id, t.target.attributes?.class))}</code><button data-a=res title="${
            t.status == "open" ? "Resolve" : "Reopen"
          }">${t.status == "open" ? "✓" : "↺"}</button><button data-a=del title="Delete (⌫)">⌫</button><button data-a=close title="Close (Esc)">✕</button></div><div class=m>${t.messages
            .map((m) => `<p>${esc(m.text)}</p>`)
            .join("")}</div><textarea placeholder=Reply aria-label=Reply></textarea>`
        : ""
      pop.querySelector("textarea")?.focus({ preventScroll: true })
    }
    const n = open().length
    bar.hidden = !enabled
    bar.innerHTML = `<span>${n ? n + " open" : "Click to comment"}</span><button data-a=copy title="Copy for agent (${mod}K)">Copy</button><button data-a=all title="Resolve all (⇧${mod}K)">✓</button><button data-a=done title="Done (Esc${
      shortcut ? " · " + shortcut.toUpperCase() : ""
    })">✕</button>`
    wake()
  }

  const openDraft = (el, e) => {
    sel = null
    draft = { el, target: captureTarget(el, { x: e.clientX, y: e.clientY }) }
    render()
    pop.hidden = false
    pop.innerHTML = `<textarea placeholder=Comment aria-label=Comment></textarea>`
    pop.firstChild.focus({ preventScroll: true })
  }
  const closeDraft = () => {
    draft = null
    render()
  }
  const closeCard = () => {
    sel = null
    render()
  }
  const submit = (ta) => {
    const text = ta.value.trim()
    if (!text) return
    const now = Date.now()
    const m = { id: uid(), role: "user", text, createdAt: now }
    if (!draft) return update(sel, (t) => ({ ...t, messages: [...t.messages, m] }))
    const t = { id: uid(), target: draft.target, messages: [m], status: "open", createdAt: now, updatedAt: now }
    els.set(t.id, draft.el)
    draft = null
    commit([...comments, t])
  }

  // Frame loop: reads, then only writes that change something; sleeps when still. Pointer moves skip pins.
  const wake = (all) => {
    still = 0
    if (all !== 0) pinFrames = 30
    frame ||= enabled && requestAnimationFrame(tick)
  }
  const set = (o, k, v) => {
    if (o[k] != v) {
      o[k] = v
      moved = 1
    }
  }
  // `translate`: no layout, and unlike `transform`, not scaled by the pin's hover `scale`.
  const pos = (n, x, y, w, h, s = n.style) => {
    if (n._x !== x || n._y !== y) (s.translate = `${(n._x = x)}px ${(n._y = y)}px`), (moved = 1)
    if (w != null && (n._w !== w || n._h !== h)) (s.width = (n._w = w) + "px"), (s.height = (n._h = h) + "px"), (moved = 1)
  }

  const at = (r, a) => (r ? [r.left + r.width * (a?.x ?? 1), r.top + r.height * (a?.y ?? 0)] : [])

  function tick() {
    frame = moved = 0
    if (location.href != href) {
      href = location.href
      draft = sel = null
      render()
    }
    if (draft && !draft.el.isConnected) closeDraft()
    const h = draft ? draft.el : hover?.isConnected && hover
    const hr = h && h.getBoundingClientRect()
    const rects = pinFrames > 0 && visible.map((t) => elementFor(t)?.getBoundingClientRect())
    const t = draft || visible.find((t) => t.id == sel)
    const tr = t && ((draft ? draft.el : elementFor(t))?.getBoundingClientRect() || t.target.rect)
    const pw = pop.offsetWidth
    const ph = pop.offsetHeight
    // innerWidth after a write would recompute style.
    const W = innerWidth
    const H = innerHeight
    const sx = scrollX
    const sy = scrollY

    set(box, "hidden", !hr)
    if (hr) {
      if (label._el != h || box._w != hr.width || box._h != hr.height)
        label.textContent = `${name(h.localName, h.id, h.getAttribute("class"))} ${Math.round(hr.width)} × ${Math.round(hr.height)}`
      label._el = h
      pos(box, hr.left, hr.top, hr.width, hr.height)
      set(label, "className", hr.top < 24 ? "y" : "")
      set(label, "hidden", !!overPin)
    }
    const before = moved
    moved = 0
    // Pins: page coordinates in a layer that follows the scroll, so scrolling is one write. Off screen: hidden.
    if (rects) pos(pins, -sx, -sy)
    for (let i = 0; rects && i < rects.length; i++) {
      const [x, y] = at(rects[i], visible[i].target.anchor)
      const on = x > -24 && x < W && y > 0 && y < H + 24
      set(pinEls[i], "hidden", !on)
      if (on) pos(pinEls[i], Math.round(x + sx) - 2, Math.round(y + sy) - 22)
    }
    pinFrames = moved ? 30 : pinFrames - 1
    moved ||= before
    if (tr) {
      const [x, y] = at(tr, t.target.anchor)
      pos(pop, clamp(x + 20 + pw > W - 8 ? x - 20 - pw : x + 20, 8, W - pw - 8), clamp(y - 16, 8, H - ph - 8))
    }
    still = moved ? 0 : still + 1
    if (enabled && still < 30) frame = requestAnimationFrame(tick)
  }

  const isTrigger = (e) => {
    if (!trig?.isConnected) trig = typeof trigger == "string" ? d.querySelector(trigger) : trigger
    return !!trig && e.composedPath().includes(trig)
  }
  const ours = (e) => e.composedPath().includes(host) || isTrigger(e)
  const block = (e) => {
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  // The browser already hit-tested the target; elementFromPoint would cost 100+ µs a frame.
  const pick = (e) => {
    const n = e.composedPath()[0]
    return n == d.body || n == d.documentElement ? null : n
  }

  const onMove = (e) => {
    const n = e.composedPath()[0]
    overPin = e.target == host && n.dataset?.id
    if (!draft) hover = overPin ? elementFor(comments.find((t) => t.id == overPin)) : ours(e) ? null : pick(e)
    wake(0)
  }
  const onDown = (e) => {
    if (ours(e)) return
    block(e)
    if (draft) return pop.firstChild.value.trim() || closeDraft()
    if (sel) return closeCard()
    const el = !e.button && pick(e)
    if (el) openDraft(el, e)
  }
  const onClick = (e) => {
    if (isTrigger(e)) {
      e.preventDefault()
      return setEnabled(!enabled)
    }
    if (!enabled) return
    if (!e.composedPath().includes(host)) return block(e)
    const { a, id } = e.composedPath()[0].closest("[data-a],[data-id]")?.dataset || {}
    if (id) {
      draft = null
      sel = sel == id ? null : id
      render()
    } else
      ({
        copy,
        all: resolveAll,
        done: () => setEnabled(false),
        close: closeCard,
        del: remove,
        res: () => update(sel, (t) => ({ ...t, status: t.status == "open" ? "resolved" : "open" })),
      })[a]?.()
  }
  const swallow = (e) => enabled && !ours(e) && block(e)
  const onKey = (e) => {
    let a = d.activeElement
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement
    const typing = a?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a?.tagName)
    const cmd = e.metaKey || e.ctrlKey
    const k = e.key.toLowerCase()
    const t = e.composedPath()[0]
    if (k == "enter" && !e.shiftKey && !e.isComposing && host && t.getRootNode() == host.shadowRoot && t.localName == "textarea") {
      e.preventDefault()
      return submit(t)
    }
    if (k == shortcut && !cmd && !e.altKey && !typing) {
      e.preventDefault()
      return setEnabled(!enabled)
    }
    if (k == "escape" && enabled) {
      block(e)
      return draft ? closeDraft() : sel ? closeCard() : setEnabled(false)
    }
    if (!enabled || (typing && k != "k")) return
    if (cmd && (k == "k" || k == "z")) {
      block(e)
      return k == "k" ? (e.shiftKey ? resolveAll() : copy()) : e.shiftKey ? travel(future, past) : travel(past, future)
    }
    if (sel && !cmd && (k == "backspace" || k == "delete")) {
      block(e)
      remove()
    }
  }

  const observer = new MutationObserver(wake)
  const listen = (on, types, fn) => types.split(" ").map((t) => (on ? addEventListener : removeEventListener)(t, fn, true))
  listen(1, "keydown", onKey)
  listen(1, "click", onClick)

  function setEnabled(on) {
    if (on == !!enabled) return
    enabled = on
    if (!host) {
      host = d.createElement("neueface-annotate")
      host.style.cssText = `position:fixed;inset:0;contain:strict;pointer-events:none;z-index:2147483600;--a:${accentColor}`
      const root = host.attachShadow({ mode: "open" })
      root.innerHTML = `<style>${CSS_TEXT}</style><div class=R><div class=b hidden><span></span></div><div></div><div class=o hidden role=dialog></div><div class=w hidden role=toolbar></div></div>`
      ;[box, pins, pop, bar] = root.lastChild.children
      label = box.firstChild
      style = d.createElement("style")
      style.textContent = `[data-annotating],[data-annotating] :not(neueface-annotate){cursor:crosshair!important;user-select:none!important}`
    }
    on ? d.body.append(host, style) : (host.remove(), style.remove())
    d.documentElement.toggleAttribute("data-annotating", on)
    listen(on, "pointermove", onMove)
    listen(on, "pointerdown", onDown)
    listen(on, "pointerup mousedown mouseup dblclick auxclick contextmenu", swallow)
    listen(on, "scroll resize animationstart transitionrun", wake)
    on ? observer.observe(d.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }) : observer.disconnect()
    hover = draft = sel = null
    render()
    onToggle?.(on)
  }

  const format = () => formatCommentsForAgent(open(), location.href, { width: innerWidth, height: innerHeight })
  async function copy() {
    const n = open().length
    const ok = n && (await navigator.clipboard?.writeText(format()).then(() => 1, () => 0))
    if (n) flash(ok ? `Copied ${n}` : "Couldn’t copy")
    return !!ok
  }

  return {
    enable: () => setEnabled(true),
    disable: () => setEnabled(false),
    toggle: () => setEnabled(!enabled),
    get enabled() {
      return !!enabled
    },
    getComments: () => structuredClone(comments),
    setComments(next) {
      past = []
      future = []
      replace(structuredClone(next))
    },
    clear: () => commit([]),
    copy,
    format,
    destroy() {
      setEnabled(false)
      listen(0, "keydown", onKey)
      listen(0, "click", onClick)
      clearTimeout(flashTimer)
    },
  }
}
