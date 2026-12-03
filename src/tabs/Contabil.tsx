import { Fragment, useMemo, useState } from 'react'
import { balancete, CONTAS, contaGrupo, contaNome, naCompetencia, novoId, razao, useStore, type Origem } from '../lib/store'
import { checaLimite } from '../lib/plano'
import { brl, round2 } from '../lib/tax'
import { Bloqueado } from '../lib/Bloqueado'
import { Badge, Card, Num, Stat, Text } from '../lib/ui'

const ORIGEM_KIND: Record<Origem, string> = { Manual: 'muted', DP: 'dp', Fiscal: 'fiscal' }

export function Contabil() {
  const { dados, competencia, atualizar, limites } = useStore()
  const [filtro, setFiltro] = useState<'todos' | Origem>('todos')
  const [soMes, setSoMes] = useState(true)
  const [f, setF] = useState({ data: `${competencia}-01`, historico: '', debito: '5.2.01', credito: '1.1.01', valor: 0 })
  const [erro, setErro] = useState('')
  const [editId, setEditId] = useState<string | null>(null)

  const todos = useMemo(() => razao(dados), [dados])
  const doPeriodo = soMes ? todos.filter((l) => naCompetencia(l.data, competencia)) : todos
  const lista = filtro === 'todos' ? doPeriodo : doPeriodo.filter((l) => l.origem === filtro)
  const bal = useMemo(() => balancete(doPeriodo), [doPeriodo])

  const soma = (g: string) => round2(bal.filter((c) => c.grupo === g).reduce((a, c) => a + c.saldo, 0))
  const receitaBruta = bal.find((c) => c.cod === '4.1.01')?.saldo ?? 0
  const deducoes = round2(bal.filter((c) => c.cod.startsWith('4.2')).reduce((a, c) => a + c.saldo, 0))
  const receitaLiquida = round2(receitaBruta + deducoes) // deduções têm saldo credor negativo
  const despesas = soma('Despesa')
  const resultado = round2(receitaLiquida - despesas)
  const totD = round2(bal.reduce((a, c) => a + c.debito, 0))
  const totC = round2(bal.reduce((a, c) => a + c.credito, 0))

  const lancar = () => {
    if (f.historico.trim().length < 3) return setErro('Escreva um histórico.')
    if (f.valor <= 0) return setErro('Informe o valor.')
    if (f.debito === f.credito) return setErro('Débito e crédito precisam ser contas diferentes.')
    if (editId) {
      setErro('')
      atualizar((d) => ({ ...d, lancamentos: d.lancamentos.map((l) => (l.id === editId ? { ...f, id: editId, historico: f.historico.trim() } : l)) }))
      setEditId(null); setF({ ...f, historico: '', valor: 0 })
      return
    }
    const bloq = checaLimite(limites.lancamentosManuais, dados.lancamentos.length, 'lançamentos manuais')
    if (bloq) return setErro(bloq)
    setErro('')
    atualizar((d) => ({ ...d, lancamentos: [...d.lancamentos, { ...f, historico: f.historico.trim(), id: novoId() }] }))
    setF({ ...f, historico: '', valor: 0 })
  }
  const excluir = (id: string) => {
    if (!confirm('Excluir este lançamento?')) return
    atualizar((d) => ({ ...d, lancamentos: d.lancamentos.filter((l) => l.id !== id) }))
  }
  const editar = (id: string) => {
    const l = dados.lancamentos.find((x) => x.id === id)
    if (!l) return
    setEditId(id); setF({ data: l.data, historico: l.historico, debito: l.debito, credito: l.credito, valor: l.valor }); setErro('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const cancelar = () => { setEditId(null); setF({ ...f, historico: '', valor: 0 }); setErro('') }
  const contaOpts = CONTAS.map((c) => <option key={c.cod} value={c.cod}>{c.cod} {c.nome}</option>)

  return (
    <div className="tab">
      <div className="stats">
        <Stat label="Receita líquida" value={brl(receitaLiquida)} hint={`Bruta ${brl(receitaBruta)}`} />
        <Stat label="Despesas" value={brl(despesas)} hint="Inclui folha vinda do DP" />
        <Stat label="Resultado" value={brl(resultado)} tone={resultado >= 0 ? 'good' : 'bad'} />
        <Stat label="Partidas dobradas" value={totD === totC ? 'Fechado' : 'Diferença'} hint={`D ${brl(totD)} · C ${brl(totC)}`} tone={totD === totC ? 'good' : 'bad'} />
      </div>

      <Card title={editId ? 'Editar lançamento' : 'Novo lançamento manual'}>
        <div className="form-row">
          <Text label="Data" type="date" value={f.data} onChange={(data) => setF({ ...f, data })} />
          <Text label="Histórico" value={f.historico} onChange={(historico) => setF({ ...f, historico })} placeholder="Ex.: Pagamento de aluguel" />
          <label className="field"><span>Débito</span><select value={f.debito} onChange={(e) => setF({ ...f, debito: e.target.value })}>{contaOpts}</select></label>
          <label className="field"><span>Crédito</span><select value={f.credito} onChange={(e) => setF({ ...f, credito: e.target.value })}>{contaOpts}</select></label>
          <Num label="Valor" value={f.valor} onChange={(valor) => setF({ ...f, valor })} />
          <button className="btn primary" onClick={lancar}>{editId ? 'Salvar alterações' : 'Lançar'}</button>
          {editId && <button className="btn" onClick={cancelar}>Cancelar</button>}
        </div>
        {erro && <p className="error">{erro}</p>}
      </Card>

      <Card title="Livro diário" actions={
        <div className="filters">
          <div className="seg">{(['todos', 'Manual', 'DP', 'Fiscal'] as const).map((o) => (
            <button key={o} className={filtro === o ? 'on' : ''} onClick={() => setFiltro(o)}>{o === 'todos' ? 'Todos' : o}</button>))}</div>
          <label className="check"><input type="checkbox" checked={soMes} onChange={(e) => setSoMes(e.target.checked)} /> Só {competencia}</label>
        </div>}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Histórico</th><th>Débito</th><th>Crédito</th><th className="r">Valor</th><th>Origem</th><th /></tr></thead>
            <tbody>
              {lista.map((l) => (
                <tr key={l.id}>
                  <td>{l.data.split('-').reverse().join('/')}</td><td>{l.historico}</td>
                  <td><small>{l.debito}</small>{contaNome(l.debito)}</td><td><small>{l.credito}</small>{contaNome(l.credito)}</td>
                  <td className="r">{brl(l.valor)}</td><td><Badge kind={ORIGEM_KIND[l.origem]}>{l.origem}</Badge></td>
                  <td className="actions">{l.origem === 'Manual' ? <><button className="link" onClick={() => editar(l.id)}>Editar</button><button className="link danger" onClick={() => excluir(l.id)}>Excluir</button></> : <a className="link" href={l.origem === 'DP' ? '#/dp' : '#/fiscal'}>editar no {l.origem}</a>}</td>
                </tr>
              ))}
              {!lista.length && <tr><td colSpan={7} className="muted">Nenhum lançamento.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="hint">Lançamentos de <b>DP</b> e <b>Fiscal</b> são gerados da folha e das notas. Para mudar, edite na aba de origem.</p>
      </Card>

      <div className="grid2">
        <Card title="Balancete">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Conta</th><th className="r">Débito</th><th className="r">Crédito</th><th className="r">Saldo</th></tr></thead>
              <tbody>
                {bal.map((c) => (
                  <tr key={c.cod}><td><small>{c.cod}</small>{c.nome}</td><td className="r">{brl(c.debito)}</td><td className="r">{brl(c.credito)}</td><td className="r"><b>{brl(c.saldo)}</b></td></tr>
                ))}
              </tbody>
              <tfoot><tr><td>Total</td><td className="r">{brl(totD)}</td><td className="r">{brl(totC)}</td><td /></tr></tfoot>
            </table>
          </div>
        </Card>
        <Card title="DRE simplificada">
          {!limites.dre ? <Bloqueado oque="A DRE" /> : <>
          <dl className="dre">
            <dt>Receita bruta</dt><dd>{brl(receitaBruta)}</dd>
            {bal.filter((c) => c.cod.startsWith('4.2')).map((c) => <Fragment key={c.cod}><dt>{c.nome}</dt><dd>{brl(c.saldo)}</dd></Fragment>)}
            <dt className="sum">Receita líquida</dt><dd className="sum">{brl(receitaLiquida)}</dd>
            {bal.filter((c) => contaGrupo(c.cod) === 'Despesa').map((c) => <Fragment key={c.cod}><dt>(-) {c.nome}</dt><dd>{brl(-c.saldo)}</dd></Fragment>)}
            <dt className="sum">Resultado do período</dt><dd className={`sum ${resultado >= 0 ? 'good' : 'bad'}`}>{brl(resultado)}</dd>
          </dl>
          <p className="hint">Antes de IRPJ e CSLL.</p>
          </>}
        </Card>
      </div>
    </div>
  )
}
