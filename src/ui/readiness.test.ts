import { describe, it, expect } from 'vitest'
import { readiness, stepState } from './readiness'
import { emptyProject } from '../engine/model'
import { demoProject } from './demo'

describe('readiness', () => {
  it('asks for a product and the company name on an empty project', () => {
    const r = readiness(emptyProject(), 'en')
    expect(stepState(r, 0)).toBe('fix')
    expect(r.some((i) => i.text.includes('company name'))).toBe(true)
  })
  it('finds nothing to fix in the demo factory', () => {
    const r = readiness(demoProject(), 'en')
    expect(r.filter((i) => i.level === 'fix')).toEqual([])
  })
  it('speaks Turkish', () => {
    expect(readiness(emptyProject(), 'tr')[0].text).toMatch(/ş|ı|ğ/)
  })
})
