import React, { useState } from 'react';
import { Download, Info, Printer } from 'lucide-react';
import type { WorkspaceData } from '../types/finance';
import {
  computeCardSummaries,
  computeCategoryBreakdown,
  computeIndicators,
  computeIrpfSummary,
  computeMonthlySeries,
  computePatrimony,
  computeTaxSummary,
} from '../utils/calculations';
import { formatBRL, formatDateBR, formatMonthYearBR, formatPercent } from '../utils/formatters';
import { exportToCSV, exportToExcelHTML, LEGAL_REPORT_DISCLAIMER } from '../utils/exporters';
import { CategoryDonutChart, MonthlyCashflowChart } from './Charts';

type ReportType =
  | 'fluxo_caixa'
  | 'por_categoria'
  | 'por_membro'
  | 'orcado_realizado'
  | 'cartoes_parcelados'
  | 'impostos_pagos'
  | 'irpf_dedutivel'
  | 'patrimonio_metas';

export const ReportsView: React.FC<{
  workspace: WorkspaceData;
  competencia: string;
  ano: number;
}> = ({ workspace, competencia, ano }) => {
  const [reportType, setReportType] = useState<ReportType>('fluxo_caixa');

  const monthlySeries = computeMonthlySeries(workspace, ano);
  const categoryBreakdown = computeCategoryBreakdown(workspace, competencia);
  const cardSummaries = computeCardSummaries(workspace, competencia);
  const taxSummary = computeTaxSummary(workspace, ano, competencia);
  const irpfSummary = computeIrpfSummary(workspace.irpfExpenses, ano);
  const patrimony = computePatrimony(workspace, competencia);

  const parcelados = workspace.transactions.filter(
    (t) => t.parcelado && t.situacao !== 'cancelado'
  );

  const memberSpend = workspace.familyMembers.map((m) => {
    const total = workspace.transactions
      .filter(
        (t) =>
          t.competencia === competencia &&
          t.membroFamiliaId === m.id &&
          (t.tipo === 'despesa' || t.tipo === 'financiamento' || t.tipo === 'imposto') &&
          t.situacao !== 'cancelado'
      )
      .reduce((acc, t) => acc + t.valor, 0);
    return { member: m, total };
  });

  const getReportExportData = (): {
    title: string;
    headers: string[];
    rows: Array<Array<string | number>>;
  } => {
    switch (reportType) {
      case 'fluxo_caixa':
        return {
          title: `Fluxo de Caixa ${ano}`,
          headers: ['Mês', 'Receitas', 'Despesas', 'Investimentos', 'Resultado'],
          rows: monthlySeries.map((m) => [
            m.label,
            formatBRL(m.receitas),
            formatBRL(m.despesas),
            formatBRL(m.investimentos),
            formatBRL(m.resultado),
          ]),
        };
      case 'por_categoria':
        return {
          title: `Despesas por Categoria (${formatMonthYearBR(competencia)})`,
          headers: ['Categoria', 'Realizado', 'Participação (%)'],
          rows: categoryBreakdown.map((c) => [
            c.category.nome,
            formatBRL(c.realized),
            formatPercent(c.pct),
          ]),
        };
      case 'por_membro':
        return {
          title: `Despesas por Membro da Família (${formatMonthYearBR(competencia)})`,
          headers: ['Membro', 'Papel', 'Total Despesas'],
          rows: memberSpend.map((m) => [m.member.nome, m.member.papel, formatBRL(m.total)]),
        };
      case 'orcado_realizado':
        return {
          title: `Orçado vs Realizado (${formatMonthYearBR(competencia)})`,
          headers: ['Categoria', 'Orçado', 'Realizado', 'Diferença'],
          rows: workspace.budgets
            .filter((b) => b.mes === competencia && b.cenario === 'realista')
            .map((b) => {
              const cat = workspace.categories.find((c) => c.id === b.categoriaId)?.nome || '—';
              const real =
                categoryBreakdown.find((c) => c.category.id === b.categoriaId)?.realized || 0;
              return [cat, formatBRL(b.valorOrcado), formatBRL(real), formatBRL(b.valorOrcado - real)];
            }),
        };
      case 'cartoes_parcelados':
        return {
          title: `Cartões e Compras Parceladas (${formatMonthYearBR(competencia)})`,
          headers: ['Descrição', 'Parcela', 'Competência', 'Vencimento', 'Valor'],
          rows: parcelados.map((p) => [
            p.descricao,
            `${p.parcelaAtual || 1}/${p.totalParcelas || 1}`,
            formatMonthYearBR(p.competencia),
            formatDateBR(p.dataVencimento),
            formatBRL(p.valor),
          ]),
        };
      case 'impostos_pagos':
        return {
          title: `Meus Impostos ${ano} (sem FGTS)`,
          headers: ['Tipo', 'Esfera', 'Descrição', 'Vencimento', 'Situação', 'Valor'],
          rows: workspace.taxes
            .filter((t) => t.anoCalendario === ano && !t.encargoEmpregador)
            .map((t) => [
              t.tipo,
              t.esfera,
              t.descricao,
              formatDateBR(t.dataVencimento),
              t.situacao,
              formatBRL(t.valorOriginal + t.jurosMultas),
            ]),
        };
      case 'irpf_dedutivel':
        return {
          title: `Organizador IRPF ${ano}`,
          headers: ['Categoria', 'Prestador', 'Beneficiário', 'Bruto', 'Reembolsado', 'Líquido', 'Classificação'],
          rows: workspace.irpfExpenses
            .filter((e) => e.anoCalendario === ano)
            .map((e) => [
              e.categoria,
              e.nomePrestador,
              e.nomeBeneficiario,
              formatBRL(e.valorPago),
              formatBRL(e.valorReembolsado),
              formatBRL(e.valorLiquido),
              e.classificacaoPreliminar,
            ]),
        };
      case 'patrimonio_metas':
        return {
          title: `Patrimônio e Metas ${ano}`,
          headers: ['Item', 'Tipo', 'Valor'],
          rows: [
            ['Total de Ativos (Saldos + Investimentos + Bens)', 'Ativo', formatBRL(patrimony.totalAtivos)],
            ['Total de Passivos (Dívidas + Faturas)', 'Passivo', formatBRL(patrimony.totalPassivos)],
            ['Patrimônio Líquido', 'Consolidado', formatBRL(patrimony.patrimonioLiquido)],
            ...workspace.goals.map((g) => [`Meta: ${g.nome}`, 'Meta', `${formatBRL(g.valorAtual)} / ${formatBRL(g.valorAlvo)}`]),
          ],
        };
    }
  };

  const exportInfo = getReportExportData();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Relatórios Interativos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Análises comparativas com exportação em CSV, Excel e impressão.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportToCSV(`relatorio_${reportType}_${ano}`, exportInfo.headers, exportInfo.rows)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportToExcelHTML(`relatorio_${reportType}_${ano}`, exportInfo.title, exportInfo.headers, exportInfo.rows)
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimir
          </button>
        </div>
      </div>

      {/* Seletor de Relatório */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 dark:bg-slate-800 rounded-xl no-print">
        {(
          [
            ['fluxo_caixa', 'Fluxo de Caixa'],
            ['por_categoria', 'Por Categoria'],
            ['por_membro', 'Por Membro'],
            ['orcado_realizado', 'Orçado vs Realizado'],
            ['cartoes_parcelados', 'Cartões e Parcelas'],
            ['impostos_pagos', 'Impostos Pagos'],
            ['irpf_dedutivel', 'Organizador IRPF'],
            ['patrimonio_metas', 'Patrimônio e Metas'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setReportType(id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              reportType === id
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Aviso obrigatório no relatório */}
      <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
        <Info className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
        <span>{LEGAL_REPORT_DISCLAIMER}</span>
      </div>

      {/* Gráfico contextual */}
      {reportType === 'fluxo_caixa' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Comparativo Mensal — {ano}
          </h2>
          <MonthlyCashflowChart data={monthlySeries} />
        </div>
      )}

      {reportType === 'por_categoria' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Despesas por Categoria — {formatMonthYearBR(competencia)}
          </h2>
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
      )}

      {reportType === 'cartoes_parcelados' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {cardSummaries.map((cs) => (
            <div
              key={cs.card.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{cs.card.nome}</p>
                <p className="text-slate-500">Uso: {formatPercent(cs.percentualUso)}</p>
              </div>
              <div className="text-right font-mono-num">
                <p className="font-bold text-red-600">Atual: {formatBRL(cs.faturaAtual)}</p>
                <p className="text-slate-500">Futuras: {formatBRL(cs.proximasFaturas)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {reportType === 'impostos_pagos' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <span className="text-slate-500">Total pago (sem FGTS)</span>
            <p className="font-mono-num text-lg font-bold text-slate-900 dark:text-white mt-1">
              {formatBRL(taxSummary.pagosAno)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <span className="text-slate-500">Carga financeira cadastrada</span>
            <p className="font-mono-num text-lg font-bold text-blue-700 dark:text-blue-400 mt-1">
              {formatPercent(taxSummary.cargaFinanceiraPct)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <span className="text-slate-500">FGTS empregador (separado)</span>
            <p className="font-mono-num text-lg font-bold text-green-700 dark:text-green-400 mt-1">
              {formatBRL(taxSummary.fgtsDepositosAno)}
            </p>
          </div>
        </div>
      )}

      {reportType === 'irpf_dedutivel' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <span className="text-slate-500">Valor Bruto</span>
            <p className="font-mono-num text-lg font-bold text-slate-900 dark:text-white mt-1">
              {formatBRL(irpfSummary.valorBruto)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <span className="text-slate-500">Reembolsos Recebidos</span>
            <p className="font-mono-num text-lg font-bold text-amber-600 mt-1">
              {formatBRL(irpfSummary.valorReembolsado)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <span className="text-slate-500">Valor Líquido Suportado</span>
            <p className="font-mono-num text-lg font-bold text-blue-700 dark:text-blue-400 mt-1">
              {formatBRL(irpfSummary.valorLiquido)}
            </p>
          </div>
        </div>
      )}

      {/* Tabela detalhada do relatório */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            {exportInfo.title}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40">
                {exportInfo.headers.map((h) => (
                  <th key={h} className="py-2.5 px-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {exportInfo.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`py-2.5 px-4 ${
                        String(cell).includes('R$') || String(cell).includes('%')
                          ? 'font-mono-num font-semibold'
                          : ''
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const IndicatorsView: React.FC<{
  workspace: WorkspaceData;
  competencia: string;
  ano: number;
}> = ({ workspace, competencia, ano }) => {
  const indicators = computeIndicators(workspace, competencia, ano);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Indicadores Financeiros — {formatMonthYearBR(competencia)}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Cada indicador apresenta a fórmula aplicada e uma explicação didática para apoiar suas decisões.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {indicators.map((ind) => (
          <div
            key={ind.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {ind.nome}
                </h2>
                <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  Fórmula: {ind.formula}
                </p>
              </div>
              <span
                className={`font-mono-num text-xl font-bold shrink-0 ${
                  ind.status === 'positivo'
                    ? 'text-green-700 dark:text-green-400'
                    : ind.status === 'critico'
                    ? 'text-red-600 dark:text-red-400'
                    : ind.status === 'atencao'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-blue-700 dark:text-blue-400'
                }`}
              >
                {ind.valorFormatado}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {ind.explicacao}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
