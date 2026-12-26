import { describe, it, expect } from 'vitest'
import { assist } from './_worker.js'

const req = (body, method = 'POST') => new Request('https://x/api/assist', { method, body: method === 'POST' ? JSON.stringify(body) : undefined, headers: { 'content-type': 'application/json' } })

describe('assist worker', () => {
  it('says when AI is not connected', async () => {
    const r = await assist(req({ mode: 'extract', text: 'Tüketim (Sm3): 52.340' }), {})
    expect(r.status).toBe(503)
  })
  it('returns drafts from the model', async () => {
    const env = { AI: { run: async () => ({ response: { drafts: [{ kind: 'fuel', fuelId: 'natural_gas', quantity: 52340, unit: 'Sm3', sourceLine: 'Tüketim (Sm3): 52.340' }] } }) } }
    const r = await assist(req({ mode: 'extract', text: 'Tüketim (Sm3): 52.340' }), env)
    expect((await r.json()).drafts[0].quantity).toBe(52340)
  })
  it('handles a model failure', async () => {
    const env = { AI: { run: async () => { throw new Error('x') } } }
    const r = await assist(req({ mode: 'explain', question: 'why', facts: 'f' }), env)
    expect(r.status).toBe(502)
  })
  it('rejects GET', async () => {
    expect((await assist(req(null, 'GET'), { AI: {} })).status).toBe(405)
  })
})

it('rejects an oversized body before calling AI', async () => {
  let called = false
  const env = { AI: { run: async () => { called = true; return {} } } }
  const r = await assist(req({ mode:'extract', text:'a'.repeat(40000) }), env)
  expect(r.status).toBe(413)
  expect(called).toBe(false)
})
