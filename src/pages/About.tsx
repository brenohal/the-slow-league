import { Link } from '../router'
import { SNAILS } from '../data/snails'
import { SnailMark } from '../components/SnailMark'
import { formatTime } from '../engine/race'
import { PageHead } from '../components/PageHead'

const RULE_MARKS = ['I', 'II', 'III', 'IV']

export function About() {
  return (
    <>
      <PageHead
        title={
          <>
            A hundred centimetres,
            <br />
            taken seriously.
          </>
        }
        standfirst={
          <>
            A snail racing broadcast with no server, no database and no camera. The
            heat you watch is calculated from the clock on your own device, so
            everybody sees the same race at the same moment.
          </>
        }
        folio="About the league"
        note="Garden wall, England. Twelve starters, no reserves, and a flag that falls on time."
      />

      <section className="wrap about">
        <div className="about__block">
          <div className="sectionhead">
            <h2>The rules</h2>
            <span className="sectionhead__note">Ratified 1907</span>
          </div>
          <ol className="rules">
            {[
              <>
                Twelve snails start from the line. The course is one hundred
                centimetres of garden wall, finishing at a lettuce leaf of standard
                size.
              </>,
              <>
                The flag falls at ninety seconds. A snail that reaches the leaf before
                then is recorded, celebrated and printed as a photo finish. This is
                rare, and is meant to be.
              </>,
              <>
                Snails may stop. Snails may appear to be thinking. No snail is
                encouraged, hurried, or spoken to sharply.
              </>,
              <>
                Spectators may back one snail per heat. The snail is not informed. Your
                picks are stored on your device and nowhere else.
              </>,
            ].map((rule, i) => (
              <li key={i}>
                <span className="rules__no" aria-hidden="true">
                  {RULE_MARKS[i]}.
                </span>
                <p>{rule}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="about__block">
          <div className="sectionhead">
            <h2>The clock</h2>
            <span className="sectionhead__note">How the race is derived</span>
          </div>
          <div className="prose__body">
            <p>
              Time is divided into two-minute heats: ninety seconds of racing,
              twenty-six seconds of results and a four-second gate. The heat number is
              the count of complete two-minute blocks since 1970, taken modulo 720, so
              there are exactly 720 heats a day and three heats in every four are on the
              track.
            </p>
            <p>
              That number seeds a small deterministic random generator (mulberry32),
              which draws each snail&rsquo;s finishing time and a sixty-four-segment
              pace profile. The profile is a cumulative sum, so a snail can pause, lurch
              and settle, but can never go backwards. Positions, gaps, splits and the
              crowd are read from the same functions, and a refresh cannot change the
              result.
            </p>
          </div>
        </div>

        <div className="about__block about__wide">
          <div className="sectionhead">
            <h2>The field</h2>
            <span className="sectionhead__note">Twelve starters, no reserves</span>
          </div>
          <ul className="roster">
            {SNAILS.map((snail, i) => (
              <li key={snail.id}>
                <Link to={`/snail/${snail.id}`} className="rostercard">
                  <span className="rostercard__no num">{i + 1}</span>
                  <SnailMark id={snail.id} size={26} shell={snail.shell} />
                  <span className="rostercard__text">
                    <span className="rostercard__name">{snail.name}</span>
                    <span className="rostercard__house">{snail.house}</span>
                  </span>
                  <span className="rostercard__best num">{formatTime(snail.best)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="about__block about__wide">
          <div className="sectionhead">
            <h2>Credits</h2>
            <span className="sectionhead__note">Such as they are</span>
          </div>
          <div className="prose__body prose__body--small">
            <p>
              Set in Fraunces and Inter. Drawn in inline SVG. No tracking, no cookies,
              no accounts, no lettuce. The crowd is a sine wave. The league is fictional,
              the snails are fictional, and the times are real in the sense that they are
              the same for everyone.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
