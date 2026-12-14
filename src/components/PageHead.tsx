import type { ReactNode } from 'react'

/**
 * The head of an inner page: one display line, one standfirst, and the folio
 * set in the outer margin. There is no kicker above the title, at any width.
 * On a phone the folio falls under the standfirst, like a printed caption.
 */
export function PageHead({
  title,
  standfirst,
  folio,
  note,
  links,
  children,
  className = '',
}: {
  title: ReactNode
  standfirst?: ReactNode
  folio?: ReactNode
  note?: ReactNode
  links?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <header className={`pagehead wrap ${className}`.trim()}>
      <div className="pagehead__main">
        <h1 className="display pagehead__title">{title}</h1>
        {standfirst ? <p className="pagehead__standfirst">{standfirst}</p> : null}
        {children}
      </div>
      {folio || note || links ? (
        <aside className="pagehead__side">
          {folio ? <p className="pagehead__folio">{folio}</p> : null}
          {note ? <p className="pagehead__note">{note}</p> : null}
          {links ? <div className="pagehead__links">{links}</div> : null}
        </aside>
      ) : null}
    </header>
  )
}
