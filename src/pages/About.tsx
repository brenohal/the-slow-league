import { Link } from '../router'
import { SNAILS } from '../data/snails'
import { SnailMark } from '../components/SnailMark'
import { formatTime } from '../engine/race'

export function About() {
  return (
    <>
      <section className="page-head wrap">
        <p className="kicker">About the league</p>
        <h1 className="display page-title">
          A hundred centimetres,
          <br />
          taken seriously.
        </h1>
        <p className="lede">
          The Slow League is a snail racing broadcast. It runs without a server, a
          database or a camera. The heat you are watching is calculated from the
          clock on your own device, which is why everybody sees the same race at the
          same moment.
        </p>
      </section>

      <section className="wrap prose">
        <div className="rule-label">
          <h2 className="rule-label__text">The rules</h2>
          <span className="rule-label__note">Ratified 1907, lightly amended</span>
        </div>
        <ol className="rules">
          <li>
            <span className="num">01</span>
            <p>
              Twelve snails start from the line. The course is one hundred
              centimetres of garden wall, finishing at a lettuce leaf of standard
              size.
            </p>
          </li>
          <li>
            <span className="num">02</span>
            <p>
              The flag falls at ninety seconds. A snail that reaches the leaf before
              then is recorded, celebrated and printed as a photo finish. This is rare, and is
              meant to be.
            </p>
          </li>
          <li>
            <span className="num">03</span>
            <p>
              Snails may stop. Snails may appear to be thinking. No snail is
              encouraged, hurried, or spoken to sharply.
            </p>
          </li>
          <li>
            <span className="num">04</span>
            <p>
              Spectators may back one snail per heat. The snail is not informed. Your
              picks are stored on your device and nowhere else.
            </p>
          </li>
        </ol>

        <div className="rule-label">
          <h2 className="rule-label__text">The clock</h2>
          <span className="rule-label__note">How the race is derived</span>
        </div>
        <div className="prose__body">
          <p>
            Time is divided into two-minute heats: ninety seconds of racing, twenty-six
            seconds of results and a four-second gate. The heat number is the count of
            complete two-minute blocks since 1970, taken modulo 720, so there are
            exactly 720 heats in a day, and three heats in every four are on the
            track. That number seeds a small deterministic random generator
            (mulberry32), which draws each snail&rsquo;s finishing time and,
            separately, a sixty-four-segment pace profile.
          </p>
          <p>
            The profile is a cumulative sum, so a snail can pause, lurch and settle,
            but can never go backwards. Within each segment the progress curve is
            smoothstepped, which is where the easing comes from. Positions, gaps,
            halfway splits and the crowd are all read from the same functions.
          </p>
          <p>
            Because a heat is a pure function of its bucket, a refresh cannot change
            the result. Two phones on opposite sides of the room agree, without
            talking to each other.
          </p>
        </div>

        <div className="rule-label">
          <h2 className="rule-label__text">The field</h2>
          <span className="rule-label__note">Twelve starters, no reserves</span>
        </div>
        <ul className="roster">
          {SNAILS.map((snail, i) => (
            <li key={snail.id}>
              <Link to={`/snail/${snail.id}`} className="rostercard">
                <span className="rostercard__no num">{String(i + 1).padStart(2, '0')}</span>
                <SnailMark id={snail.id} size={44} shell={snail.shell} />
                <span className="rostercard__text">
                  <span className="rostercard__name">{snail.name}</span>
                  <span className="rostercard__house">{snail.house}</span>
                </span>
                <span className="rostercard__best num">{formatTime(snail.best)}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="rule-label">
          <h2 className="rule-label__text">Credits</h2>
          <span className="rule-label__note">Such as they are</span>
        </div>
        <div className="prose__body prose__body--small">
          <p>
            Set in Fraunces and Inter. Drawn in inline SVG. No tracking, no cookies,
            no accounts, no lettuce. The crowd is a sine wave.
          </p>
          <p>
            The league is fictional. The snails are fictional. The times are real in
            the sense that they are the same for everyone.
          </p>
        </div>
      </section>
    </>
  )
}
