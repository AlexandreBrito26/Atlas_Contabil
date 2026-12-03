import { useState } from 'react'
import { naCompetencia, useStore } from '../lib/store'
import { brl, calcIbsCbs, CRONOGRAMA, pct, REFORMA_2026, REFORMA_REFERENCIA, round2 } from '../lib/tax'
import { Card, Num, Stat } from '../lib/ui'
import { Bloqueado } from '../lib/Bloqueado'

/** IBS e CBS separados, lendo as notas do Fiscal. 2026 é teste; a simulação mostra o regime cheio. */
export function Reforma() {
  const { limites } = useStore()
  if (!limites.reforma) return <div className="tab"><Bloqueado oque="A apuração de IBS/CBS" /></div>
  return <ReformaPro />
}

function ReformaPro() {
  const { dados, competencia } = useStore()
  const [aliq, setAliq] = useState(REFORMA_REFERENCIA)
  const [reducao, setReducao] = useState(0)
  const notas = dados.notas.filter((n) => naCompetencia(n.data, competencia))

  const linhas = notas.map((n) => {
    const teste = calcIbsCbs(n.valor, REFORMA_2026)
    const cheio = calcIbsCbs(n.valor, aliq, reducao)
    const atual = round2(n.valor * (n.aliqIcms + n.aliqPis + n.aliqCofins) / 100)
    return { n, teste, cheio, atual }
  })
  const lado = (tipo: 'saida' | 'entrada', f: (l: (typeof linhas)[number]) => number) => round2(linhas.filter((l) => l.n.tipo === tipo).reduce((a, l) => a + f(l), 0))

  const testeDebito = lado('saida', (l) => l.teste.total)
  const testeCredito = lado('entrada', (l) => l.teste.total)
  const cbsDeb = lado('saida', (l) => l.cheio.cbs), cbsCred = lado('entrada', (l) => l.cheio.cbs)
  const ibsDeb = lado('saida', (l) => l.cheio.ibs), ibsCred = lado('entrada', (l) => l.cheio.ibs)
  const novoLiquido = round2(Math.max(0, cbsDeb - cbsCred) + Math.max(0, ibsDeb - ibsCred))
  const atualDeb = lado('saida', (l) => l.atual)
  const atualCred = lado('entrada', (l) => round2(l.n.valor * l.n.aliqIcms / 100 + (dados.empresa.regime === 'real' ? l.n.valor * (l.n.aliqPis + l.n.aliqCofins) / 100 : 0)))
  const atualLiquido = round2(Math.max(0, atualDeb - atualCred))
  const dif = round2(novoLiquido - atualLiquido)

  return (
    <div className="tab">
      <div className="stats">
        <Stat label="2026 · destaque em nota" value={brl(testeDebito)} hint={`CBS ${pct(REFORMA_2026.cbs)} + IBS ${pct(REFORMA_2026.ibs)}, compensável`} />
        <Stat label="Hoje (ICMS + PIS/COFINS)" value={brl(atualLiquido)} hint="A recolher no mês" />
        <Stat label="Simulado (IBS + CBS cheios)" value={brl(novoLiquido)} hint={`CBS ${pct(aliq.cbs)} + IBS ${pct(aliq.ibs)}`} />
        <Stat label="Diferença" value={brl(dif)} tone={dif > 0 ? 'bad' : 'good'} hint={dif > 0 ? 'Carga maior no novo modelo' : 'Carga menor no novo modelo'} />
      </div>

      <div className="grid2">
        <Card title="Apuração separada">
          <div className="table-wrap">
            <table>
              <thead><tr><th /><th className="r">Débito (vendas)</th><th className="r">Crédito (compras)</th><th className="r">A recolher</th></tr></thead>
              <tbody>
                <tr><td><b>CBS</b><small>federal</small></td><td className="r">{brl(cbsDeb)}</td><td className="r">{brl(cbsCred)}</td><td className="r"><b>{brl(Math.max(0, round2(cbsDeb - cbsCred)))}</b></td></tr>
                <tr><td><b>IBS</b><small>estados e municípios</small></td><td className="r">{brl(ibsDeb)}</td><td className="r">{brl(ibsCred)}</td><td className="r"><b>{brl(Math.max(0, round2(ibsDeb - ibsCred)))}</b></td></tr>
                <tr><td><b>Teste 2026</b><small>destacado, compensa PIS/COFINS</small></td><td className="r">{brl(testeDebito)}</td><td className="r">{brl(testeCredito)}</td><td className="r">{brl(0)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="hint">Crédito amplo: no novo modelo, todo IBS/CBS pago nas compras vira crédito (não cumulativo pleno), independentemente do regime.</p>
        </Card>

        <Card title="Simulação">
          <div className="form-grid">
            <Num label="CBS" suffix="%" value={aliq.cbs} onChange={(cbs) => setAliq({ ...aliq, cbs })} />
            <Num label="IBS" suffix="%" value={aliq.ibs} onChange={(ibs) => setAliq({ ...aliq, ibs })} />
            <Num label="Redução de alíquota" suffix="%" value={reducao} onChange={(v) => setReducao(Math.min(100, v))} />
          </div>
          <div className="presets">
            <button className="link" onClick={() => setReducao(0)}>Padrão (0%)</button>
            <button className="link" onClick={() => setReducao(30)}>Profissões regulamentadas (30%)</button>
            <button className="link" onClick={() => setReducao(60)}>Saúde, educação etc. (60%)</button>
            <button className="link" onClick={() => setAliq(REFORMA_REFERENCIA)}>Restaurar alíquotas</button>
          </div>
          <p className="hint">As alíquotas de referência do regime cheio são estimativas e serão fixadas pelo Senado; ajuste aqui quando forem publicadas.</p>
        </Card>
      </div>

      <Card title={`Por nota · ${competencia}`}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nota</th><th className="r">Valor</th><th className="r">Hoje (ICMS+PIS+COFINS)</th><th className="r">CBS</th><th className="r">IBS</th><th className="r">Teste 2026</th></tr></thead>
            <tbody>
              {linhas.map(({ n, teste, cheio, atual }) => (
                <tr key={n.id}><td>{n.tipo === 'saida' ? 'Saída' : 'Entrada'} {n.numero}<small>{n.parceiro}</small></td>
                  <td className="r">{brl(n.valor)}</td><td className="r">{brl(atual)}</td><td className="r">{brl(cheio.cbs)}</td><td className="r">{brl(cheio.ibs)}</td><td className="r">{brl(teste.total)}</td></tr>
              ))}
              {!linhas.length && <tr><td colSpan={6} className="muted">Lance notas na aba Fiscal para ver a simulação.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Cronograma da transição">
        <ol className="timeline">{CRONOGRAMA.map((c) => <li key={c.ano}><b>{c.ano}</b><span>{c.texto}</span></li>)}</ol>
      </Card>
    </div>
  )
}
