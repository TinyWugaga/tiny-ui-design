import { EditorPage } from './pages/EditorPage'
import { LibraryPage } from './pages/LibraryPage'
import { ProjectListPage } from './pages/ProjectListPage'
import { useHashRoute } from './useHashRoute'
import { DialogHost } from './ui/DialogHost'

function Route() {
  const route = useHashRoute()
  if (route === '/library') return <LibraryPage />
  const m = /^\/p\/([^/]+)$/.exec(route)
  if (m) return <EditorPage key={m[1]} projectId={m[1]!} />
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
