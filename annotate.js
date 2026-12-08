// neueface-annotate · MIT
const d = globalThis.document
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
const esc = (s) => s.replace(/[&<"]/g, (c) => `&#${c.charCodeAt()};`)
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

// Comment UI adapted from github.com/ibelick/mesurer (MIT; see LICENSE).
const CSS_TEXT = `:host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}
.R{position:fixed;inset:0;pointer-events:none;font:12px/1.5 ui-sans-serif,system-ui,sans-serif,"Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol","Noto Color Emoji";letter-spacing:normal;color-scheme:light;color:var(--ink-900);
  --tooltip-bg:#000;--tooltip-text:#fff;
  --surface:#fff;--raised:#fff;--ink-100:#f1f5f9;--ink-200:#e2e8f0;--ink-500:#64748b;--ink-700:#334155;--ink-900:#18181b;
  --danger:#dc2626;--danger-hover:#fef2f2;--danger-solid:#dc2626;--danger-solid-hover:#b91c1c;
  --floating:0 0 .4px #00000038,0 6px 18px #00000008,0 3px 9px #0000000f,0 1px 1px #0000000f;
  --a:var(--accent,#0d99ff);--input-focus:var(--accent,#0d99ff);--comment-menu-shadow:var(--floating)}
@media(prefers-color-scheme:dark){.R{
  color-scheme:dark;
  --tooltip-bg:#171717;--tooltip-text:#f5f5f5;
  --surface:#323232;--raised:#3a3a3a;--ink-100:#414141;--ink-200:#4a4a4a;--ink-500:#a0a0a0;--ink-700:#dedede;--ink-900:#f5f5f5;
  --danger:#f87171;--danger-hover:#3f2020;--danger-solid:#c95058;--danger-solid-hover:#b7424b;
  --floating:0 0 .4px #fff6,0 3px 8px rgb(0 0 0 / .125),0 2px 5px rgb(0 0 0 / .125),0 1px 1px rgb(0 0 0 / .125);
  --a:var(--accent,#0c8ce9);
  --comment-menu-shadow:0 0 0 .5px #ffffff29,0 5px 14px #00000042,0 1px 3px #0000002e}}
button{font:inherit;color:inherit;background:none;border:0;height:26px;padding:0 8px;border-radius:6px;cursor:pointer}
.w button:hover{background:#8882}:focus-visible{outline:2px solid var(--a)}
.b,.p,.o,.preview{position:absolute;left:0;top:0}
.b{border:1px solid var(--a);background:color-mix(in oklab,var(--a) 8%,transparent)}
.p{display:grid;place-items:center;width:24px;height:24px;padding:0;border:2px solid #fff;border-radius:50%;background:var(--a);color:#fff;font-size:11px;font-weight:600;pointer-events:auto}
.p.v{opacity:.45}
.o,.preview,.comment-menu,.confirm-delete{pointer-events:auto;background:var(--raised);border-radius:8px;box-shadow:var(--floating);cursor:default}
.o,.preview{width:min(256px,calc(100vw - 16px));padding:12px}
.o{z-index:1}
.o.draft{background:var(--surface);padding:8px}
.h{position:absolute;inset:0 0 auto;display:flex;align-items:center;justify-content:flex-end;gap:4px;height:28px;padding:4px 6px 4px 12px;border-bottom:1px solid var(--ink-100)}
.o button.icon{appearance:none;display:grid;place-items:center;width:20px;height:20px;padding:0;border:1px solid transparent;border-radius:5px;color:var(--ink-500);opacity:.7}
.o button.icon:hover,.o button.icon:focus-visible{opacity:1}
.o button.icon:hover{background:color-mix(in oklab,var(--ink-900) 6%,transparent);color:var(--ink-900)}
.h button[aria-pressed=true]{color:var(--ink-700)}
.comment-menu,.confirm-delete{position:absolute;z-index:2;background:var(--surface);box-shadow:var(--comment-menu-shadow)}
.comment-menu{width:min(208px,calc(100vw - 16px));padding:4px}
.comment-menu button{display:block;width:100%;height:auto;padding:6px 8px;border-radius:5px;text-align:left;font-size:11px;color:var(--ink-700)}
.comment-menu button:hover,.confirm-delete button:hover{background:var(--ink-200)}
.comment-menu button[data-a=ask-delete]{color:var(--danger)}
.comment-menu button[data-a=ask-delete]:hover{background:var(--danger-hover)}
.confirm-delete{width:min(192px,calc(100vw - 16px));padding:12px}
.confirm-delete div{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.confirm-delete button{height:auto;padding:4px 8px;border-radius:5px;font-size:11px}
.confirm-delete button[data-a=del]{background:var(--danger-solid);color:white}
.confirm-delete button[data-a=del]:hover{background:var(--danger-solid-hover)}
.o:not(.draft){padding-top:40px}
.m{max-height:min(300px,calc(100dvh - 220px));overflow:auto}
.comment-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;color:var(--ink-500)}
.comment-meta span{font-weight:500;color:var(--ink-700)}
.comment-message + .comment-message{margin-top:12px}
.comment-body{position:relative;display:flow-root}
.comment-body button[data-a=more]{position:absolute;right:0;top:2px;opacity:0}
.comment-message:hover button[data-a=more],.comment-body button[data-a=more]:focus-visible,.comment-body button[aria-expanded=true]{opacity:1}
.comment-message p{margin:2px 0 0;padding-right:24px;white-space:pre-wrap;overflow-wrap:anywhere}
.preview-content{max-height:min(192px,calc(100dvh - 40px));overflow:auto}
.preview .comment-message p{margin-top:4px;padding-right:0}
.reply-count{margin-top:4px;color:var(--ink-500);font-size:11px}
.m + .composer{margin-top:12px}
.composer{position:relative}
.composer textarea{appearance:none;display:block;width:100%;height:34px;resize:none;overflow:hidden;overflow-wrap:anywhere;word-break:break-word;padding:6px 36px 6px 8px;border:1px solid var(--ink-200);border-radius:5px;background:transparent;box-shadow:none;color:inherit;caret-color:var(--input-focus);font:inherit;font-size:13px;line-height:20px;outline:none}
.composer textarea:focus{border-color:var(--input-focus)}
.composer.expanded textarea{padding-right:8px;padding-bottom:32px}
.composer button{position:absolute;display:grid;place-items:center;right:6px;top:50%;translate:0 -50%;width:24px;height:24px;padding:0;border-radius:50%;background:var(--a);color:white}
.composer.expanded button{top:auto;bottom:6px;translate:none}
.composer button:disabled{opacity:.4;cursor:default}
.tooltip{position:absolute;top:0;left:0;z-index:100;pointer-events:auto;user-select:none;max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);overflow:auto;padding:4px 8px;border-radius:4px;background:var(--tooltip-bg);color:var(--tooltip-text);font-size:11px}
.tooltip kbd{font:inherit;opacity:.6;white-space:nowrap;margin-inline-start:4px}
.tooltip dl{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:4px 16px;margin:6px 0 2px}
.tooltip dd{margin:0;text-align:end}
.tooltip dl kbd{margin:0}
.tooltip p{margin:6px 0 2px;max-width:240px;opacity:.8}
@media(forced-colors:active){.composer textarea:focus{border-color:Highlight}}
.w{position:absolute;left:50%;bottom:16px;translate:-50%;display:flex;align-items:center;gap:2px;padding:4px 4px 4px 14px;border-radius:99px;white-space:nowrap;pointer-events:auto;background:Canvas;box-shadow:0 0 0 .5px #0005,0 4px 16px #0002}
.w [data-a=shortcuts]{display:grid;place-items:center;width:26px;padding:0}
.w span{opacity:.6;margin-right:6px}
.w [aria-pressed=true]{background:#8883}
.l{position:absolute;left:50%;bottom:60px;translate:-50%;display:flex;flex-direction:column;width:min(288px,calc(100vw - 16px));max-height:min(360px,calc(100dvh - 84px));padding:4px 0;pointer-events:auto;background:var(--surface);border-radius:8px;box-shadow:var(--floating)}
.f{display:flex;gap:2px;padding:4px 8px}
.f button{height:24px;font-size:11px;color:var(--ink-500)}
.f [aria-pressed=true],.l li button:hover,.l [aria-current]{background:var(--ink-100);color:var(--ink-900)}
.l ul{margin:0;padding:0;list-style:none;overflow:auto}
.l li button{display:block;width:100%;height:auto;padding:6px 12px;border-radius:0;text-align:left}
.l b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:400;color:var(--ink-700)}
.l small,.l p{color:var(--ink-500);font-size:11px}
.l p{margin:0;padding:20px 12px;text-align:center}`

const sendIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5M6.5 10.5 12 5l5.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const closeIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`
const moreIcon = `<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><circle cx="2" cy="6" r="1"/><circle cx="6" cy="6" r="1"/><circle cx="10" cy="6" r="1"/></svg>`
const listIcon = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><path d="M3 4.5h10M3 8h10M3 11.5h6"/></svg>`
const keyboardIcon = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><rect x="1.5" y="3.5" width="13" height="9" rx="2"/><path d="M4.5 6.5h.01m3.49 0h.01m3.49 0h.01M5 9.5h6"/></svg>`
const resolveIcon = (resolved) => `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="${resolved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.25"/><path d="m5.2 8 1.8 1.8 3.8-4" stroke="${resolved ? "var(--surface)" : "currentColor"}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const composer = (placeholder = "Leave a comment", label = "Comment", action = "Send comment") =>
  `<div class=composer><textarea rows=1 placeholder="${placeholder}" aria-label="${label}"></textarea><button type=button data-a=send aria-label="${action}" data-tip="${action === "Save edit" ? action : "Send"}" data-keys="Enter" data-newline disabled>${sendIcon}</button></div>`
const moreButton = (label) =>
  `<button type=button class=icon data-a=more data-tip=More aria-label="${label}" aria-expanded=false aria-controls=comment-menu>${moreIcon}</button>`
const pinOffsets = [[0, 0], [18, 0], [-18, 0], [0, 18], [0, -18], [18, 18], [-18, 18], [18, -18], [-18, -18]]

const messageMarkup = ({ text, createdAt }, index) => {
  const minutes = Math.max(0, Math.floor((Date.now() - createdAt) / 60000))
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const relative = minutes < 1 ? "just now" : minutes < 60 ? `${minutes} min ago` : hours < 24
    ? `${hours} ${hours === 1 ? "hour" : "hours"} ago`
    : `${days} ${days === 1 ? "day" : "days"} ago`
  const date = new Date(createdAt)
  const time = Number.isFinite(date.getTime()) ? `<time datetime="${date.toISOString()}">${relative}</time>` : ""
  const body = `<p>${esc(text)}</p>`
  return `<div class=comment-message><div class=comment-meta><span>You</span>${time}</div>${
    index == null ? body : `<div class=comment-body data-index="${index}">${body}${moreButton("Message actions")}</div>`
  }</div>`
}

export function createAnnotate({ trigger, shortcut = "m", storageKey = "neueface-annotate", accentColor, onChange, onToggle } = {}) {
  shortcut &&= shortcut.toLowerCase()
  const mac = /Mac|iP/.test(navigator.platform)
  const mod = mac ? "⌘" : "Ctrl+"
  const shiftedMod = mac ? "⇧⌘" : "Ctrl+Shift+"
  const copyKeys = `${mod}K`
  const resolveKeys = `${shiftedMod}K`
  const deleteKeys = mac ? "⌫ / Delete" : "Backspace / Delete"
  const toggleKey = shortcut === " " ? "Space" : shortcut && shortcut.toUpperCase()
  const doneKeys = toggleKey ? `Esc / ${esc(toggleKey)}` : "Esc"
  const newlineKeys = mac ? "⇧Enter" : "Shift+Enter"
  const shortcutRows = [
    ...(toggleKey ? [["Toggle annotation mode", toggleKey]] : []),
    ["Send comment, reply, or edit", "Enter"],
    ["Insert a new line", newlineKeys],
    ["Copy open comments for agent", copyKeys],
    ["Resolve all open comments", resolveKeys],
    ["Undo comment change", `${mod}Z`],
    ["Redo comment change", `${shiftedMod}Z`],
    ["Delete the open thread", deleteKeys],
    ["Close the current view or exit", "Esc"],
  ]
  const tooltipRows = (rows) => rows.map(([label, keys]) => `<dt>${label}</dt><dd><kbd>${esc(keys)}</kbd></dd>`).join("")
  const els = new Map()
  let comments = []
  let visible = []
  let past = []
  let future = []
  let enabled, hover, previewId, previewTimer, draft, sel, host, box, pins, pop, preview, bar, style, trig, frame, still, moved, flashTimer, pinKey, pinFrames, pinEls
  let actionAnchor, list, listOpen
  // Mesurer's filter: which pins show. The open thread always shows.
  let filter = "open"
  let tooltip, tipAnchor, tipTimer, tipPinned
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
    flashTimer = setTimeout(() => { bar.firstChild.textContent = statusText() }, 1600)
  }
  const statusText = () => {
    const n = open().length
    return n ? `${n} open` : "Click to comment"
  }
  const resolveAll = () => {
    const n = open().length
    if (n) {
      commit(comments.map((t) => (t.status == "open" ? { ...t, status: "resolved", updatedAt: Date.now() } : t)))
      flash(`Resolved ${n}`)
    }
  }
  const remove = (index = null) => {
    update(sel, (t) => {
      if (index == null || t.messages.length === 1) return null
      return { ...t, messages: t.messages.filter((_, i) => i !== index) }
    })
    flash(`Deleted · ${mod}Z to undo`)
  }

  function render() {
    if (!host) return
    hideTooltip()
    const here = page(location.href)
    const onPage = enabled ? comments.filter((t) => page(t.target.url ?? here) == here) : []
    const shown = onPage.filter((t) => filter == "all" || t.status == filter)
    visible = onPage.filter((t) => t.id == sel || shown.includes(t))
    const t = visible.find((t) => t.id == sel)
    if (!t) sel = null
    const key = JSON.stringify(visible.map((t) => [t.id, t.status, t.id == sel, onPage.indexOf(t)]))
    if (key != pinKey) {
      pinKey = key
      pins.innerHTML = visible
        .map((t) => `<button type=button class="p${t.status == "open" ? "" : " v"}" data-id="${esc(t.id)}" aria-label="Comment ${onPage.indexOf(t) + 1}" aria-expanded="${t.id == sel}">${onPage.indexOf(t) + 1}</button>`)
        .join("")
      pinEls = [...pins.children]
    }
    if (!draft) {
      actionAnchor = null
      const replyValue = t && pop.dataset.thread == t.id ? pop.querySelector(":scope > .composer textarea")?.value : ""
      if (t) pop.dataset.thread = t.id
      else delete pop.dataset.thread
      pop.hidden = !t
      pop.classList.remove("draft")
      pop.setAttribute("aria-label", "Comment thread")
      const resolved = t?.status == "resolved"
      const resolveLabel = resolved ? "Reopen" : "Mark as resolved"
      pop.innerHTML = t ? `<div class=h>
        ${moreButton("Comment actions")}
        <button type=button class=icon data-a=res data-tip="${resolveLabel}" aria-label="${resolveLabel}" aria-pressed="${resolved}">${resolveIcon(resolved)}</button>
        <button type=button class=icon data-a=close data-tip=Close data-keys=Esc aria-label="Close comment">${closeIcon}</button>
      </div>
       <div class=m>${t.messages.map(messageMarkup).join("")}</div>${composer("Reply...", "Reply to comment", "Send reply")}
       <div class=comment-menu id=comment-menu hidden>
         <button type=button data-a=selector>Copy selector</button><button type=button data-a=edit hidden>Edit</button><button type=button data-a=ask-delete>Delete</button>
       </div>
       <div class=confirm-delete role=dialog aria-label="Delete comment" hidden>
         <span></span>
         <div><button type=button data-a=cancel-delete data-tip=Cancel data-keys=Esc>No</button><button type=button data-a=del>Yes</button></div>
      </div>` : ""
      const reply = pop.querySelector("textarea")
      if (replyValue) {
        reply.value = replyValue
        resizeComposer(reply)
      }
      reply?.focus({ preventScroll: true })
    }
    if (t || draft || !visible.some((comment) => comment.id == previewId)) showPreview(null)
    list.hidden = !listOpen
    if (listOpen) {
      list.innerHTML = `<div class=f role=group aria-label=Show>${["open", "resolved", "all"]
        .map((f) => `<button type=button data-f=${f} aria-pressed=${f == filter}>${f[0].toUpperCase() + f.slice(1)}</button>`)
        .join("")}</div>${
        shown.length
          ? `<ul>${shown
              .map((t) => {
                const r = t.messages.length - 1
                return `<li><button type=button data-id="${esc(t.id)}" data-go${t.id == sel ? " aria-current=true" : ""}><b>${onPage.indexOf(t) + 1}. ${esc(t.messages[0]?.text || "")}</b><small>${r} ${r == 1 ? "reply" : "replies"}${t.status == "open" ? "" : " · Resolved"}</small></button></li>`
              })
              .join("")}</ul>`
          : `<p>No ${filter == "all" ? "" : filter + " "}comments</p>`
      }`
    }
    bar.hidden = !enabled
    bar.innerHTML = `<span>${statusText()}</span>
      <button type=button data-a=copy data-tip="Copy for agent" data-keys="${copyKeys}" aria-label="Copy for agent">Copy</button>
      <button type=button data-a=all data-tip="Resolve all" data-keys="${resolveKeys}" aria-label="Resolve all">✓</button>
      <button type=button data-a=list data-tip=Comments aria-label=Comments aria-pressed=${!!listOpen}>${listIcon}</button>
      <button type=button data-a=shortcuts data-tip="Keyboard shortcuts" aria-label="Keyboard shortcuts" aria-pressed=false>${keyboardIcon}</button>
      <button type=button data-a=done data-tip=Done data-keys="${doneKeys}" aria-label="Done">✕</button>`
    wake()
  }

  const openDraft = (el, e) => {
    sel = null
    draft = { el, target: captureTarget(el, { x: e.clientX, y: e.clientY }) }
    render()
    pop.hidden = false
    pop.classList.add("draft")
    pop.setAttribute("aria-label", "Leave a comment")
    pop.innerHTML = composer()
    pop.querySelector("textarea").focus({ preventScroll: true })
  }
  const closeDraft = () => {
    draft = null
    render()
  }
  const closeCard = () => {
    const index = visible.findIndex((t) => t.id == sel)
    sel = null
    render()
    pinEls[index]?.focus({ preventScroll: true })
  }
  const submit = (ta) => {
    const text = ta.value.trim()
    if (!text) return
    const body = ta.closest(".comment-body")
    if (body) {
      return update(sel, (t) => ({
        ...t,
        messages: t.messages.map((message, index) => index === Number(body.dataset.index) ? { ...message, text } : message),
      }))
    }
    const now = Date.now()
    const m = { id: uid(), role: "user", text, createdAt: now }
    if (!draft) {
      ta.value = ""
      return update(sel, (t) => ({ ...t, messages: [...t.messages, m] }))
    }
    const t = { id: uid(), target: draft.target, messages: [m], status: "open", createdAt: now, updatedAt: now }
    els.set(t.id, draft.el)
    draft = null
    commit([...comments, t])
  }

  const resizeComposer = (ta) => {
    const form = ta.parentElement
    form.lastElementChild.disabled = !ta.value.trim()
    form.classList.remove("expanded")
    ta.style.height = "auto"
    const expanded = ta.scrollHeight > 34
    form.classList.toggle("expanded", expanded)
    const height = expanded ? ta.scrollHeight : 34
    ta.style.height = `${Math.min(height, 128)}px`
    ta.style.overflowY = height > 128 ? "auto" : "hidden"
    wake(0)
  }

  function showPreview(id) {
    clearTimeout(previewTimer)
    if (previewId == id) return
    previewId = id
    const thread = id && visible.find((t) => t.id == id)
    preview.hidden = !thread?.messages[0]
    if (!preview.hidden) {
      const replies = thread.messages.length - 1
      preview.innerHTML = `<div class=preview-content>${messageMarkup(thread.messages[0])}${
        replies ? `<div class=reply-count>${replies} ${replies == 1 ? "reply" : "replies"}</div>` : ""
      }</div>`
    }
    wake(0)
  }

  const closeActions = (restoreFocus = false) => {
    pop.querySelector(".comment-menu").hidden = true
    actionAnchor?.setAttribute("aria-expanded", "false")
    if (restoreFocus) actionAnchor?.focus({ preventScroll: true })
  }
  const toggleActions = (button) => {
    const menu = pop.querySelector(".comment-menu")
    if (button === actionAnchor && !menu.hidden) return closeActions(true)
    closeActions()
    actionAnchor = button
    const message = Boolean(button.closest(".comment-body"))
    const copy = menu.querySelector("[data-a=selector]")
    const edit = menu.querySelector("[data-a=edit]")
    const remove = menu.querySelector("[data-a=ask-delete]")
    copy.hidden = message
    edit.hidden = !message
    if (message) {
      delete remove.dataset.tip
      delete remove.dataset.keys
    } else {
      remove.dataset.tip = "Delete thread"
      remove.dataset.keys = deleteKeys
    }
    menu.hidden = false
    button.setAttribute("aria-expanded", "true")
    ;(message ? edit : copy).focus({ preventScroll: true })
    wake(0)
  }
  const messageIndex = () => {
    const body = actionAnchor?.closest(".comment-body")
    return body ? Number(body.dataset.index) : null
  }
  const confirmDelete = (open) => {
    const confirmation = pop.querySelector(".confirm-delete")
    closeActions()
    confirmation.hidden = !open
    if (open) {
      confirmation.firstElementChild.textContent = `Do you want to delete this ${messageIndex() == null ? "comment" : "message"}?`
      confirmation.querySelector("button").focus({ preventScroll: true })
      wake(0)
    } else actionAnchor?.focus({ preventScroll: true })
  }
  const cancelEdit = (editor) => {
    const body = editor.parentElement
    editor.remove()
    for (const child of body.children) child.hidden = false
    body.querySelector("button").focus({ preventScroll: true })
  }
  const editMessage = () => {
    const body = actionAnchor.closest(".comment-body")
    closeActions()
    const previous = pop.querySelector(".comment-body .composer")
    if (previous) cancelEdit(previous)
    for (const child of body.children) child.hidden = true
    body.insertAdjacentHTML("beforeend", composer("Edit comment", "Edit comment", "Save edit"))
    const input = body.querySelector("textarea")
    input.value = body.querySelector("p").textContent
    resizeComposer(input)
    input.focus({ preventScroll: true })
  }

  const hideTooltip = () => {
    clearTimeout(tipTimer)
    if (!tipAnchor) return
    tipAnchor.removeAttribute("aria-describedby")
    if (tipPinned) tipAnchor.setAttribute("aria-pressed", "false")
    tipAnchor = null
    tipPinned = false
    tooltip.hidden = true
  }
  const tooltipAnchor = (target) => target?.closest?.("[data-tip]:not(:disabled)")
  const showTooltip = (anchor) => {
    if (!anchor.isConnected || anchor.disabled || !anchor.getClientRects().length) return hideTooltip()
    const [label, key, list, note] = tooltip.children
    const all = anchor.dataset.a === "shortcuts"
    const newline = anchor.hasAttribute("data-newline")
    label.textContent = anchor.dataset.tip
    key.textContent = anchor.dataset.keys ?? ""
    key.hidden = all || newline || !anchor.dataset.keys
    list.hidden = !all && !newline
    list.innerHTML = all ? tooltipRows(shortcutRows) : newline
      ? tooltipRows([[anchor.dataset.tip, anchor.dataset.keys], ["Insert a new line", newlineKeys]]) : ""
    label.hidden = newline
    note.hidden = !all
    anchor.setAttribute("aria-describedby", tooltip.id)
    tooltip.hidden = false
    wake(0)
  }
  const onTipEnter = (event) => {
    if (tooltip.contains(event.target)) {
      clearTimeout(tipTimer)
      return
    }
    if (tipPinned && event.type === "pointerover") return
    const anchor = tooltipAnchor(event.target)
    if (!anchor) return
    if (tipAnchor === anchor && !tooltip.hidden) {
      clearTimeout(tipTimer)
      return
    }
    const instant = !tooltip.hidden || event.type === "focusin"
    hideTooltip()
    tipAnchor = anchor
    if (instant) showTooltip(anchor)
    else tipTimer = setTimeout(() => showTooltip(anchor), 800)
  }
  const onTipLeave = (event) => {
    if (!tipAnchor || (tooltipAnchor(event.target) !== tipAnchor && !tooltip.contains(event.target))) return
    const next = event.relatedTarget
    if (tipAnchor.contains(next) || tooltip.contains(next)) return
    if (tipPinned && event.type === "pointerout") return
    if (!tooltip.hidden && event.type === "pointerout") {
      clearTimeout(tipTimer)
      tipTimer = setTimeout(hideTooltip, 150)
    } else hideTooltip()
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
  // Pins and highlights move without layout.
  const pos = (n, x, y, w, h, s = n.style) => {
    if (n._x !== x || n._y !== y) (s.translate = `${(n._x = x)}px ${(n._y = y)}px`), (moved = 1)
    if (w != null && (n._w !== w || n._h !== h)) (s.width = (n._w = w) + "px"), (s.height = (n._h = h) + "px"), (moved = 1)
  }

  const at = (r, a) => (r ? [r.left + r.width * (a?.x ?? 1), r.top + r.height * (a?.y ?? 0)] : [])
  const placeCard = (card, x, y, width, height, W, H) => {
    let left = x + 16
    let top = y - 12
    if (left + width > W - 8) {
      if (x - 16 - width >= 8) left = x - 16 - width
      else if (card == pop && draft) {
        if (y + 16 + height <= H - 8) top = y + 16
        else if (y - 16 - height >= 8) top = y - 16 - height
      }
    }
    // Keep card borders on the layout grid, where Chromium paints a crisp 1px stroke.
    set(card.style, "left", `${clamp(left, 8, W - width - 8)}px`)
    set(card.style, "top", `${clamp(top, 8, H - height - 8)}px`)
  }

  function tick() {
    frame = moved = 0
    if (location.href != href) {
      href = location.href
      draft = sel = null
      render()
    }
    if (draft && !draft.el.isConnected) closeDraft()
    const h = draft ? draft.el : !sel && !previewId && hover?.isConnected && hover
    const hr = h && h.getBoundingClientRect()
    const points = pinFrames > 0 && new Map()
    const markers = points && visible.map((t) => {
      const el = elementFor(t)
      if (!el) return []
      let group = points.get(el)
      if (!group) points.set(el, (group = { rect: el.getBoundingClientRect(), anchors: [] }))
      const [x, y] = at(group.rect, t.target.anchor)
      const index = group.anchors.filter(([otherX, otherY]) => Math.abs(x - otherX) < 24 && Math.abs(y - otherY) < 24).length
      group.anchors.push([x, y])
      const [dx, dy] = pinOffsets[index] ?? [0, 18 * Math.ceil(index / 2)]
      return [x + dx, y + dy]
    })
    const t = draft || visible.find((t) => t.id == sel)
    const tr = t && ((draft ? draft.el : elementFor(t))?.getBoundingClientRect() || t.target.rect)
    const pw = pop.offsetWidth
    const ph = pop.offsetHeight
    const action = actionAnchor && pop.querySelector(".comment-menu:not([hidden]),.confirm-delete:not([hidden])")
    const actionWidth = action && action.offsetWidth
    const actionHeight = action && action.offsetHeight
    const anchorRect = action && actionAnchor.getBoundingClientRect()
    const cardRect = action && pop.getBoundingClientRect()
    const previewThread = previewId && visible.find((t) => t.id == previewId)
    const previewRect = previewThread && elementFor(previewThread)?.getBoundingClientRect()
    const previewWidth = previewRect && preview.offsetWidth
    const previewHeight = previewRect && preview.offsetHeight
    const tipRect = !tooltip.hidden && tipAnchor.getBoundingClientRect()
    const tipWidth = tipRect && tooltip.offsetWidth
    const tipHeight = tipRect && tooltip.offsetHeight
    // innerWidth after a write would recompute style.
    const W = innerWidth
    const H = innerHeight
    const sx = scrollX
    const sy = scrollY

    set(box, "hidden", !hr)
    if (hr) pos(box, hr.left, hr.top, hr.width, hr.height)
    const before = moved
    moved = 0
    // Pins: page coordinates in a layer that follows the scroll, so scrolling is one write. Off screen: hidden.
    if (markers) pos(pins, -sx, -sy)
    for (let i = 0; markers && i < markers.length; i++) {
      const [x, y] = markers[i]
      const on = x > -12 && x < W + 12 && y > -12 && y < H + 12
      set(pinEls[i], "hidden", !on)
      if (on) pos(pinEls[i], Math.round(x + sx) - 12, Math.round(y + sy) - 12)
    }
    pinFrames = moved ? 30 : pinFrames - 1
    moved ||= before
    if (tr) placeCard(pop, ...at(tr, t.target.anchor), pw, ph, W, H)
    if (action) {
      const cardLeft = parseFloat(pop.style.left) || 0
      const cardTop = parseFloat(pop.style.top) || 0
      const left = cardLeft + anchorRect.right - cardRect.left - actionWidth
      const below = cardTop + anchorRect.bottom - cardRect.top + 4
      const above = below - anchorRect.height - 8 - actionHeight
      const top = below + actionHeight > H - 8 && above >= 8 ? above : below
      set(action.style, "left", `${clamp(left, 8, W - actionWidth - 8) - cardLeft}px`)
      set(action.style, "top", `${clamp(top, 8, H - actionHeight - 8) - cardTop}px`)
    }
    if (previewThread) {
      set(preview, "hidden", !previewRect || !previewThread.messages[0])
      if (!preview.hidden) placeCard(preview, ...at(previewRect, previewThread.target.anchor), previewWidth, previewHeight, W, H)
    }
    if (tipRect) {
      if (!tipRect.width || !tipRect.height) hideTooltip()
      else {
        const x = tipRect.left + (tipRect.width - tipWidth) / 2
        const above = tipRect.top - tipHeight - 8
        const y = above >= 8 ? above : tipRect.bottom + 8
        pos(tooltip, clamp(x, 8, W - tipWidth - 8), clamp(y, 8, H - tipHeight - 8))
      }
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
    if (!draft) hover = ours(e) ? null : pick(e)
    wake(0)
  }
  const onPreviewEnter = (e) => {
    const pin = e.target.closest?.(".p")
    if (pin && !sel && !draft) showPreview(pin.dataset.id)
    else if (preview.contains(e.target)) clearTimeout(previewTimer)
  }
  const onPreviewLeave = (e) => {
    const area = e.target.closest?.(".p,.preview")
    if (!previewId || !area || area.contains(e.relatedTarget)) return
    clearTimeout(previewTimer)
    previewTimer = setTimeout(() => showPreview(null), 120)
  }
  const onDown = (e) => {
    if (ours(e)) return
    block(e)
    if (draft) return pop.querySelector("textarea").value.trim() || closeDraft()
    if (sel && !pop.querySelector(".confirm-delete").hidden) return confirmDelete(false)
    if (sel && !pop.querySelector(".comment-menu").hidden) return closeActions(true)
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
    if (!e.composedPath().includes(host)) {
      hideTooltip()
      return block(e)
    }
    const button = e.composedPath()[0].closest("[data-a],[data-id],[data-f]")
    const { a, id, f } = button?.dataset || {}
    if (f) {
      filter = f
      render()
      return list.querySelector(`[data-f=${f}]`).focus({ preventScroll: true })
    }
    if (a === "shortcuts") {
      const wasPinned = tipPinned
      hideTooltip()
      if (!wasPinned) {
        tipAnchor = button
        tipPinned = true
        button.setAttribute("aria-pressed", "true")
        showTooltip(button)
      }
      return
    }
    if (tooltip.contains(e.composedPath()[0])) return
    hideTooltip()
    if (sel && a != "more" && !button?.closest(".comment-menu") && !pop.querySelector(".comment-menu").hidden) closeActions()
    if (id) {
      draft = null
      const go = button.hasAttribute("data-go")
      sel = sel == id && !go ? null : id
      if (go) elementFor(comments.find((t) => t.id == id))?.scrollIntoView({ block: "nearest", inline: "nearest" })
      render()
    } else
      ({
        copy,
        all: resolveAll,
        done: () => setEnabled(false),
        list: () => {
          listOpen = !listOpen
          render()
        },
        close: closeCard,
         send: () => submit(button.closest(".composer").querySelector("textarea")),
         more: () => toggleActions(button),
         edit: editMessage,
        selector: async () => {
          const selector = visible.find((t) => t.id == sel)?.target.selector
           closeActions(true)
          if (!selector) return
          try {
            await navigator.clipboard.writeText(selector)
            flash("Copied selector")
          } catch {
            flash("Couldn’t copy")
          }
        },
        "ask-delete": () => confirmDelete(true),
        "cancel-delete": () => confirmDelete(false),
         del: () => remove(messageIndex()),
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
      if (!tooltip.hidden) return hideTooltip()
      if (sel && !pop.querySelector(".confirm-delete").hidden) return confirmDelete(false)
      if (sel && !pop.querySelector(".comment-menu").hidden) return closeActions(true)
      const editor = pop.querySelector(".comment-body .composer")
      if (editor) return cancelEdit(editor)
      if (draft) return closeDraft()
      if (sel) return closeCard()
      if (listOpen) return (listOpen = 0), render()
      return setEnabled(false)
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
      host.style.cssText = `position:fixed;inset:0;contain:strict;pointer-events:none;z-index:2147483600`
      if (accentColor != null) host.style.setProperty("--accent", accentColor)
      const root = host.attachShadow({ mode: "open" })
      root.innerHTML = `<style>${CSS_TEXT}</style><div class=R><div class=b hidden></div><div></div><div class=preview hidden></div><div class=o hidden role=dialog></div><div class=l role=dialog aria-label=Comments hidden></div><div class=w hidden role=toolbar></div><div class=tooltip id=annotate-tooltip role=tooltip hidden><span></span><kbd></kbd><dl hidden></dl><p hidden>Toggle, undo, redo, and thread deletion apply outside text fields.</p></div></div>`
      ;[box, pins, preview, pop, list, bar, tooltip] = root.lastChild.children
      pop.addEventListener("input", (event) => {
        if (event.target.localName == "textarea") resizeComposer(event.target)
      })
      pop.addEventListener("scroll", () => wake(0), true)
      root.addEventListener("pointerover", onPreviewEnter)
      root.addEventListener("pointerout", onPreviewLeave)
      for (const type of ["pointerover", "focusin"]) root.addEventListener(type, onTipEnter)
      for (const type of ["pointerout", "focusout"]) root.addEventListener(type, onTipLeave)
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
    hover = draft = sel = listOpen = null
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
