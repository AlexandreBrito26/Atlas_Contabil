import { Fragment, useState } from 'react'
import { holeriteDe, novoId, useStore, type Funcionario } from '../lib/store'
import { checaLimite } from '../lib/plano'
import { brl, DEDUCAO_DEPENDENTE, pct } from '../lib/tax'
import { Badge, Card, Num, Stat, Text } from '../lib/ui'

const NOVO: Omit<Funcionario, 'id'> = { nome: '', cargo: '', admissao: new Date().toISOString().slice(0, 10), salario: 0, dependentes: 0, ativo: true }

export function DP() {
  const { dados, competencia, atualizar, limites } = useStore()
  const [form, setForm] = useState(NOVO)
  const [erro, setErro] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)

  const folhas = dados.folhas.filter((f) => f.competencia === competencia)
  const linhas = folhas.map((f) => ({ f, r: holeriteDe(dados, f) })).filter((x): x is { f: typeof x.f; r: NonNullable<typeof x.r> } => !!x.r)
  const tot = linhas.reduce((a, { r }) => ({ bruto: a.bruto + r.h.bruto, liquido: a.liquido + r.h.liquido, custo: a.custo + r.h.custoEmpresa, fgts: a.fgts + r.h.fgts }), { bruto: 0, liquido: 0, custo: 0, fgts: 0 })
  const semFolha = dados.funcionarios.filter((f) => f.ativo && !folhas.some((x) => x.funcionarioId === f.id))

  const cadastrar = () => {
    if (form.nome.trim().length < 3) return setErro('Informe o nome completo.')
    if (form.salario <= 0) return setErro('Informe o salário.')
    if (editId) {
      setErro('')
      atualizar((d) => ({ ...d, funcionarios: d.funcionarios.map((f) => (f.id === editId ? { ...f, ...form, nome: form.nome.trim() } : f)) }))
      setEditId(null); setForm(NOVO)
      return
    }
    const bloq = checaLimite(limites.funcionarios, dados.funcionarios.length, 'funcionários')
    if (bloq) return setErro(bloq)
    setErro('')
    atualizar((d) => ({ ...d, funcionarios: [...d.funcionarios, { ...form, nome: form.nome.trim(), id: novoId() }] }))
    setForm(NOVO)
  }
  const editar = (f: Funcionario) => {
    const { id, ...resto } = f
    setEditId(id); setForm(resto); setErro('')
    document.getElementById('form-func')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const cancelar = () => { setEditId(null); setForm(NOVO); setErro('') }
  const gerarFolha = () => atualizar((d) => ({
    ...d, folhas: [...d.folhas, ...semFolha.map((f) => ({ id: novoId(), competencia, funcionarioId: f.id, extras: 0, outrosProventos: 0, outrosDescontos: 0 }))],
  }))
  const setFolha = (id: string, k: 'extras' | 'outrosProventos' | 'outrosDescontos', v: number) =>
    atualizar((d) => ({ ...d, folhas: d.folhas.map((f) => (f.id === id ? { ...f, [k]: v } : f)) }))
  const tirarDaFolha = (id: string) => atualizar((d) => ({ ...d, folhas: d.folhas.filter((f) => f.id !== id) }))
  const setFunc = (id: string, patch: Partial<Funcionario>) =>
    atualizar((d) => ({ ...d, funcionarios: d.funcionarios.map((f) => (f.id === id ? { ...f, ...patch } : f)) }))
  const excluirFunc = (id: string) => {
    if (!confirm('Excluir o funcionário e as folhas dele? Isso some também do Contábil e do Fiscal.')) return
    atualizar((d) => ({ ...d, funcionarios: d.funcionarios.filter((f) => f.id !== id), folhas: d.folhas.filter((f) => f.funcionarioId !== id) }))
  }

  return (
    <div className="tab">
      <div className="stats">
        <Stat label={`Folha ${competencia}`} value={brl(tot.bruto)} hint={`${linhas.length} holerite(s)`} />
        <Stat label="Líquido a pagar" value={brl(tot.liquido)} />
        <Stat label="FGTS do mês" value={brl(tot.fgts)} />
        <Stat label="Custo total da empresa" value={brl(tot.custo)} hint="Bruto + FGTS + encargos" />
      </div>

      <Card title={`Folha de pagamento · ${competencia}`} actions={semFolha.length > 0 && <button className="btn primary" onClick={gerarFolha}>Incluir {semFolha.length} funcionário(s) na folha</button>}>
        {linhas.length === 0 ? <p className="muted">Nenhum holerite nesta competência. Cadastre funcionários e clique em "Incluir na folha".</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Funcionário</th><th>Horas extras</th><th>Outros proventos</th><th>Outros descontos</th><th>Bruto</th><th>INSS</th><th>IRRF</th><th>Líquido</th><th /></tr></thead>
              <tbody>
                {linhas.map(({ f, r }) => (
                  <Fragment key={f.id}>
                    <tr>
                      <td><b>{r.func.nome}</b><small>{r.func.cargo} · {brl(r.func.salario)}</small></td>
                      <td><input className="cell" type="number" min={0} step={0.01} value={f.extras} onChange={(e) => setFolha(f.id, 'extras', Math.max(0, +e.target.value || 0))} /></td>
                      <td><input className="cell" type="number" min={0} step={0.01} value={f.outrosProventos} onChange={(e) => setFolha(f.id, 'outrosProventos', Math.max(0, +e.target.value || 0))} /></td>
                      <td><input className="cell" type="number" min={0} step={0.01} value={f.outrosDescontos} onChange={(e) => setFolha(f.id, 'outrosDescontos', Math.max(0, +e.target.value || 0))} /></td>
                      <td>{brl(r.h.bruto)}</td><td>{brl(r.h.inss)}</td><td>{brl(r.h.irrf.valor)}</td><td><b>{brl(r.h.liquido)}</b></td>
                      <td className="actions">
                        <button className="link" onClick={() => setAberto(aberto === f.id ? null : f.id)}>{aberto === f.id ? 'Fechar' : 'Holerite'}</button>
                        <button className="link danger" onClick={() => tirarDaFolha(f.id)}>Tirar</button>
                      </td>
                    </tr>
                    {aberto === f.id && (
                      <tr className="detail"><td colSpan={9}>
                        <div className="holerite">
                          <div><h4>Proventos</h4>
                            <p>Salário <b>{brl(r.func.salario)}</b></p><p>Horas extras <b>{brl(f.extras)}</b></p><p>Outros <b>{brl(f.outrosProventos)}</b></p></div>
                          <div><h4>Descontos</h4>
                            <p>INSS (progressivo) <b>{brl(r.h.inss)}</b></p>
                            <p>IRRF base {brl(r.h.irrf.base)} · {pct(r.h.irrf.aliquota * 100)} = {brl(r.h.irrf.tabela)} − redução {brl(r.h.irrf.reducao)} <b>{brl(r.h.irrf.valor)}</b></p>
                            <p>Outros <b>{brl(f.outrosDescontos)}</b></p></div>
                          <div><h4>Empresa</h4>
                            <p>FGTS 8% <b>{brl(r.h.fgts)}</b></p><p>Encargos patronais <b>{brl(r.h.patronal)}</b></p><p>Custo total <b>{brl(r.h.custoEmpresa)}</b></p></div>
                        </div>
                      </td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="hint">A folha gera automaticamente os lançamentos no <b>Contábil</b> e as guias (INSS, FGTS, IRRF) no <b>Fiscal</b>.</p>
      </Card>

      <Card title="Funcionários">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>Cargo</th><th>Admissão</th><th>Salário</th><th>Dependentes</th><th>Situação</th><th /></tr></thead>
            <tbody>
              {dados.funcionarios.map((f) => (
                <tr key={f.id}>
                  <td><b>{f.nome}</b></td><td>{f.cargo || '—'}</td><td>{f.admissao.split('-').reverse().join('/')}</td>
                  <td><input className="cell" type="number" min={0} step={0.01} value={f.salario} onChange={(e) => setFunc(f.id, { salario: Math.max(0, +e.target.value || 0) })} /></td>
                  <td><input className="cell small" type="number" min={0} step={1} value={f.dependentes} onChange={(e) => setFunc(f.id, { dependentes: Math.max(0, Math.floor(+e.target.value || 0)) })} /></td>
                  <td><button className="link" onClick={() => setFunc(f.id, { ativo: !f.ativo })}>{f.ativo ? <Badge kind="good">Ativo</Badge> : <Badge kind="muted">Inativo</Badge>}</button></td>
                  <td className="actions"><button className="link" onClick={() => editar(f)}>Editar</button><button className="link danger" onClick={() => excluirFunc(f.id)}>Excluir</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {editId && <p className="editing">Editando funcionário. As folhas já lançadas são recalculadas com os novos dados.</p>}
        <div className="form-row" id="form-func">
          <Text label="Nome" value={form.nome} onChange={(nome) => setForm({ ...form, nome })} />
          <Text label="Cargo" value={form.cargo} onChange={(cargo) => setForm({ ...form, cargo })} />
          <Text label="Admissão" type="date" value={form.admissao} onChange={(admissao) => setForm({ ...form, admissao })} />
          <Num label="Salário" value={form.salario} onChange={(salario) => setForm({ ...form, salario })} />
          <Num label="Dependentes (IR)" value={form.dependentes} step={1} onChange={(dependentes) => setForm({ ...form, dependentes: Math.floor(dependentes) })} />
          <button className="btn primary" onClick={cadastrar}>{editId ? 'Salvar alterações' : 'Cadastrar'}</button>
          {editId && <button className="btn" onClick={cancelar}>Cancelar</button>}
        </div>
        {erro && <p className="error">{erro}</p>}
        <p className="hint">Tabelas 2026: INSS progressivo até o teto de R$ 8.475,55; IRRF com isenção até R$ 5.000 (Lei 15.270/2025); dependente {brl(DEDUCAO_DEPENDENTE)}.</p>
      </Card>
    </div>
  )
}
