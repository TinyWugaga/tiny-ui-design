import { memo, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from 'react'
import { RenderComponent } from '../../components/RenderNode'
import type { GroupNode, Id, Node } from '../../model'
import { useEditor } from '../../store/editor'
import { interaction } from '../interaction'
import { locateNode } from '../tree'
import { renderProbe } from '../renderProbe'
import { startMoveSelection } from './manipulate'

export function selectOnPointerDown(id: Id, shift: boolean) {
  const { ui, doc, setUi } = useEditor.getState()
  let enteredGroupId = ui.enteredGroupId
  if (enteredGroupId && doc && !locateNode(doc, id)?.chain.some((g) => g.id === enteredGroupId)) enteredGroupId = null
  const selected = ui.selection.includes(id)
  if (shift) setUi({ enteredGroupId, selection: selected ? ui.selection.filter((s) => s !== id) : [...ui.selection, id] })
  else if (!selected) setUi({ enteredGroupId, selection: [id] })
  else if (enteredGroupId !== ui.enteredGroupId) setUi({ enteredGroupId })
}

function enterGroup(e: RMouseEvent, group: GroupNode) {
  e.stopPropagation()
  let el = e.target instanceof Element ? e.target : null
  while (el && el.parentElement !== e.currentTarget) el = el.parentElement
  const childId = el?.getAttribute('data-node-id')
  useEditor.getState().setUi({ enteredGroupId: group.id, selection: childId ? [childId] : [] })
}

function GroupChildren({ group, selectId }: { group: GroupNode; selectId: Id }) {
  const entered = useEditor((s) => s.ui.enteredGroupId === group.id)
  return (
    <>
      {group.children.map((c) => (
        <NodeView key={c.id} node={c} selectId={entered ? c.id : selectId} />
      ))}
    </>
  )
}

export const NodeView = memo(function NodeView({ node, selectId }: { node: Node; selectId: Id }) {
  renderProbe(`node:${node.id}`)
  if (node.hidden) return null
  const own = node.id === selectId
  const onPointerDown = (e: RPointerEvent) => {
    if (e.button !== 0 || interaction.spacePressed) return
    e.stopPropagation()
    selectOnPointerDown(selectId, e.shiftKey)
    if (useEditor.getState().ui.selection.includes(selectId)) startMoveSelection(e)
  }
  return (
    <div
      data-node-id={node.id}
      onPointerDown={own ? onPointerDown : undefined}
      onDoubleClick={own && node.kind === 'group' ? (e) => enterGroup(e, node) : undefined}
      style={{ position: 'absolute', left: node.x, top: node.y, width: node.width, height: node.height }}
    >
      {node.kind === 'component' ? (
        <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }}>
          <RenderComponent type={node.component} props={node.props} overrides={node.overrides} />
        </div>
      ) : (
        <GroupChildren group={node} selectId={selectId} />
      )}
    </div>
  )
})
