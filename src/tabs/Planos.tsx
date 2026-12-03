import { useStore } from '../lib/store'
import { PLANOS, type PlanoId } from '../lib/plano'
import { Card } from '../lib/ui'

export function Planos() {
  const { plano, setPlano, dados, limites } = useStore()
  const uso = [
    { nome: 'Funcionários', usado: dados.funcionarios.length, limite: limites.funcionarios },
    { nome: 'Lançamentos manuais', usado: dados.lancamentos.length, limite: limites.lancamentosManuais },
  ]
  const trocar = (p: PlanoId) => {
    if (p === plano) return
    if (p === 'gratis' && !confirm('Voltar para o Grátis? Seus dados continuam, mas os limites voltam a valer para novos cadastros.')) return
    setPlano(p)
  }

  return (
    <div className="tab">
      <div className="plans">
        {(Object.keys(PLANOS) as PlanoId[]).map((id) => {
          const p = PLANOS[id]
          const atual = plano === id
          return (
            <article key={id} className={`plan ${id}${atual ? ' atual' : ''}`}>
              {atual && <span className="badge good">Seu plano</span>}
              <h3>{p.nome}</h3>
              <p className="price"><b>{p.preco}</b> <small>{p.nota}</small></p>
              <ul>{p.itens.map((t) => <li key={t}>{t}</li>)}</ul>
              <button className={`btn ${id === 'pro' ? 'primary' : ''}`} disabled={atual} onClick={() => trocar(id)}>
                {atual ? 'Plano atual' : id === 'pro' ? 'Assinar o Pro (simulado)' : 'Usar o Grátis'}
              </button>
            </article>
          )
        })}
      </div>

      <Card title="Seu uso">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Recurso</th><th className="r">Usado</th><th className="r">Limite</th></tr></thead>
            <tbody>{uso.map((u) => (
              <tr key={u.nome}><td>{u.nome}</td><td className="r">{u.usado}</td>
                <td className="r">{u.limite === null ? 'Ilimitado' : <span className={u.usado >= u.limite ? 'bad' : ''}>{u.limite}</span>}</td></tr>
            ))}
              <tr><td>Notas por mês</td><td className="r">—</td><td className="r">{limites.notasPorMes ?? 'Ilimitado'}</td></tr>
            </tbody>
          </table>
        </div>
        <p className="hint">A assinatura aqui é simulada: não há cobrança. O pagamento real entra quando ligarmos um provedor (Pix, cartão, boleto).</p>
      </Card>
    </div>
  )
}
