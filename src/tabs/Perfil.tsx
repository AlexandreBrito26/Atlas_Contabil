import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../lib/Avatar'
import { espaco } from '../lib/idb'
import { PLANOS } from '../lib/plano'
import { PERFIL_PADRAO, useStore, type Perfil as P } from '../lib/store'
import { REGIME_LABEL } from '../lib/tax'
import { Card, Text } from '../lib/ui'
import { ThemePicker } from '../lib/ThemePicker'

const CORES = ['#C8893A', '#0E8C9C', '#7A4FD6', '#C2410C', '#1E8E5A', '#D64545', '#334155', '#B7791F']
const mb = (b: number) => `${(b / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`

/** Reduz a foto para 160×160 (recorte quadrado) e devolve data URL JPEG. */
function reduzir(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const lado = Math.min(img.width, img.height)
      const c = document.createElement('canvas')
      c.width = c.height = 160
      c.getContext('2d')!.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 160, 160)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagem inválida')) }
    img.src = url
  })
}

const urlOk = (u: string) => { try { return ['http:', 'https:'].includes(new URL(u).protocol) } catch { return false } }

export function Perfil() {
  const { perfil, setPerfil, dados, plano, salvando } = useStore()
  const [f, setF] = useState<P>(perfil)
  const [msg, setMsg] = useState('')
  const [uso, setUso] = useState<{ usado: number; total: number } | null>(null)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => setF(perfil), [perfil])
  useEffect(() => { void espaco().then(setUso) }, [dados])

  const mudou = JSON.stringify(f) !== JSON.stringify(perfil)
  const salvar = () => {
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return setMsg('E-mail inválido.')
    if (f.hubUrl && !urlOk(f.hubUrl)) return setMsg('Endereço do hub precisa começar com https://')
    setPerfil({ ...f, nome: f.nome.trim(), email: f.email.trim() }); setMsg('Perfil salvo.')
  }
  const foto = async (arq: File | undefined) => {
    if (!arq) return
    if (!arq.type.startsWith('image/')) return setMsg('Escolha uma imagem.')
    try { setF({ ...f, foto: await reduzir(arq) }); setMsg('') } catch { setMsg('Não consegui abrir essa imagem.') }
  }

  return (
    <div className="tab">
      <div className="grid2">
        <Card title="Seu perfil">
          <div className="profile-edit">
            <div className="profile-photo">
              <Avatar perfil={f} size={96} />
              <div className="btns">
                <button className="btn" onClick={() => file.current?.click()}>Trocar foto</button>
                {f.foto && <button className="btn" onClick={() => setF({ ...f, foto: '' })}>Remover</button>}
              </div>
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void foto(e.target.files?.[0]); e.target.value = '' }} />
              <div className="cores" role="group" aria-label="Cor do avatar">
                {CORES.map((c) => <button key={c} style={{ background: c }} className={f.cor === c ? 'on' : ''} aria-label={`Cor ${c}`} onClick={() => setF({ ...f, cor: c })} />)}
              </div>
            </div>
            <div className="form-grid">
              <Text label="Nome" value={f.nome} onChange={(nome) => setF({ ...f, nome })} />
              <Text label="E-mail" type="email" value={f.email} onChange={(email) => setF({ ...f, email })} />
              <Text label="Cargo" value={f.cargo} onChange={(cargo) => setF({ ...f, cargo })} placeholder="Ex.: Contador" />
              <Text label="CRC" value={f.crc} onChange={(crc) => setF({ ...f, crc })} placeholder="Ex.: SP-123456/O-7" />
              <Text label="Telefone" type="tel" value={f.telefone} onChange={(telefone) => setF({ ...f, telefone })} />
              <Text label="Endereço do hub Altus" value={f.hubUrl} onChange={(hubUrl) => setF({ ...f, hubUrl })} />
            </div>
          </div>
          <div className="btns">
            <button className="btn primary" disabled={!mudou} onClick={salvar}>Salvar perfil</button>
            {mudou && <button className="btn" onClick={() => setF(perfil)}>Desfazer</button>}
            <button className="btn" onClick={() => setF(PERFIL_PADRAO)}>Limpar</button>
          </div>
          {msg && <p className="hint">{msg}</p>}
        </Card>

        <div className="stack">
          <Card title="Cartão">
            <div className="profile-card">
              <Avatar perfil={perfil} size={64} />
              <div>
                <b>{perfil.nome || 'Sem nome'}</b>
                <span>{[perfil.cargo, perfil.crc && `CRC ${perfil.crc}`].filter(Boolean).join(' · ') || 'Complete seu perfil'}</span>
                <span>{dados.empresa.razao} · {REGIME_LABEL[dados.empresa.regime]}</span>
                <span className={`plan-pill ${plano}`}>{PLANOS[plano].nome}</span>
              </div>
            </div>
            <div className="links">
              {urlOk(perfil.hubUrl) && <a className="btn" href={perfil.hubUrl} target="_blank" rel="noopener noreferrer">Abrir hub Altus ↗</a>}
              {perfil.email && <a className="btn" href={`mailto:${perfil.email}`}>E-mail</a>}
              {perfil.telefone.replace(/\D/g, '').length >= 10 && <a className="btn" href={`https://wa.me/55${perfil.telefone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}
            </div>
          </Card>
          <Card title="Aparência">
            <ThemePicker inline />
          </Card>
          <Card title="Armazenamento">
            <p className="muted">Os dados ficam no <b>IndexedDB</b> deste navegador {salvando ? '(salvando…)' : '(salvo)'}.</p>
            {uso && <>
              <div className="bar"><i style={{ width: `${Math.min(100, (uso.usado / uso.total) * 100)}%` }} /></div>
              <p className="hint">{mb(uso.usado)} usados de {mb(uso.total)} disponíveis.</p>
            </>}
            <p className="hint">Limpar os dados do navegador apaga tudo. No plano Pro, use o backup do Painel.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
