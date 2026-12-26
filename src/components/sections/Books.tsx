import type { MouseEvent } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { books, type Book } from '../../data'
import { Bug } from '../ui/Bug'
import { useParcel } from '../ui/Parcel'
import { LineReveal, Reveal } from '../ui/Reveal'

/** Volume 2 isn't printed yet, so its cover is still a pencil sketch. */
function SketchCover({ book }: { book: Book }) {
  const draw = (delay: number, duration = 0.8) => ({
    initial: { pathLength: 0, opacity: 0 },
    whileInView: { pathLength: 1, opacity: 1 },
    viewport: { once: true, amount: 0.5 },
    transition: { delay, duration, ease: 'easeInOut' as const, opacity: { delay, duration: 0.01 } },
  })
  return (
    <svg viewBox="0 0 392 588" className="w-[min(290px,66vw)] overflow-visible" role="img" aria-label={`Pencil sketch of the ${book.volume} cover`}>
      <g fill="none" stroke="var(--ink)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2">
        <motion.path d="M5 8C120 3 270 6 388 4 391 180 386 400 389 583 260 587 120 582 4 586 1 420 7 180 5 8" {...draw(0, 1.4)} />
        <motion.path d="M-6 14C130 10 260 13 398 11M383 -4C381 190 384 390 381 596" strokeOpacity=".35" {...draw(0.5, 1.2)} />
        <motion.path d="M40 330C130 325 240 332 340 327" stroke="var(--red)" strokeWidth="4" {...draw(1.5)} />
        <motion.path d="M54 520 96 470 140 492 190 430 236 446 288 384 338 396M54 520h0M96 470h0M140 492h0M190 430h0M236 446h0M288 384h0M338 396h0" stroke="var(--blue)" strokeWidth="3.4" {...draw(1.8, 1.1)} />
      </g>
      {/* Painted over its own outline, so the overlapping parts of each letter don't show */}
      <g fill="var(--paper)" stroke="var(--ink)" strokeWidth="3.2" strokeLinejoin="round" paintOrder="stroke" fontFamily="DM Sans" fontWeight="800">
        <text x="36" y="150" fontSize="78">CODE IN</text>
        <text x="36" y="226" fontSize="78">PYTHON</text>
        <text x="36" y="298" fontSize="50">THINK IN AI</text>
      </g>
      <text x="38" y="372" fill="var(--ink-2)" fontFamily="Kalam" fontSize="24">{book.volume}</text>
    </svg>
  )
}

const Text = ({ book, onBuy }: { book: Book; onBuy?: (e: MouseEvent<HTMLAnchorElement>) => void }) => (
  <div>
    <h3 className="title text-[clamp(1.6rem,2.8vw,2.5rem)]">{book.title}</h3>
    <p className="mt-2 font-semibold text-red">{book.volume}, {book.status.toLowerCase()}</p>
    <p className="mt-1 text-[15px] text-mute">{book.role.replace(' · ', ', ')}</p>
    <p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed text-ink-2">{book.description}</p>
    <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-mute">Covers {book.topics.join(', ')}</p>
    {book.link && (
      <a href={book.link} onClick={onBuy} target="_blank" rel="noopener noreferrer" className="btn btn-solid mt-7">{book.linkLabel} <ArrowUpRight size={18} strokeWidth={1.75} /></a>
    )}
  </div>
)

export function Books() {
  const [first, second] = books
  const { send, parcel } = useParcel(first.link, first.cover)
  return (
    <section id="books" className="relative bg-paper pb-28 pt-10 sm:pb-36 sm:pt-16">
      <div className="wrap">
        <LineReveal lines={['I wrote the book.', 'Now I’m writing the next.']} className="display text-[clamp(2rem,5.5vw,5rem)]" />

        <div className="mt-16 grid items-center gap-12 sm:mt-24 lg:grid-cols-12">
          <motion.div className="grid place-items-center lg:col-span-5" initial={{ opacity: 0, rotate: -4, y: 40 }} whileInView={{ opacity: 1, rotate: 0, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
            <a href={first.link} onClick={send} target="_blank" rel="noopener noreferrer" className="book-link book-scene block py-6" aria-label={`${first.title}, ${first.volume}, on Amazon`}>
              <span className="book block">
                <span className="book-back" />
                <span className="book-pages" />
                <span className="book-face"><img src={first.cover} alt="" width={392} height={588} loading="lazy" decoding="async" className="h-full w-full object-cover" /></span>
              </span>
            </a>
          </motion.div>
          <Reveal className="lg:col-span-6 lg:col-start-7"><Text book={first} onBuy={send} /></Reveal>
        </div>

        <div className="mt-24 grid items-center gap-12 sm:mt-32 lg:grid-cols-12">
          <div className="grid place-items-center lg:order-2 lg:col-span-5"><div className="relative"><SketchCover book={second} /><Bug id="books" className="!absolute bottom-[4%] right-[9%] z-20" /></div></div>
          <Reveal className="lg:col-span-6"><Text book={second} /></Reveal>
        </div>
      </div>
      {parcel}
    </section>
  )
}
