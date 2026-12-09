// Types for core.js, the headless parts. Optional: plain JavaScript doesn't need this file.

export type Point = { x: number; y: number }
export type Rect = { left: number; top: number; width: number; height: number }

export type CommentMessage = {
  id: string
  role: "user"
  text: string
  createdAt: number
  /** Shown on the message; "You" when missing. */
  author?: string
}

/** What a comment is about. Same shape as Mesurer's, so threads move between the two. */
export type CommentTarget = {
  selector: string
  /** Selectors of the shadow hosts and same-origin iframes between the page and the element, outermost first. */
  shadowPath?: string[]
  tagName: string
  /** Re-attaching needs an element with this tag and this text. */
  textSnippet: string
  /** The element's own tags, without its children (a subtree can be huge). */
  htmlPreview: string
  attributes: Record<string, string>
  styles: string
  /** Viewport rect of the element when it was commented on. */
  rect: Rect
  documentPoint: Point
  /** Where on the element the pin sits, 0–1 on each axis. */
  anchor?: Point
  url?: string
  viewport?: { width: number; height: number }
}

export type CommentThread = {
  id: string
  target: CommentTarget
  messages: CommentMessage[]
  status: "open" | "resolved"
  createdAt: number
  updatedAt: number
}

export type Viewport = { width: number; height: number }

/** Where a change came from: you, undo/redo, `set()`, or another tab. */
export type ChangeOrigin = "user" | "undo" | "set" | "storage"

export type StoreOptions = {
  /** localStorage key; `false` keeps comments in memory only. Default `"neueface-annotate"`. */
  storageKey?: string | false
  /** Name saved on new messages. */
  author?: string
}

export type Store = {
  /** Every comment. Replaced on each change, never changed in place. Treat it as read-only. */
  readonly comments: CommentThread[]
  /** Calls `listener` after each change. Returns a function that stops it. */
  subscribe(listener: (comments: CommentThread[], origin: ChangeOrigin) => void): () => void
  add(target: CommentTarget, text: string): CommentThread
  reply(id: string, text: string): void
  edit(id: string, messageIndex: number, text: string): void
  /** Deletes a message, or the whole thread without an index (or when it's the only message). */
  remove(id: string, messageIndex?: number): void
  /** Returns how many were deleted. */
  removeMany(ids: Iterable<string>): number
  setStatus(id: string, status: CommentThread["status"]): void
  /** Returns how many were resolved. */
  resolveAll(): number
  clear(): void
  /** Returns `false` when there's nothing to undo. */
  undo(): boolean
  redo(): boolean
  /** Replaces all comments, for loading from a server. Clears undo history. */
  set(comments: CommentThread[]): void
  open(): CommentThread[]
  /** Comments left on this page (or `url`), ignoring the #hash. */
  onPage(url?: string): CommentThread[]
  /** Open comments formatted for an agent, Mesurer's format. */
  format(): string
  copy(): Promise<boolean>
  /** Stops listening to other tabs and drops subscribers. */
  destroy(): void
}

export type PickerOptions = {
  /** The element under the pointer or keyboard focus; `null` over nothing or over your UI. */
  onHover?: (element: Element | null, event: Event) => void
  /**
   * A press on the page (click, tap, or Enter on the focused element). `element` is `null` for the page background
   * or a non-primary button. `point` is in the element's own viewport, ready for `captureTarget`.
   * For Enter, return `false` to let the key through.
   */
  onPick?: (element: Element | null, point: Point, event: Event) => void | boolean
  /** Keys pressed inside same-origin iframes while picking (they never reach the page's window). */
  onKeyDown?: (event: KeyboardEvent) => void
  /** Return `true` to leave an event alone. Elements with `data-annotate-ui` are always left alone. */
  ignore?: (event: Event) => boolean
  /** CSS cursor over the page while picking. Default `"crosshair"`. */
  cursor?: string
}

export type Picker = { start(): void; stop(): void; readonly active: boolean }

export type Pin = {
  thread: CommentThread
  /** `null` when the element isn't on the page. */
  element: Element | null
  /** In the top window's viewport, spread apart when pins would overlap. Missing when not visible. */
  x?: number
  y?: number
  /** In view: the element isn't scrolled away (also in a panel or iframe) and the point is on screen. */
  visible: boolean
}

export type TrackerOptions = {
  /** The comments to place, read each time pins are measured. */
  threads: () => CommentThread[]
  /**
   * Called every frame while something moves; the loop sleeps when nothing does.
   * `pins` keeps the same array while nothing changed. `measured` is false on frames where only the pointer moved.
   * Return `true` if you moved something, to keep the loop running.
   */
  onFrame?: (pins: Pin[], measured: boolean) => boolean | void
}

export type Tracker = {
  start(): void
  stop(): void
  /** Run frames again. Pass `false` when only the pointer moved, so pins aren't re-measured. */
  wake(measure?: boolean): void
  /** The comment's element, found again from its target and cached; `null` when it's not on the page. */
  element(thread: CommentThread): Element | null
  readonly pins: Pin[]
}

export function createStore(options?: StoreOptions): Store
export function createPicker(options?: PickerOptions): Picker
export function createTracker(options: TrackerOptions): Tracker
export function formatCommentsForAgent(comments: CommentThread[], url?: string, viewport?: Viewport): string
export function captureTarget(element: Element, point: Point): CommentTarget
export function resolveTarget(target: CommentTarget): Element | null
export function getElementSelector(element: Element): string
/** An element's rect in the top window's viewport, through same-origin iframes. */
export function rectOf(element: Element): Rect
/** The URL without its #hash. Default: this page. */
export function pageOf(url?: string): string
/** Copies text, with a fallback for pages where the Clipboard API isn't allowed. */
export function copyText(text: string, into?: Node): Promise<boolean>
