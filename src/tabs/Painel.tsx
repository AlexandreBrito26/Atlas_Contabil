import { useRef, useState } from 'react'
import { apuracao, EXEMPLO, razao, naCompetencia, useStore, VAZIO } from '../lib/store'
import { brl, REGIME_LABEL, UFS, type Regime, type UF } from '../lib/tax'
import { Card, Select, Stat, Text } from '../lib/ui'

export function Painel({ ir }: { ir: (t: 'dp' | 'contabil' | 'fiscal' | 'reforma') => void }) {
  const { dados, competencia, atualizar, substituir, limites } = useStore()
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const a = apuracao(dados, competencia)
  const lanc = razao(dados).filter((l) => naCompetencia(l.data, competencia))
  const e = dados.empresa
  const setE = (patch: Partial<typeof e>) => atualizar((d) => ({ ...d, empresa: { ...d.empresa, ...patch } }))

  const exportar = () => {
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const el = document.createElement('a')
    el.href = url; el.download = `altus-contabil-${competencia}.json`; el.click()
    URL.revokeObjectURL(url)
  }
  const importar = async (f: File | undefined) => {
    if (!f) return
    try { setMsg(substituir(JSON.parse(await f.text())) ? 'Backup restaurado.' : 'Arquivo inválido.') } catch { setMsg('Não consegui ler o arquivo.') }
  }
  const limpar = (comExemplo: boolean) => {
    if (!confirm(comExemplo ? 'Trocar tudo pelos dados de exemplo?' : 'Apagar todos os dados? Faça um backup antes.')) return
    substituir({ ...(comExemplo ? EXEMPLO : VAZIO), empresa: dados.empresa }); setMsg(comExemplo ? 'Dados de exemplo carregados.' : 'Dados apagados.')
  }

  const modulos = [
    { id: 'dp' as const, nome: 'Departamento Pessoal', resumo: `${dados.funcionarios.filter((f) => f.ativo).length} funcionário(s) ativos · folha ${brl(a.folha.bruto)}` },
    { id: 'contabil' as const, nome: 'Contábil', resumo: `${lanc.length} lançamento(s) no mês, ${lanc.filter((l) => l.origem !== 'Manual').length} automáticos` },
    { id: 'fiscal' as const, nome: 'Fiscal', resumo: `Faturamento ${brl(a.faturamento)} · ICMS ${brl(a.icmsRecolher)}` },
    { id: 'reforma' as const, nome: 'IBS / CBS', resumo: 'Apuração separada e simulação da reforma' },
  ]

  return (
    <div className="tab">
      <div className="stats">
        <Stat label="Faturamento" value={brl(a.faturamento)} />
        <Stat label="Folha bruta" value={brl(a.folha.bruto)} />
        <Stat label="Impostos e encargos" value={brl(a.icmsRecolher + a.pcRecolher + a.folha.inss + a.folha.fgts + a.folha.irrf)} tone="warn" />
        <Stat label="Lançamentos no mês" value={String(lanc.length)} />
      </div>

      <div className="modules">
        {modulos.map((m) => (
          <button key={m.id} className={`module ${m.id}`} onClick={() => ir(m.id)}>
            <b>{m.nome}</b><span>{m.resumo}</span><em>Abrir →</em>
          </button>
        ))}
      </div>

      <div className="grid2">
        <Card title="Empresa">
          <div className="form-grid">
            <Text label="Razão social" value={e.razao} onChange={(razao) => setE({ razao })} />
            <Text label="CNPJ" value={e.cnpj} onChange={(cnpj) => setE({ cnpj })} />
            <Select<Regime> label="Regime tributário" value={e.regime} onChange={(regime) => setE({ regime })}
              options={(Object.keys(REGIME_LABEL) as Regime[]).map((r) => ({ value: r, label: REGIME_LABEL[r] }))} />
            <Select<UF> label="UF" value={e.uf} onChange={(uf) => setE({ uf })} options={UFS.map((u) => ({ value: u, label: u }))} />
          </div>
          <p className="hint">O regime muda encargos da folha (DP), créditos de PIS/COFINS (Fiscal) e os lançamentos (Contábil).</p>
        </Card>
        <Card title="Dados e backup">
          <p className="muted">Tudo fica salvo neste navegador e sincroniza entre as abas abertas do sistema.</p>
          <div className="btns">
            <button className="btn" disabled={!limites.backup} onClick={exportar}>Exportar backup</button>
            <button className="btn" disabled={!limites.backup} onClick={() => file.current?.click()}>Importar backup</button>
            <input ref={file} type="file" accept="application/json" hidden onChange={(ev) => { void importar(ev.target.files?.[0]); ev.target.value = '' }} />
            <button className="btn" onClick={() => limpar(true)}>Carregar exemplo</button>
            <button className="btn danger" onClick={() => limpar(false)}>Apagar tudo</button>
          </div>
          {!limites.backup && <p className="hint">Backup faz parte do plano <a href="#/planos">Pro</a>.</p>}
          {msg && <p className="hint">{msg}</p>}
        </Card>
      </div>
    </div>
  )
}
