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
import Footer from './components/Footer'
import AiAssistant from './components/AiAssistant'

export type View = 'home' | 'commission' | 'track'

export default function App() {
  const [view, setView] = useState<View>('home')
  const [assistantOpen, setAssistantOpen] = useState(false)
  // A tracking number handed from the assistant into the full tracker view.
  const [prefillTrack, setPrefillTrack] = useState('')

  const openTrack = useCallback((no = '') => {
    setPrefillTrack(no)
    setView('track')
    window.scrollTo({ top: 0 })
  }, [])

  const go = useCallback(
    (target: string) => {
      if (target === 'commission' || target === 'track') {
        setView(target as View)
        window.scrollTo({ top: 0 })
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
    [view],
  )

  return (
    <div className="app">
      <Nav view={view} go={go} onAsk={() => setAssistantOpen(true)} />
      <main>
        {view === 'home' && (
          <>
            <Hero go={go} onAsk={() => setAssistantOpen(true)} />
            <BackgroundSection />
            <ShowcaseSection onCommission={() => go('commission')} />
            <ValueSection />
            <InnovationSection />
            <ProcessSection />
          </>
        )}
        {view === 'commission' && <CommissionPage onTrack={() => openTrack()} />}
        {view === 'track' && <TrackPage key={prefillTrack} initial={prefillTrack} onAsk={() => setAssistantOpen(true)} />}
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
