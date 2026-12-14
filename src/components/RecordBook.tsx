import type { ReactNode } from 'react'

export interface LeadRecord {
  value: ReactNode
  caption: ReactNode
  meta?: ReactNode
}

export interface RecordRow {
  label: string
  value: ReactNode
  who?: ReactNode
  note?: ReactNode
}

/**
 * The record book. One leading figure in red — the number the page is about —
 * with its caption underneath, then the supporting records as a ruled ledger.
 * A record is a figure and a line, never a card.
 */
export function RecordBook({
  id,
  heading,
  note,
  lead,
  rows,
}: {
  id: string
  heading: string
  note: ReactNode
  lead: LeadRecord
  rows: RecordRow[]
}) {
  return (
    <section className="wrap recordbook" aria-labelledby={id}>
      <div className="sectionhead">
        <h2 id={id}>{heading}</h2>
        <span className="sectionhead__note">{note}</span>
      </div>

      <article className="cord">
        <p className="cord__value">{lead.value}</p>
        <p className="cord__caption">{lead.caption}</p>
        {lead.meta ? <p className="cord__meta">{lead.meta}</p> : null}
      </article>

      <dl className="ledger">
        {rows.map((row) => (
          <div className="ledger__row" key={row.label}>
            <dt className="ledger__label">{row.label}</dt>
            <dd className="ledger__value">{row.value}</dd>
            <dd className="ledger__who">{row.who ?? null}</dd>
            <dd className="ledger__note">{row.note ?? null}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
