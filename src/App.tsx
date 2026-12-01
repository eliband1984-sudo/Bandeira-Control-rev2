/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Building2,
  CheckSquare,
  CreditCard,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  Sun,
  Tags,
  User,
  X,
} from 'lucide-react';
import { AccountsCardsPatrimonyView } from './components/AccountsCardsPatrimonyView';
import {
  AlertsView,
  ArchitectureDocsView,
  AssistantView,
  ProfileFamilyView,
  SecurityLgpdView,
} from './components/AlertsAssistantProfileSecurityView';
import { AuthScreen } from './components/AuthScreen';
import { BrandLogo } from './components/BrandLogo';
import { BudgetGoalsView, CategoriesView } from './components/CategoriesBudgetGoalsView';
import { DashboardView } from './components/DashboardView';
import { IrpfOrganizerView } from './components/IrpfOrganizerView';
import {
  ChecklistDocumentsView,
  ProvidersDependentsView,
} from './components/ProvidersDependentsChecklistView';
import { IndicatorsView, ReportsView } from './components/ReportsIndicatorsView';
import { TaxesView } from './components/TaxesView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import type { NavTab, Transaction, WorkspaceData } from './types/finance';
import { computeAlerts } from './utils/calculations';
import { formatBRL, generateId } from './utils/formatters';

interface NavGroup {
  label: string;
  items: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Visão Geral',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'alertas', label: 'Alertas', icon: AlertTriangle },
      { id: 'assistente', label: 'Assistente', icon: Sparkles },
    ],
  },
  {
    label: 'Finanças',
    items: [
      { id: 'transacoes', label: 'Transações', icon: ArrowLeftRight },
      { id: 'contas_cartoes', label: 'Contas e Cartões', icon: CreditCard },
      { id: 'categorias', label: 'Categorias', icon: Tags },
      { id: 'orcamento_metas', label: 'Orçamento e Metas', icon: PiggyBank },
    ],
  },
  {
    label: 'Tributos e IRPF',
    items: [
      { id: 'impostos', label: 'Meus Impostos', icon: Receipt },
      { id: 'irpf', label: 'Organizador IRPF', icon: FileSpreadsheet },
      { id: 'prestadores_dependentes', label: 'Prestadores e Dependentes', icon: Building2 },
      { id: 'checklist_documentos', label: 'Checklist e Documentos', icon: CheckSquare },
    ],
  },
  {
    label: 'Gestão e Análise',
    items: [
      { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
      { id: 'indicadores', label: 'Indicadores', icon: Activity },
    ],
  },
  {
    label: 'Conta e Segurança',
    items: [
      { id: 'perfil_familia', label: 'Perfil e Família', icon: User },
      { id: 'seguranca', label: 'Segurança e LGPD', icon: ShieldCheck },
      { id: 'documentacao', label: 'Arquitetura e Regras', icon: BookOpen },
    ],
  },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [competencia, setCompetencia] = useState('2027-03');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const persistWorkspace = useCallback(
    async (nextWorkspace: WorkspaceData) => {
      if (!token) return;
      try {
        const res = await fetch('/api/workspace', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ workspace: nextWorkspace }),
        });
        if (res.status === 401) {
          setToken(null);
          setWorkspace(null);
          showToast('err', 'Sessão expirada. Entre novamente para continuar.');
          return;
        }
        if (!res.ok) {
          throw new Error('Falha ao salvar dados no servidor.');
        }
      } catch (err) {
        showToast(
          'err',
          err instanceof Error ? err.message : 'Erro de sincronização com o servidor.'
        );
      }
    },
    [token, showToast]
  );

  const updateWorkspace = useCallback(
    (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const updated = updater(prev);
        const withAudit: WorkspaceData = {
          ...updated,
          auditLogs: [
            {
              id: generateId('aud'),
              timestamp: new Date().toISOString(),
              entidade: 'Sistema',
              acao: 'edicao',
              resumo: auditSummary,
            },
            ...updated.auditLogs.slice(0, 49),
          ],
        };
        void persistWorkspace(withAudit);
        return withAudit;
      });
      showToast('ok', auditSummary);
    },
    [persistWorkspace, showToast]
  );

  const handleAuthenticated = (newToken: string, loadedWorkspace: WorkspaceData) => {
    setToken(newToken);
    setWorkspace(loadedWorkspace);
    const defaultYear = loadedWorkspace.profile.anoFinanceiroPadrao || 2027;
    setCompetencia(`${defaultYear}-03`);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    setToken(null);
    setWorkspace(null);
  };

  const handleResetDemo = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/auth/demo/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWorkspace(data.workspace);
        showToast('ok', 'Dados fictícios de demonstração 2027 restaurados.');
      }
    } catch {
      showToast('err', 'Não foi possível restaurar a demonstração.');
    }
  };

  const handleDeleteAccount = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/workspace', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setToken(null);
        setWorkspace(null);
      }
    } catch {
      showToast('err', 'Erro ao excluir dados da conta.');
    }
  };

  const applyAccountBalanceDelta = (
    accounts: WorkspaceData['accounts'],
    tx: Transaction,
    sign: 1 | -1
  ) => {
    if (tx.situacao !== 'pago' || tx.cartaoId) return accounts;
    return accounts.map((acc) => {
      if (tx.tipo === 'receita' || tx.tipo === 'reembolso') {
        if (acc.id === tx.contaId) {
          return { ...acc, saldoAtual: acc.saldoAtual + sign * tx.valor };
        }
      } else if (tx.tipo === 'transferencia' || tx.tipo === 'investimento') {
        if (acc.id === tx.contaId) {
          return { ...acc, saldoAtual: acc.saldoAtual - sign * tx.valor };
        }
        if (acc.id === tx.contaDestinoId) {
          return { ...acc, saldoAtual: acc.saldoAtual + sign * tx.valor };
        }
      } else {
        if (acc.id === tx.contaId) {
          return { ...acc, saldoAtual: acc.saldoAtual - sign * tx.valor };
        }
      }
      return acc;
    });
  };

  const handleSaveTransactions = (items: Transaction[], isEdit: boolean) => {
    if (isEdit && items[0]) {
      const updatedTx = items[0];
      updateWorkspace((prev) => {
        const oldTx = prev.transactions.find((t) => t.id === updatedTx.id);
        let nextAccounts = prev.accounts;
        if (oldTx) nextAccounts = applyAccountBalanceDelta(nextAccounts, oldTx, -1);
        nextAccounts = applyAccountBalanceDelta(nextAccounts, updatedTx, 1);

        return {
          ...prev,
          accounts: nextAccounts,
          transactions: prev.transactions.map((t) =>
            t.id === updatedTx.id ? updatedTx : t
          ),
        };
      }, `Lançamento atualizado: ${updatedTx.descricao}`);
    } else {
      updateWorkspace((prev) => {
        let nextAccounts = prev.accounts;
        for (const tx of items) {
          nextAccounts = applyAccountBalanceDelta(nextAccounts, tx, 1);
        }
        return {
          ...prev,
          accounts: nextAccounts,
          transactions: [...items, ...prev.transactions],
        };
      }, items.length > 1 ? `Lançamento parcelado em ${items.length}x registrado` : `Lançamento registrado: ${items[0]?.descricao}`);
    }
  };

  const handleDeleteTransaction = (txId: string) => {
    updateWorkspace((prev) => {
      const target = prev.transactions.find((t) => t.id === txId);
      const nextAccounts = target
        ? applyAccountBalanceDelta(prev.accounts, target, -1)
        : prev.accounts;
      return {
        ...prev,
        accounts: nextAccounts,
        transactions: prev.transactions.filter((t) => t.id !== txId),
      };
    }, 'Lançamento excluído');
  };

  const handleMarkTransactionPaid = (txId: string) => {
    updateWorkspace((prev) => {
      const target = prev.transactions.find((t) => t.id === txId);
      if (!target) return prev;
      const paidTx: Transaction = {
        ...target,
        situacao: 'pago',
        dataPagamento: new Date().toISOString().slice(0, 10),
        atualizadoEm: new Date().toISOString(),
      };
      const nextAccounts = applyAccountBalanceDelta(prev.accounts, paidTx, 1);
      return {
        ...prev,
        accounts: nextAccounts,
        transactions: prev.transactions.map((t) => (t.id === txId ? paidTx : t)),
      };
    }, 'Pagamento confirmado');
  };

  const handlePayCardInvoice = (cardId: string, amount: number, accountId: string) => {
    const card = workspace?.creditCards.find((c) => c.id === cardId);
    if (!card) return;
    const now = new Date().toISOString();
    const payTx: Transaction = {
      id: generateId('tx_cardpay'),
      anoCalendario: Number(competencia.split('-')[0]) || 2027,
      tipo: 'pagamento_cartao',
      descricao: `Pagamento Fatura ${card.nome}`,
      valor: amount,
      dataCompra: now.slice(0, 10),
      dataVencimento: now.slice(0, 10),
      dataPagamento: now.slice(0, 10),
      categoriaId: 'cat_desp_dividas',
      contaId: accountId,
      cartaoId: cardId,
      formaPagamento: 'transferencia',
      situacao: 'pago',
      competencia,
      tags: ['fatura', 'cartao'],
      centroCusto: 'familiar',
      naturezaDespesa: 'variavel',
      recorrente: false,
      parcelado: false,
      criadoEm: now,
      atualizadoEm: now,
    };

    updateWorkspace((prev) => {
      const nextAccounts = prev.accounts.map((a) =>
        a.id === accountId ? { ...a, saldoAtual: a.saldoAtual - amount } : a
      );
      return {
        ...prev,
        accounts: nextAccounts,
        transactions: [payTx, ...prev.transactions],
      };
    }, `Pagamento de fatura (${formatBRL(amount)}) registrado para ${card.nome}`);
  };

  if (!token || !workspace) {
    return (
      <AuthScreen
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const ano = Number(competencia.split('-')[0]) || workspace.profile.anoFinanceiroPadrao || 2027;
  const alertsCount = computeAlerts(workspace, competencia, ano).length;

  const activeLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30 no-print">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <BrandLogo />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'alertas' && alertsCount > 0 && (
                      <span className="font-mono-num text-[11px] font-bold text-red-600 dark:text-red-400">
                        {alertsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('perfil_familia')}
            className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85"
          >
            {workspace.profile.fotoUrl ? (
              <img
                src={workspace.profile.fotoUrl}
                alt={workspace.profile.nome}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-700 dark:text-blue-400 shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {workspace.profile.nome}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{workspace.profile.email}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title="Sair"
            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="space-y-1">
                  <p className="px-3 text-[11px] font-semibold text-slate-400">{group.label}</p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium ${
                          activeTab === item.id
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-red-600 rounded-lg border border-red-200 dark:border-red-900"
              >
                <LogOut className="w-4 h-4" /> Sair da conta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Área Principal */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
              {activeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <input
              type="month"
              aria-label="Selecionar competência mensal"
              value={competencia}
              onChange={(e) => e.target.value && setCompetencia(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            />
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Alternar tema claro e escuro"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Novo Lançamento
            </button>
          </div>
        </header>

        {/* Conteúdo */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10 print-full">
          {toast && (
            <div
              role="status"
              className={`mb-4 px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                toast.type === 'ok'
                  ? 'bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-900 text-green-800 dark:text-green-300'
                  : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              }`}
            >
              <span>{toast.text}</span>
              <button type="button" onClick={() => setToast(null)} className="ml-3">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              workspace={workspace}
              competencia={competencia}
              ano={ano}
              onNavigate={setActiveTab}
              onOpenNewTransaction={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
            />
          )}

          {activeTab === 'transacoes' && (
            <TransactionsView
              workspace={workspace}
              competencia={competencia}
              onOpenNew={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              onEdit={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onDelete={handleDeleteTransaction}
              onMarkPaid={handleMarkTransactionPaid}
            />
          )}

          {activeTab === 'contas_cartoes' && (
            <AccountsCardsPatrimonyView
              workspace={workspace}
              competencia={competencia}
              ano={ano}
              onUpdateWorkspace={updateWorkspace}
              onPayCardInvoice={handlePayCardInvoice}
            />
          )}

          {activeTab === 'categorias' && (
            <CategoriesView workspace={workspace} onUpdateWorkspace={updateWorkspace} />
          )}

          {activeTab === 'orcamento_metas' && (
            <BudgetGoalsView
              workspace={workspace}
              competencia={competencia}
              ano={ano}
              onUpdateWorkspace={updateWorkspace}
            />
          )}

          {activeTab === 'impostos' && (
            <TaxesView
              workspace={workspace}
              competencia={competencia}
              ano={ano}
              onUpdateWorkspace={updateWorkspace}
            />
          )}

          {activeTab === 'irpf' && (
            <IrpfOrganizerView
              workspace={workspace}
              ano={ano}
              onUpdateWorkspace={updateWorkspace}
            />
          )}

          {activeTab === 'prestadores_dependentes' && (
            <ProvidersDependentsView
              workspace={workspace}
              onUpdateWorkspace={updateWorkspace}
            />
          )}

          {activeTab === 'checklist_documentos' && (
            <ChecklistDocumentsView
              workspace={workspace}
              ano={ano}
              onUpdateWorkspace={updateWorkspace}
            />
          )}

          {activeTab === 'relatorios' && (
            <ReportsView workspace={workspace} competencia={competencia} ano={ano} />
          )}

          {activeTab === 'indicadores' && (
            <IndicatorsView workspace={workspace} competencia={competencia} ano={ano} />
          )}

          {activeTab === 'alertas' && (
            <AlertsView
              workspace={workspace}
              competencia={competencia}
              ano={ano}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'assistente' && (
            <AssistantView workspace={workspace} competencia={competencia} ano={ano} />
          )}

          {activeTab === 'perfil_familia' && (
            <ProfileFamilyView workspace={workspace} onUpdateWorkspace={updateWorkspace} />
          )}

          {activeTab === 'seguranca' && (
            <SecurityLgpdView
              workspace={workspace}
              onUpdateWorkspace={updateWorkspace}
              onDeleteAccount={handleDeleteAccount}
              onResetDemo={handleResetDemo}
            />
          )}

          {activeTab === 'documentacao' && <ArchitectureDocsView />}
        </main>
      </div>

      {/* Menu Inferior Mobile (<= 15% altura) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center no-print">
        {(
          [
            ['dashboard', 'Início', LayoutDashboard],
            ['transacoes', 'Extrato', ArrowLeftRight],
            ['impostos', 'Impostos', Receipt],
            ['irpf', 'IRPF', FolderKanban],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
                active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setEditingTx(null);
            setTxModalOpen(true);
          }}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold text-blue-700 dark:text-blue-400"
        >
          <Plus className="w-5 h-5" />
          <span>Lançar</span>
        </button>
      </nav>

      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        workspace={workspace}
        defaultCompetencia={competencia}
        editingTransaction={editingTx}
        onSaveTransactions={handleSaveTransactions}
      />
    </div>
  );
}
