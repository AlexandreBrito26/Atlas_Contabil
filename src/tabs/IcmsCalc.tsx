import { useState } from 'react'
import { useStore } from '../lib/store'
import { brl, calcIcms, pct, UFS, type IcmsInput, type UF } from '../lib/tax'
import { Card, Num, Select } from '../lib/ui'

const ufOpts = UFS.map((u) => ({ value: u, label: u }))

/** Calculadora de ICMS: próprio, interestadual, DIFAL, FCP, redução de base e ST com MVA ajustada. */
export function IcmsCalc() {
  const { dados, limites } = useStore()
  const av = limites.icmsAvancado
  const [i, setI] = useState<IcmsInput>({
    valor: 1000, frete: 0, seguro: 0, outras: 0, desconto: 0, ipi: 0,
    origem: dados.empresa.uf, destino: dados.empresa.uf, importado: false,
    consumidorFinal: false, contribuinte: true, reducaoBase: 0, fcp: 0, st: false, mva: 40,
  })
  const set = <K extends keyof IcmsInput>(k: K, v: IcmsInput[K]) => setI((x) => ({ ...x, [k]: v }))
  const r = calcIcms(av ? i : { ...i, consumidorFinal: false, st: false, fcp: 0, reducaoBase: 0 })
  const inter = i.origem !== i.destino

  return (
    <Card title="Calculadora de ICMS">
      <div className="calc">
        <div className="calc-in">
          <div className="form-grid">
            <Num label="Valor dos produtos" value={i.valor} onChange={(v) => set('valor', v)} />
            <Num label="Frete" value={i.frete} onChange={(v) => set('frete', v)} />
            <Num label="Seguro" value={i.seguro} onChange={(v) => set('seguro', v)} />
            <Num label="Outras despesas" value={i.outras} onChange={(v) => set('outras', v)} />
            <Num label="Desconto" value={i.desconto} onChange={(v) => set('desconto', v)} />
            <Num label="IPI" value={i.ipi} onChange={(v) => set('ipi', v)} />
            <Select<UF> label="UF de origem" value={i.origem} onChange={(v) => set('origem', v)} options={ufOpts} />
            <Select<UF> label="UF de destino" value={i.destino} onChange={(v) => set('destino', v)} options={ufOpts} />
            {av && <Num label="Redução de base" value={i.reducaoBase} suffix="%" onChange={(v) => set('reducaoBase', Math.min(100, v))} />}
            {av && <Num label="FCP" value={i.fcp} suffix="%" onChange={(v) => set('fcp', Math.min(4, v))} />}
          </div>
          {!av && <p className="hint">DIFAL, FCP, ST e redução de base fazem parte do plano <a href="#/planos">Pro</a>.</p>}
          {av && <div className="checks">
            <label className="check"><input type="checkbox" checked={i.importado} onChange={(e) => set('importado', e.target.checked)} /> Produto importado (4%)</label>
            <label className="check"><input type="checkbox" checked={i.consumidorFinal} onChange={(e) => set('consumidorFinal', e.target.checked)} /> Venda para consumidor final (DIFAL)</label>
            <label className="check"><input type="checkbox" checked={i.st} disabled={i.consumidorFinal} onChange={(e) => set('st', e.target.checked)} /> Substituição tributária (ST)</label>
          </div>
          }
          {av && i.st && !i.consumidorFinal && <div className="form-grid"><Num label="MVA original" value={i.mva} suffix="%" onChange={(v) => set('mva', v)} /></div>}
        </div>

        <div className="calc-out">
          <p className="mono">Resultado</p>
          <dl className="dre">
            <dt>Valor da operação</dt><dd>{brl(r.operacao)}</dd>
            <dt>Alíquota {inter ? 'interestadual' : 'interna'}</dt><dd>{pct(r.aliqOperacao)}</dd>
            <dt>Base de cálculo</dt><dd>{brl(r.base)}</dd>
            <dt className="sum">ICMS próprio</dt><dd className="sum">{brl(r.proprio)}</dd>
            {av && i.consumidorFinal && inter && <><dt>DIFAL (interna {pct(r.aliqInterna)})</dt><dd>{brl(r.difal)}</dd></>}
            {r.fcp > 0 && <><dt>FCP</dt><dd>{brl(r.fcp)}</dd></>}
            {av && i.st && !i.consumidorFinal && <>
              <dt>MVA {inter ? 'ajustada' : ''}</dt><dd>{pct(r.st.mvaAjustada)}</dd>
              <dt>Base ST</dt><dd>{brl(r.st.base)}</dd>
              <dt className="sum">ICMS-ST</dt><dd className="sum">{brl(r.st.valor)}</dd>
            </>}
            <dt className="sum">Carga total de ICMS</dt><dd className="sum">{brl(r.cargaTotal)}</dd>
            <dt>Total da nota</dt><dd>{brl(r.totalNota)}</dd>
          </dl>
        </div>
      </div>
      <p className="hint">Alíquotas internas são as modais de cada UF; produtos com alíquota própria, benefícios e convênios específicos precisam de ajuste manual. DIFAL calculado por base dupla.</p>
    </Card>
  )
}
