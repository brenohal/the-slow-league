import { useEffect } from 'react'
import { usePath } from './router'
import { Header } from './components/Header'
import { Live } from './pages/Live'
import { Archive } from './pages/Archive'
import { SnailPage } from './pages/SnailPage'
import { HeatPage } from './pages/HeatPage'
import { Today } from './pages/Today'
import { About } from './pages/About'
import { Link } from './router'

function NotFound() {
  return (
    <section className="wrap page-head">
      <p className="kicker">Error 404</p>
      <h1 className="display page-title">This lane is empty.</h1>
      <p className="lede">
        The page you asked for is not on the wall. It may have moved, or it may be
        considering the matter.
      </p>
      <p>
        <Link className="textlink" to="/">
          Return to the live heat
        </Link>
      </p>
    </section>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <div className="footer__brand">
          <span className="kicker">The Slow League</span>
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
      <Header />
      <main id="main">{page}</main>
      <Footer />
    </>
  )
}
