/*! @neueface/annotate · Copyright (c) 2026 Julien Thibeaut · MIT License: https://github.com/neueface/annotate/blob/main/LICENSE */
// The ready-made UI. It is built only from core.js, which you can use to build your own.
import { createStore, createPicker, createTracker, captureTarget, rectOf, pageOf, copyText } from "./core.js"
export * from "./core.js"

const d = globalThis.document
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
const esc = (s) => s.replace(/[&<"]/g, (c) => `&#${c.charCodeAt()};`)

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
textarea{appearance:none;-webkit-appearance:none;display:block;width:100%;height:34px;resize:none;overflow:hidden;overflow-wrap:anywhere;padding:6px 36px 6px 8px;border:1px solid var(--i2);border-radius:5px;background:none;box-shadow:none;color:inherit;caret-color:var(--a);font:inherit;font-size:13px;line-height:20px;outline:none}
textarea:focus,textarea:focus-visible{border-color:var(--a);outline:none;box-shadow:none}
.e textarea{padding:6px 8px 32px}
.c button{position:absolute;right:6px;top:5px;display:grid;place-items:center;width:24px;min-width:0;height:24px;padding:0;border-radius:50%;background:var(--a);color:#fff}
.e button{top:auto;bottom:6px}
.c button:disabled{opacity:.4;cursor:default}
.t{z-index:9;max-width:calc(100vw - 16px);padding:4px 8px;border-radius:4px;background:var(--tb);color:#fff;font-size:11px;pointer-events:auto;user-select:none}
.t kbd{font:inherit;opacity:.6;margin-left:4px;white-space:nowrap}
.t dl{display:grid;grid-template-columns:1fr auto;gap:4px 16px;margin:6px 0 2px}
.t dd{margin:0;text-align:end}.t dl kbd{margin:0}
.t p{margin:6px 0 2px;max-width:240px;opacity:.8}
.w{position:absolute;left:50%;bottom:16px;translate:-50%;display:flex;align-items:center;gap:2px;padding:4px;border-radius:10px;white-space:nowrap}
.w button{display:grid;place-items:center;width:28px;height:28px;padding:0}
.w button:hover,.w [aria-pressed=true]{background:#8883}
.w span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.l{position:absolute;left:50%;bottom:60px;translate:-50%;display:flex;flex-direction:column;width:min(288px,calc(100vw - 16px));max-height:min(360px,calc(100dvh - 84px));padding:4px;background:var(--s)}
.f{display:flex;gap:2px;padding:2px 4px 4px}
.f button{height:24px;font-size:11px;color:var(--i5);text-transform:capitalize}
.f [data-a=copy]{display:grid;place-items:center;width:24px;min-width:0;margin-left:auto;padding:0}.f [data-a=copy]:hover{background:var(--i1);color:var(--i9)}.f [data-a=copy]:disabled{opacity:.4;background:none}
.f [aria-pressed=true],.l li button:hover,.l [aria-current]{background:var(--i1);color:var(--i9)}
.l ul{margin:0;padding:0;list-style:none;overflow:auto}
.l li b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:400}
.l small,.l p{color:var(--i5);font-size:11px}
.l p{margin:0;padding:20px 12px;text-align:center}
.l input{margin:0 4px 4px;height:28px;padding:0 8px;border:1px solid var(--i2);border-radius:5px;background:none;color:inherit;font:inherit;outline:0}
.l input:focus{border-color:var(--a)}
.u{display:flex;justify-content:flex-end;margin-top:4px;padding-top:4px;border-top:1px solid var(--i1)}
.u button{font-size:11px;color:var(--d)}.u [data-a=all]{color:var(--i7);margin-right:auto}.u button:disabled{opacity:.4}
@media(forced-colors:active){textarea:focus{border-color:Highlight}}`

const svg = (p, s = 14) =>
  `<svg width=${s} height=${s} viewBox="0 0 16 16" fill=none stroke=currentColor stroke-width=1.3 stroke-linecap=round stroke-linejoin=round aria-hidden=true>${p}</svg>`
const copyPath = `<rect x=5.5 y=5.5 width=8 height=8 rx=1.5 /><path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5"/>`
const checkPath = `<path d="m3.5 8.5 3 3 6-7"/>`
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

export function createAnnotate({ trigger, within, shortcut = "m", storageKey = "neueface-annotate", author, store: shared, toolbar = true, accentColor, onChange, onToggle } = {}) {
  shortcut &&= shortcut.toLowerCase()
  const store = shared || createStore({ storageKey, author })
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
  let visible = []
  let onPage = []
  let listed = []
  let query = ""
  let filter = "open"
  let enabled, hover, draft, sel, preId, preTimer, menuBtn, listOpen, tipEl, tipTimer, pinned
  let host, box, pins, pre, pop, list, bar, tip, trig, moved, flashTimer, pinKey, pinEls
  let href = location.href

  const unsubscribe = store.subscribe((c, origin) => {
    if (origin == "undo") draft = null
    if (origin == "user" || origin == "undo") onChange?.(c)
    render()
  })
  const cur = () => visible.find((t) => t.id == sel)
  const focus = (n) => n && n.focus({ preventScroll: true })
  const menuEl = () => pop.querySelector(".x")
  const askEl = () => pop.querySelector(".k")
  const tracker = createTracker({ threads: () => visible, onFrame: tick })
  const wake = (all) => tracker.wake(all)

  const flash = (text) => {
    if (!host) return
    bar.firstChild.textContent = text
    clearTimeout(flashTimer)
    flashTimer = setTimeout(() => (bar.firstChild.textContent = ""), 1600)
  }
  const clip = async (text) => (await copyText(text, enabled ? host.shadowRoot : d.body)) || (flash("Couldn’t copy"), false)
  const resolveAll = (n = store.resolveAll()) => n && flash(`Resolved ${n}`)
  const remove = (i) => {
    store.remove(sel, i)
    flash(`Deleted · ${mod}Z to undo`)
  }

  function render() {
    if (!host) return
    hideTip()
    onPage = enabled ? store.onPage() : []
    const shown = onPage.filter((t) => filter == "all" || t.status == filter)
    const open = onPage.filter((t) => t.status == "open")
    // Only open comments count: resolving 1 makes 2 the new 1. Resolved pins show a check.
    const num = (t) => open.indexOf(t) + 1 || "✓"
    visible = onPage.filter((t) => t.id == sel || shown.includes(t))
    const t = cur()
    if (!t) sel = null
    const key = JSON.stringify(visible.map((t) => [t.id, t.status, t.id == sel, num(t)]))
    if (key != pinKey) {
      pinKey = key
      pins.innerHTML = visible
        .map((t) => `<button type=button class="p${t.status == "open" ? "" : " v"}" data-id="${esc(t.id)}" aria-label="${t.status == "open" ? "Comment " + num(t) : "Resolved comment"}" aria-expanded=${t.id == sel}>${num(t)}</button>`)
        .join("")
      pinEls = [...pins.children]
    }
    if (!draft) {
      menuBtn = null
      const keep = t && pop.dataset.thread == t.id && pop.querySelector(":scope>.c textarea").value
      const r = t?.status == "resolved"
      const rl = r ? "Reopen" : "Mark as resolved"
      pop.dataset.thread = t?.id || ""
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
    bar.hidden = !enabled || !toolbar
    bar.querySelector("[data-a=list]").setAttribute("aria-pressed", !!listOpen)
    wake()
  }

  // Every page's comments, newest first, so the list matches what ⌘K copies.
  function renderList() {
    list.hidden = !listOpen
    if (!listOpen) return
    const here = pageOf()
    const q = query.trim().toLowerCase()
    listed = store.comments
      .filter((t) => (filter == "all" || t.status == filter) && (!q || [t.target.selector, ...t.messages.map((m) => m.text)].join("\n").toLowerCase().includes(q)))
      .sort((a, b) => b.updatedAt - a.updatedAt)
    for (const b of list.firstChild.querySelectorAll("[data-f]")) b.setAttribute("aria-pressed", b.dataset.f == filter)
    list.firstChild.lastChild.disabled = !store.open().length
    list.lastChild.lastChild.disabled = !listed.length
    list.lastChild.firstChild.disabled = !store.open().length
    list.children[2].innerHTML = listed.length
      ? listed
          .map((t) => {
            const on = pageOf(t.target.url ?? here) == here
            const r = t.messages.length - 1
            const meta = [r && replies(r), t.status == "open" || "Resolved", on ? !tracker.element(t) && "Not found on page" : t.target.url.replace(location.origin, "")]
            return `<li><button type=button data-id="${esc(t.id)}" data-go${t.id == sel ? " aria-current=true" : ""}><b>${on && t.status == "open" ? onPage.filter((t) => t.status == "open").indexOf(t) + 1 + ". " : ""}${esc(
              t.messages[0].text,
            )}</b><small>${esc(meta.filter((x) => x && x !== true).join(" · "))}</small></button>`
          })
          .join("")
      : `<li><p>No ${q ? "matching" : filter == "all" ? "" : filter} comments</p>`
  }

  const openDraft = (el, point, kb) => {
    sel = null
    draft = { el, kb, target: captureTarget(el, point) }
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
    if (z) return store.edit(sel, +z.dataset.i, text)
    if (!draft) {
      ta.value = ""
      return store.reply(sel, text)
    }
    const { el, kb, target } = draft
    draft = null
    store.add(target, text)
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

  // One frame: the tracker has read the pins; read the rest, then write only what changed.
  function tick(marks, measured) {
    moved = 0
    if (location.href != href) {
      href = location.href
      draft = sel = null
      render()
    }
    if (draft && !draft.el.isConnected) closeDraft()
    const h = draft ? draft.el : !sel && !preId && hover?.isConnected && hover
    const hr = h && rectOf(h)
    const t = draft || cur()
    const tl = t && (draft ? draft.el : tracker.element(t))
    const tr = t && (tl ? rectOf(tl) : t.target.rect)
    const pw = tr && pop.offsetWidth
    const ph = tr && pop.offsetHeight
    const menu = menuBtn && pop.querySelector(".x:not([hidden]),.k:not([hidden])")
    const mw = menu && menu.offsetWidth
    const mh = menu && menu.offsetHeight
    const br = menu && menuBtn.getBoundingClientRect()
    const cr = menu && pop.getBoundingClientRect()
    const pt = preId && visible.find((t) => t.id == preId)
    const pl = pt && tracker.element(pt)
    const prr = pl && rectOf(pl)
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
    // Pins: page coordinates in a layer that follows the scroll, so scrolling is one write.
    if (measured) {
      pos(pins, -sx, -sy)
      for (let i = 0; i < marks.length && i < pinEls.length; i++) {
        const { x, y, visible: on } = marks[i]
        set(pinEls[i], "hidden", !on)
        if (on) pos(pinEls[i], Math.round(x + sx) - 12, Math.round(y + sy) - 12)
      }
    }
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
    return moved
  }

  const isTrigger = (e) => {
    if (!trig?.isConnected) trig = typeof trigger == "string" ? d.querySelector(trigger) : trigger
    return !!trig && e.composedPath().includes(trig)
  }
  const block = (e) => {
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  // With `within`, only elements inside a match can be picked; elsewhere the page works as usual,
  // except that a click there first closes an open comment.
  // The walk goes up through shadow roots and same-origin iframes.
  const inside = (n) => {
    for (; n; n = n.parentElement || n.getRootNode?.().host || n.ownerDocument?.defaultView?.frameElement) if (n.matches?.(within)) return true
  }
  const outside = (e) => within && !draft && !sel && !inside(e.composedPath()[0])
  const picker = createPicker({
    ignore: (e) => isTrigger(e) || outside(e),
    onKeyDown: onKey,
    onHover(el) {
      if (!draft) hover = el
      wake(0)
    },
    onPick(el, point, e) {
      if (e.type == "keydown" && (draft || sel)) return false
      hideTip()
      if (draft) return pop.querySelector("textarea").value.trim() || closeDraft()
      if (sel) return !askEl().hidden ? ask() : !menuEl().hidden ? closeMenu(1) : closeCard()
      if (el) openDraft(el, point, e.type == "keydown")
    },
  })

  const onClick = (e) => {
    if (isTrigger(e)) return e.preventDefault(), setEnabled(!enabled)
    if (!enabled || !e.composedPath().includes(host)) return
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
      const t = store.comments.find((t) => t.id == id)
      const u = go && t?.target.url
      if (u && pageOf(u) != pageOf()) return location.assign(u)
      draft = null
      sel = sel == id && !go ? null : id
      if (go && t) tracker.element(t)?.scrollIntoView({ block: "nearest" })
      return render()
    }
    ;({
      copy,
      all: () => resolveAll(),
      done: () => setEnabled(false),
      close: closeCard,
      list: () => showList(),
      clear: (n = store.removeMany(listed.map((t) => t.id))) => n && flash(`Deleted ${n} · ${mod}Z to undo`),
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
      res: () => store.setStatus(sel, cur().status == "open" ? "resolved" : "open"),
    })[a]?.()
  }
  function onKey(e) {
    let a = d.activeElement
    for (let n; (n = a?.shadowRoot?.activeElement || a?.contentDocument?.activeElement); ) a = n
    const typing = a?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a?.tagName)
    const cmd = e.metaKey || e.ctrlKey
    const k = e.key.toLowerCase()
    const t = e.composedPath()[0]
    if (k == "k" && cmd && !e.altKey && store.comments.length) {
      block(e)
      return e.shiftKey ? resolveAll() : copy()
    }
    if (k == "enter" && !e.shiftKey && !e.isComposing && host && t.getRootNode() == host.shadowRoot && t.localName == "textarea") return e.preventDefault(), submit(t)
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
      return e.shiftKey ? store.redo() : store.undo()
    }
    if (sel && !cmd && (k == "backspace" || k == "delete")) {
      block(e)
      remove()
    }
  }

  addEventListener("keydown", onKey, true)
  addEventListener("click", onClick, true)

  function setEnabled(on) {
    if (on == !!enabled) return
    enabled = on
    if (!host) {
      host = d.createElement("neueface-annotate")
      host.setAttribute("data-annotate-ui", "")
      host.style.cssText = `position:fixed;inset:0;contain:strict;pointer-events:none;z-index:2147483600`
      if (accentColor != null) host.style.setProperty("--accent", accentColor)
      const root = host.attachShadow({ mode: "open" })
      root.innerHTML = `<style>${CSS_TEXT}</style><div class=R><div class=b hidden></div><div></div><div class=q hidden></div><div class=o role=dialog aria-label=Comment hidden></div><div class=l part=list role=dialog aria-label=Comments hidden></div><div class=w part=toolbar role=toolbar hidden></div><div class=t id=t role=tooltip hidden></div></div>`
      ;[box, pins, pre, pop, list, bar, tip] = root.lastChild.children
      pop.oninput = (e) => grow(e.target)
      pop.addEventListener("scroll", () => wake(0), true)
      for (const t of ["pointerover", "focusin"]) root.addEventListener(t, onOver, true)
      for (const t of ["pointerout", "focusout"]) root.addEventListener(t, onOut, true)
      list.innerHTML = `<div class=f role=group aria-label=Show>${["open", "resolved", "all"]
        .map((f) => `<button type=button data-f=${f}>${f}</button>`)
        .join("")}<button type=button data-a=copy data-tip="Copy for agent" data-keys="${mod}K" aria-label="Copy for agent">${svg(copyPath)}</button></div><input type=search placeholder="Search comments" aria-label="Search comments"><ul></ul><div class=u><button type=button data-a=all data-tip="Resolve all" data-keys="${smod}K">Resolve all</button><button type=button data-a=clear data-tip="Delete all listed">Delete all</button></div>`
      list.oninput = (e) => ((query = e.target.value), renderList())
      bar.innerHTML = `<span role=status></span>${btn("copy", svg(copyPath, 16), "Copy for agent", mod + "K")}${btn(
        "list",
        svg(`<path d="M3 4.5h10M3 8h10M3 11.5h6"/>`, 16),
        "Comments",
        "",
        0,
      )}${btn("shortcuts", svg(`<rect x=1.5 y=3.5 width=13 height=9 rx=2 /><path d="M4.5 6.5h0m3.5 0h0m3.5 0h0M5 9.5h6"/>`, 16), "Keyboard shortcuts", "", 0)}${btn(
        "done",
        svg(`<path d="m4 4 8 8m0-8-8 8"/>`, 16),
        "Done",
        toggleKey ? "Esc / " + toggleKey : "Esc",
      )}`
    }
    on ? d.body.append(host) : host.remove()
    hover = draft = sel = listOpen = null
    if (on) picker.start(), tracker.start()
    else picker.stop(), tracker.stop()
    render()
    onToggle?.(on)
  }

  function showList(on = !listOpen) {
    if (on) setEnabled(true)
    if (!host) return
    listOpen = on
    render()
    on && focus(list.querySelector("input"))
  }

  async function copy() {
    const n = store.open().length
    const ok = n && (await clip(store.format()))
    if (ok) {
      flash(`Copied ${n}`)
      // Copy icons turn into a check for a moment, without animation.
      for (const b of host?.shadowRoot.querySelectorAll("[data-a=copy] svg") || []) {
        b.innerHTML = checkPath
        clearTimeout(b._t)
        b._t = setTimeout(() => (b.innerHTML = copyPath), 1200)
      }
    }
    return !!ok
  }

  return {
    store,
    enable: () => setEnabled(true),
    disable: () => setEnabled(false),
    toggle: () => setEnabled(!enabled),
    get enabled() {
      return !!enabled
    },
    toggleList: (on) => showList(on),
    get listOpen() {
      return !!listOpen
    },
    getComments: () => structuredClone(store.comments),
    setComments: (list) => store.set(list),
    clear: () => store.clear(),
    copy,
    format: () => store.format(),
    destroy() {
      setEnabled(false)
      removeEventListener("keydown", onKey, true)
      removeEventListener("click", onClick, true)
      unsubscribe()
      shared || store.destroy()
      clearTimeout(flashTimer)
    },
  }
}
