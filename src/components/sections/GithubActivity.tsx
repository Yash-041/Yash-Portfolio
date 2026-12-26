import { useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { profile } from '../../data'
import { timeAgo, useGithubFeed } from '../../lib/github'
import { LineReveal } from '../ui/Reveal'

/** As tall as a real row, so nothing moves when the feed arrives. */
const Waiting = ({ time }: { time?: boolean }) => (
  <span className="grid gap-x-6 py-3.5 sm:grid-cols-[1fr_auto]" aria-hidden="true">
    <span>
      <span className="block"><span className="inline-block h-4 w-2/3 rounded bg-rule align-middle" />&nbsp;</span>
      <span className="block text-[14px]">&nbsp;</span>
    </span>
    {time && <span className="text-[14px] sm:pt-0.5">&nbsp;</span>}
  </span>
)

/** Live commits and repositories from the public GitHub API (src/lib/github.ts). */
export function GithubActivity({ dark }: { dark: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const near = useInView(ref, { once: true, margin: '1800px 0px' }) // early enough to be settled before it is on screen
  const state = useGithubFeed(near)
  const feed = state.status === 'ready' ? state.feed : null
  const [chartFailed, setChartFailed] = useState(false)

  return (
    <section ref={ref} id="github" aria-label="GitHub activity" className="relative bg-paper pb-12 sm:pb-16">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <LineReveal lines={['Fresh from GitHub']} className="display text-[clamp(2rem,4.6vw,4.1rem)]" />
          <p className="text-mute">
            {feed ? `${feed.publicRepos} public repositories since ${feed.since}, ` : ''}
            <a className="link inline-flex items-center gap-1 text-ink" href={profile.github} target="_blank" rel="noopener noreferrer">@{profile.githubUser} <ArrowUpRight size={15} strokeWidth={1.75} /></a>
          </p>
        </div>

        {!chartFailed && (
          <div className="mt-10 overflow-x-auto pb-2" tabIndex={0} role="group" aria-label="Contribution chart, scroll sideways">
            <img
              src={`https://ghchart.rshah.org/1f49d6/${profile.githubUser}`}
              alt={`${profile.name}’s GitHub contributions over the past year`}
              loading={near ? 'eager' : 'lazy'}
              decoding="async"
              width={663}
              height={104}
              className={`w-full min-w-[760px] ${dark ? '[filter:invert(1)_hue-rotate(180deg)]' : ''}`}
              onLoad={(e) => {
                // On a phone the chart is wider than the screen: start at the most recent weeks
                const box = e.currentTarget.parentElement
                if (box) box.scrollLeft = box.scrollWidth
              }}
              onError={() => setChartFailed(true)}
            />
          </div>
        )}

        <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h3 className="title mb-3 text-lg">Latest commits</h3>
            {state.status === 'error' ? (
              <p className="border-t border-rule py-4 text-ink-2">GitHub’s hourly limit has been reached, so commits can’t load right now. <a className="link" href={profile.github} target="_blank" rel="noopener noreferrer">See them on GitHub</a></p>
            ) : (
              <ol>
                {(feed?.commits.slice(0, 6) ?? Array.from({ length: 6 }, () => null)).map((c, i) => (
                  <motion.li key={c ? c.sha + c.repo : i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }} className="border-t border-rule">
                    {c ? (
                      <a href={c.url} target="_blank" rel="noopener noreferrer" className="group grid gap-x-6 py-3.5 sm:grid-cols-[1fr_auto]">
                        <span className="min-w-0">
                          <span className="block truncate font-medium transition-colors group-hover:text-blue">{c.message}</span>
                          <span className="block truncate text-[14px] text-mute">{c.repo}</span>
                        </span>
                        <span className="text-[14px] tabular-nums text-mute sm:pt-0.5">{timeAgo(c.date)}</span>
                      </a>
                    ) : (
                      <Waiting time />
                    )}
                  </motion.li>
                ))}
              </ol>
            )}
          </div>
          {state.status !== 'error' && (
            <div>
              <h3 className="title mb-3 text-lg">Recently updated</h3>
              <ul>
                {(feed?.repos.slice(0, 5) ?? Array.from({ length: 5 }, () => null)).map((r, i) => (
                  <li key={r ? r.name : i} className="border-t border-rule">
                    {r ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="group block py-3.5">
                      <span className="block truncate font-medium transition-colors group-hover:text-blue">{r.name}</span>
                      <span className="text-[14px] text-mute">{[r.language, `pushed ${timeAgo(r.pushedAt)}`].filter(Boolean).join(', ')}</span>
                    </a> : <Waiting />}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
