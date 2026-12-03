import { useEffect, useRef, useState } from 'react'
import { MODOS, TEMAS } from './tema'
import { useTema } from './useTema'

/** Bolinhas de tema + claro/escuro/sistema. `inline` mostra direto (Perfil); senão abre num popover do topo. */
export function ThemePicker({ inline = false }: { inline?: boolean }) {
  const { pref, mudar } = useTema()
  const [aberto, setAberto] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setAberto(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('pointerdown', fora); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', esc) }
  }, [aberto])

  const painel = (
    <div className="theme-panel">
      <p className="mono">Tema</p>
      <div className="swatches" role="radiogroup" aria-label="Tema de cores">
        {TEMAS.map((t) => (
          <button key={t.id} role="radio" aria-checked={pref.tema === t.id} title={t.nome} aria-label={t.nome}
            className={`dot${pref.tema === t.id ? ' on' : ''}`}
            style={{ ['--a' as string]: t.claro[1], ['--b' as string]: t.escuro[0], ['--c' as string]: t.escuro[1] }}
            onClick={() => mudar({ tema: t.id })}>
            <i />
          </button>
        ))}
      </div>
      <p className="theme-name">{TEMAS.find((t) => t.id === pref.tema)?.nome}</p>
      <p className="mono">Modo</p>
      <div className="seg" role="radiogroup" aria-label="Modo claro ou escuro">
        {MODOS.map((m) => (
          <button key={m.id} role="radio" aria-checked={pref.modo === m.id} className={pref.modo === m.id ? 'on' : ''} onClick={() => mudar({ modo: m.id })}>
            <span aria-hidden="true">{m.icone}</span> {m.nome}
          </button>
        ))}
      </div>
    </div>
  )

  if (inline) return painel
  return (
    <div className="theme-picker" ref={box}>
      <button className="theme-btn" aria-expanded={aberto} aria-haspopup="dialog" aria-label="Escolher tema" title="Tema" onClick={() => setAberto((a) => !a)}>
        <span className="dot mini on" style={{ ['--a' as string]: TEMAS.find((t) => t.id === pref.tema)!.claro[1], ['--b' as string]: TEMAS.find((t) => t.id === pref.tema)!.escuro[0], ['--c' as string]: TEMAS.find((t) => t.id === pref.tema)!.escuro[1] }}><i /></span>
      </button>
      {aberto && <div className="theme-pop" role="dialog" aria-label="Tema">{painel}</div>}
    </div>
  )
}
