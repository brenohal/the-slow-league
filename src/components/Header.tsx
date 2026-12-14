import { useEffect, useState } from 'react'
import { Link, usePath } from '../router'
import { LiveValue } from '../hooks'
import { formatLive, RACE_MS } from '../engine/race'
import { getSnail } from '../data/snails'
import { useStable } from '../lib/stable'
import { SnailMark } from './SnailMark'
import { setSound, soundOn, subscribeSound } from '../lib/sound'

const NAV = [
  { to: '/', label: 'Live' },
  { to: '/today', label: 'Today' },
  { to: '/archive', label: 'Archive' },
  { to: '/about', label: 'About' },
]

function SoundToggle() {
  const [on, setOn] = useState(() => soundOn())
  useEffect(() => subscribeSound(setOn), [])
  return (
    <button
      type="button"
      className={`sound${on ? ' is-on' : ''}`}
      aria-pressed={on}
      aria-label={on ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'}
      onClick={() => setSound(!on)}
    >
      <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" focusable="false">
        <path d="M3 8h3l4-3v10l-4-3H3z" fill="currentColor" />
        {on ? (
          <path d="M13 7c1.2 1 1.2 5 0 6M15.4 5c2.4 2 2.4 8 0 10" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M13 8l4 4M17 8l-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        )}
      </svg>
      <span className="sound__label">{on ? 'Sound' : 'Mute'}</span>
    </button>
  )
}

/** The visitor's own snail, on every page. Local, and said as little as possible. */
function Mine() {
  const stable = useStable()
  const snail = stable.snailId ? getSnail(stable.snailId) : null
  if (!snail) return null
  const space = snail.name.lastIndexOf(' ')
  const short = space > 0 ? snail.name.slice(space + 1) : snail.name
  return (
    <Link
      to={`/snail/${snail.id}`}
      className="mine"
      aria-label={`Your snail, ${snail.name} of ${snail.house}`}
    >
      <SnailMark id={snail.id} size={17} shell={snail.shell} />
      <span className="mine__name">{short}</span>
    </Link>
  )
}

export function Header() {
  const path = usePath()

  return (
    <header className="masthead">
      <div className="masthead__inner wrap">
        <Link to="/" className="brand" aria-label="The Slow League, home">
          <span className="brand__mark">
            <SnailMark id="pemberton" size={24} />
          </span>
          <span className="brand__word">
            <span className="brand__name">The Slow League</span>
            <span className="brand__est">Est. 1907 · Vol. XIX</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Main">
          {NAV.map((item) => {
            const active = item.to === '/' ? path === '/' : path.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`nav__link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <Mine />

        <Link to="/" className="chip" aria-label="Live race clock">
          <span className="live-dot" aria-hidden="true" />
          <span className="chip__label">LIVE</span>
          <LiveValue
            className="chip__clock num"
            render={(t) => formatLive(Math.min(t.elapsed, RACE_MS) / 1000)}
          />
        </Link>

        <SoundToggle />
      </div>
    </header>
  )
}
