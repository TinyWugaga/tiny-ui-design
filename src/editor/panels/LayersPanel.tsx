import { memo, useState, type DragEvent, type MouseEvent as RMouseEvent } from 'react'
import type { Artboard, Id, Node } from '../../model'
import { useEditor } from '../../store/editor'
import { moveToSiblingPosition, renameItem, toggleHidden } from '../commands'
import { currentPage, locateNode } from '../tree'

const LAYER_MIME = 'application/x-tui-layer'

function selectFromLayers(e: RMouseEvent, id: Id) {
  const { doc, ui, setUi } = useEditor.getState()
  if (!doc) return
  const parent = locateNode(doc, id)?.chain.at(-1)?.id ?? null
  if (e.shiftKey) {
    const has = ui.selection.includes(id)
    setUi({ selection: has ? ui.selection.filter((s) => s !== id) : [...ui.selection, id], enteredGroupId: parent })
  } else setUi({ selection: [id], enteredGroupId: parent })
}

function NameField({ id, name }: { id: Id; name: string }) {
  const [editing, setEditing] = useState(false)
  if (!editing)
    return (
      <span className="min-w-0 flex-1 truncate" onDoubleClick={() => setEditing(true)} data-layer-name={id}>
        {name}
      </span>
    )
  return (
    <input
      autoFocus
      defaultValue={name}
      data-layer-rename={id}
      className="min-w-0 flex-1 rounded-xs border border-retro-cobalt px-1 text-sm outline-none"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          renameItem(id, e.currentTarget.value)
          setEditing(false)
        } else if (e.key === 'Escape') setEditing(false)
      }}
      onBlur={(e) => {
        renameItem(id, e.currentTarget.value)
        setEditing(false)
      }}
    />
  )
}

const LayerRow = memo(function LayerRow({ node, depth }: { node: Node; depth: number }) {
  const selected = useEditor((s) => s.ui.selection.includes(node.id))
  const [open, setOpen] = useState(true)
  const [over, setOver] = useState(false)
  const onDrop = (e: DragEvent) => {
    setOver(false)
    const id = e.dataTransfer.getData(LAYER_MIME)
    if (id) {
      e.preventDefault()
      moveToSiblingPosition(id, node.id)
    }
  }
  return (
    <li>
      <div
        data-layer-id={node.id}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(LAYER_MIME, node.id)
          e.dataTransfer.effectAllowed = 'move'
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes(LAYER_MIME)) {
            e.preventDefault()
            setOver(true)
          }
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        onClick={(e) => selectFromLayers(e, node.id)}
        className={`flex items-center gap-1 rounded-xs border px-1 py-0.5 text-sm ${selected ? 'border-retro-cobalt bg-retro-lavender text-retro-cobalt' : 'border-transparent text-retro-ink hover:bg-retro-surface-low'} ${over ? 'outline outline-1 outline-retro-cobalt' : ''} ${node.hidden ? 'text-retro-muted opacity-60' : ''}`}
        style={{ paddingLeft: 4 + depth * 12 }}
      >
        {node.kind === 'group' ? (
          <button type="button" className="w-4 text-xs text-retro-muted" onClick={(e) => (e.stopPropagation(), setOpen(!open))}>
            {open ? '▾' : '▸'}
          </button>
        ) : (
          <span className="w-4" />
        )}
        <NameField id={node.id} name={node.name} />
        <button
          type="button"
          data-layer-visibility={node.id}
          title={node.hidden ? '顯示' : '隱藏'}
          className="px-1 text-xs text-retro-muted hover:text-retro-cobalt"
          onClick={(e) => {
            e.stopPropagation()
            toggleHidden(node.id)
          }}
        >
          {node.hidden ? '◌' : '◉'}
        </button>
      </div>
      {node.kind === 'group' && open && (
        <ul>
          {[...node.children].reverse().map((c) => (
            <LayerRow key={c.id} node={c} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  )
})

function ArtboardRow({ artboard }: { artboard: Artboard }) {
  const selected = useEditor((s) => s.ui.selection.includes(artboard.id))
  return (
    <li className="mb-2">
      <div
        data-layer-id={artboard.id}
        className={`flex items-center gap-1 rounded-xs border px-1 py-0.5 font-mono text-xs font-medium ${selected ? 'border-retro-cobalt bg-retro-lavender text-retro-cobalt' : 'border-transparent text-retro-cobalt hover:bg-retro-surface-low'}`}
        onClick={() => useEditor.getState().setUi({ selection: [artboard.id], enteredGroupId: null })}
      >
        <NameField id={artboard.id} name={artboard.name} />
        <span className="font-normal text-retro-muted">{artboard.width}×{artboard.height}</span>
      </div>
      <ul>
        {[...artboard.nodes].reverse().map((n) => (
          <LayerRow key={n.id} node={n} depth={1} />
        ))}
      </ul>
    </li>
  )
}

export function LayersPanel() {
  const page = useEditor((s) => (s.doc ? currentPage(s.doc, s.ui.pageId) : undefined))
  if (!page) return null
  return (
    <ul className="p-2" data-testid="layers-panel">
      {page.artboards.map((a) => (
        <ArtboardRow key={a.id} artboard={a} />
      ))}
    </ul>
  )
}
