import { useEffect, useState } from 'react'
import { emptyProject } from './engine/model'
import type { Year } from './engine/factors'
import { useLang, useProject } from './ui/store'
import { t, type Key } from './ui/i18n'
import { demoProject } from './ui/demo'
import { Products } from './ui/steps/Products'
import { Materials } from './ui/steps/Materials'
import { Fuels } from './ui/steps/Fuels'
import { Results } from './ui/steps/Results'
import { Assistant } from './ui/Assistant'
import { DataSheet } from './ui/DataSheet'
import { Home } from './ui/Home'
import { useRoute } from './ui/route'
import { readiness, stepState } from './ui/readiness'
import { saveProjectFile } from './ui/files'

const STEPS: Key[] = ['stepProducts', 'stepMaterials', 'stepEnergy', 'stepResults']

export default function App() {
  const [lang, setLang] = useLang()
  const { project, setProject, clear } = useProject()
  const [route, go] = useRoute()
  const [year, setYear] = useState<Year>(2026)
  const [assist, setAssist] = useState<{ open: boolean; product: string | null }>({ open: false, product: null })
  const [confirmReset, setConfirmReset] = useState(false)

  // A link to a step or the sheet with nothing saved yet goes home.
  const page = route.page !== 'home' && !project ? 'home' : route.page
  const step = route.page === 'app' ? route.step : 0
  useEffect(() => {
    window.scrollTo({ top: 0 })
    setConfirmReset(false)
  }, [page, step])

  const issues = project ? readiness(project, lang, year) : []
  const toStep = (i: number) => go({ page: 'app', step: i })

  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-30 border-b border-rule bg-plate/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3">
          <a href="#/" className="flex items-center gap-3 text-left">
            <img src="/favicon.svg" alt="" className="h-8 w-8" />
            <span>
              <span className="wide block text-lg font-bold leading-none">CarbonReady</span>
              <span className="hidden text-xs text-graphite sm:block">{t(lang, 'appTagline')}</span>
            </span>
          </a>
          <div className="flex items-center gap-2">
            {page !== 'home' && (
              <button type="button" className="btn btn-ghost" onClick={() => setAssist({ open: true, product: null })}>
                {t(lang, 'assistant')}
              </button>
            )}
            <div role="radiogroup" aria-label={lang === 'tr' ? 'Dil' : 'Language'} className="flex rounded-md border border-rule text-sm">
              {(['en', 'tr'] as const).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={lang === l} aria-label={l === 'en' ? 'English' : 'Türkçe'} onClick={() => setLang(l)} className={`px-2.5 py-1 font-semibold uppercase ${lang === l ? 'bg-ink text-white' : ''}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {page === 'home' || !project ? (
        <Home
          lang={lang}
          hasSaved={!!project}
          onOwn={() => {
            if (!project) setProject(emptyProject())
            toStep(0)
          }}
          onDemo={() => {
            if (project && !window.confirm(lang === 'tr' ? 'Örnek fabrika mevcut çalışmanızın yerini alır. Önce bir kopyasını kaydedin. Devam edilsin mi?' : 'Loading the demo replaces the current factory. Save a copy first if needed. Continue?')) return
            setProject(demoProject(lang))
            toStep(3)
          }}
          onOpened={(p) => {
            if (project && !window.confirm(lang === 'tr' ? 'Bu dosya mevcut çalışmanızın yerini alır. Devam edilsin mi?' : 'Opening this file replaces the current factory. Continue?')) return
            setProject(p)
            toStep(3)
          }}
        />
      ) : page === 'sheet' ? (
        <main className="mx-auto max-w-4xl px-5 py-8">
          <DataSheet lang={lang} project={project} year={year} onClose={() => toStep(3)} />
        </main>
      ) : (
        <main className="mx-auto max-w-5xl px-5 py-8">
          <nav aria-label={lang === 'tr' ? 'Adımlar' : 'Steps'} className="no-print mb-8">
            <ol className="grid grid-cols-4 gap-1">
              {STEPS.map((s, i) => {
                const st = i < 3 ? stepState(issues, i) : 'ok'
                return (
                  <li key={s}>
                    <a
                      href={`#/app/${i + 1}`}
                      aria-current={i === step ? 'step' : undefined}
                      className={`block w-full border-t-4 pt-2 text-left text-sm ${i === step ? 'border-ink font-semibold' : i < step ? 'border-own text-graphite' : 'border-rule text-graphite'}`}
                    >
                      <span className="num mr-1">{i + 1}</span>
                      <span className="hidden sm:inline">{t(lang, s)}</span>
                      {i < 3 && st !== 'ok' && (
                        <span
                          className={`ml-1.5 inline-block h-2 w-2 rounded-full align-middle ${st === 'fix' ? 'bg-alert' : 'bg-dflt'}`}
                          title={st === 'fix' ? (lang === 'tr' ? 'Eksik bilgi var' : 'Something is missing') : (lang === 'tr' ? 'Kontrol edin' : 'Worth a check')}
                        />
                      )}
                    </a>
                  </li>
                )
              })}
            </ol>
          </nav>
          <p className="num mb-1 text-sm text-graphite sm:hidden">{t(lang, 'stepOf', { n: String(step + 1) })}</p>
          <h1 className="wide mb-6 text-3xl font-bold">{t(lang, STEPS[step])}</h1>
          {step === 0 && <Products lang={lang} project={project} set={setProject} />}
          {step === 1 && <Materials lang={lang} project={project} set={setProject} goProducts={() => toStep(0)} />}
          {step === 2 && <Fuels lang={lang} project={project} set={setProject} openAssistant={() => setAssist({ open: true, product: null })} />}
          {step === 3 && (
            <Results
              lang={lang}
              project={project}
              year={year}
              setYear={setYear}
              issues={issues}
              toStep={toStep}
              onAsk={(id) => setAssist({ open: true, product: id })}
            />
          )}

          <div className="no-print mt-10 border-t border-rule pt-5">
            {confirmReset ? (
              <div role="alertdialog" aria-label={t(lang, 'reset')} className="rounded-lg border border-alert/40 bg-plate p-4">
                <p>{t(lang, 'resetConfirm')}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button type="button" className="btn btn-ghost" onClick={() => saveProjectFile(project)}>
                    {t(lang, 'saveCopy')}
                  </button>
                  <button
                    type="button"
                    className="btn border-alert bg-alert text-white"
                    onClick={() => {
                      clear()
                      go({ page: 'home' })
                    }}
                  >
                    {t(lang, 'resetYes')}
                  </button>
                  <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(false)}>
                    {t(lang, 'cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => toStep(step - 1)}>
                  {t(lang, 'back')}
                </button>
                <div className="flex flex-wrap items-center gap-1 text-sm">
                  <span className="hidden text-graphite md:inline">{t(lang, 'savedLocally')}</span>
                  <button type="button" className="btn btn-quiet underline underline-offset-4" title={t(lang, 'saveCopyHint')} onClick={() => saveProjectFile(project)}>
                    {t(lang, 'saveCopy')}
                  </button>
                  <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(true)}>
                    {t(lang, 'reset')}
                  </button>
                </div>
                {step < 3 ? (
                  <button type="button" className="btn btn-primary" onClick={() => toStep(step + 1)}>
                    {t(lang, 'next')}
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => go({ page: 'sheet' })}>
                    {t(lang, 'dataSheet')}
                  </button>
                )}
              </div>
            )}
          </div>
        </main>
      )}
      {project && page !== 'home' && assist.open && (
        <Assistant lang={lang} project={project} set={setProject} year={year} focusProduct={assist.product} onClose={() => setAssist({ open: false, product: null })} />
      )}
    </div>
  )
}
