import {
  AssistantInsight,
  BudgetScenario,
  ComputedAlert,
  CreditCard,
  IrpfExpense,
  TaxEntry,
  Transaction,
  WorkspaceData,
} from '../types/finance';
import { formatBRL, formatDateBR, formatPercent, isValidCpfOrCnpjFormat } from './formatters';

export interface DashboardSummary {
  saldoAtual: number;
  receitasMes: number;
  despesasMes: number;
  investimentosMes: number;
  resultadoMensal: number;
  rendaComprometidaPct: number;
  taxaPoupancaPct: number;
  orcamentoTotalMes: number;
  orcamentoConsumidoMes: number;
  orcamentoDisponivelMes: number;
  orcamentoConsumidoPct: number;
}

export interface CardSummary {
  card: CreditCard;
  faturaAtual: number;
  proximasFaturas: number;
  limiteUtilizado: number;
  limiteDisponivel: number;
  percentualUso: number;
  comprasParceladasCount: number;
}

export interface PatrimonySummary {
  totalContas: number;
  totalInvestimentos: number;
  totalBens: number;
  totalAtivos: number;
  totalDividasCadastradas: number;
  totalFaturasAbertas: number;
  totalPassivos: number;
  patrimonioLiquido: number;
}

export interface TaxSummary {
  pagosMes: number;
  pagosAno: number;
  previstosAno: number;
  jurosMultasAno: number;
  fgtsDepositosAno: number;
  cargaFinanceiraPct: number;
  rendaTotalAno: number;
  porEsfera: {
    municipal: number;
    estadual: number;
    federal: number;
  };
}

export interface IrpfSummary {
  valorBruto: number;
  valorReembolsado: number;
  valorLiquido: number;
  totalTitular: number;
  totalDependentes: number;
  docsDisponiveis: number;
  docsPendentes: number;
  semCpfCnpjCount: number;
}

export interface FinancialIndicator {
  id: string;
  nome: string;
  valorFormatado: string;
  valorNumerico: number;
  status: 'positivo' | 'neutro' | 'atencao' | 'critico';
  formula: string;
  explicacao: string;
}

const EXPENSE_TYPES = new Set(['despesa', 'imposto', 'financiamento', 'emprestimo']);
const INCOME_TYPES = new Set(['receita']);

export function getMonthTransactions(
  transactions: Transaction[],
  competencia: string
): Transaction[] {
  return transactions.filter(
    (t) => t.competencia === competencia && t.situacao !== 'cancelado'
  );
}

export function computeDashboardSummary(
  data: WorkspaceData,
  competencia: string,
  scenario: BudgetScenario = 'realista'
): DashboardSummary {
  const saldoAtual = data.accounts
    .filter((a) => a.ativa)
    .reduce((acc, a) => acc + a.saldoAtual, 0);

  const monthTx = getMonthTransactions(data.transactions, competencia);

  const receitasMes = monthTx
    .filter((t) => INCOME_TYPES.has(t.tipo))
    .reduce((acc, t) => acc + t.valor, 0);

  const reembolsosMes = monthTx
    .filter((t) => t.tipo === 'reembolso')
    .reduce((acc, t) => acc + t.valor, 0);

  const despesasBrutasMes = monthTx
    .filter((t) => EXPENSE_TYPES.has(t.tipo) && t.situacao !== 'reembolsado')
    .reduce((acc, t) => acc + t.valor, 0);

  const despesasMes = Math.max(0, despesasBrutasMes - reembolsosMes);

  const investimentosMes = monthTx
    .filter((t) => t.tipo === 'investimento')
    .reduce((acc, t) => acc + t.valor, 0);

  const resultadoMensal = receitasMes - despesasMes;
  const rendaComprometidaPct = receitasMes > 0 ? (despesasMes / receitasMes) * 100 : 0;

  const valorPoupado = Math.max(0, resultadoMensal) + investimentosMes;
  const taxaPoupancaPct = receitasMes > 0 ? (valorPoupado / receitasMes) * 100 : 0;

  const ano = Number(competencia.split('-')[0]) || data.profile.anoFinanceiroPadrao;
  const monthBudgets = data.budgets.filter(
    (b) => b.anoCalendario === ano && b.mes === competencia && b.cenario === scenario
  );
  const orcamentoTotalMes = monthBudgets.reduce((acc, b) => acc + b.valorOrcado, 0);
  const orcamentoConsumidoMes = despesasMes;
  const orcamentoDisponivelMes = orcamentoTotalMes - orcamentoConsumidoMes;
  const orcamentoConsumidoPct =
    orcamentoTotalMes > 0 ? (orcamentoConsumidoMes / orcamentoTotalMes) * 100 : 0;

  return {
    saldoAtual,
    receitasMes,
    despesasMes,
    investimentosMes,
    resultadoMensal,
    rendaComprometidaPct,
    taxaPoupancaPct,
    orcamentoTotalMes,
    orcamentoConsumidoMes,
    orcamentoDisponivelMes,
    orcamentoConsumidoPct,
  };
}

export function computeCardSummaries(
  data: WorkspaceData,
  competencia: string
): CardSummary[] {
  return data.creditCards
    .filter((c) => c.ativo)
    .map((card) => {
      const cardTx = data.transactions.filter(
        (t) =>
          t.cartaoId === card.id &&
          t.situacao !== 'cancelado' &&
          t.tipo !== 'pagamento_cartao'
      );

      const faturaAtual = cardTx
        .filter((t) => t.competencia === competencia)
        .reduce((acc, t) => acc + t.valor, 0);

      const proximasFaturas = cardTx
        .filter((t) => t.competencia > competencia && t.situacao !== 'pago')
        .reduce((acc, t) => acc + t.valor, 0);

      const faturasEmAberto = cardTx
        .filter((t) => t.competencia >= competencia && t.situacao !== 'pago')
        .reduce((acc, t) => acc + t.valor, 0);

      const pagamentosCard = data.transactions
        .filter(
          (t) =>
            t.cartaoId === card.id &&
            t.tipo === 'pagamento_cartao' &&
            t.competencia === competencia &&
            t.situacao === 'pago'
        )
        .reduce((acc, t) => acc + t.valor, 0);

      const limiteUtilizado = Math.max(0, faturasEmAberto - pagamentosCard);
      const limiteDisponivel = Math.max(0, card.limiteTotal - limiteUtilizado);
      const percentualUso = card.limiteTotal > 0 ? (limiteUtilizado / card.limiteTotal) * 100 : 0;

      const comprasParceladasCount = cardTx.filter(
        (t) => t.parcelado && t.competencia === competencia
      ).length;

      return {
        card,
        faturaAtual: Math.max(0, faturaAtual - pagamentosCard),
        proximasFaturas,
        limiteUtilizado,
        limiteDisponivel,
        percentualUso,
        comprasParceladasCount,
      };
    });
}

export function computePatrimony(
  data: WorkspaceData,
  competencia: string
): PatrimonySummary {
  const totalContas = data.accounts
    .filter((a) => a.ativa && a.tipo !== 'investimento')
    .reduce((acc, a) => acc + a.saldoAtual, 0);

  const totalInvestimentos = data.accounts
    .filter((a) => a.ativa && a.tipo === 'investimento')
    .reduce((acc, a) => acc + a.saldoAtual, 0);

  const totalBens = data.assetsDebts
    .filter((item) => item.tipo === 'bem')
    .reduce((acc, item) => acc + item.valorAtual, 0);

  const totalDividasCadastradas = data.assetsDebts
    .filter((item) => item.tipo === 'divida')
    .reduce((acc, item) => acc + (item.saldoDevedor ?? item.valorAtual), 0);

  const cards = computeCardSummaries(data, competencia);
  const totalFaturasAbertas = cards.reduce((acc, c) => acc + c.limiteUtilizado, 0);

  const totalAtivos = totalContas + totalInvestimentos + totalBens;
  const totalPassivos = totalDividasCadastradas + totalFaturasAbertas;
  const patrimonioLiquido = totalAtivos - totalPassivos;

  return {
    totalContas,
    totalInvestimentos,
    totalBens,
    totalAtivos,
    totalDividasCadastradas,
    totalFaturasAbertas,
    totalPassivos,
    patrimonioLiquido,
  };
}

export function computeTaxSummary(
  data: WorkspaceData,
  ano: number,
  competencia: string
): TaxSummary {
  const yearTaxes = data.taxes.filter((t) => t.anoCalendario === ano);
  // FGTS é separado como encargo/depósito vinculado do empregador, nunca somado aos impostos pagos pelo usuário
  const userTaxes = yearTaxes.filter((t) => !t.encargoEmpregador);
  const fgtsTaxes = yearTaxes.filter((t) => t.encargoEmpregador);

  const pagosMes = userTaxes
    .filter((t) => t.competencia === competencia && t.situacao === 'pago')
    .reduce((acc, t) => acc + t.valorTotalPago, 0);

  const pagosAno = userTaxes
    .filter((t) => t.situacao === 'pago')
    .reduce((acc, t) => acc + t.valorTotalPago, 0);

  const previstosAno = userTaxes.reduce((acc, t) => acc + t.valorOriginal, 0);
  const jurosMultasAno = userTaxes.reduce((acc, t) => acc + t.jurosMultas, 0);

  const fgtsDepositosAno = fgtsTaxes.reduce((acc, t) => acc + t.valorOriginal, 0);

  const rendaTotalAno = data.transactions
    .filter(
      (t) =>
        t.anoCalendario === ano &&
        INCOME_TYPES.has(t.tipo) &&
        t.situacao !== 'cancelado'
    )
    .reduce((acc, t) => acc + t.valor, 0);

  const cargaFinanceiraPct = rendaTotalAno > 0 ? (pagosAno / rendaTotalAno) * 100 : 0;

  const porEsfera = {
    municipal: userTaxes
      .filter((t) => t.esfera === 'municipal' && t.situacao === 'pago')
      .reduce((acc, t) => acc + t.valorTotalPago, 0),
    estadual: userTaxes
      .filter((t) => t.esfera === 'estadual' && t.situacao === 'pago')
      .reduce((acc, t) => acc + t.valorTotalPago, 0),
    federal: userTaxes
      .filter((t) => t.esfera === 'federal' && t.situacao === 'pago')
      .reduce((acc, t) => acc + t.valorTotalPago, 0),
  };

  return {
    pagosMes,
    pagosAno,
    previstosAno,
    jurosMultasAno,
    fgtsDepositosAno,
    cargaFinanceiraPct,
    rendaTotalAno,
    porEsfera,
  };
}

export function computeIrpfSummary(
  expenses: IrpfExpense[],
  ano: number
): IrpfSummary {
  const yearItems = expenses.filter((e) => e.anoCalendario === ano);
  const valorBruto = yearItems.reduce((acc, e) => acc + e.valorPago, 0);
  const valorReembolsado = yearItems.reduce((acc, e) => acc + e.valorReembolsado, 0);
  const valorLiquido = yearItems.reduce(
    (acc, e) => acc + Math.max(0, e.valorPago - e.valorReembolsado),
    0
  );

  const totalTitular = yearItems
    .filter((e) => e.relacaoBeneficiario === 'titular')
    .reduce((acc, e) => acc + Math.max(0, e.valorPago - e.valorReembolsado), 0);

  const totalDependentes = yearItems
    .filter((e) => e.relacaoBeneficiario === 'dependente')
    .reduce((acc, e) => acc + Math.max(0, e.valorPago - e.valorReembolsado), 0);

  const docsDisponiveis = yearItems.filter((e) => e.situacaoDocumentacao === 'completo').length;
  const docsPendentes = yearItems.filter((e) => e.situacaoDocumentacao !== 'completo').length;
  const semCpfCnpjCount = yearItems.filter((e) => !isValidCpfOrCnpjFormat(e.cpfCnpj)).length;

  return {
    valorBruto,
    valorReembolsado,
    valorLiquido,
    totalTitular,
    totalDependentes,
    docsDisponiveis,
    docsPendentes,
    semCpfCnpjCount,
  };
}

export function computeMonthlySeries(data: WorkspaceData, ano: number) {
  const meses = Array.from({ length: 12 }, (_, idx) => {
    const m = String(idx + 1).padStart(2, '0');
    const comp = `${ano}-${m}`;
    const monthTx = getMonthTransactions(data.transactions, comp);
    const receitas = monthTx
      .filter((t) => INCOME_TYPES.has(t.tipo))
      .reduce((acc, t) => acc + t.valor, 0);
    const despesas = monthTx
      .filter((t) => EXPENSE_TYPES.has(t.tipo) && t.situacao !== 'reembolsado')
      .reduce((acc, t) => acc + t.valor, 0);
    const investimentos = monthTx
      .filter((t) => t.tipo === 'investimento')
      .reduce((acc, t) => acc + t.valor, 0);
    return {
      competencia: comp,
      label: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][idx],
      receitas,
      despesas,
      investimentos,
      resultado: receitas - despesas,
    };
  });
  return meses;
}

export function computeCategoryBreakdown(
  data: WorkspaceData,
  competencia: string
) {
  const monthTx = getMonthTransactions(data.transactions, competencia).filter(
    (t) => EXPENSE_TYPES.has(t.tipo) && t.situacao !== 'reembolsado'
  );

  const totalsByCat = new Map<string, number>();
  for (const tx of monthTx) {
    if (tx.rateio && tx.rateio.length > 0) {
      for (const r of tx.rateio) {
        totalsByCat.set(r.categoriaId, (totalsByCat.get(r.categoriaId) || 0) + r.valor);
      }
    } else {
      totalsByCat.set(tx.categoriaId, (totalsByCat.get(tx.categoriaId) || 0) + tx.valor);
    }
  }

  const total = Array.from(totalsByCat.values()).reduce((a, b) => a + b, 0);

  return data.categories
    .filter((c) => c.tipo === 'despesa')
    .map((c) => {
      const realized = totalsByCat.get(c.id) || 0;
      const pct = total > 0 ? (realized / total) * 100 : 0;
      return {
        category: c,
        realized,
        pct,
      };
    })
    .filter((item) => item.realized > 0)
    .sort((a, b) => b.realized - a.realized);
}

export function computeIndicators(
  data: WorkspaceData,
  competencia: string,
  ano: number
): FinancialIndicator[] {
  const dash = computeDashboardSummary(data, competencia);
  const cards = computeCardSummaries(data, competencia);
  const patrimony = computePatrimony(data, competencia);
  const tax = computeTaxSummary(data, ano, competencia);

  const monthTx = getMonthTransactions(data.transactions, competencia).filter((t) =>
    EXPENSE_TYPES.has(t.tipo)
  );
  const despesasFixas = monthTx
    .filter((t) => t.naturezaDespesa === 'fixa')
    .reduce((acc, t) => acc + t.valor, 0);
  const despesasVariaveis = monthTx
    .filter((t) => t.naturezaDespesa === 'variavel')
    .reduce((acc, t) => acc + t.valor, 0);
  const totalDespesas = despesasFixas + despesasVariaveis;

  const pesoFixasPct = totalDespesas > 0 ? (despesasFixas / totalDespesas) * 100 : 0;
  const pesoVariaveisPct = totalDespesas > 0 ? (despesasVariaveis / totalDespesas) * 100 : 0;

  const parcelasDividasMes =
    data.assetsDebts
      .filter((d) => d.tipo === 'divida')
      .reduce((acc, d) => acc + (d.parcelaMensal || 0), 0) +
    monthTx
      .filter((t) => t.tipo === 'financiamento' || t.tipo === 'emprestimo')
      .reduce((acc, t) => acc + t.valor, 0);

  const comprometimentoDividasPct =
    dash.receitasMes > 0 ? (parcelasDividasMes / dash.receitasMes) * 100 : 0;

  const totalLimite = cards.reduce((acc, c) => acc + c.card.limiteTotal, 0);
  const totalUsado = cards.reduce((acc, c) => acc + c.limiteUtilizado, 0);
  const usoCartoesPct = totalLimite > 0 ? (totalUsado / totalLimite) * 100 : 0;

  const reservaLiquida = data.accounts
    .filter((a) => a.ativa && (a.tipo === 'poupanca' || a.tipo === 'investimento'))
    .reduce((acc, a) => acc + a.saldoAtual, 0);
  const baseDespesaEssencial = Math.max(1, despesasFixas || dash.despesasMes || 3500);
  const coberturaReservaMeses = reservaLiquida / baseDespesaEssencial;

  return [
    {
      id: 'ind_saldo_mensal',
      nome: 'Saldo mensal',
      valorFormatado: formatBRL(dash.resultadoMensal),
      valorNumerico: dash.resultadoMensal,
      status: dash.resultadoMensal >= 0 ? 'positivo' : 'critico',
      formula: 'Receitas do mês − Despesas do mês',
      explicacao:
        'Mostra se os ganhos do mês cobriram todos os gastos realizados ou previstos no período.',
    },
    {
      id: 'ind_taxa_poupanca',
      nome: 'Taxa de poupança',
      valorFormatado: formatPercent(dash.taxaPoupancaPct),
      valorNumerico: dash.taxaPoupancaPct,
      status: dash.taxaPoupancaPct >= 15 ? 'positivo' : dash.taxaPoupancaPct >= 5 ? 'neutro' : 'atencao',
      formula: '(Saldo positivo + Investimentos) ÷ Receita líquida',
      explicacao:
        'Percentual da sua renda mensal que foi preservado em reservas ou investimentos.',
    },
    {
      id: 'ind_renda_comprometida',
      nome: 'Renda comprometida',
      valorFormatado: formatPercent(dash.rendaComprometidaPct),
      valorNumerico: dash.rendaComprometidaPct,
      status:
        dash.rendaComprometidaPct <= 75
          ? 'positivo'
          : dash.rendaComprometidaPct <= 95
          ? 'atencao'
          : 'critico',
      formula: 'Despesas do mês ÷ Receitas do mês',
      explicacao:
        'Indica quanto da sua renda mensal já está absorvido pelas despesas cadastradas.',
    },
    {
      id: 'ind_peso_fixas',
      nome: 'Peso das despesas fixas',
      valorFormatado: formatPercent(pesoFixasPct),
      valorNumerico: pesoFixasPct,
      status: pesoFixasPct <= 55 ? 'positivo' : pesoFixasPct <= 70 ? 'atencao' : 'critico',
      formula: 'Despesas fixas ÷ Total de despesas',
      explicacao:
        'Despesas recorrentes e obrigatórias. Quanto menor esse peso, maior sua flexibilidade financeira.',
    },
    {
      id: 'ind_peso_variaveis',
      nome: 'Peso das despesas variáveis',
      valorFormatado: formatPercent(pesoVariaveisPct),
      valorNumerico: pesoVariaveisPct,
      status: 'neutro',
      formula: 'Despesas variáveis ÷ Total de despesas',
      explicacao:
        'Gastos ajustáveis no curto prazo (alimentação fora, lazer, compras). Principal espaço para economia rápida.',
    },
    {
      id: 'ind_dividas',
      nome: 'Comprometimento com dívidas',
      valorFormatado: formatPercent(comprometimentoDividasPct),
      valorNumerico: comprometimentoDividasPct,
      status:
        comprometimentoDividasPct <= 20
          ? 'positivo'
          : comprometimentoDividasPct <= 35
          ? 'atencao'
          : 'critico',
      formula: 'Parcelas mensais de dívidas ÷ Renda líquida',
      explicacao:
        'Recomenda-se manter parcelas de financiamentos e empréstimos abaixo de 30% da renda.',
    },
    {
      id: 'ind_cartoes',
      nome: 'Utilização do limite dos cartões',
      valorFormatado: formatPercent(usoCartoesPct),
      valorNumerico: usoCartoesPct,
      status: usoCartoesPct <= 50 ? 'positivo' : usoCartoesPct <= 80 ? 'atencao' : 'critico',
      formula: 'Faturas e parcelamentos em aberto ÷ Limite total',
      explicacao:
        'Mede o quanto do limite de crédito já está ocupado por compras atuais e parcelas futuras.',
    },
    {
      id: 'ind_reserva',
      nome: 'Cobertura da reserva de emergência',
      valorFormatado: `${coberturaReservaMeses.toFixed(1).replace('.', ',')} meses`,
      valorNumerico: coberturaReservaMeses,
      status:
        coberturaReservaMeses >= 6
          ? 'positivo'
          : coberturaReservaMeses >= 3
          ? 'neutro'
          : 'atencao',
      formula: 'Saldo em reservas e investimentos ÷ Média de despesas essenciais',
      explicacao:
        'Estima por quantos meses sua família manteria os gastos essenciais utilizando apenas as reservas.',
    },
    {
      id: 'ind_carga_impostos',
      nome: 'Carga financeira de impostos',
      valorFormatado: formatPercent(tax.cargaFinanceiraPct),
      valorNumerico: tax.cargaFinanceiraPct,
      status: 'neutro',
      formula: 'Impostos pagos cadastrados (sem FGTS) ÷ Renda total do período',
      explicacao:
        'Reflete apenas os tributos informados pelo usuário no sistema, sem caráter de apuração fiscal oficial.',
    },
    {
      id: 'ind_orcado_realizado',
      nome: 'Orçado versus realizado',
      valorFormatado: formatPercent(dash.orcamentoConsumidoPct),
      valorNumerico: dash.orcamentoConsumidoPct,
      status:
        dash.orcamentoConsumidoPct <= 80
          ? 'positivo'
          : dash.orcamentoConsumidoPct <= 100
          ? 'atencao'
          : 'critico',
      formula: 'Despesas realizadas ÷ Orçamento planejado do mês',
      explicacao:
        'Acompanha a execução do orçamento mensal: Azul (controlado), Atenção (>80%) ou Ultrapassado (>100%).',
    },
    {
      id: 'ind_patrimonio',
      nome: 'Patrimônio líquido atual',
      valorFormatado: formatBRL(patrimony.patrimonioLiquido),
      valorNumerico: patrimony.patrimonioLiquido,
      status: patrimony.patrimonioLiquido >= 0 ? 'positivo' : 'critico',
      formula: '(Saldos + Investimentos + Bens) − (Dívidas + Faturas abertas)',
      explicacao:
        'Visão consolidada da riqueza familiar líquida após descontar todas as obrigações financeiras.',
    },
  ];
}

export function computeAlerts(
  data: WorkspaceData,
  competencia: string,
  ano: number,
  referenceDateISO = '2027-03-15'
): ComputedAlert[] {
  const alerts: ComputedAlert[] = [];
  const refTime = new Date(referenceDateISO).getTime();
  const threeDaysMs = 5 * 24 * 60 * 60 * 1000;

  // 1. Contas vencidas e próximas do vencimento
  for (const tx of data.transactions) {
    if (tx.situacao === 'vencido') {
      alerts.push({
        id: `al_vencida_${tx.id}`,
        nivel: 'critico',
        categoria: 'Contas a Pagar',
        titulo: `Conta vencida: ${tx.descricao}`,
        descricao: `Vencimento em ${formatDateBR(tx.dataVencimento)} no valor de ${formatBRL(tx.valor)}.`,
        acaoSugerida: 'Registrar pagamento ou atualizar vencimento',
        targetTab: 'transacoes',
      });
    } else if (tx.situacao === 'pendente' && EXPENSE_TYPES.has(tx.tipo)) {
      const dueTime = new Date(tx.dataVencimento).getTime();
      if (dueTime >= refTime && dueTime - refTime <= threeDaysMs) {
        alerts.push({
          id: `al_prox_${tx.id}`,
          nivel: 'atencao',
          categoria: 'Vencimento Próximo',
          titulo: `Conta próxima do vencimento: ${tx.descricao}`,
          descricao: `Vence em ${formatDateBR(tx.dataVencimento)} (${formatBRL(tx.valor)}).`,
          targetTab: 'transacoes',
        });
      }
    }
  }

  // 2. Cartões próximos do limite ou fechamento
  const cards = computeCardSummaries(data, competencia);
  const refDay = new Date(referenceDateISO).getDate();
  for (const cs of cards) {
    if (cs.percentualUso >= 80) {
      alerts.push({
        id: `al_card_lim_${cs.card.id}`,
        nivel: cs.percentualUso >= 95 ? 'critico' : 'atencao',
        categoria: 'Cartão de Crédito',
        titulo: `${cs.card.nome} com ${formatPercent(cs.percentualUso)} do limite utilizado`,
        descricao: `Limite disponível atual de ${formatBRL(cs.limiteDisponivel)} de ${formatBRL(cs.card.limiteTotal)}.`,
        targetTab: 'contas_cartoes',
      });
    }
    const diffClose = cs.card.diaFechamento - refDay;
    if (diffClose >= 0 && diffClose <= 4) {
      alerts.push({
        id: `al_card_close_${cs.card.id}`,
        nivel: 'azul',
        categoria: 'Fechamento de Fatura',
        titulo: `Fatura do ${cs.card.nome} fecha dia ${cs.card.diaFechamento}`,
        descricao: `Fatura atual acumulada em ${formatBRL(cs.faturaAtual)}.`,
        targetTab: 'contas_cartoes',
      });
    }
  }

  // 3. Orçamento próximo ou acima do limite
  const breakdown = computeCategoryBreakdown(data, competencia);
  const budgets = data.budgets.filter(
    (b) => b.anoCalendario === ano && b.mes === competencia && b.cenario === 'realista'
  );
  for (const b of budgets) {
    const cat = data.categories.find((c) => c.id === b.categoriaId);
    const realized = breakdown.find((x) => x.category.id === b.categoriaId)?.realized || 0;
    if (b.valorOrcado > 0) {
      const pct = (realized / b.valorOrcado) * 100;
      if (pct >= 100) {
        alerts.push({
          id: `al_orc_over_${b.categoriaId}`,
          nivel: 'critico',
          categoria: 'Orçamento',
          titulo: `Orçamento ultrapassado em ${cat?.nome || 'Categoria'}`,
          descricao: `Realizado ${formatBRL(realized)} contra ${formatBRL(b.valorOrcado)} orçado (${formatPercent(pct)}).`,
          targetTab: 'orcamento_metas',
        });
      } else if (pct >= 80) {
        alerts.push({
          id: `al_orc_warn_${b.categoriaId}`,
          nivel: 'atencao',
          categoria: 'Orçamento',
          titulo: `Orçamento próximo do limite em ${cat?.nome || 'Categoria'}`,
          descricao: `Você já consumiu ${formatPercent(pct)} (${formatBRL(realized)} de ${formatBRL(b.valorOrcado)}).`,
          targetTab: 'orcamento_metas',
        });
      }
    }
  }

  // 4. Impostos próximos ou vencidos
  for (const tax of data.taxes.filter((t) => t.anoCalendario === ano && !t.encargoEmpregador)) {
    if (tax.situacao === 'vencido') {
      alerts.push({
        id: `al_tax_over_${tax.id}`,
        nivel: 'critico',
        categoria: 'Meus Impostos',
        titulo: `Imposto vencido: ${tax.tipo} — ${tax.descricao}`,
        descricao: `Vencimento em ${formatDateBR(tax.dataVencimento)} (${formatBRL(tax.valorOriginal)}).`,
        targetTab: 'impostos',
      });
    } else if (tax.situacao === 'pendente') {
      const dueTime = new Date(tax.dataVencimento).getTime();
      if (dueTime >= refTime && dueTime - refTime <= 10 * 24 * 60 * 60 * 1000) {
        alerts.push({
          id: `al_tax_due_${tax.id}`,
          nivel: 'atencao',
          categoria: 'Meus Impostos',
          titulo: `Imposto próximo do vencimento: ${tax.tipo}`,
          descricao: `${tax.descricao} vence em ${formatDateBR(tax.dataVencimento)} (${formatBRL(tax.valorOriginal)}).`,
          targetTab: 'impostos',
        });
      }
    }
  }

  // 5. Documentos IRPF pendentes ou sem CPF/CNPJ
  for (const ir of data.irpfExpenses.filter((e) => e.anoCalendario === ano)) {
    if (!isValidCpfOrCnpjFormat(ir.cpfCnpj)) {
      alerts.push({
        id: `al_ir_cpf_${ir.id}`,
        nivel: 'critico',
        categoria: 'Organizador IRPF',
        titulo: `Recibo sem CPF ou CNPJ: ${ir.nomePrestador}`,
        descricao: `Despesa de ${formatBRL(ir.valorPago)} em ${formatDateBR(ir.dataPagamento)} precisa de CPF/CNPJ para conferência fiscal.`,
        targetTab: 'irpf',
      });
    } else if (ir.situacaoDocumentacao !== 'completo') {
      alerts.push({
        id: `al_ir_doc_${ir.id}`,
        nivel: 'atencao',
        categoria: 'Organizador IRPF',
        titulo: `Comprovante pendente no IRPF: ${ir.nomePrestador}`,
        descricao: `Documentação marcada como "${ir.situacaoDocumentacao}" para ${ir.descricaoServico}.`,
        targetTab: 'irpf',
      });
    }
  }

  // 6. Possível lançamento duplicado no mês
  const seen = new Map<string, Transaction>();
  for (const tx of getMonthTransactions(data.transactions, competencia)) {
    const key = `${tx.descricao.trim().toLowerCase()}|${tx.valor.toFixed(2)}|${tx.dataCompra}`;
    if (seen.has(key)) {
      alerts.push({
        id: `al_dup_${tx.id}`,
        nivel: 'atencao',
        categoria: 'Integridade de Dados',
        titulo: `Possível lançamento duplicado: ${tx.descricao}`,
        descricao: `Há dois lançamentos de ${formatBRL(tx.valor)} na data ${formatDateBR(tx.dataCompra)}.`,
        targetTab: 'transacoes',
      });
    } else {
      seen.set(key, tx);
    }
  }

  // 7. Metas atrasadas (ritmo abaixo do necessário)
  for (const g of data.goals) {
    const remaining = Math.max(0, g.valorAlvo - g.valorAtual);
    if (remaining > 0) {
      const monthsLeft = Math.max(
        1,
        Math.round(
          (new Date(g.dataAlvo).getTime() - refTime) / (30 * 24 * 60 * 60 * 1000)
        )
      );
      const neededPerMonth = remaining / monthsLeft;
      if (g.aporteMensalPlanejado < neededPerMonth * 0.9) {
        alerts.push({
          id: `al_goal_${g.id}`,
          nivel: 'atencao',
          categoria: 'Metas Financeiras',
          titulo: `Meta em ritmo abaixo do alvo: ${g.nome}`,
          descricao: `Aporte planejado de ${formatBRL(g.aporteMensalPlanejado)}/mês; necessário ${formatBRL(neededPerMonth)}/mês para atingir até ${formatDateBR(g.dataAlvo)}.`,
          targetTab: 'orcamento_metas',
        });
      }
    }
  }

  return alerts;
}

export function computeAssistantInsights(
  data: WorkspaceData,
  competencia: string,
  ano: number
): AssistantInsight[] {
  const insights: AssistantInsight[] = [];
  const dash = computeDashboardSummary(data, competencia);
  const tax = computeTaxSummary(data, ano, competencia);
  const irpf = computeIrpfSummary(data.irpfExpenses, ano);
  const indicators = computeIndicators(data, competencia, ano);
  const reservaInd = indicators.find((i) => i.id === 'ind_reserva');

  // Comparar alimentação ou maior categoria com média dos meses anteriores do ano
  const breakdown = computeCategoryBreakdown(data, competencia);
  const currentMonthIdx = Number(competencia.split('-')[1]) || 3;
  if (breakdown.length > 0 && currentMonthIdx > 1) {
    const topCat = breakdown[0];
    let prevSum = 0;
    let prevCount = 0;
    for (let m = 1; m < currentMonthIdx; m++) {
      const compPrev = `${ano}-${String(m).padStart(2, '0')}`;
      const prevRealized =
        computeCategoryBreakdown(data, compPrev).find(
          (c) => c.category.id === topCat.category.id
        )?.realized || 0;
      if (prevRealized > 0) {
        prevSum += prevRealized;
        prevCount++;
      }
    }
    if (prevCount > 0) {
      const avg = prevSum / prevCount;
      const diffPct = ((topCat.realized - avg) / avg) * 100;
      if (Math.abs(diffPct) >= 8) {
        insights.push({
          id: 'ins_top_cat_trend',
          tipo: 'Informação apurada',
          severidade: diffPct > 0 ? 'atencao' : 'positivo',
          titulo: `Variação em ${topCat.category.nome}`,
          mensagem: `Suas despesas com ${topCat.category.nome.toLowerCase()} ${
            diffPct > 0 ? 'aumentaram' : 'reduziram'
          } ${formatPercent(Math.abs(diffPct), 0)} em relação à média dos últimos ${prevCount} meses registrados.`,
        });
      }
    }
  }

  // Reserva de emergência
  if (reservaInd) {
    insights.push({
      id: 'ins_reserva',
      tipo: 'Projeção',
      severidade: reservaInd.valorNumerico >= 4 ? 'positivo' : 'atencao',
      titulo: 'Cobertura da reserva de emergência',
      mensagem: `Sua reserva atual cobre aproximadamente ${reservaInd.valorFormatado} das despesas essenciais estimadas.`,
    });
  }

  // Orçamento comprometido
  if (dash.orcamentoTotalMes > 0) {
    insights.push({
      id: 'ins_orcamento',
      tipo: 'Informação apurada',
      severidade:
        dash.orcamentoConsumidoPct > 100
          ? 'alerta'
          : dash.orcamentoConsumidoPct > 80
          ? 'atencao'
          : 'positivo',
      titulo: 'Execução do orçamento mensal',
      mensagem: `Você já comprometeu ${formatPercent(dash.orcamentoConsumidoPct, 0)} do orçamento mensal planejado (${formatBRL(dash.orcamentoConsumidoMes)} de ${formatBRL(dash.orcamentoTotalMes)}).`,
    });
  }

  // Projeção de resultado mensal
  insights.push({
    id: 'ins_proj_mes',
    tipo: 'Projeção',
    severidade: dash.resultadoMensal >= 0 ? 'positivo' : 'alerta',
    titulo: 'Projeção de fechamento do mês',
    mensagem:
      dash.resultadoMensal >= 0
        ? `Mantendo os lançamentos atuais, o fechamento do mês projeta superávit de ${formatBRL(dash.resultadoMensal)}.`
        : `Mantendo o ritmo atual, seu resultado projetado no final do mês será negativo em ${formatBRL(Math.abs(dash.resultadoMensal))}.`,
  });

  // Juros e multas de impostos
  if (tax.jurosMultasAno > 0) {
    insights.push({
      id: 'ins_juros_impostos',
      tipo: 'Recomendação',
      severidade: 'atencao',
      titulo: 'Juros e multas tributárias identificados',
      mensagem: `Foram registrados ${formatBRL(tax.jurosMultasAno)} em juros e multas de impostos em ${ano}. Ative alertas antecipados no calendário de vencimentos para evitar custos extras.`,
    });
  }

  // Documentos pendentes no IRPF
  if (irpf.docsPendentes > 0 || irpf.semCpfCnpjCount > 0) {
    insights.push({
      id: 'ins_irpf_docs',
      tipo: 'Validação profissional necessária',
      severidade: 'atencao',
      titulo: 'Pendências documentais no Organizador do IRPF',
      mensagem: `Existem ${irpf.docsPendentes} documento(s) pendente(s) e ${irpf.semCpfCnpjCount} lançamento(s) sem CPF/CNPJ válido no organizador de ${ano}. A dedutibilidade final depende das regras vigentes da Receita Federal e de conferência contábil.`,
    });
  }

  return insights;
}
