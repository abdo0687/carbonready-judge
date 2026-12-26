import type { Project } from '../engine/model'
import { parseProject } from '../engine/project-file'

// Save the whole project as a small file the user keeps, and open it again later or on another computer.
export function saveProjectFile(project: Project) {
  const name = (project.installation.name || 'factory').toLocaleLowerCase('tr').replace(/[^a-z0-9ğüşıöç]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
  const blob = new Blob([JSON.stringify({ app: 'carbonready', savedAt: new Date().toISOString(), project }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `carbonready-${name || 'factory'}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export async function openProjectFile(file: File): Promise<Project> {
  if (file.size > 2_000_000) throw new Error('too-big')
  const data = JSON.parse(await file.text())
  const p = parseProject(data?.app === 'carbonready' ? data.project : data)
  if (!p) throw new Error('not-carbonready')
  return p
}
