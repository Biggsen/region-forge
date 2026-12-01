import { useState, useRef, useEffect, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'

export type MinecraftItemOption = {
  id: string
  name: string
  price?: number
  /** Extra label shown on the right, such as a structure type and distance. */
  detail?: string
  /** Extra words included in the search, such as a structure type. */
  searchText?: string
  unavailable?: boolean
}

interface MinecraftItemPickerProps {
  value: { id: string; name: string } | null
  options: MinecraftItemOption[]
  onChange: (item: { id: string; name: string } | null) => void
  placeholder?: string
  disabled?: boolean
}

const MAX_VISIBLE = 12
const MENU_MAX_HEIGHT = 224

export function MinecraftItemPicker({ value, options, onChange, placeholder = 'Search...', disabled }: MinecraftItemPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({})
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  useEffect(() => {
    if (!open) return
    const placeMenu = () => {
      const button = buttonRef.current
      if (!button) return
      const rect = button.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const openUp = spaceBelow < MENU_MAX_HEIGHT && rect.top > spaceBelow
      setMenuStyle({
        position: 'fixed',
        left: rect.left,
        width: rect.width,
        top: openUp ? Math.max(8, rect.top - 4 - MENU_MAX_HEIGHT) : rect.bottom + 4,
        zIndex: 50
      })
    }
    placeMenu()
    window.addEventListener('scroll', placeMenu, true)
    window.addEventListener('resize', placeMenu)
    return () => {
      window.removeEventListener('scroll', placeMenu, true)
      window.removeEventListener('resize', placeMenu)
    }
  }, [open])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (containerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filtered = query.trim()
    ? options.filter(
        o => {
          const haystack = `${o.name} ${o.id} ${o.searchText ?? ''}`.toLowerCase()
          return haystack.includes(query.toLowerCase())
        }
      )
    : options
  const visible = filtered.slice(0, MAX_VISIBLE)

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => !disabled && setOpen(!open)}
        disabled={disabled}
        className="w-full text-left px-3 py-2 rounded border border-input-border bg-input-bg text-input-text placeholder:text-gray-500 text-sm focus:border-lapis-lazuli focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {value ? value.name : placeholder}
      </button>
      {open && createPortal(
        <div ref={menuRef} className="rounded border border-gunmetal bg-eerie-back shadow-lg max-h-56 flex flex-col" style={menuStyle}>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Type to search..."
            className="px-3 py-2 text-sm bg-gray-800 text-white border-b border-gunmetal focus:outline-none focus:border-lapis-lazuli sticky top-0"
            autoFocus
          />
          <div className="overflow-auto max-h-44">
            <button
              type="button"
              onClick={() => {
                onChange(null)
                setOpen(false)
              }}
              className="w-full text-left px-3 py-2 text-sm text-gray-500 hover:bg-gray-700"
            >
              — Clear —
            </button>
            {visible.map(item => (
              <button
                key={item.id}
                type="button"
                disabled={item.unavailable}
                onClick={() => {
                  if (item.unavailable) return
                  onChange({ id: item.id, name: item.name })
                  setOpen(false)
                }}
                className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between gap-2 ${
                  item.unavailable
                    ? 'text-gray-500 cursor-not-allowed'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`}
              >
                <span className="min-w-0 truncate">{item.name}</span>
                {(item.unavailable || item.detail || item.price !== undefined) && (
                  <span className="shrink-0 text-xs text-gray-500">
                    {item.unavailable ? 'In use' : ''}
                    {item.unavailable && (item.detail || item.price !== undefined) ? ' · ' : ''}
                    {item.detail ?? (item.price !== undefined ? item.price : '')}
                  </span>
                )}
              </button>
            ))}
            {filtered.length > MAX_VISIBLE && (
              <div className="px-3 py-2 text-xs text-gray-500">
                +{filtered.length - MAX_VISIBLE} more — refine search
              </div>
            )}
            {filtered.length === 0 && query && (
              <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
