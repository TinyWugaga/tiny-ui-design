import type { Project, Theme } from '../model'
import type { ExportedArtboard } from './bundle'

export function designMd(project: Project, theme: Theme, artboards: ExportedArtboard[]): string {
  return `# ${project.name}\n\nTheme: ${theme.name}\n\n${artboards.map((a) => `- ${a.path}`).join('\n')}\n`
}
