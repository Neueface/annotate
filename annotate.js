// neueface-annotate · MIT
const d = globalThis.document
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
const esc = (s) => s.replace(/[&<"]/g, (c) => `&#${c.charCodeAt()};`)
const page = (url) => url.split("#")[0]
const uid = () => Math.random().toString(36).slice(2)
const snip = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 240)
// Same text, give or take numbers and an edited ending ("Cart (3)" → "Cart (4)").
const near = (a, b, i = 0) => {
  a = a.replace(/\d+/g, 0)
  b = b.replace(/\d+/g, 0)
  while (i < a.length && a[i] == b[i]) i++
  return i * 2 >= Math.max(a.length, b.length)
}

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
  // Shadow hosts and same-origin iframes between the document and the element.
  for (let n = el; (n = n.getRootNode().host || n.ownerDocument.defaultView?.frameElement); ) shadowPath.unshift(getElementSelector(n))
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

// Comment UI adapted from github.com/ibelick/mesurer (MIT; see LICENSE).
const CSS_TEXT = `:host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}
.R{position:fixed;inset:0;pointer-events:none;font:12px/1.5 ui-sans-serif,system-ui,sans-serif;color:var(--i9);--s:#fff;--r:#fff;--i1:#f1f5f9;--i2:#e2e8f0;--i5:#64748b;--i7:#334155;--i9:#18181b;--d:#dc2626;--dh:#fef2f2;--tb:#000;--sh:0 0 .4px #0008,0 6px 18px #00000008,0 3px 9px #0000000f,0 1px 1px #0000000f;--a:var(--accent,#0d99ff)}
@media(prefers-color-scheme:dark){.R{color-scheme:dark;--s:#323232;--r:#3a3a3a;--i1:#414141;--i2:#4a4a4a;--i5:#a0a0a0;--i7:#dedede;--i9:#f5f5f5;--d:#f87171;--dh:#3f2020;--tb:#171717;--sh:0 0 0 .5px #fff3,0 5px 14px #0006,0 1px 3px #0003;--a:var(--accent,#0c8ce9)}}
button{font:inherit;color:inherit;background:none;border:0;height:26px;min-width:26px;padding:0 6px;border-radius:6px;cursor:pointer}
:focus-visible{outline:2px solid var(--a)}
.b,.p,.o,.q,.t{position:absolute;left:0;top:0}
.b{border:1px solid var(--a);background:color-mix(in oklab,var(--a) 8%,transparent)}
.p{width:24px;min-width:0;height:24px;padding:0;border:2px solid #fff;border-radius:50%;background:var(--a);color:#fff;font-size:11px;font-weight:600;pointer-events:auto}
.v{opacity:.45}
.o,.q,.x,.k,.l,.w{pointer-events:auto;background:var(--r);border-radius:8px;box-shadow:var(--sh);cursor:default}
.o,.q{width:min(256px,calc(100vw - 16px));padding:40px 12px 12px}
.q{padding-top:12px;max-height:min(192px,calc(100dvh - 40px));overflow:auto}
.o{z-index:1}.g{background:var(--s);padding:8px}
.h{position:absolute;inset:0 0 auto;display:flex;justify-content:flex-end;align-items:center;gap:4px;height:28px;padding:0 6px;border-bottom:1px solid var(--i1)}
.i{display:grid;place-items:center;width:20px;min-width:0;height:20px;padding:0;border-radius:5px;color:var(--i5)}
.i:hover{background:color-mix(in oklab,var(--i9) 6%,transparent);color:var(--i9)}
.x,.k{position:absolute;z-index:2;background:var(--s)}
.x{width:min(208px,calc(100vw - 16px));padding:4px}
.x button,.l li button{display:block;width:100%;height:auto;padding:6px 8px;border-radius:5px;text-align:left;color:var(--i7)}
.x button{font-size:11px}
.x button:hover,.k button:hover{background:var(--i2)}
.x .r{color:var(--d)}.x .r:hover{background:var(--dh)}
.k{width:min(192px,calc(100vw - 16px));padding:12px}
.k div{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.k button{height:auto;padding:4px 8px;border-radius:5px;font-size:11px}
.k .r{background:#dc2626;color:#fff}.k .r:hover{background:#b91c1c}
.m{max-height:min(300px,calc(100dvh - 220px));overflow:auto;padding-bottom:4px}
.n{display:flex;justify-content:space-between;font-size:11px;color:var(--i5)}
.n b{font-weight:500;color:var(--i7)}
.y+.y{margin-top:12px}.m+.c{margin-top:8px}
.z,.c{position:relative}
.z>.i{position:absolute;right:0;top:2px;opacity:0}
.y:hover .i,.z .i:focus-visible,.z [aria-expanded=true]{opacity:1}
.y p{margin:2px 0 0;padding-right:24px;white-space:pre-wrap;overflow-wrap:anywhere}
.q p{padding:0}
.q small{display:block;margin-top:4px;color:var(--i5);font-size:11px}
textarea{display:block;width:100%;height:34px;resize:none;overflow:hidden;overflow-wrap:anywhere;padding:6px 36px 6px 8px;border:1px solid var(--i2);border-radius:5px;background:none;color:inherit;caret-color:var(--a);font:inherit;font-size:13px;line-height:20px;outline:0}
textarea:focus{border-color:var(--a)}
.e textarea{padding:6px 8px 32px}
.c button{position:absolute;right:6px;top:5px;display:grid;place-items:center;width:24px;min-width:0;height:24px;padding:0;border-radius:50%;background:var(--a);color:#fff}
.e button{top:auto;bottom:6px}
.c button:disabled{opacity:.4;cursor:default}
.t{z-index:9;max-width:calc(100vw - 16px);padding:4px 8px;border-radius:4px;background:var(--tb);color:#fff;font-size:11px;pointer-events:auto;user-select:none}
.t kbd{font:inherit;opacity:.6;margin-left:4px;white-space:nowrap}
.t dl{display:grid;grid-template-columns:1fr auto;gap:4px 16px;margin:6px 0 2px}
.t dd{margin:0;text-align:end}.t dl kbd{margin:0}
.t p{margin:6px 0 2px;max-width:240px;opacity:.8}
.w{position:absolute;left:50%;bottom:16px;translate:-50%;display:flex;align-items:center;gap:2px;padding:4px 4px 4px 14px;border-radius:99px;white-space:nowrap}
.w button{display:grid;place-items:center}
.w button:hover,.w [aria-pressed=true]{background:#8883}
.w span{opacity:.6;margin-right:6px}
.l{position:absolute;left:50%;bottom:60px;translate:-50%;display:flex;flex-direction:column;width:min(288px,calc(100vw - 16px));max-height:min(360px,calc(100dvh - 84px));padding:4px;background:var(--s)}
.f{display:flex;gap:2px;padding:2px 4px 4px}
.f button{height:24px;font-size:11px;color:var(--i5);text-transform:capitalize}
.f [aria-pressed=true],.l li button:hover,.l [aria-current]{background:var(--i1);color:var(--i9)}
.l ul{margin:0;padding:0;list-style:none;overflow:auto}
.l li b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:400}
.l small,.l p{color:var(--i5);font-size:11px}
.l p{margin:0;padding:20px 12px;text-align:center}
.l input{margin:0 4px 4px;height:28px;padding:0 8px;border:1px solid var(--i2);border-radius:5px;background:none;color:inherit;font:inherit;outline:0}
.l input:focus{border-color:var(--a)}
.u{display:flex;justify-content:flex-end;margin-top:4px;padding-top:4px;border-top:1px solid var(--i1)}
.u button{font-size:11px;color:var(--d)}.u button:disabled{opacity:.4}
@media(forced-colors:active){textarea:focus{border-color:Highlight}}`

const svg = (p, s = 14) =>
  `<svg width=${s} height=${s} viewBox="0 0 16 16" fill=none stroke=currentColor stroke-width=1.3 stroke-linecap=round stroke-linejoin=round aria-hidden=true>${p}</svg>`
const more = (label) => `<button type=button class=i data-a=more data-tip=More aria-label="${label}" aria-expanded=false>${svg(`<path d="M3 8h0m5 0h0m5 0h0" stroke-width=2.2 />`, 12)}</button>`
const composer = (placeholder, label) =>
  `<div class=c><textarea rows=1 placeholder="${placeholder}" aria-label="${label}"></textarea><button type=button data-a=send data-tip="${label}" data-nl aria-label="${label}" disabled>${svg(`<path d="M8 13V3M4.3 6.7 8 3l3.7 3.7"/>`)}</button></div>`
const replies = (r) => `${r} ${r == 1 ? "reply" : "replies"}`
const ago = (t) => {
  const m = ((Date.now() - t) / 6e4) | 0
  const h = (m / 60) | 0
  const n = h < 24 ? h : (h / 24) | 0
  return m < 1 ? "just now" : m < 60 ? m + " min ago" : `${n} ${h < 24 ? "hour" : "day"}${n == 1 ? "" : "s"} ago`
}
const msg = ({ text, createdAt, author }, i) =>
  `<div class=y><div class=n><b>${esc(author || "You")}</b>${createdAt ? `<time>${ago(createdAt)}</time>` : ""}</div>${
    i == null ? `<p>${esc(text)}</p>` : `<div class=z data-i=${i}><p>${esc(text)}</p>${more("Message actions")}</div>`
  }</div>`

export function createAnnotate({ trigger, shortcut = "m", storageKey = "neueface-annotate", accentColor, author, onChange, onToggle } = {}) {
  shortcut &&= shortcut.toLowerCase()
  const mac = /Mac|iP/.test(navigator.platform)
  const mod = mac ? "⌘" : "Ctrl+"
  const smod = mac ? "⇧⌘" : "Ctrl+Shift+"
  const nl = mac ? "⇧Enter" : "Shift+Enter"
  const del = mac ? "⌫" : "Backspace"
  const toggleKey = shortcut && (shortcut == " " ? "Space" : shortcut.toUpperCase())
  const rows = (r) => r.map(([l, k]) => `<dt>${l}<dd><kbd>${esc(k)}</kbd>`).join("")
  const allRows = rows([
    ...(toggleKey ? [["Toggle annotate mode", toggleKey]] : []),
    ["Comment on focused element", "Enter"],
    ["Send", "Enter"],
    ["New line", nl],
    ["Copy for agent", mod + "K"],
    ["Resolve all", smod + "K"],
    ["Undo", mod + "Z"],
    ["Redo", smod + "Z"],
    ["Delete open thread", del],
    ["Close, then exit", "Esc"],
  ])
  const btn = (a, inner, tip, keys, pressed) =>
    `<button type=button data-a=${a} data-tip="${tip}"${keys ? ` data-keys="${esc(keys)}"` : ""} aria-label="${tip}"${
      pressed == null ? "" : ` aria-pressed=${!!pressed}`
    }>${inner}</button>`
  const els = new Map()
  const frames = new Map()
  const load = () => {
    try {
      const v = storageKey && JSON.parse(localStorage.getItem(storageKey))
      return (Array.isArray(v) ? v : v?.comments) || []
    } catch {
      return []
    }
  }
  let comments = load()
  let visible = []
  let onPage = []
  let listed = []
  let query = ""
  let past = []
  let future = []
  let filter = "open"
  let enabled, hover, draft, sel, preId, preTimer, menuBtn, listOpen, tipEl, tipTimer, pinned, touch
  let host, box, pins, pre, pop, list, bar, tip, style, trig, frame, still, moved, flashTimer, pinKey, pinFrames, pinEls
  let href = location.href

  // quiet: the change came from outside (setComments), so onChange isn't told.
  const replace = (next, quiet) => {
    comments = next
    try {
      storageKey && localStorage.setItem(storageKey, JSON.stringify(comments))
    } catch {}
    quiet || onChange?.(comments)
    render()
  }
  // Another tab saved: take its comments. Undo history would now undo that tab's work, so it goes.
  const onStorage = (e) => {
    if (storageKey && (e.key ?? storageKey) == storageKey) {
      past = []
      future = []
      comments = load()
      render()
    }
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
  const cur = () => visible.find((t) => t.id == sel)
  // Misses are cached until the DOM changes, so a missing target isn't searched for every frame.
  const elementFor = (t) => {
    let el = els.get(t.id)
    if (el === undefined || (el && !el.isConnected)) els.set(t.id, (el = resolveTarget(t.target))), el && io.observe(el)
    return el
  }
  const retry = () => els.forEach((v, k) => v || els.delete(k))
  // Elements scrolled out of view, also inside a scrolled panel or iframe; the browser works that out off the frame loop.
  let out = new WeakSet()
  const io = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? out.delete(e.target) : out.add(e.target)
    wake()
  })
  // Rect in the top viewport, through any iframes.
  const rect = (el) => {
    const r = el.getBoundingClientRect()
    if (el.ownerDocument == d) return r
    let { left, top, width, height } = r
    for (let f = el.ownerDocument.defaultView?.frameElement, o; f; f = f.ownerDocument.defaultView?.frameElement)
      (o = f.getBoundingClientRect()), (left += o.left + f.clientLeft), (top += o.top + f.clientTop)
    return { left, top, width, height }
  }
  const focus = (n) => n?.focus({ preventScroll: true })
  const menuEl = () => pop.querySelector(".x")
  const askEl = () => pop.querySelector(".k")

  const status = () => (open().length ? open().length + " open" : "Click to comment")
  const flash = (text) => {
    if (!host) return
    bar.firstChild.textContent = text
    clearTimeout(flashTimer)
    flashTimer = setTimeout(() => (bar.firstChild.textContent = status()), 1600)
  }
  // The async Clipboard API needs a secure, focused page; fall back to execCommand.
  const clip = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const t = d.createElement("textarea")
      t.value = text
      ;(enabled ? host.shadowRoot : d.body).append(t)
      t.select()
      const ok = d.execCommand("copy")
      t.remove()
      if (!ok) return flash("Couldn’t copy")
    }
    return 1
  }
  const resolveAll = () => {
    const n = open().length
    if (n) {
      commit(comments.map((t) => (t.status == "open" ? { ...t, status: "resolved", updatedAt: Date.now() } : t)))
      flash(`Resolved ${n}`)
    }
  }
  const removeListed = () => {
    const ids = new Set(listed.map((t) => t.id))
    if (ids.size) {
      commit(comments.filter((t) => !ids.has(t.id)))
      flash(`Deleted ${ids.size} · ${mod}Z to undo`)
    }
  }
  const remove = (i) => {
    update(sel, (t) => (i == null || t.messages.length < 2 ? null : { ...t, messages: t.messages.filter((_, j) => j != i) }))
    flash(`Deleted · ${mod}Z to undo`)
  }

  function render() {
    if (!host) return
    hideTip()
    const here = page(location.href)
    onPage = enabled ? comments.filter((t) => page(t.target.url ?? here) == here) : []
    const shown = onPage.filter((t) => filter == "all" || t.status == filter)
    const num = (t) => onPage.indexOf(t) + 1
    visible = onPage.filter((t) => t.id == sel || shown.includes(t))
    const t = cur()
    if (!t) sel = null
    const key = JSON.stringify(visible.map((t) => [t.id, t.status, t.id == sel, num(t)]))
    if (key != pinKey) {
      pinKey = key
      pins.innerHTML = visible
        .map((t) => `<button type=button class="p${t.status == "open" ? "" : " v"}" data-id="${esc(t.id)}" aria-label="Comment ${num(t)}" aria-expanded=${t.id == sel}>${num(t)}</button>`)
        .join("")
      pinEls = [...pins.children]
    }
    if (!draft) {
      menuBtn = null
      const keep = t && pop.dataset.id == t.id && pop.querySelector(":scope>.c textarea").value
      const r = t?.status == "resolved"
      const rl = r ? "Reopen" : "Mark as resolved"
      pop.dataset.id = t?.id || ""
      pop.className = "o"
      pop.hidden = !t
      pop.innerHTML = t
        ? `<div class=h>${more("Comment actions")}<button type=button class=i data-a=res data-tip="${rl}" aria-label="${rl}" aria-pressed=${r}>${svg(
            `<circle cx=8 cy=8 r=5.5${r ? " fill=currentColor" : ""} /><path d="m5.2 8 1.8 1.8 3.8-4"${r ? " style=stroke:var(--r)" : ""} />`,
          )}</button><button type=button class=i data-a=close data-tip=Close data-keys=Esc aria-label=Close>${svg(`<path d="m4 4 8 8m0-8-8 8"/>`)}</button></div><div class=m>${t.messages
            .map(msg)
            .join("")}</div>${composer("Reply…", "Send reply")}<div class=x role=menu hidden><button type=button data-a=selector>Copy selector</button><button type=button data-a=edit data-m>Edit</button><button type=button class=r data-a=ask data-tip="Delete thread" data-keys="${del}">Delete</button><button type=button class=r data-a=ask data-m>Delete</button></div><div class=k role=dialog aria-label=Delete hidden><span></span><div><button type=button data-a=no>No</button><button type=button class=r data-a=del>Yes</button></div></div>`
        : ""
      const ta = pop.querySelector("textarea")
      if (keep) (ta.value = keep), grow(ta)
      focus(ta)
    }
    if (t || draft || !visible.some((c) => c.id == preId)) showPre()
    renderList()
    bar.hidden = !enabled
    bar.firstChild.textContent = status()
    bar.children[3].setAttribute("aria-pressed", !!listOpen)
    wake()
  }

  // Every page's comments, newest first, so the list matches what ⌘K copies.
  function renderList() {
    list.hidden = !listOpen
    if (!listOpen) return
    const here = page(location.href)
    const q = query.trim().toLowerCase()
    listed = comments
      .filter((t) => (filter == "all" || t.status == filter) && (!q || [t.target.selector, ...t.messages.map((m) => m.text)].join("\n").toLowerCase().includes(q)))
      .sort((a, b) => b.updatedAt - a.updatedAt)
    for (const b of list.firstChild.children) b.setAttribute("aria-pressed", b.dataset.f == filter)
    list.lastChild.firstChild.disabled = !listed.length
    list.children[2].innerHTML = listed.length
      ? listed
          .map((t) => {
            const on = page(t.target.url ?? here) == here
            const r = t.messages.length - 1
            const meta = [
              r && replies(r),
              t.status == "open" || "Resolved",
              on ? !elementFor(t) && "Not found on page" : t.target.url.replace(location.origin, ""),
            ]
            return `<li><button type=button data-id="${esc(t.id)}" data-go${t.id == sel ? " aria-current=true" : ""}><b>${on ? onPage.indexOf(t) + 1 + ". " : ""}${esc(
              t.messages[0].text,
            )}</b><small>${esc(meta.filter((x) => x && x !== true).join(" · "))}</small></button>`
          })
          .join("")
      : `<li><p>No ${q ? "matching" : filter == "all" ? "" : filter} comments</p>`
  }

  const openDraft = (el, e, kb) => {
    sel = null
    draft = { el, kb, target: captureTarget(el, { x: e.clientX, y: e.clientY }) }
    render()
    pop.hidden = false
    pop.className = "o g"
    pop.innerHTML = composer("Leave a comment", "Send comment")
    focus(pop.querySelector("textarea"))
  }
  const closeDraft = () => {
    const back = draft?.kb && draft.el
    draft = null
    render()
    focus(back)
  }
  const closeCard = () => {
    const i = visible.findIndex((t) => t.id == sel)
    sel = null
    render()
    focus(pinEls[i])
  }
  const submit = (ta) => {
    const text = ta.value.trim()
    if (!text) return
    const z = ta.closest(".z")
    if (z) return update(sel, (t) => ({ ...t, messages: t.messages.map((m, i) => (i == z.dataset.i ? { ...m, text } : m)) }))
    const now = Date.now()
    const m = { id: uid(), role: "user", text, createdAt: now, ...(author && { author }) }
    if (!draft) {
      ta.value = ""
      return update(sel, (t) => ({ ...t, messages: [...t.messages, m] }))
    }
    const t = { id: uid(), target: draft.target, messages: [m], status: "open", createdAt: now, updatedAt: now }
    const { el, kb } = draft
    els.set(t.id, el)
    io.observe(el)
    draft = null
    commit([...comments, t])
    kb && focus(el)
  }
  const grow = (ta) => {
    const c = ta.parentElement
    c.lastChild.disabled = !ta.value.trim()
    c.classList.remove("e")
    ta.style.height = "auto"
    const h = ta.scrollHeight
    c.classList.toggle("e", h > 34)
    ta.style.height = Math.min(h > 34 ? ta.scrollHeight : 34, 128) + "px"
    ta.style.overflowY = h > 128 ? "auto" : "hidden"
    wake(0)
  }

  function showPre(id) {
    clearTimeout(preTimer)
    if (preId == id) return
    preId = id
    const t = id && visible.find((t) => t.id == id)
    const r = t && t.messages.length - 1
    pre.hidden = !t
    if (t) pre.innerHTML = msg(t.messages[0]) + (r ? `<small>${replies(r)}</small>` : "")
    wake(0)
  }

  const closeMenu = (back) => {
    menuEl().hidden = true
    menuBtn?.setAttribute("aria-expanded", false)
    back && focus(menuBtn)
  }
  const openMenu = (b) => {
    const x = menuEl()
    if (b == menuBtn && !x.hidden) return closeMenu(1)
    closeMenu()
    menuBtn = b
    const m = !!b.closest(".z")
    for (const c of x.children) c.hidden = c.hasAttribute("data-m") != m
    x.hidden = false
    b.setAttribute("aria-expanded", true)
    focus(x.querySelector(":not([hidden])"))
    wake(0)
  }
  const index = () => menuBtn?.closest(".z")?.dataset.i
  const ask = (on) => {
    const k = askEl()
    closeMenu()
    k.hidden = !on
    if (!on) return focus(menuBtn)
    k.firstChild.textContent = `Delete this ${index() == null ? "comment" : "message"}?`
    focus(k.querySelector("button"))
    wake(0)
  }
  const cancelEdit = (c) => {
    const z = c.parentElement
    c.remove()
    for (const n of z.children) n.hidden = false
    focus(z.lastChild)
  }
  const edit = () => {
    const z = menuBtn.closest(".z")
    const prev = pop.querySelector(".z .c")
    closeMenu()
    if (prev) cancelEdit(prev)
    for (const n of z.children) n.hidden = true
    z.insertAdjacentHTML("beforeend", composer("Edit comment", "Save edit"))
    const ta = z.querySelector("textarea")
    ta.value = z.firstChild.textContent
    grow(ta)
    focus(ta)
  }

  const hideTip = () => {
    clearTimeout(tipTimer)
    if (!tipEl) return
    tipEl.removeAttribute("aria-describedby")
    if (pinned) tipEl.setAttribute("aria-pressed", false)
    tipEl = pinned = null
    tip.hidden = true
  }
  const showTip = (a) => {
    if (!a.isConnected || a.disabled) return hideTip()
    const { tip: t, keys } = a.dataset
    tip.innerHTML =
      a.dataset.a == "shortcuts"
        ? `Keyboard shortcuts<dl>${allRows}</dl><p>Toggle, undo, redo and delete work outside text fields.</p>`
        : a.hasAttribute("data-nl")
          ? `<dl>${rows([[t, "Enter"], ["New line", nl]])}</dl>`
          : t + (keys ? `<kbd>${esc(keys)}</kbd>` : "")
    a.setAttribute("aria-describedby", "t")
    tip.hidden = false
    // Placed now, not next frame: in its old spot it could cover the button mid-click.
    putTip()
  }
  const putTip = (r = tipEl.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, W = innerWidth, H = innerHeight) => {
    const above = r.top - h - 8
    r.width
      ? pos(tip, clamp(r.left + (r.width - w) / 2, 8, W - w - 8), clamp(above >= 8 ? above : r.bottom + 8, 8, H - h - 8))
      : hideTip()
  }
  const tipOf = (n) => n.closest?.("[data-tip]:not(:disabled)")
  const onOver = (e) => {
    const n = e.target
    const over = e.type == "pointerover"
    const pin = n.closest?.(".p")
    if (over && pin && !sel && !draft) showPre(pin.dataset.id)
    else if (pre.contains(n)) clearTimeout(preTimer)
    if (tip.contains(n)) return clearTimeout(tipTimer)
    const a = tipOf(n)
    if (!a || (pinned && over)) return
    if (a == tipEl && !tip.hidden) return clearTimeout(tipTimer)
    const now = !tip.hidden || !over
    hideTip()
    tipEl = a
    now ? showTip(a) : (tipTimer = setTimeout(() => showTip(a), 800))
  }
  const onOut = (e) => {
    const n = e.target
    const r = e.relatedTarget
    const over = e.type == "pointerout"
    const area = n.closest?.(".p,.q")
    if (over && preId && area && !area.contains(r)) {
      clearTimeout(preTimer)
      preTimer = setTimeout(showPre, 120)
    }
    if (!tipEl || (tipOf(n) != tipEl && !tip.contains(n)) || tipEl.contains(r) || tip.contains(r)) return
    if (!over || tip.hidden) return hideTip()
    if (!pinned) {
      clearTimeout(tipTimer)
      tipTimer = setTimeout(hideTip, 150)
    }
  }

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
  const pos = (n, x, y, w, h, s = n.style) => {
    if (n._x !== x || n._y !== y) (s.translate = `${(n._x = x)}px ${(n._y = y)}px`), (moved = 1)
    if (w != null && (n._w !== w || n._h !== h)) (s.width = (n._w = w) + "px"), (s.height = (n._h = h) + "px"), (moved = 1)
  }
  const at = (r, a) => (r ? [r.left + r.width * (a?.x ?? 1), r.top + r.height * (a?.y ?? 0)] : [])
  const place = (card, [x, y], w, h, W, H) => {
    let left = x + 16
    let top = y - 12
    if (left + w > W - 8) {
      if (x - 16 - w >= 8) left = x - 16 - w
      else if (card == pop && draft) top = y + 16 + h <= H - 8 ? y + 16 : y - 16 - h >= 8 ? y - 16 - h : top
    }
    set(card.style, "left", clamp(left, 8, W - w - 8) + "px")
    set(card.style, "top", clamp(top, 8, H - h - 8) + "px")
  }

  function tick() {
    frame = moved = 0
    if (location.href != href) {
      href = location.href
      draft = sel = null
      render()
    }
    if (draft && !draft.el.isConnected) closeDraft()
    const h = draft ? draft.el : !sel && !preId && hover?.isConnected && hover
    const hr = h && rect(h)
    const groups = pinFrames > 0 && new Map()
    const marks =
      groups &&
      visible.map((t) => {
        const el = elementFor(t)
        if (!el || out.has(el)) return []
        let g = groups.get(el)
        if (!g) groups.set(el, (g = { r: rect(el), a: [] }))
        const [x, y] = at(g.r, t.target.anchor)
        const i = g.a.filter(([u, v]) => Math.abs(x - u) < 24 && Math.abs(y - v) < 24).length
        g.a.push([x, y])
        const [dx, dy] = [[0, 0], [18, 0], [-18, 0], [0, 18], [0, -18], [18, 18], [-18, 18], [18, -18], [-18, -18]][i] ?? [0, 18 * Math.ceil(i / 2)]
        return [x + dx, y + dy]
      })
    const t = draft || cur()
    const tl = t && (draft ? draft.el : elementFor(t))
    const tr = t && (tl ? rect(tl) : t.target.rect)
    const pw = tr && pop.offsetWidth
    const ph = tr && pop.offsetHeight
    const menu = menuBtn && pop.querySelector(".x:not([hidden]),.k:not([hidden])")
    const mw = menu && menu.offsetWidth
    const mh = menu && menu.offsetHeight
    const br = menu && menuBtn.getBoundingClientRect()
    const cr = menu && pop.getBoundingClientRect()
    const pt = preId && visible.find((t) => t.id == preId)
    const pl = pt && elementFor(pt)
    const prr = pl && rect(pl)
    const prw = prr && pre.offsetWidth
    const prh = prr && pre.offsetHeight
    const tir = !tip.hidden && tipEl.getBoundingClientRect()
    const tw = tir && tip.offsetWidth
    const th = tir && tip.offsetHeight
    const W = innerWidth
    const H = innerHeight
    const sx = scrollX
    const sy = scrollY

    set(box, "hidden", !hr)
    if (hr) pos(box, hr.left, hr.top, hr.width, hr.height)
    const before = moved
    moved = 0
    // Pins: page coordinates in a layer that follows the scroll, so scrolling is one write. Off screen: hidden.
    if (marks) pos(pins, -sx, -sy)
    for (let i = 0; marks && i < marks.length; i++) {
      const [x, y] = marks[i]
      const on = x > -12 && x < W + 12 && y > -12 && y < H + 12
      set(pinEls[i], "hidden", !on)
      if (on) pos(pinEls[i], Math.round(x + sx) - 12, Math.round(y + sy) - 12)
    }
    pinFrames = moved ? 30 : pinFrames - 1
    moved ||= before
    if (tr) place(pop, at(tr, t.target.anchor), pw, ph, W, H)
    if (menu) {
      const cl = parseFloat(pop.style.left) || 0
      const ct = parseFloat(pop.style.top) || 0
      const below = ct + br.bottom - cr.top + 4
      const above = below - br.height - 8 - mh
      set(menu.style, "left", clamp(cl + br.right - cr.left - mw, 8, W - mw - 8) - cl + "px")
      set(menu.style, "top", clamp(below + mh > H - 8 && above >= 8 ? above : below, 8, H - mh - 8) - ct + "px")
    }
    if (pt) {
      set(pre, "hidden", !prr)
      if (prr) place(pre, at(prr, pt.target.anchor), prw, prh, W, H)
    }
    if (tir) putTip(tir, tw, th, W, H)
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
  const pick = (e, n = e.composedPath()[0]) => (n == n.ownerDocument?.body || n == n.ownerDocument?.documentElement ? null : n)

  const onMove = (e) => {
    if (!draft) hover = ours(e) ? null : pick(e)
    wake(0)
  }
  const onFocus = (e) => {
    if (!draft && !ours(e)) (hover = pick(e)), wake(0)
  }
  const press = (e) => {
    if (draft) return pop.querySelector("textarea").value.trim() || closeDraft()
    if (sel) return !askEl().hidden ? ask() : !menuEl().hidden ? closeMenu(1) : closeCard()
    const el = !e.button && pick(e)
    if (el) openDraft(el, e)
  }
  // A touch may start a scroll, so touch acts on the click that only a tap fires.
  const onDown = (e) => {
    if (ours(e)) return
    touch = e.pointerType == "touch"
    if (touch) return e.stopImmediatePropagation()
    block(e)
    press(e)
  }
  const onClick = (e) => {
    if (isTrigger(e)) return e.preventDefault(), setEnabled(!enabled)
    if (!enabled) return
    if (!e.composedPath().includes(host)) return hideTip(), block(e), touch && press(e)
    const n = e.composedPath()[0]
    const b = n.closest("[data-a],[data-id],[data-f]")
    const { a, id, f } = b?.dataset || {}
    if (a == "shortcuts") {
      const was = pinned
      hideTip()
      if (!was) {
        tipEl = b
        pinned = 1
        b.setAttribute("aria-pressed", true)
        showTip(b)
      }
      return
    }
    if (tip.contains(n)) return
    hideTip()
    if (sel && a != "more" && !b?.closest(".x") && !menuEl().hidden) closeMenu()
    if (f) {
      filter = f
      return render()
    }
    if (id) {
      const go = b.hasAttribute("data-go")
      const u = go && comments.find((t) => t.id == id)?.target.url
      if (u && page(u) != page(location.href)) return location.assign(u)
      draft = null
      sel = sel == id && !go ? null : id
      if (go) elementFor(comments.find((t) => t.id == id))?.scrollIntoView({ block: "nearest" })
      return render()
    }
    ;({
      copy,
      all: resolveAll,
      done: () => setEnabled(false),
      close: closeCard,
      list: () => ((listOpen = !listOpen), render(), listOpen && focus(list.querySelector("input"))),
      clear: removeListed,
      send: () => submit(b.previousSibling),
      more: () => openMenu(b),
      edit,
      selector: async () => {
        if (await clip(cur().target.selector)) flash("Copied selector")
        closeMenu(1)
      },
      ask: () => ask(1),
      no: () => ask(),
      del: () => remove(index()),
      res: () => update(sel, (t) => ({ ...t, status: t.status == "open" ? "resolved" : "open" })),
    })[a]?.()
  }
  const swallow = (e) => enabled && !ours(e) && block(e)
  const onKey = (e) => {
    let a = d.activeElement
    for (let n; (n = a?.shadowRoot?.activeElement || a?.contentDocument?.activeElement); ) a = n
    const typing = a?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a?.tagName)
    const cmd = e.metaKey || e.ctrlKey
    const k = e.key.toLowerCase()
    const t = e.composedPath()[0]
    if (k == "k" && cmd && !e.altKey && comments.length) {
      block(e)
      return e.shiftKey ? resolveAll() : copy()
    }
    if (k == "enter" && !e.shiftKey && !e.isComposing && host && t.getRootNode() == host.shadowRoot && t.localName == "textarea") return e.preventDefault(), submit(t)
    const mine = host && (a == host || a?.getRootNode() == host.shadowRoot)
    if (k == "enter" && enabled && !draft && !sel && !cmd && !e.shiftKey && a && !mine && !isTrigger(e) && pick(e, a)) {
      block(e)
      const r = a.getBoundingClientRect()
      return openDraft(a, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }, 1)
    }
    if (k == shortcut && !cmd && !e.altKey && !typing) return e.preventDefault(), setEnabled(!enabled)
    if (k == "escape" && enabled) {
      block(e)
      if (pinned) return hideTip()
      hideTip()
      const ed = pop.querySelector(".z .c")
      return sel && !askEl().hidden ? ask() : sel && !menuEl().hidden ? closeMenu(1) : ed ? cancelEdit(ed) : draft ? closeDraft() : sel ? closeCard() : listOpen ? ((listOpen = 0), render()) : setEnabled(false)
    }
    if (!enabled || typing) return
    if (cmd && k == "z") {
      block(e)
      return e.shiftKey ? travel(future, past) : travel(past, future)
    }
    if (sel && !cmd && (k == "backspace" || k == "delete")) {
      block(e)
      remove()
    }
  }

  let retryTimer
  // Looking for a missing element can be costly, so after DOM changes it's retried at most 5 times a second.
  const observer = new MutationObserver(() => {
    retryTimer ||= setTimeout(() => ((retryTimer = 0), retry(), wake()), 200)
    wake()
  })
  const listen = (on, types, fn, to = globalThis) => types.split(" ").map((t) => (on ? to.addEventListener : to.removeEventListener).call(to, t, fn, true))
  listen(1, "keydown", onKey)
  listen(1, "click", onClick)
  listen(1, "storage", onStorage)
  const onLoad = (e) => e.target.localName == "iframe" && hook(1, e.target.contentDocument)
  // Everything annotate mode needs in one document: the page's, or a same-origin iframe's (and theirs).
  const hook = (on, doc) => {
    if (!doc || on == frames.has(doc)) return
    const s = frames.get(doc) || style.cloneNode(1)
    const w = doc.defaultView
    on ? frames.set(doc, s) : frames.delete(doc)
    on ? (doc.head || doc.documentElement).append(s) : s.remove()
    doc.documentElement.toggleAttribute("data-annotating", on)
    if (w) {
      listen(on, "pointermove", onMove, w)
      listen(on, "pointerdown", onDown, w)
      listen(on, "pointerup mousedown mouseup dblclick auxclick contextmenu", swallow, w)
      listen(on, "scroll resize animationstart transitionrun", wake, w)
      listen(on, "focusin", onFocus, w)
      listen(on, "load", onLoad, doc)
      if (doc != d) listen(on, "keydown", onKey, w), listen(on, "click", onClick, w)
    }
    if (on) for (const f of doc.querySelectorAll("iframe")) hook(1, f.contentDocument)
  }

  function setEnabled(on) {
    if (on == !!enabled) return
    enabled = on
    if (!host) {
      host = d.createElement("neueface-annotate")
      host.style.cssText = `position:fixed;inset:0;contain:strict;pointer-events:none;z-index:2147483600`
      if (accentColor != null) host.style.setProperty("--accent", accentColor)
      const root = host.attachShadow({ mode: "open" })
      root.innerHTML = `<style>${CSS_TEXT}</style><div class=R><div class=b hidden></div><div></div><div class=q hidden></div><div class=o role=dialog aria-label=Comment hidden></div><div class=l role=dialog aria-label=Comments hidden></div><div class=w role=toolbar hidden></div><div class=t id=t role=tooltip hidden></div></div>`
      ;[box, pins, pre, pop, list, bar, tip] = root.lastChild.children
      pop.oninput = (e) => grow(e.target)
      pop.addEventListener("scroll", () => wake(0), true)
      listen(1, "pointerover focusin", onOver, root)
      listen(1, "pointerout focusout", onOut, root)
      list.innerHTML = `<div class=f role=group aria-label=Show>${["open", "resolved", "all"]
        .map((f) => `<button type=button data-f=${f}>${f}</button>`)
        .join("")}</div><input type=search placeholder="Search comments" aria-label="Search comments"><ul></ul><div class=u><button type=button data-a=clear data-tip="Delete all listed">Delete all</button></div>`
      list.oninput = (e) => ((query = e.target.value), renderList())
      bar.innerHTML = `<span></span>${btn("copy", "Copy", "Copy for agent", mod + "K")}${btn("all", "✓", "Resolve all", smod + "K")}${btn(
      "list",
      svg(`<path d="M3 4.5h10M3 8h10M3 11.5h6"/>`, 16),
      "Comments",
      "",
      0,
    )}${btn("shortcuts", svg(`<rect x=1.5 y=3.5 width=13 height=9 rx=2 /><path d="M4.5 6.5h0m3.5 0h0m3.5 0h0M5 9.5h6"/>`, 16), "Keyboard shortcuts", "", 0)}${btn(
      "done",
      "✕",
      "Done",
      toggleKey ? "Esc / " + toggleKey : "Esc",
    )}`
      style = d.createElement("style")
      style.textContent = `[data-annotating],[data-annotating] :not(neueface-annotate){cursor:crosshair!important;user-select:none!important}`
    }
    on ? d.body.append(host) : host.remove()
    on ? hook(1, d) : [...frames.keys()].map((doc) => hook(0, doc))
    els.clear()
    io.disconnect()
    out = new WeakSet()
    on ? observer.observe(d.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }) : observer.disconnect()
    hover = draft = sel = listOpen = null
    render()
    onToggle?.(on)
  }

  const format = () => formatCommentsForAgent(open(), location.href, { width: innerWidth, height: innerHeight })
  async function copy() {
    const n = open().length
    const ok = n && (await clip(format()))
    if (ok) flash(`Copied ${n}`)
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
      replace(structuredClone(next), 1)
    },
    clear: () => commit([]),
    copy,
    format,
    destroy() {
      setEnabled(false)
      listen(0, "keydown", onKey)
      listen(0, "click", onClick)
      listen(0, "storage", onStorage)
      clearTimeout(flashTimer)
    },
  }
}
