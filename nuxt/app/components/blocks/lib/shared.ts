import type { KbBlock, KbBlockRef, KbPageDocument, KbSharedBlocks, KbStoredPage } from './types'

/** The page with each `{ "ref": "<id>" }` replaced by the shared block of that id. A shared block is written
 * once and every page showing it follows; a reference to a block that no longer exists renders nothing. */
export function resolvePage(page: KbStoredPage, shared: KbSharedBlocks): KbPageDocument {
  function resolve<T extends object>(list: (T | KbBlockRef)[] | undefined): (T | KbBlock)[] {
    return (list ?? []).flatMap((entry): (T | KbBlock)[] => {
      if (!('ref' in entry)) return [entry]
      const found = shared.blocks[entry.ref]
      return found ? [found] : []
    })
  }
  if (page.sections) {
    const sections = page.sections
      .map(section => ({ ...section, children: resolve(section.children) }))
      .filter(section => section.children.length)
    return { ...page, blocks: undefined, sections }
  }
  return { ...page, sections: undefined, blocks: resolve(page.blocks) }
}
