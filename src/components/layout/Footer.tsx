import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp } from 'lucide-react'
import { profile } from '../../data'
import { BUGS, releaseBugs, useBugHunt } from '../../lib/bugHunt'
import { handleAnchorClick, scrollToTarget } from '../../lib/scroll'
import { play } from '../../lib/sound'
import { Bug, showEnding, Tally } from '../ui/Bug'
import { Stamp } from '../ui/Stamp'

export function Footer() {
  const { fixed, last } = useBugHunt()
  const left = BUGS.length - fixed.length

  // Fixing the last bug down here makes room for the ending: bring it into view once the cross is drawn
  useEffect(() => {
    if (left || last !== 'footer') return
    const id = window.setTimeout(showEnding, 700)
    return () => window.clearTimeout(id)
  }, [left, last])

  return (
    <footer id="bug-ending" className="bg-paper pb-8 pt-2">
      <div className="wrap">
        {/* The bug that got away in the intro ends up down here */}
        <div className="footer-track"><Bug id="footer" line /></div>

        {left === 0 && (
          <motion.div className="flex flex-wrap items-center gap-x-10 gap-y-6 pb-12 pt-6" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.4 }} transition={{ delayChildren: 0.2 }} onViewportEnter={() => play('thud', 300)}>
            <Stamp id="ring-bugs" ring="POWERED BY LOGIC · HAUNTED BY NOTHING · " big="0 bugs" small="For now" tilt={-8} />
            <div>
              <h2 className="title text-[clamp(1.6rem,2.8vw,2.5rem)]">You fixed all five.</h2>
              <p className="mt-2 max-w-[38ch] text-[17px] leading-relaxed text-ink-2">If you notice details like that, we would probably work well together.</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
                <a href="#contact" onClick={(e) => handleAnchorClick(e, 'contact')} className="btn btn-solid">Let’s Connect</a>
                <button type="button" onClick={releaseBugs} className="link min-h-11 text-[15px] font-semibold">Let them back in</button>
              </div>
            </div>
          </motion.div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pr-16 text-[15px] text-mute sm:pr-20">
          <p>© 2026 {profile.name}. {profile.tagline}</p>
          <div role="status" className="order-last min-h-[1.7em] w-full text-blue lg:order-none lg:w-auto">
            <AnimatePresence>
              {fixed.length > 0 && left > 0 && (
                <motion.p className="hand flex items-center gap-3 text-[18px]" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.25, duration: 0.35 }}>
                  <Tally count={fixed.length} className="h-6 shrink-0" />
                  {fixed.length} fixed, {left} still hiding
                </motion.p>
              )}
            </AnimatePresence>
          </div>
          <button type="button" onClick={() => scrollToTarget(0)} className="flex min-h-11 items-center gap-2 font-semibold text-ink transition-colors hover:text-blue">Back to top <ArrowUp size={17} strokeWidth={1.75} /></button>
        </div>
      </div>
    </footer>
  )
}
