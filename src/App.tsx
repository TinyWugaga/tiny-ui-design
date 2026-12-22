import { useEffect } from 'react'
import { EditorPage } from './pages/EditorPage'
import { ProjectListPage } from './pages/ProjectListPage'
import { parseRoute, useHashRoute } from './useHashRoute'
import { DialogHost } from './ui/DialogHost'
import { dismissAll } from './ui/dialogs'

function Redirect({ to }: { to: string }) {
  useEffect(() => window.location.replace(to), [to])
  return null
}

function Route() {
  const path = useHashRoute()
  useEffect(() => dismissAll(), [path])
  const route = parseRoute(path)
  if (route.page === 'redirect') return <Redirect to={route.to} />
  if (route.page === 'editor') return <EditorPage key={route.projectId} projectId={route.projectId} route={route} />
  return <ProjectListPage />
}

export function App() {
  return (
    <>
      <Route />
      <DialogHost />
    </>
  )
}
