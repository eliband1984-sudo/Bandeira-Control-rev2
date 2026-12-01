import React from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CreditCard as CreditCardIcon,
  FileCheck2,
  PiggyBank,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { NavTab, WorkspaceData } from '../types/finance';
import {
  computeAlerts,
  computeAssistantInsights,
  computeCardSummaries,
  computeCategoryBreakdown,
  computeDashboardSummary,
  computeIrpfSummary,
  computeMonthlySeries,
  computePatrimony,
  computeTaxSummary,
} from '../utils/calculations';
import { formatBRL, formatDateBR, formatMonthYearBR, formatPercent } from '../utils/formatters';
import { CategoryDonutChart, MonthlyCashflowChart } from './Charts';

interface DashboardViewProps {
  workspace: WorkspaceData;
  competencia: string;
  ano: number;
  onNavigate: (tab: NavTab) => void;
  onOpenNewTransaction: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  workspace,
  competencia,
  ano,
  onNavigate,
  onOpenNewTransaction,
}) => {
  const summary = computeDashboardSummary(workspace, competencia, 'realista');
  const monthlySeries = computeMonthlySeries(workspace, ano);
  const categoryBreakdown = computeCategoryBreakdown(workspace, competencia);
  const alerts = computeAlerts(workspace, competencia, ano);
  const insights = computeAssistantInsights(workspace, competencia, ano);
  const cards = computeCardSummaries(workspace, competencia);
  const patrimony = computePatrimony(workspace, competencia);
  const taxSummary = computeTaxSummary(workspace, ano, competencia);
  const irpfSummary = computeIrpfSummary(workspace.irpfExpenses, ano);

  const upcomingPayables = workspace.transactions
    .filter(
      (t) =>
        (t.situacao === 'pendente' || t.situacao === 'vencido') &&
        (t.tipo === 'despesa' || t.tipo === 'imposto' || t.tipo === 'financiamento' || t.tipo === 'emprestimo')
    )
    .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Cabeçalho contextual */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Visão Geral — {formatMonthYearBR(competencia)}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Modo {workspace.profile.modoGestao === 'familiar' ? 'Familiar' : 'Individual'} · Exercício {ano} · Patrimônio líquido de{' '}
            <span className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">
              {formatBRL(patrimony.patrimonioLiquido)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('irpf')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Organizador IRPF ({irpfSummary.docsPendentes} pendentes)
          </button>
          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Lançamento</span>
          </button>
        </div>
      </div>

      {/* 7 KPIs Principais solicitados */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Saldo financeiro atual</span>
            <Wallet className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatBRL(summary.saldoAtual)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Soma de {workspace.accounts.filter((a) => a.ativa).length} contas e reservas ativas
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Receitas do mês</span>
            <ArrowUpRight className="w-4 h-4 text-green-600 dark:text-green-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-green-700 dark:text-green-400">
            {formatBRL(summary.receitasMes)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Competência {formatMonthYearBR(competencia)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Despesas líquidas do mês</span>
            <ArrowDownRight className="w-4 h-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-red-600 dark:text-red-400">
            {formatBRL(summary.despesasMes)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Renda comprometida: <span className="font-mono-num font-semibold">{formatPercent(summary.rendaComprometidaPct)}</span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Resultado mensal</span>
            <PiggyBank className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <p
            className={`mt-2 font-mono-num text-2xl font-bold ${
              summary.resultadoMensal >= 0
                ? 'text-green-700 dark:text-green-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatBRL(summary.resultadoMensal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Taxa de poupança: <span className="font-mono-num font-semibold">{formatPercent(summary.taxaPoupancaPct)}</span>
          </p>
        </div>
      </section>

      {/* Faixa secundária: Orçamento disponível + Impostos + Cartões */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => onNavigate('orcamento_metas')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 cursor-pointer hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Orçamento disponível no mês</span>
            <span className="font-mono-num font-semibold text-blue-700 dark:text-blue-400">
              {formatPercent(summary.orcamentoConsumidoPct)} usado
            </span>
          </div>
          <p
            className={`mt-1.5 font-mono-num text-lg font-bold ${
              summary.orcamentoDisponivelMes >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatBRL(summary.orcamentoDisponivelMes)}
          </p>
          <div className="mt-2 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                summary.orcamentoConsumidoPct > 100
                  ? 'bg-red-600'
                  : summary.orcamentoConsumidoPct > 80
                  ? 'bg-amber-500'
                  : 'bg-blue-700'
              }`}
              style={{ width: `${Math.min(100, summary.orcamentoConsumidoPct)}%` }}
            />
          </div>
        </div>

        <div
          onClick={() => onNavigate('impostos')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 cursor-pointer hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Impostos pagos em {ano} (sem FGTS)</span>
            <FileCheck2 className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-1.5 font-mono-num text-lg font-bold text-slate-900 dark:text-white">
            {formatBRL(taxSummary.pagosAno)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Carga tributária cadastrada: <span className="font-mono-num font-semibold">{formatPercent(taxSummary.cargaFinanceiraPct)}</span>
          </p>
        </div>

        <div
          onClick={() => onNavigate('contas_cartoes')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 cursor-pointer hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Faturas atuais nos cartões</span>
            <CreditCardIcon className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-1.5 font-mono-num text-lg font-bold text-slate-900 dark:text-white">
            {formatBRL(cards.reduce((a, c) => a + c.faturaAtual, 0))}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Parcelas futuras: <span className="font-mono-num font-semibold">{formatBRL(cards.reduce((a, c) => a + c.proximasFaturas, 0))}</span>
          </p>
        </div>
      </section>

      {/* Gráficos Principais */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Fluxo de Caixa Mensal ({ano})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Passe o cursor sobre os meses para comparar receitas, despesas e resultado.
              </p>
            </div>
          </div>
          <MonthlyCashflowChart data={monthlySeries} />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Despesas por Categoria
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Distribuição de {formatMonthYearBR(competencia)} (inclui rateios).
              </p>
            </div>
          </div>
          <CategoryDonutChart
            items={categoryBreakdown.map((c) => ({
              id: c.category.id,
              nome: c.category.nome,
              cor: c.category.cor,
              realized: c.realized,
              pct: c.pct,
            }))}
          />
        </div>
      </section>

      {/* Contas a Vencer + Assistente Financeiro + Alertas */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Contas a Vencer
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transacoes')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              Ver todas
            </button>
          </div>

          {upcomingPayables.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              Nenhuma conta pendente ou vencida.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingPayables.map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {tx.descricao}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Vencimento {formatDateBR(tx.dataVencimento)} ·{' '}
                      <span className={tx.situacao === 'vencido' ? 'text-red-600 font-semibold' : ''}>
                        {tx.situacao === 'vencido' ? 'Vencida' : 'Pendente'}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-slate-900 dark:text-white shrink-0">
                    {formatBRL(tx.valor)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Assistente Financeiro
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('assistente')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              Explorar análises
            </button>
          </div>
          <div className="space-y-3">
            {insights.slice(0, 3).map((ins) => (
              <div
                key={ins.id}
                className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
              >
                <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                  {ins.tipo} · {ins.titulo}
                </div>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {ins.mensagem}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
              Alertas Prioritários ({alerts.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('alertas')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              Abrir central
            </button>
          </div>
          <div className="space-y-2.5">
            {alerts.slice(0, 4).map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => al.targetTab && onNavigate(al.targetTab)}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      al.nivel === 'critico'
                        ? 'text-red-600 dark:text-red-400'
                        : al.nivel === 'atencao'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-blue-700 dark:text-blue-400'
                    }`}
                  >
                    {al.titulo}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  {al.descricao}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
