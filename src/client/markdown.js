// Bundle fragment of src/client.js — concatenated into dist/client.js by
// build.mjs at an /* include: */ marker. Lives inside the module factory scope:
// no imports/exports here; shared helpers come from sibling fragments.

    function looksLikeMarkdown(text) {
      if (typeof text !== 'string' || !text.trim()) return false
      return /(^|\n)\s*(#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s+|```|---+\s*$)/m.test(text)
        || /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/.test(text)
    }

    function isMarkdownDescription(detail) {
      const text = typeof detail?.description === 'string' ? detail.description : ''
      if (!text.trim()) return false
      const fmt = String(detail?.formatType || '').trim().toUpperCase()
      if (fmt === 'MARKDOWN') return true
      if (fmt === 'RICHTEXT' || fmt === 'HTML') return false
      return looksLikeMarkdown(text)
    }

    function renderInlineMarkdown(text, keyPrefix) {
      const nodes = []
      const tokenRe = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|~~([^~\n]+)~~|\*([^*\n]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g
      let lastIndex = 0
      let match
      let idx = 0
      while ((match = tokenRe.exec(text)) !== null) {
        if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index))
        const key = `${keyPrefix}-${idx++}`
        if (match[1] !== undefined) {
          nodes.push(h('code', { key }, match[1]))
        } else if (match[2] !== undefined) {
          nodes.push(h('strong', { key }, match[2]))
        } else if (match[3] !== undefined) {
          nodes.push(h('del', { key }, match[3]))
        } else if (match[4] !== undefined) {
          nodes.push(h('em', { key }, match[4]))
        } else if (match[5] !== undefined && match[6] !== undefined) {
          const href = safeHttpUrl(match[6])
          nodes.push(href
            ? h('a', { key, href, target: '_blank', rel: 'noopener noreferrer' }, match[5])
            : match[0])
        }
        lastIndex = tokenRe.lastIndex
      }
      if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
      return nodes.length > 0 ? nodes : text
    }

    /** Safe pure-React fallback Markdown renderer (zero dangerouslySetInnerHTML). */
    function SimpleMarkdown({ text }) {
      const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n')
      const blocks = []
      let i = 0
      while (i < lines.length) {
        const line = lines[i]
        if (!line.trim()) { i += 1; continue }

        const fence = /^\s*```([^\s`]*)/.exec(line)
        if (fence) {
          const codeLines = []
          i += 1
          while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
            codeLines.push(lines[i])
            i += 1
          }
          if (i < lines.length) i += 1
          blocks.push(h('pre', { key: `pre-${blocks.length}` },
            h('code', null, codeLines.join('\n'))))
          continue
        }

        const heading = /^\s*(#{1,6})\s+(.+)$/.exec(line)
        if (heading) {
          const level = Math.min(6, Math.max(1, heading[1].length))
          blocks.push(h(`h${level}`, { key: `h-${blocks.length}` },
            renderInlineMarkdown(heading[2].trim(), `h-${blocks.length}`)))
          i += 1
          continue
        }

        if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
          blocks.push(h('hr', { key: `hr-${blocks.length}` }))
          i += 1
          continue
        }

        if (/^\s*>\s?/.test(line)) {
          const quoteLines = []
          while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
            quoteLines.push(lines[i].replace(/^\s*>\s?/, ''))
            i += 1
          }
          blocks.push(h('blockquote', { key: `q-${blocks.length}` },
            quoteLines.map((qLine, qIdx) =>
              h('p', { key: `qp-${qIdx}` }, renderInlineMarkdown(qLine, `q-${blocks.length}-${qIdx}`)))))
          continue
        }

        if (/^\s*[-*+]\s+/.test(line)) {
          const items = []
          while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*[-*+]\s+/, ''))
            i += 1
          }
          blocks.push(h('ul', { key: `ul-${blocks.length}` },
            items.map((itemText, itemIdx) =>
              h('li', { key: `uli-${itemIdx}` }, renderInlineMarkdown(itemText, `ul-${blocks.length}-${itemIdx}`)))))
          continue
        }

        if (/^\s*\d+\.\s+/.test(line)) {
          const items = []
          while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*\d+\.\s+/, ''))
            i += 1
          }
          blocks.push(h('ol', { key: `ol-${blocks.length}` },
            items.map((itemText, itemIdx) =>
              h('li', { key: `oli-${itemIdx}` }, renderInlineMarkdown(itemText, `ol-${blocks.length}-${itemIdx}`)))))
          continue
        }

        const paraLines = []
        while (
          i < lines.length
          && lines[i].trim()
          && !/^\s*(```|#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s?|(?:---+|\*\*\*+|___+)\s*$)/.test(lines[i])
        ) {
          paraLines.push(lines[i])
          i += 1
        }
        blocks.push(h('p', { key: `p-${blocks.length}` },
          renderInlineMarkdown(paraLines.join('\n'), `p-${blocks.length}`)))
      }
      return h('div', { className: `${CN}__markdown` }, blocks)
    }

    function MarkdownDescription({ t, detail }) {
      const normalized = normalizeRichDescription(detail?.description, detail?.formatType)
      const text = normalized.description
      if (!text.trim()) {
        return h('div', { className: `${CN}__description ${CN}__descriptionEmpty` }, t('noDescription'))
      }
      if (isMarkdownDescription(normalized)) {
        if (DshMarkdownText) {
          return h('div', { className: `${CN}__description ${CN}__descriptionMarkdown` },
            h(DshMarkdownText, {
              text,
              streaming: false,
              labels: {
                code: { copyLabel: t('copyCode'), copiedLabel: t('copied') },
                footnotes: t('footnotes'),
              },
            }))
        }
        return h('div', { className: `${CN}__description ${CN}__descriptionMarkdown` },
          h(SimpleMarkdown, { text }))
      }
      return h('div', { className: `${CN}__description` }, text)
    }
