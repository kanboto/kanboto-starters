/** The page document Kanboto's page workshop produces: a page is a list of typed blocks, each rendered by one
 * section of the block library. Every field is optional at render time. */

export interface KbLinkField {
  label?: string
  href?: string
  /** An icon of the allowlist (`lib/icons.ts`), shown before the label of a button. */
  icon?: string
  /** Shown as a button: the look it asks for, when it departs from what its block gives it. */
  style?: 'primary' | 'outline' | 'link'
  size?: 'm' | 'l'
}

export interface KbImageField {
  src?: string
  alt?: string
  /** `1:1`, `4:3`, `3:2`, `16:9`, `3:4` or `21:9`. */
  ratio?: string
  width?: number
  height?: number
  /** What the image should show, when it is still to be made. */
  prompt?: string
  /** The part of the image that stays in sight when its frame crops it: `center` (default), `top`, `bottom`,
   * `left` or `right`. */
  focus?: string
}

/** `KbNode[]` is the tree of a `section` block (`props.children`). */
export type KbFieldValue = string | number | boolean | null | KbLinkField | KbImageField | KbItem[] | KbNode[]

/** One entry of an `items` field: its sub-fields by key. */
export interface KbItem {
  [key: string]: KbFieldValue | undefined
}

export interface KbSettings {
  /** `default`, `surface`, `accent` or `inverse`. */
  tone?: string
  /** A decoration behind the content: `none`, `glow`, `grid` or `dots`. */
  backdrop?: string
  /** `auto` (the section decides), `start` or `center`. */
  align?: string
  /** `compact`, `normal` or `spacious`. */
  density?: string
  /** `narrow`, `contained` or `full`. */
  width?: string
  /** How much of the tone covers a background image: `light`, `medium` or `strong`. */
  veil?: string
}

export interface KbBlock {
  id: string
  /** A block type of the catalog (`hero`, `features`…); an unknown one renders `KbCustom`. */
  type: string
  /** A missing or unknown variant falls back to the first one of the section. */
  variant?: string
  settings?: KbSettings
  options?: Record<string, string | undefined>
  props?: KbItem
  /** Kept in the page but not rendered: hidden, not deleted. True of any node of a tree as well. */
  hidden?: boolean
}

/** A shared block at its place in a stored page: its content lives once, in `app/content/shared.json`. */
export interface KbBlockRef {
  ref: string
}

/** The shared blocks of the site, by id: navigation, footer and any block several pages show. */
export interface KbSharedBlocks {
  blocks: Record<string, KbBlock>
}

/** A page as its file stores it: its own blocks, and references to the shared ones. */
export interface KbStoredPage extends Omit<KbPageDocument, 'blocks'> {
  blocks: (KbBlock | KbBlockRef)[]
}

/** Inside a `section` block, the page is a tree: containers nest (columns, cards) and hold the leaves, which
 * are blocks of the library and plain elements (a title, a text, an image, a button). Only containers contain.
 * Every node has an id that is unique in the page. */
export interface KbColumnsNode {
  id: string
  kind: 'columns'
  /** `2`, `3`, `4`, `1-2` or `2-1`. */
  variant?: string
  options?: Record<string, string | undefined>
  /** One list of nodes per column. */
  columns?: KbNode[][]
  hidden?: boolean
}

export interface KbCardNode {
  id: string
  kind: 'card'
  options?: Record<string, string | undefined>
  children?: KbNode[]
  hidden?: boolean
}

/** A leaf is a block: one of the library (`form`, `pricing`…) or an element (`title`, `text`, `image`,
 * `button`, `divider`, `spacer`). Under a section it carries no settings: the section does. */
export type KbNode = KbColumnsNode | KbCardNode | KbBlock

export interface KbPageDocument {
  slug: string
  path: string
  title?: string
  description?: string
  blocks: KbBlock[]
}
