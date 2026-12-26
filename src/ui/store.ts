import { useEffect, useState } from 'react'
import type { Lang, Project } from '../engine/model'
import { parseProject } from '../engine/project-file'

const KEY = 'carbonready.project.v1'
const LANG = 'carbonready.lang'

export function loadProject(): Project | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return parseProject(JSON.parse(raw))
  } catch {
    return null
  }
}

export function useProject() {
  const [project, setProject] = useState<Project | null>(() => loadProject())
  useEffect(() => {
    if (project) {
      try { localStorage.setItem(KEY, JSON.stringify(project)) } catch { /* Save a copy remains available. */ }
    }
  }, [project])
  const clear = () => {
    try { localStorage.removeItem(KEY) } catch { /* Storage unavailable. */ }
    setProject(null)
  }
  return { project, setProject, clear }
}

export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLang] = useState<Lang>(() => {
    try { const saved = localStorage.getItem(LANG); if (saved === 'tr' || saved === 'en') return saved } catch { /* Storage unavailable. */ }
    return navigator.language.startsWith('tr') ? 'tr' : 'en'
  })
  useEffect(() => {
    try { localStorage.setItem(LANG, lang) } catch { /* Storage unavailable. */ }
    document.documentElement.lang = lang
  }, [lang])
  return [lang, setLang]
}

export const uid = () => Math.random().toString(36).slice(2, 10)
