import { useCallback, useEffect, useState } from 'react'
import { aplicar, lerPreferencia, salvar, type Preferencia } from './tema'

/** Preferência de tema com sincronização entre abas e reação ao modo do sistema. */
export function useTema() {
  const [pref, setPref] = useState<Preferencia>(lerPreferencia)

  useEffect(() => {
    aplicar(pref)
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onSys = () => { if (pref.modo === 'sistema') aplicar(pref) }
    const onStorage = (e: StorageEvent) => { if (e.key?.startsWith('altus-contabil:tema')) setPref(lerPreferencia()) }
    mq.addEventListener('change', onSys)
    window.addEventListener('storage', onStorage)
    return () => { mq.removeEventListener('change', onSys); window.removeEventListener('storage', onStorage) }
  }, [pref])

  const mudar = useCallback((p: Partial<Preferencia>) => setPref((atual) => {
    const next = { ...atual, ...p }
    // View Transitions: troca de cor com fade, quando suportado.
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
    if (doc.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(() => salvar(next))
    else salvar(next)
    return next
  }), [])

  return { pref, mudar }
}
