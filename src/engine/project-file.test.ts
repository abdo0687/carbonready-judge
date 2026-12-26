import { describe, it, expect } from 'vitest'
import { parseProject } from './project-file'
import { emptyProject } from './model'
import { demoProject } from '../ui/demo'
import { toCsv } from '../ui/DataSheet'

describe('project backups and export', () => {
  it('round trips full v1 and legacy v1 without process', () => {
    const p = demoProject()
    expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p)
    const { process, ...legacy } = p
    expect(parseProject(legacy)?.process).toEqual([])
  })
  it('rejects malformed arrays, invalid field types and dangling materials', () => {
    expect(parseProject({ ...emptyProject(), products:[null] })).toBeNull()
    expect(parseProject({ ...emptyProject(), installation:{name:7} })).toBeNull()
    expect(parseProject({ ...demoProject(), products:[] })).toBeNull()
  })
  it('preserves editable invalid numerical values rather than losing the saved factory', () => {
    const p = demoProject(); p.fuels[0].quantity = -1
    expect(parseProject(p)?.fuels[0].quantity).toBe(-1)
  })
  it('escapes spreadsheet formulas and marks incomplete estimates', () => {
    const p = demoProject(); p.installation.name = '=1+1'; p.fuels[0].quantity = 0
    expect(toCsv(p,2026)).toContain("'=1+1")
    expect(toCsv(p,2026)).toContain('"incomplete, not verified"')
  })
})
