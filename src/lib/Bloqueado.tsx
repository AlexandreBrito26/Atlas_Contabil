/** Aviso de recurso do plano Pro. */
export function Bloqueado({ oque }: { oque: string }) {
  return (
    <div className="locked">
      <b>🔒 {oque} faz parte do plano Pro</b>
      <p>No Grátis você tem o básico de DP, Contábil e Fiscal. O Pro libera tudo, sem limites.</p>
      <a className="btn primary" href="#/planos">Ver planos</a>
    </div>
  )
}
