"use client"

import { useEffect, useRef, useState } from "react"
import { Bold, Eye, Highlighter, Italic, Pencil } from "lucide-react"

import { FormattedText } from "@/components/shared/formatted-text"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MARKS } from "@/lib/letter-markup"

const TOOLS = [
  { mark: "bold", label: "Gras", shortcut: "Ctrl+B", icon: Bold },
  { mark: "italic", label: "Italique", shortcut: "Ctrl+I", icon: Italic },
  { mark: "highlight", label: "Surligner", icon: Highlighter },
]
const SHORTCUTS = { b: "bold", i: "italic" }

/**
 * Zone de texte avec barre de mise en forme. Le texte est stocké avec des
 * marques simples (**gras**, *italique*, ==surligné==) reprises dans le PDF.
 * Contrôlée si `value` et `onValueChange` sont fournis. `streaming` bloque la
 * saisie et suit la fin du texte pendant qu'il s'écrit.
 */
export function FormattedTextarea({
  id,
  name,
  defaultValue,
  value: controlledValue,
  onValueChange,
  streaming = false,
  rows,
  invalid,
}) {
  const ref = useRef(null)
  const [ownValue, setOwnValue] = useState(defaultValue ?? "")
  const [preview, setPreview] = useState(false)
  const controlled = controlledValue !== undefined
  const value = controlled ? controlledValue : ownValue
  const setValue = controlled ? onValueChange : setOwnValue

  useEffect(() => {
    if (streaming && ref.current)
      ref.current.scrollTop = ref.current.scrollHeight
  }, [streaming, value])

  function apply(mark) {
    const area = ref.current
    if (!area || streaming) return
    const { open, close } = MARKS[mark]
    const start = area.selectionStart
    const end = area.selectionEnd
    // Les espaces sélectionnés en bordure restent hors des marques.
    const selected = value.slice(start, end)
    const lead = selected.length - selected.trimStart().length
    const trail = selected.length - selected.trimEnd().length
    const from = start + lead
    const to = Math.max(from, end - trail)
    const before = value.slice(0, from)
    const inner = value.slice(from, to)
    const after = value.slice(to)

    let next
    let selection
    if (before.endsWith(open) && after.startsWith(close)) {
      // Déjà mis en forme : on retire les marques.
      next = before.slice(0, -open.length) + inner + after.slice(close.length)
      selection = [from - open.length, to - open.length]
    } else {
      next = before + open + inner + close + after
      selection = [from + open.length, to + open.length]
    }
    setValue(next)
    requestAnimationFrame(() => {
      area.focus()
      area.setSelectionRange(...selection)
    })
  }

  function onKeyDown(event) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return
    const mark = SHORTCUTS[event.key.toLowerCase()]
    if (!mark) return
    event.preventDefault()
    apply(mark)
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-input bg-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
      <div
        role="toolbar"
        aria-label="Mise en forme du texte"
        className="flex items-center gap-1 border-b bg-muted/40 px-1.5 py-1"
      >
        {TOOLS.map((tool) => (
          <Button
            key={tool.mark}
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={preview || streaming}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(tool.mark)}
            aria-label={tool.label}
            title={
              tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label
            }
          >
            <tool.icon />
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => setPreview((p) => !p)}
          aria-pressed={preview}
        >
          {preview ? <Pencil /> : <Eye />}
          {preview ? "Modifier" : "Aperçu"}
        </Button>
      </div>
      {preview ? (
        <div className="min-h-32 px-3 py-2 text-sm">
          {value.trim() ? (
            <FormattedText text={value} />
          ) : (
            <p className="text-muted-foreground">Aucun texte.</p>
          )}
        </div>
      ) : null}
      <Textarea
        ref={ref}
        id={id}
        name={name}
        rows={rows}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        readOnly={streaming}
        aria-busy={streaming || undefined}
        aria-invalid={invalid}
        hidden={preview}
        className="rounded-none border-0 focus-visible:ring-0"
      />
    </div>
  )
}
