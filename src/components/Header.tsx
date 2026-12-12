import { useEffect, useState } from 'react'
import { Link, usePath } from '../router'
import { LiveValue } from '../hooks'
import { formatLive, RACE_MS } from '../engine/race'
import { SnailMark } from './SnailMark'
import { setSound, soundOn, subscribeSound } from '../lib/sound'

const NAV = [
  { to: '/', label: 'Live' },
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

export function Header() {
  const path = usePath()

  return (
    <header className="masthead">
      <div className="masthead__inner wrap">
        <Link to="/" className="brand" aria-label="The Slow League, home">
          <span className="brand__mark">
            <SnailMark id="pemberton" size={22} />
          </span>
          <span className="brand__name">The Slow League</span>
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
