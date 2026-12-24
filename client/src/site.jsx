import { createContext, useContext, useEffect, useState } from 'react'
import initial from '../../shared/site-content.json'
import { api, PREVIEW } from './lib.js'

const Site = createContext(initial)
export const useSite = () => useContext(Site)

// Pages draw at once with the bundled content, then pick up whatever the owner last saved in the admin panel.
export function SiteProvider({ children }) {
  const [site, setSite] = useState(initial)
  useEffect(() => {
    if (PREVIEW) return
    api('/site').then((d) => setSite({ ...d, settings: { ...initial.settings, ...d.settings } })).catch(() => {})
  }, [])
  return <Site.Provider value={site}>{children}</Site.Provider>
}
