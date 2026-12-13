import { memo, type PointerEvent as RPointerEvent } from 'react'
import { RenderComponent } from '../../components/RenderNode'
import type { Id, Node } from '../../model'
import { useEditor } from '../../store/editor'
import { interaction } from '../interaction'
import { startMoveSelection } from './manipulate'

export function selectOnPointerDown(id: Id, shift: boolean) {
  const { ui, setUi } = useEditor.getState()
  const selected = ui.selection.includes(id)
  if (shift) setUi({ selection: selected ? ui.selection.filter((s) => s !== id) : [...ui.selection, id] })
  else if (!selected) setUi({ selection: [id] })
}

interface Props {
  node: Node
  selectId: Id
}

export const NodeView = memo(function NodeView({ node, selectId }: Props) {
  if (node.hidden) return null
  const onPointerDown = (e: RPointerEvent) => {
    if (e.button !== 0 || interaction.spacePressed) return
    e.stopPropagation()
    selectOnPointerDown(selectId, e.shiftKey)
    if (useEditor.getState().ui.selection.includes(selectId)) startMoveSelection(e)
  }
  return (
    <div
      data-node-id={node.id}
      onPointerDown={node.id === selectId ? onPointerDown : undefined}
      style={{ position: 'absolute', left: node.x, top: node.y, width: node.width, height: node.height }}
    >
      {node.kind === 'component' ? (
        <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }}>
          <RenderComponent type={node.component} props={node.props} overrides={node.overrides} />
        </div>
      ) : (
        node.children.map((c) => <NodeView key={c.id} node={c} selectId={selectId} />)
      )}
    </div>
  )
})
