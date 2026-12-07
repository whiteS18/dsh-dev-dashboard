// Bundle fragment of src/client.js — concatenated into dist/client.js by
// build.mjs at an /* include: */ marker. Lives inside the module factory scope:
// no imports/exports here; shared helpers come from sibling fragments.

    const PLATFORMS = [
      { id: 'github', name: 'GitHub' },
      { id: 'gitlab', name: 'GitLab' },
      { id: 'gitee', name: 'Gitee' },
      { id: 'codeup', name: 'Codeup' },
    ]

    const SUPPORTED_ISSUE_PLATFORMS = new Set(['codeup', 'github'])

    function platformName(id) {
      return PLATFORMS.find(platform => platform.id === id)?.name ?? id
    }

    function tokenRef(id) {
      return `DSH_GIT_WORKBENCH_${id.replaceAll('-', '_').toUpperCase()}`
    }

    function BranchIcon({ size = 20 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('circle', { cx: 7, cy: 5, r: 2.2 }),
      h('circle', { cx: 7, cy: 19, r: 2.2 }),
      h('circle', { cx: 17, cy: 12, r: 2.2 }),
      h('path', { d: 'M7 7.2v9.6M17 9.8V8.5A2.5 2.5 0 0 0 14.5 6H12' }))
    }

    function PlusIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round',
        'aria-hidden': true,
      }, h('path', { d: 'M12 5v14M5 12h14' }))
    }

    function EditIcon({ size = 14 } = {}) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M12 20h9' }),
      h('path', { d: 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z' }))
    }

    function TrashIcon({ size = 14 } = {}) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6' }),
      h('path', { d: 'M10 11v5M14 11v5' }))
    }

    function CloseIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
        'aria-hidden': true,
      }, h('path', { d: 'M3.5 3.5l9 9M12.5 3.5l-9 9' }))
    }

    function ChevronDownIcon({ open = false }) {
      return h('svg', {
        width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
        className: `${CN}__selectChevron ${open ? 'is-open' : ''}`.trim(),
      }, h('path', { d: 'm4 6 4 4 4-4' }))
    }

    function ExternalIcon() {
      return h('svg', {
        width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M14 4h6v6M20 4l-9 9' }),
      h('path', { d: 'M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5' }))
    }

    function RefreshIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M20 6v5h-5M4 18v-5h5M18.5 9A7 7 0 0 0 6 6.5L4 11M5.5 15A7 7 0 0 0 18 17.5l2-4.5' }))
    }

    function DownloadIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M12 4v11m0 0-4-4m4 4 4-4' }),
      h('path', { d: 'M4 17v1.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V17' }))
    }

    function CopyIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('rect', { x: 9, y: 9, width: 12, height: 12, rx: 2 }),
      h('path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }))
    }

    function MessageIcon({ size = 14 } = {}) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' }),
      h('path', { d: 'M8 9h8M8 13h5' }))
    }

    function copyText(text) {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        return Promise.reject(new Error('clipboard unavailable'))
      }
      return navigator.clipboard.writeText(text)
    }

    function optionId(value) {
      if (value && typeof value === 'object') return String(value.id ?? value.value ?? '')
      return value === undefined || value === null ? '' : String(value)
    }

    /**
     * Native DSH dropdown backed by `@deepseek-ai/dsh-client-ui-primitives` Menu,
     * with a styled `<select>` fallback when primitives are unavailable.
     */
    function NativeSelect({
      id,
      value,
      options,
      onChange,
      disabled = false,
      ariaLabel,
      placeholder = '',
      className = '',
      align = 'start',
      anchorRef,
    }) {
      const [open, setOpen] = React.useState(false)
      const list = Array.isArray(options) ? options : []
      const selected = optionId(value)
      const current = list.find(item => optionId(item.value ?? item.id) === selected) || list[0]
      const displayLabel = current?.label ?? placeholder
      const isDisabled = disabled || list.length === 0

      if (DshMenu) {
        const menuItems = list.map(item => ({
          id: optionId(item.value ?? item.id),
          label: item.label,
        }))
        return h(DshMenu, {
          open: open && !isDisabled,
          onClose: () => setOpen(false),
          items: menuItems,
          selectedId: selected,
          onSelect: (picked) => {
            setOpen(false)
            if (isDisabled) return
            const next = optionId(picked)
            if (next !== selected) onChange(next)
          },
          align,
          portal: true,
          dense: true,
          listClassName: `${CN}__selectMenu`,
          anchor: h('button', {
            type: 'button',
            id,
            ref: anchorRef,
            role: 'combobox',
            className: `${CN}__selectTrigger ${open && !isDisabled ? 'is-open' : ''} ${className}`.trim(),
            disabled: isDisabled,
            'aria-haspopup': 'menu',
            'aria-expanded': open && !isDisabled,
            'aria-label': ariaLabel,
            title: displayLabel || ariaLabel || '',
            onClick: () => { if (!isDisabled) setOpen(prev => !prev) },
          },
          h('span', { className: `${CN}__selectLabel` }, displayLabel),
          h(ChevronDownIcon, { open: open && !isDisabled })),
        })
      }

      return h('select', {
        id,
        ref: anchorRef,
        className: `${CN}__selectFallback ${className}`.trim(),
        value: selected,
        disabled: isDisabled,
        'aria-label': ariaLabel,
        onChange: event => onChange(event.target.value),
      }, list.map(item => {
        const itemValue = optionId(item.value ?? item.id)
        return h('option', { key: itemValue, value: itemValue }, item.label)
      }))
    }

    /**
     * Dropdown with a built-in search box for long option lists. Uses the same
     * trigger styling as NativeSelect but renders its own popup so options can
     * be filtered by label.
     */
    function FilterableSelect({
      id,
      value,
      options,
      onChange,
      disabled = false,
      ariaLabel,
      placeholder = '',
      className = '',
      searchPlaceholder = '',
      emptyText = '',
    }) {
      const [open, setOpen] = React.useState(false)
      const [query, setQuery] = React.useState('')
      const list = Array.isArray(options) ? options : []
      const selected = optionId(value)
      const current = list.find(item => optionId(item.value ?? item.id) === selected)
      const displayLabel = current?.label ?? placeholder
      const isDisabled = disabled || list.length === 0
      const normalizedQuery = query.trim().toLowerCase()
      const filtered = normalizedQuery
        ? list.filter(item => String(item.label ?? '').toLowerCase().includes(normalizedQuery))
        : list

      const pick = React.useCallback((item) => {
        const next = optionId(item.value ?? item.id)
        setOpen(false)
        if (next !== selected) onChange(next)
      }, [onChange, selected])

      React.useEffect(() => {
        if (!open) return
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            setOpen(false)
          }
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
      }, [open])

      return h('div', { className: `${CN}__filterable` },
        h('button', {
          type: 'button',
          id,
          role: 'combobox',
          className: `${CN}__selectTrigger ${open && !isDisabled ? 'is-open' : ''} ${className}`.trim(),
          disabled: isDisabled,
          'aria-haspopup': 'listbox',
          'aria-expanded': open && !isDisabled,
          'aria-label': ariaLabel,
          title: displayLabel || ariaLabel || '',
          onClick: () => {
            if (isDisabled) return
            setQuery('')
            setOpen(prev => !prev)
          },
        },
          h('span', { className: `${CN}__selectLabel` }, displayLabel),
          h(ChevronDownIcon, { open: open && !isDisabled })),
        open && !isDisabled && h('div', { className: `${CN}__selectBackdrop`, onClick: () => setOpen(false) }),
        open && !isDisabled && h('div', { className: `${CN}__selectPanel`, role: 'listbox', 'aria-label': ariaLabel },
          h('input', {
            type: 'search',
            className: `${CN}__selectSearch`,
            value: query,
            placeholder: searchPlaceholder,
            'aria-label': searchPlaceholder || ariaLabel,
            autoFocus: true,
            onChange: event => setQuery(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter' && filtered.length === 1) {
                event.preventDefault()
                pick(filtered[0])
              }
            },
          }),
          h('div', { className: `${CN}__selectOptions` },
            filtered.length === 0 && h('div', { className: `${CN}__selectEmpty` }, emptyText),
            filtered.map(item => {
              const itemValue = optionId(item.value ?? item.id)
              const isSelected = itemValue === selected
              return h('button', {
                key: itemValue,
                type: 'button',
                role: 'option',
                'aria-selected': isSelected,
                className: `${CN}__selectOption${isSelected ? ' is-selected' : ''}`,
                onClick: () => pick(item),
              }, item.label)
            }),
          ),
        ),
      )
    }

    /**
     * Pure Modal backed by DSH native `primitives.Modal`, with an accessible
     * dialog overlay fallback when primitives are unavailable.
     */
    function DialogModal({ open, title, closeLabel, onClose, footer, className = '', children }) {
      React.useEffect(() => {
        if (!open || DshModal || typeof window === 'undefined') return
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onClose()
          }
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
      }, [open, onClose])

      if (!open) return null
      if (DshModal) {
        return h(DshModal, {
          open: true,
          className: `${CN}__modal ${className}`.trim(),
          contentClassName: `${CN}__modalContent`,
          title,
          closeLabel,
          onClose,
          footer,
        }, children)
      }
      return h('div', { className: `${CN}__modalBackdrop`, role: 'presentation', onClick: onClose },
        h('div', {
          className: `${CN}__modalDialog ${className}`.trim(),
          role: 'dialog',
          'aria-modal': true,
          'aria-label': typeof title === 'string' ? title : undefined,
          onClick: event => event.stopPropagation(),
        },
        h('div', { className: `${CN}__modalHeader` },
          h('h2', { className: `${CN}__modalTitle` }, title),
          h('button', {
            type: 'button',
            className: `${CN}__iconButton`,
            onClick: onClose,
            'aria-label': closeLabel,
            title: closeLabel,
          }, h(CloseIcon)),
        ),
        h('div', { className: `${CN}__modalBody` }, children),
        footer && h('div', { className: `${CN}__modalFooter` }, footer)),
      )
    }

    async function callRpc(rpc, endpoint, payload, signal) {
      let result
      try {
        result = await rpc.call(RPC_CHANNEL, endpoint, payload, signal)
      } catch (error) {
        // An unregistered Host channel falls through to the SPA fallback, which
        // rejects POST with 405. This means the Host still runs an older module
        // generation; surface an actionable hint instead of the raw transport text.
        const message = error instanceof Error ? error.message : String(error)
        if (/transport failure/i.test(message) && /HTTP\s+(404|405)\b/.test(message)) {
          const hint = new Error('host-not-loaded')
          hint.code = 'host-not-loaded'
          throw hint
        }
        throw error
      }
      if (!result?.ok) {
        const code = result?.error?.code || 'internal'
        const message = result?.error?.message || ''
        if (code === 'bad-request' && message === '不支持的工作台请求。') {
          const hint = new Error('host-not-loaded')
          hint.code = 'host-not-loaded'
          throw hint
        }
        const error = new Error(message)
        error.code = code
        throw error
      }
      return result.value
    }
