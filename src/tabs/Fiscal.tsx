import { useState } from 'react'
import { apuracao, naCompetencia, novoId, useStore, type Nota } from '../lib/store'
import { checaLimite } from '../lib/plano'
import { brl, round2 } from '../lib/tax'
import { Badge, Card, Num, Stat, Text } from '../lib/ui'
import { IcmsCalc } from './IcmsCalc'

type NovaNota = Omit<Nota, 'id'>

export function Fiscal() {
  const { dados, competencia, atualizar, limites } = useStore()
  const vazia = (): NovaNota => ({ tipo: 'saida', numero: '', data: `${competencia}-01`, parceiro: '', cfop: '5102', valor: 0, aliqIcms: 18, aliqPis: dados.empresa.regime === 'real' ? 1.65 : 0.65, aliqCofins: dados.empresa.regime === 'real' ? 7.6 : 3 })
  const [n, setN] = useState<NovaNota>(vazia)
  const [erro, setErro] = useState('')
  const [sub, setSub] = useState<'notas' | 'calc'>('notas')
  const [editId, setEditId] = useState<string | null>(null)

  const a = apuracao(dados, competencia)
  const notas = dados.notas.filter((x) => naCompetencia(x.data, competencia)).sort((x, y) => x.data.localeCompare(y.data))
  const simples = dados.empresa.regime === 'simples'

  const salvar = () => {
    if (!n.numero.trim()) return setErro('Informe o número da nota.')
    if (n.valor <= 0) return setErro('Informe o valor.')
    if (!/^\d{4}$/.test(n.cfop)) return setErro('CFOP deve ter 4 dígitos.')
    const ok = n.tipo === 'saida' ? /^[567]/.test(n.cfop) : /^[123]/.test(n.cfop)
    if (!ok) return setErro(n.tipo === 'saida' ? 'CFOP de saída começa com 5, 6 ou 7.' : 'CFOP de entrada começa com 1, 2 ou 3.')
    if (editId) {
      setErro('')
      atualizar((d) => ({ ...d, notas: d.notas.map((x) => (x.id === editId ? { ...n, id: editId, numero: n.numero.trim(), parceiro: n.parceiro.trim() || '—' } : x)) }))
      setEditId(null); setN(vazia())
      return
    }
    const mesNota = n.data.slice(0, 7)
    const bloq = checaLimite(limites.notasPorMes, dados.notas.filter((x) => x.data.startsWith(mesNota)).length, 'notas por mês')
    if (bloq) return setErro(bloq)
    setErro('')
    atualizar((d) => ({ ...d, notas: [...d.notas, { ...n, numero: n.numero.trim(), parceiro: n.parceiro.trim() || '—', id: novoId() }] }))
    setN({ ...vazia(), tipo: n.tipo, cfop: n.cfop })
  }
  const excluir = (id: string) => {
    if (!confirm('Excluir esta nota? Os lançamentos dela somem do Contábil.')) return
    atualizar((d) => ({ ...d, notas: d.notas.filter((x) => x.id !== id) }))
    if (editId === id) { setEditId(null); setN(vazia()) }
  }
  const editar = (x: Nota) => {
    const { id, ...resto } = x
    setEditId(id); setN(resto); setErro('')
    document.getElementById('form-nota')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const cancelar = () => { setEditId(null); setN(vazia()); setErro('') }

  const guias = [
    { nome: 'ICMS', valor: a.icmsRecolher, origem: 'Fiscal' },
    { nome: simples ? 'DAS (estimar fora)' : 'PIS/COFINS', valor: simples ? 0 : a.pcRecolher, origem: 'Fiscal' },
    { nome: 'INSS (GPS/DCTFWeb)', valor: a.folha.inss, origem: 'DP' },
    { nome: 'FGTS (FGTS Digital)', valor: a.folha.fgts, origem: 'DP' },
    { nome: 'IRRF (DARF)', valor: a.folha.irrf, origem: 'DP' },
  ]
  const totalGuias = round2(guias.reduce((s, g) => s + g.valor, 0))

  return (
    <div className="tab">
      <div className="stats">
        <Stat label="Faturamento" value={brl(a.faturamento)} hint={`Compras ${brl(a.compras)}`} />
        <Stat label="ICMS a recolher" value={brl(a.icmsRecolher)} hint={a.icmsSaldoCredor > 0 ? `Saldo credor ${brl(a.icmsSaldoCredor)}` : `Débito ${brl(a.icmsDebito)} − crédito ${brl(a.icmsCredito)}`} tone={a.icmsSaldoCredor > 0 ? 'good' : undefined} />
        <Stat label="PIS/COFINS" value={brl(a.pcRecolher)} hint={dados.empresa.regime === 'real' ? 'Não cumulativo' : 'Cumulativo'} />
        <Stat label="Total de guias do mês" value={brl(totalGuias)} hint="Inclui encargos da folha" tone="warn" />
      </div>

      <div className="subtabs">
        <button className={sub === 'notas' ? 'on' : ''} onClick={() => setSub('notas')}>Notas e apuração</button>
        <button className={sub === 'calc' ? 'on' : ''} onClick={() => setSub('calc')}>Calculadora de ICMS</button>
      </div>

      {sub === 'calc' ? <IcmsCalc /> : <>
        <Card title={`Notas fiscais · ${competencia}`}>
          {editId && <p className="editing">Editando a nota {n.numero}. Contábil e IBS/CBS são atualizados ao salvar.</p>}
          <div className="form-row" id="form-nota">
            <label className="field"><span>Tipo</span>
              <select value={n.tipo} onChange={(e) => { const tipo = e.target.value as Nota['tipo']; setN({ ...n, tipo, cfop: tipo === 'saida' ? '5102' : '1102' }) }}>
                <option value="saida">Saída (venda)</option><option value="entrada">Entrada (compra)</option>
              </select></label>
            <Text label="Número" value={n.numero} onChange={(numero) => setN({ ...n, numero })} />
            <Text label="Data" type="date" value={n.data} onChange={(data) => setN({ ...n, data })} />
            <Text label={n.tipo === 'saida' ? 'Cliente' : 'Fornecedor'} value={n.parceiro} onChange={(parceiro) => setN({ ...n, parceiro })} />
            <Text label="CFOP" value={n.cfop} onChange={(cfop) => setN({ ...n, cfop: cfop.replace(/\D/g, '').slice(0, 4) })} />
            <Num label="Valor" value={n.valor} onChange={(valor) => setN({ ...n, valor })} />
            <Num label="ICMS" suffix="%" value={n.aliqIcms} onChange={(aliqIcms) => setN({ ...n, aliqIcms })} />
            <Num label="PIS" suffix="%" value={n.aliqPis} onChange={(aliqPis) => setN({ ...n, aliqPis })} />
            <Num label="COFINS" suffix="%" value={n.aliqCofins} onChange={(aliqCofins) => setN({ ...n, aliqCofins })} />
            <button className="btn primary" onClick={salvar}>{editId ? 'Salvar alterações' : 'Lançar nota'}</button>
            {editId && <button className="btn" onClick={cancelar}>Cancelar</button>}
          </div>
          {erro && <p className="error">{erro}</p>}
          <div className="table-wrap">
            <table>
              <thead><tr><th>Data</th><th>Tipo</th><th>Nº</th><th>Parceiro</th><th>CFOP</th><th className="r">Valor</th><th className="r">ICMS</th><th className="r">PIS/COFINS</th><th /></tr></thead>
              <tbody>
                {notas.map((x) => (
                  <tr key={x.id}>
                    <td>{x.data.split('-').reverse().join('/')}</td>
                    <td><Badge kind={x.tipo === 'saida' ? 'fiscal' : 'dp'}>{x.tipo === 'saida' ? 'Saída' : 'Entrada'}</Badge></td>
                    <td>{x.numero}</td><td>{x.parceiro}</td><td>{x.cfop}</td>
                    <td className="r">{brl(x.valor)}</td><td className="r">{brl(round2(x.valor * x.aliqIcms / 100))}</td>
                    <td className="r">{brl(round2(x.valor * (x.aliqPis + x.aliqCofins) / 100))}</td>
                    <td className="actions"><button className="link" onClick={() => editar(x)}>Editar</button><button className="link danger" onClick={() => excluir(x.id)}>Excluir</button></td>
                  </tr>
                ))}
                {!notas.length && <tr><td colSpan={9} className="muted">Nenhuma nota nesta competência.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="hint">Cada nota gera os lançamentos de venda/compra e impostos no <b>Contábil</b> e entra na aba <b>IBS/CBS</b>.</p>
        </Card>

        <Card title="Guias do mês (Fiscal + DP)">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Tributo</th><th>Vem de</th><th className="r">Valor</th></tr></thead>
              <tbody>{guias.map((g) => <tr key={g.nome}><td>{g.nome}</td><td><Badge kind={g.origem === 'DP' ? 'dp' : 'fiscal'}>{g.origem}</Badge></td><td className="r">{brl(g.valor)}</td></tr>)}</tbody>
              <tfoot><tr><td colSpan={2}>Total</td><td className="r">{brl(totalGuias)}</td></tr></tfoot>
            </table>
          </div>
          {simples && <p className="hint">No Simples Nacional, ICMS, PIS e COFINS normalmente vão juntos no DAS. Os valores aqui são de referência.</p>}
        </Card>
      </>}
    </div>
  )
}
