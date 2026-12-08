// Types for annotate.js. Optional: plain JavaScript doesn't need this file.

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

export type AnnotateOptions = {
  /** Element or selector that toggles annotate mode on click. */
  trigger?: Element | string | null
  /** Single key that toggles annotate mode, ignored while typing. Default `"m"`; `false` for none. */
  shortcut?: string | false
  /** localStorage key for comments; `false` keeps them in memory only. Default `"neueface-annotate"`. */
  storageKey?: string | false
  /** Accent color of highlights, pins and buttons. */
  accentColor?: string
  /** Name saved on new messages. Default: none, shown as "You". */
  author?: string
  /** Called when you change comments; not for `setComments` or another tab's changes. */
  onChange?: (comments: CommentThread[]) => void
  onToggle?: (enabled: boolean) => void
}

export type Annotate = {
  enable(): void
  disable(): void
  toggle(): void
  readonly enabled: boolean
  getComments(): CommentThread[]
  /** Replaces all comments and clears undo history. Doesn't call `onChange`. */
  setComments(comments: CommentThread[]): void
  clear(): void
  /** Copies open comments from every page for an agent; resolves `false` when there are none or copying failed. */
  copy(): Promise<boolean>
  /** Open comments formatted for an agent. */
  format(): string
  destroy(): void
}

export function createAnnotate(options?: AnnotateOptions): Annotate
export function formatCommentsForAgent(comments: CommentThread[], url?: string, viewport?: { width: number; height: number }): string
export function captureTarget(element: Element, point: Point): CommentTarget
export function resolveTarget(target: CommentTarget): Element | null
export function getElementSelector(element: Element): string
