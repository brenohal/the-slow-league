import { useEffect } from 'react'
import { usePath } from './router'
import { Header } from './components/Header'
import { EmptyLane } from './components/EmptyLane'
import { Live } from './pages/Live'
import { Archive } from './pages/Archive'
import { SnailPage } from './pages/SnailPage'
import { HeatPage } from './pages/HeatPage'
import { Today } from './pages/Today'
import { About } from './pages/About'
import { Link } from './router'

function NotFound() {
  return (
    <section className="wrap blank">
      <EmptyLane />
      <h1 className="display blank__title">This lane is empty.</h1>
      <p className="blank__note">
        The page you asked for is not on the wall. It may have moved, or it may be
        considering the matter.
      </p>
      <div className="blank__actions">
        <Link className="btn" to="/">
          Return to the live heat
        </Link>
        <Link className="textlink" to="/archive">
          The record book
        </Link>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <div className="footer__brand">
          <span className="footer__word">The Slow League</span>
          <p className="footer__est">Est. 1907 · Garden wall, England · Vol. XIX</p>
        </div>
        <nav className="footer__nav" aria-label="Footer">
          <Link to="/">Live</Link>
          <Link to="/today">Today</Link>
          <Link to="/archive">Archive</Link>
          <Link to="/about">About</Link>
        </nav>
        <p className="footer__note">
          No snails were hurried in the making of this broadcast. All times
          measured to the hundredth of a second, and to nobody&rsquo;s benefit.
        </p>
      </div>
    </footer>
  )
}

export function App() {
  const path = usePath()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [path])

  let page
  if (path === '/') page = <Live />
  else if (path === '/today') page = <Today />
  else if (path === '/archive') page = <Archive />
  else if (path === '/about') page = <About />
  else if (path.startsWith('/snail/')) page = <SnailPage id={path.slice('/snail/'.length)} />
  else if (path.startsWith('/heat/')) page = <HeatPage raw={path.slice('/heat/'.length)} />
  else page = <NotFound />

  return (
    <>
      <a className="skiplink" href="#main">
        Skip to the race
      </a>
      <div className="printhead" aria-hidden="true">
        <strong>The Slow League</strong>
        <span>Est. 1907 · Garden wall, England · Vol. XIX</span>
      </div>
      <Header />
      <main id="main">{page}</main>
      <Footer />
    </>
  )
}
