import { EditorPage } from './pages/EditorPage'
import { LibraryPage } from './pages/LibraryPage'
import { ProjectListPage } from './pages/ProjectListPage'
import { useHashRoute } from './useHashRoute'

export function App() {
  const route = useHashRoute()
  if (route === '/library') return <LibraryPage />
  const m = /^\/p\/([^/]+)$/.exec(route)
  if (m) return <EditorPage key={m[1]} projectId={m[1]!} />
  return <ProjectListPage />
}
