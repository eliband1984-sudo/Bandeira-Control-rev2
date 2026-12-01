import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Paperclip,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Transaction, TransactionStatus, TransactionType, WorkspaceData } from '../types/finance';
import { formatBRL, formatDateBR, formatMonthYearBR } from '../utils/formatters';
import { exportToCSV, exportToExcelHTML } from '../utils/exporters';

interface TransactionsViewProps {
  workspace: WorkspaceData;
  competencia: string;
  onOpenNew: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (txId: string) => void;
  onMarkPaid: (txId: string) => void;
}

const TIPO_LABEL: Record<TransactionType, string> = {
  receita: 'Receita',
  despesa: 'Despesa',
  transferencia: 'Transferência',
  pagamento_cartao: 'Pagamento Cartão',
  imposto: 'Imposto',
  investimento: 'Investimento',
  reembolso: 'Reembolso',
  financiamento: 'Financiamento',
  emprestimo: 'Empréstimo',
};

const SITUACAO_LABEL: Record<TransactionStatus, string> = {
  pago: 'Pago',
  pendente: 'Pendente',
  previsto: 'Previsto',
  vencido: 'Vencido',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
};

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  workspace,
  competencia,
  onOpenNew,
  onEdit,
  onDelete,
  onMarkPaid,
}) => {
  const [search, setSearch] = useState('');
  const [filterMonth, setFilterMonth] = useState<string>(competencia);
  const [filterType, setFilterType] = useState<string>('todos');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [filterCategory, setFilterCategory] = useState<string>('todas');
  const [filterMember, setFilterMember] = useState<string>('todos');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.transactions
      .filter((tx) => {
        if (filterMonth && filterMonth !== 'todos' && tx.competencia !== filterMonth) return false;
        if (filterType !== 'todos' && tx.tipo !== filterType) return false;
        if (filterStatus !== 'todos' && tx.situacao !== filterStatus) return false;
        if (filterCategory !== 'todas') {
          const inMain = tx.categoriaId === filterCategory;
          const inSplit = tx.rateio?.some((r) => r.categoriaId === filterCategory);
          if (!inMain && !inSplit) return false;
        }
        if (filterMember !== 'todos' && tx.membroFamiliaId !== filterMember) return false;
        if (q) {
          const hay = [
            tx.descricao,
            tx.favorecido || '',
            tx.observacoes || '',
            tx.tags.join(' '),
            tx.numeroDocumento || '',
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.dataVencimento.localeCompare(a.dataVencimento));
  }, [workspace.transactions, search, filterMonth, filterType, filterStatus, filterCategory, filterMember]);

  const totalEntradas = filtered
    .filter((t) => (t.tipo === 'receita' || t.tipo === 'reembolso') && t.situacao !== 'cancelado')
    .reduce((acc, t) => acc + t.valor, 0);

  const totalSaidas = filtered
    .filter(
      (t) =>
        (t.tipo === 'despesa' || t.tipo === 'imposto' || t.tipo === 'financiamento' || t.tipo === 'emprestimo') &&
        t.situacao !== 'cancelado' &&
        t.situacao !== 'reembolsado'
    )
    .reduce((acc, t) => acc + t.valor, 0);

  const getCategoryName = (id: string) =>
    workspace.categories.find((c) => c.id === id)?.nome || 'Sem categoria';

  const getAccountOrCardName = (tx: Transaction) => {
    if (tx.cartaoId) {
      const c = workspace.creditCards.find((x) => x.id === tx.cartaoId);
      return c ? c.nome : 'Cartão';
    }
    if (tx.contaId) {
      const a = workspace.accounts.find((x) => x.id === tx.contaId);
      return a ? a.nome : 'Conta';
    }
    return '—';
  };

  const handleExportCSV = () => {
    exportToCSV(
      `bandeira_control_transacoes_${filterMonth || '2027'}`,
      ['Descrição', 'Tipo', 'Categoria', 'Competência', 'Vencimento', 'Situação', 'Conta/Cartão', 'Valor (R$)'],
      filtered.map((t) => [
        t.descricao,
        TIPO_LABEL[t.tipo],
        getCategoryName(t.categoriaId),
        formatMonthYearBR(t.competencia),
        formatDateBR(t.dataVencimento),
        SITUACAO_LABEL[t.situacao],
        getAccountOrCardName(t),
        t.valor.toFixed(2).replace('.', ','),
      ])
    );
  };

  const handleExportExcel = () => {
    exportToExcelHTML(
      `bandeira_control_transacoes_${filterMonth || '2027'}`,
      `Lançamentos Financeiros (${filterMonth === 'todos' ? 'Todos os meses' : formatMonthYearBR(filterMonth)})`,
      ['Descrição', 'Tipo', 'Categoria', 'Competência', 'Vencimento', 'Situação', 'Conta/Cartão', 'Valor'],
      filtered.map((t) => [
        t.descricao,
        TIPO_LABEL[t.tipo],
        getCategoryName(t.categoriaId),
        formatMonthYearBR(t.competencia),
        formatDateBR(t.dataVencimento),
        SITUACAO_LABEL[t.situacao],
        getAccountOrCardName(t),
        formatBRL(t.valor),
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Lançamentos Financeiros
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Controle receitas, despesas, transferências, parcelamentos e rateios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={onOpenNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Novo Lançamento
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar descrição, favorecido, tag ou documento..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="month"
            value={filterMonth === 'todos' ? '' : filterMonth}
            onChange={(e) => setFilterMonth(e.target.value || 'todos')}
            className="flex-1 px-2.5 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          {filterMonth !== 'todos' && (
            <button
              type="button"
              onClick={() => setFilterMonth('todos')}
              className="px-2 py-2 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Todos
            </button>
          )}
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
        >
          <option value="todos">Todos os tipos</option>
          {Object.entries(TIPO_LABEL).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
        >
          <option value="todos">Todas as situações</option>
          {Object.entries(SITUACAO_LABEL).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
        >
          <option value="todas">Todas categorias</option>
          {workspace.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>

        {workspace.familyMembers.length > 1 && (
          <select
            value={filterMember}
            onChange={(e) => setFilterMember(e.target.value)}
            className="sm:col-span-2 lg:col-span-2 px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="todos">Todos os membros da família</option>
            {workspace.familyMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome} ({m.papel})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Resumo dos resultados filtrados */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
        <span className="text-slate-600 dark:text-slate-400">
          Exibindo <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> lançamento(s)
        </span>
        <div className="flex flex-wrap items-center gap-6 font-mono-num">
          <span className="text-green-700 dark:text-green-400">
            Entradas: <strong>{formatBRL(totalEntradas)}</strong>
          </span>
          <span className="text-red-600 dark:text-red-400">
            Saídas: <strong>{formatBRL(totalSaidas)}</strong>
          </span>
          <span className="text-blue-700 dark:text-blue-400">
            Saldo filtrado: <strong>{formatBRL(totalEntradas - totalSaidas)}</strong>
          </span>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Nenhum lançamento encontrado com os filtros selecionados.
            </p>
            <button
              type="button"
              onClick={onOpenNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4" /> Registrar Lançamento
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40">
                  <th className="py-3 px-4">Descrição</th>
                  <th className="py-3 px-3">Categoria / Origem</th>
                  <th className="py-3 px-3">Vencimento</th>
                  <th className="py-3 px-3">Situação</th>
                  <th className="py-3 px-4 text-right">Valor</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filtered.map((tx) => {
                  const isPositive = tx.tipo === 'receita' || tx.tipo === 'reembolso';
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{tx.descricao}</span>
                          {tx.anexoNome && (
                            <span title={`Anexo: ${tx.anexoNome}`} className="text-blue-700 dark:text-blue-400">
                              <Paperclip className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {TIPO_LABEL[tx.tipo]}
                          {tx.favorecido ? ` · ${tx.favorecido}` : ''}
                          {tx.parcelado && tx.totalParcelas
                            ? ` · Parcela ${tx.parcelaAtual}/${tx.totalParcelas}`
                            : ''}
                          {tx.rateio && tx.rateio.length > 0 ? ' · Rateado' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-slate-800 dark:text-slate-200 font-medium">
                          {tx.rateio && tx.rateio.length > 0
                            ? `${tx.rateio.length} categorias`
                            : getCategoryName(tx.categoriaId)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {getAccountOrCardName(tx)}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-slate-700 dark:text-slate-300">
                        <div>{formatDateBR(tx.dataVencimento)}</div>
                        <div className="text-[11px] text-slate-400">
                          {formatMonthYearBR(tx.competencia)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-xs font-semibold ${
                            tx.situacao === 'pago'
                              ? 'text-green-700 dark:text-green-400'
                              : tx.situacao === 'vencido'
                              ? 'text-red-600 dark:text-red-400'
                              : tx.situacao === 'pendente'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {SITUACAO_LABEL[tx.situacao]}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono-num font-bold ${
                          isPositive
                            ? 'text-green-700 dark:text-green-400'
                            : tx.tipo === 'transferencia' || tx.tipo === 'investimento'
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {isPositive ? '+ ' : tx.tipo === 'transferencia' ? '' : '- '}
                        {formatBRL(tx.valor)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {(tx.situacao === 'pendente' || tx.situacao === 'vencido' || tx.situacao === 'previsto') && (
                            <button
                              type="button"
                              onClick={() => onMarkPaid(tx.id)}
                              title="Marcar como pago"
                              className="p-1.5 rounded-md text-green-700 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            title="Editar"
                            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {confirmDeleteId === tx.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(tx.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 text-[11px] font-semibold rounded bg-red-600 text-white"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              title="Excluir"
                              className="p-1.5 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
