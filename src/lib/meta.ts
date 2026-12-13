/**
 * The tags a shared link carries. The crawler cannot run the app, so the
 * defaults live in index.html; this keeps a visit's own tab and a link's
 * preview pointing at the heat it is actually on.
 */

import { useEffect } from 'react'

const SITE_URL = 'https://the-slow-league.vercel.app'

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export interface Meta {
  title: string
  description: string
  path?: string
}

export function applyMeta({ title, description, path }: Meta): void {
  const url = SITE_URL + (path ?? window.location.pathname + window.location.search)
  document.title = title
  setMeta('name', 'description', description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:url', url)
  setMeta('name', 'twitter:title', title)
  setMeta('name', 'twitter:description', description)

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }
  canonical.href = url
}

export function useMeta(meta: Meta): void {
  const { title, description, path } = meta
  useEffect(() => {
    applyMeta({ title, description, path })
  }, [title, description, path])
}
