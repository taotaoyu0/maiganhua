import { useCallback, useState } from 'react'
import Nav from './components/Nav'
import Hero from './components/Hero'
import BackgroundSection from './components/BackgroundSection'
import ShowcaseSection from './components/ShowcaseSection'
import ValueSection from './components/ValueSection'
import InnovationSection from './components/InnovationSection'
import ProcessSection from './components/ProcessSection'
import CommissionPage from './components/CommissionPage'
import TrackPage from './components/TrackPage'
import RfqPage from './components/RfqPage'
import LandedPage from './components/LandedPage'
import OrderPage from './components/OrderPage'
import CasePage from './components/CasePage'
import Footer from './components/Footer'
import AiAssistant from './components/AiAssistant'
import { artworkById } from './data/artworks'
import { landedFromSpec } from './engine/landed'
import type { LandedInput } from './engine/landed'
import type { RfqInput, RfqRecord } from './engine/inquiry'
import type { SpecInput } from './engine/pricing'

export type View = 'home' | 'commission' | 'track' | 'rfq' | 'landed' | 'case' | 'order'

export default function App() {
  const [view, setView] = useState<View>('home')
  const [assistantOpen, setAssistantOpen] = useState(false)
  // A tracking number handed from the assistant into the full tracker view.
  const [prefillTrack, setPrefillTrack] = useState('')
  const [caseId, setCaseId] = useState('SV-0198')
  const [rfqPrefill, setRfqPrefill] = useState<Partial<RfqInput> | undefined>(undefined)
  const [landedPrefill, setLandedPrefill] = useState<Partial<LandedInput> | undefined>(undefined)
  const [orderSeed, setOrderSeed] = useState<RfqRecord | undefined>(undefined)

  const openTrack = useCallback((no = '') => {
    setPrefillTrack(no)
    setView('track')
    window.scrollTo({ top: 0 })
  }, [])

  const openCase = useCallback((id: string) => {
    if (!artworkById(id)) return
    setCaseId(id)
    setView('case')
    window.scrollTo({ top: 0 })
  }, [])

  const openRfq = useCallback((spec?: Partial<RfqInput>) => {
    setRfqPrefill(spec)
    setView('rfq')
    window.scrollTo({ top: 0 })
  }, [])

  const openLanded = useCallback((spec?: SpecInput) => {
    setLandedPrefill(spec ? landedFromSpec(spec) : undefined)
    setView('landed')
    window.scrollTo({ top: 0 })
  }, [])

  const openOrder = useCallback((rec?: RfqRecord) => {
    setOrderSeed(rec)
    setView('order')
    window.scrollTo({ top: 0 })
  }, [])

  const go = useCallback(
    (target: string) => {
      if (target === 'commission' || target === 'rfq' || target === 'landed' || target === 'order') {
        if (target === 'order') openOrder()
        else setView(target as View)
        window.scrollTo({ top: 0 })
        return
      }
      if (target === 'track') {
        openTrack()
        return
      }
      if (target === 'case') {
        openCase(caseId)
        return
      }
      // Anchor navigation: land on home first, then scroll to the section.
      const jump = () => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' })
      if (view !== 'home') {
        setView('home')
        window.setTimeout(jump, 80)
      } else {
        jump()
      }
    },
    [view, openTrack, openCase, openOrder, caseId],
  )

  return (
    <div className="app">
      <Nav view={view} go={go} onAsk={() => setAssistantOpen(true)} />
      <main>
        {view === 'home' && (
          <>
            <Hero go={go} onAsk={() => setAssistantOpen(true)} />
            <BackgroundSection />
            <ShowcaseSection onCommission={() => go('commission')} onOpenCase={openCase} />
            <ValueSection />
            <InnovationSection />
            <ProcessSection />
          </>
        )}
        {view === 'commission' && (
          <CommissionPage onTrack={() => openTrack()} onRfq={openRfq} onLanded={openLanded} />
        )}
        {view === 'track' && (
          <TrackPage key={prefillTrack} initial={prefillTrack} onAsk={() => setAssistantOpen(true)} />
        )}
        {view === 'rfq' && (
          <RfqPage
            prefill={rfqPrefill}
            onLanded={(spec) => openLanded(spec)}
            onOrder={openOrder}
            onAsk={() => setAssistantOpen(true)}
          />
        )}
        {view === 'landed' && <LandedPage prefill={landedPrefill} onRfq={() => openRfq()} onTrack={() => openTrack()} />}
        {view === 'order' && (
          <OrderPage
            key={orderSeed?.id ?? 'demo'}
            seed={orderSeed}
            onRfq={() => openRfq()}
            onTrack={(no) => openTrack(no)}
            onAsk={() => setAssistantOpen(true)}
          />
        )}
        {view === 'case' && (
          <CasePage
            key={caseId}
            id={caseId}
            onBack={() => go('showcase')}
            onOpenCase={openCase}
            onRfq={(spec) => openRfq(spec)}
            onLanded={(spec) => openLanded(spec)}
            onTrack={(no) => openTrack(no)}
          />
        )}
      </main>
      <Footer go={go} />
      <AiAssistant
        open={assistantOpen}
        setOpen={setAssistantOpen}
        onTrackNumber={(no) => openTrack(no)}
      />
    </div>
  )
}
