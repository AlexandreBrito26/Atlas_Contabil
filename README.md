# Altus Contábil

🌐 **No ar:** https://atlas-contabil.vercel.app

Sistema integrado de **DP**, **Contábil**, **Fiscal** e **IBS/CBS**, num site só, com abas. Projeto separado do hub [Altus](https://project-altus.vercel.app), que vai linkar para cá.

## Como funciona

- Cada área tem a sua aba (`#/dp`, `#/contabil`, `#/fiscal`, `#/reforma`). Trocar de aba não recarrega a página.
- O ↗ ao lado de cada aba abre o módulo em outra aba do navegador. Os dados sincronizam entre elas na hora.
- **Os três cruzam dados:**
  - DP → folha gera os lançamentos de salários, INSS, IRRF, FGTS e encargos no **Contábil** e as guias no **Fiscal**.
  - Fiscal → cada nota gera venda/compra, ICMS e PIS/COFINS no **Contábil** e entra na apuração de **IBS/CBS**.
  - Contábil → mostra tudo (manual + automático) no diário, balancete e DRE.
- Seletor de competência (mês) no topo vale para todas as abas.

## Módulos

| Aba | O que tem |
|---|---|
| Painel | Resumo do mês, dados da empresa (regime, UF), backup/importação |
| DP | Funcionários, folha por competência, holerite (INSS 2026 progressivo, IRRF com isenção até R$ 5 mil, FGTS, encargos) |
| Contábil | Plano de contas, lançamentos manuais, livro diário, balancete, DRE |
| Fiscal | Notas de entrada/saída, apuração de ICMS e PIS/COFINS, guias do mês e **calculadora de ICMS** (interestadual, DIFAL, FCP, redução de base, ST com MVA ajustada) |
| IBS / CBS | Apuração separada de CBS e IBS a partir das notas, teste 2026 (0,9% + 0,1%), simulação do regime cheio e cronograma |

## Temas

Padrão: **Titã** (mesma paleta do Altus). Também: Oceano, Floresta, Ametista, Brasa e Grafite, cada um em modo claro, escuro ou seguindo o sistema.
Seletor no topo (bolinha) e na aba Perfil. A escolha fica salva e é aplicada antes da primeira pintura (script no `index.html`).
Para criar um tema: adicione em `src/lib/tema.ts` (nome + cores de prévia), no script do `index.html` e um par de blocos `[data-tema]` em `styles.css`.

## Planos

| | Grátis | Pro (R$ 49,90/mês, exemplo) |
|---|---|---|
| Funcionários | 3 | Ilimitado |
| Notas por mês | 10 | Ilimitado |
| Lançamentos manuais | 20 | Ilimitado |
| Calculadora de ICMS | Básica | Completa (DIFAL, FCP, ST, redução) |
| IBS/CBS, DRE, backup | — | ✓ |

Limites ficam em `src/lib/plano.ts`. A assinatura é simulada (sem cobrança) até ligar um provedor de pagamento.

## Changelog

Página `#/novidades` no sistema. Para publicar uma versão nova, adicione um item no **topo** de `src/lib/changelog.ts` (tipos: `novo`, `melhoria`, `correcao`). A versão aparece no topo e no rodapé.

## Rodar

```bash
npm install
npm run dev
npm run build
```

## Onde mexer

```
src/lib/tax.ts     Tabelas 2026 e cálculos (INSS, IRRF, ICMS, IBS/CBS). Atualize aqui todo ano.
src/lib/store.tsx  Dados compartilhados, plano de contas, integração DP/Fiscal → Contábil
src/tabs/          Uma tela por módulo
```

Dados ficam no **IndexedDB** do navegador (`src/lib/idb.ts`), com migração automática do localStorage das versões antigas. Para ligar um banco depois, troque `carregarTudo()` e `gravar()` em `store.tsx`.

Abas extras: **Perfil** (`#/perfil`, foto, CRC, contato e link para o hub), **Planos** e **Novidades**.

> Tabelas e alíquotas são de 2026 e servem como base. Confira com a fonte oficial antes de usar em guia real.
