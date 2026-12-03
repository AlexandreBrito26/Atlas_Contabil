import { CHANGELOG, type TipoMudanca } from '../lib/changelog'
import { Badge } from '../lib/ui'

const ROTULO: Record<TipoMudanca, { t: string; k: string }> = {
  novo: { t: 'Novo', k: 'good' }, melhoria: { t: 'Melhoria', k: 'dp' }, correcao: { t: 'Correção', k: 'fiscal' },
}

export function Novidades() {
  return (
    <div className="tab">
      <ol className="changelog">
        {CHANGELOG.map((v, i) => (
          <li key={v.versao} className="card">
            <header>
              <h3>v{v.versao} · {v.titulo}</h3>
              <span className="muted">{v.data.split('-').reverse().join('/')}{i === 0 && <> · <Badge kind="good">Atual</Badge></>}</span>
            </header>
            <ul>{v.mudancas.map((m, j) => <li key={j}><Badge kind={ROTULO[m.tipo].k}>{ROTULO[m.tipo].t}</Badge> {m.texto}</li>)}</ul>
          </li>
        ))}
      </ol>
    </div>
  )
}
