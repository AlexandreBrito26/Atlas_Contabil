import { useEffect, useState } from 'react'
import { StoreProvider, useStore } from './lib/store'
import { REGIME_LABEL } from './lib/tax'
import { Contabil } from './tabs/Contabil'
import { DP } from './tabs/DP'
import { Fiscal } from './tabs/Fiscal'
import { Painel } from './tabs/Painel'
import { Reforma } from './tabs/Reforma'
import { Planos } from './tabs/Planos'
import { Novidades } from './tabs/Novidades'
import { Perfil } from './tabs/Perfil'
import { Avatar } from './lib/Avatar'
import { ThemePicker } from './lib/ThemePicker'
import { PLANOS } from './lib/plano'
import { VERSAO_ATUAL } from './lib/changelog'

const TABS = [
  { id: 'painel', nome: 'Painel' },
  { id: 'dp', nome: 'DP' },
  { id: 'contabil', nome: 'Contábil' },
  { id: 'fiscal', nome: 'Fiscal' },
  { id: 'reforma', nome: 'IBS / CBS' },
  { id: 'planos', nome: 'Planos' },
  { id: 'novidades', nome: 'Novidades' },
  { id: 'perfil', nome: 'Perfil' },
] as const
const SEM_NOVA_ABA = ['painel', 'planos', 'novidades', 'perfil']
type Tab = (typeof TABS)[number]['id']

const lerTab = (): Tab => {
  const h = window.location.hash.replace('#/', '')
  return (TABS.find((t) => t.id === h)?.id) ?? 'painel'
}

/** Troca de aba sem recarregar: o endereço muda (#/dp, #/fiscal…), então dá para abrir cada módulo numa aba do navegador. */
function Shell() {
  const { dados, competencia, setCompetencia, plano, perfil, salvando } = useStore()
  const [tab, setTab] = useState<Tab>(lerTab)

  useEffect(() => {
    const on = () => setTab(lerTab())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const ir = (t: Tab) => { window.location.hash = `#/${t}` }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <a className="logo" href={perfil.hubUrl} target="_blank" rel="noopener noreferrer" title="Voltar ao hub Altus"><img src="/favicon.svg" alt="" width="40" height="40" /></a>
          <div><b>Atlas Contábil</b><small>{dados.empresa.razao} · {REGIME_LABEL[dados.empresa.regime]}</small></div>
        </div>
        <div className="top-right">
        <span className={`save ${salvando ? 'on' : ''}`} aria-live="polite">{salvando ? 'Salvando…' : 'Salvo'}</span>
        <a href="#/planos" className={`plan-pill ${plano}`}>{PLANOS[plano].nome}</a>
        <a href="#/novidades" className="ver">v{VERSAO_ATUAL}</a>
        <label className="comp">
          <span>Competência</span>
          <input type="month" value={competencia} onChange={(e) => e.target.value && setCompetencia(e.target.value)} />
        </label>
        <ThemePicker />
        <a href="#/perfil" className="me" title="Perfil"><Avatar perfil={perfil} size={34} /><span>{perfil.nome.split(' ')[0] || 'Perfil'}</span></a>
        </div>
      </header>

      <nav className="tabs" role="tablist">
        {TABS.map((t) => (
          <div key={t.id} className={`tabbtn ${t.id}${tab === t.id ? ' on' : ''}`}>
            <a href={`#/${t.id}`} role="tab" aria-selected={tab === t.id} onClick={(e) => { e.preventDefault(); ir(t.id) }}>{t.nome}</a>
            {!SEM_NOVA_ABA.includes(t.id) && <a className="newtab" href={`#/${t.id}`} target="_blank" rel="noopener" title={`Abrir ${t.nome} em outra aba do navegador`} aria-label={`Abrir ${t.nome} em outra aba`}>↗</a>}
          </div>
        ))}
      </nav>

      <main>
        {tab === 'painel' && <Painel ir={ir} />}
        {tab === 'dp' && <DP />}
        {tab === 'contabil' && <Contabil />}
        {tab === 'fiscal' && <Fiscal />}
        {tab === 'reforma' && <Reforma />}
        {tab === 'planos' && <Planos />}
        {tab === 'novidades' && <Novidades />}
        {tab === 'perfil' && <Perfil />}
      </main>

      <footer>Atlas Contábil v{VERSAO_ATUAL} · <a href="#/novidades">novidades</a> · Os dados salvos em um módulo aparecem nos outros na hora. Tabelas de 2026: confira com a fonte oficial antes de usar em guia real.</footer>
    </div>
  )
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
