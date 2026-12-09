// Types for annotate.js, the ready-made UI. Optional: plain JavaScript doesn't need this file.
import type { CommentThread, Store } from "./core"
export * from "./core"

export type AnnotateOptions = {
  /** Element or selector that toggles annotate mode on click. */
  trigger?: Element | string | null
  /** Selector: only elements inside a match can be commented on; elsewhere the page works as usual. */
  within?: string
  /** Single key that toggles annotate mode, ignored while typing. Default `"m"`; `false` for none. */
  shortcut?: string | false
  /** localStorage key for comments; `false` keeps them in memory only. Default `"neueface-annotate"`. */
  storageKey?: string | false
  /** Use this store instead of making one, to share comments with your own UI. `storageKey` and `author` then don't apply. */
  store?: Store
  /** `false` hides the bottom bar; annotate mode is then run from your trigger, shortcuts and this API. */
  toolbar?: boolean
  /** Accent color of highlights, pins and buttons. */
  accentColor?: string
  /** Name saved on new messages. Default: none, shown as "You". */
  author?: string
  /** Called when you change comments; not for `setComments` or another tab's changes. */
  onChange?: (comments: CommentThread[]) => void
  onToggle?: (enabled: boolean) => void
}

export type Annotate = {
  /** The comment store, to read, change or subscribe to comments yourself. */
  readonly store: Store
  enable(): void
  disable(): void
  toggle(): void
  readonly enabled: boolean
  /** Opens or closes the comment list (turning annotate mode on to open it). Style it with `neueface-annotate::part(list)`. */
  toggleList(open?: boolean): void
  readonly listOpen: boolean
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
