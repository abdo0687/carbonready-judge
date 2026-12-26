import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <h1 className="text-2xl font-bold">Something on this page failed to load.</h1>
        <p className="mt-3 text-graphite">Your data is still saved in this browser. Reload the page, or start over if it keeps happening.</p>
        <pre className="mt-4 overflow-auto rounded-md bg-white p-3 text-xs">{String(this.state.error?.message)}</pre>
        <div className="mt-6 flex gap-3">
          <button type="button" className="btn btn-primary" onClick={() => location.reload()}>Reload</button>
          <button type="button" className="btn btn-ghost" onClick={() => { localStorage.removeItem('carbonready.project.v1'); location.reload() }}>Start over</button>
        </div>
      </main>
    )
  }
}
