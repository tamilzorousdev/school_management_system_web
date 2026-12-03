import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { ShortcutContext, type ShortcutEntry } from './shortcut-context'

export function ShortcutProvider({ children }: { children: ReactNode }) {
  const [helpOpen, setHelpOpen] = useState(false)

  const register = useCallback((_entry: ShortcutEntry) => {
    return () => {}
  }, [])

  const value = useMemo(() => ({ register, helpOpen, setHelpOpen }), [register, helpOpen])

  return <ShortcutContext.Provider value={value}>{children}</ShortcutContext.Provider>
}
