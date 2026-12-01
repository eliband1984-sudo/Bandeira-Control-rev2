import React, { useState } from 'react';
import { Edit3, Plus, Target, Trash2 } from 'lucide-react';
import type { BudgetScenario, Category, Goal, WorkspaceData } from '../types/finance';
import { computeCategoryBreakdown } from '../utils/calculations';
import { formatBRL, formatDateBR, formatMonthYearBR, formatPercent, generateId } from '../utils/formatters';

interface CategoriesViewProps {
  workspace: WorkspaceData;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  workspace,
  onUpdateWorkspace,
}) => {
  const [filterType, setFilterType] = useState<'todas' | 'receita' | 'despesa'>('todas');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<'receita' | 'despesa'>('despesa');
  const [cor, setCor] = useState('#1D4ED8');
  const [limiteMensal, setLimiteMensal] = useState('0');
  const [subcategoriasText, setSubcategoriasText] = useState('');
  const [relevanteIrpf, setRelevanteIrpf] = useState(false);
  const [regraFiscal, setRegraFiscal] = useState('');

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setNome(cat.nome);
    setTipo(cat.tipo);
    setCor(cat.cor);
    setLimiteMensal(String(cat.limiteMensal));
    setSubcategoriasText(cat.subcategorias.join(', '));
    setRelevanteIrpf(cat.relevanteIrpf);
    setRegraFiscal(cat.regraFiscal || '');
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    const subs = subcategoriasText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingId) {
      onUpdateWorkspace(
        (prev) => ({
          ...prev,
          categories: prev.categories.map((c) =>
            c.id === editingId
              ? {
                  ...c,
                  nome: nome.trim(),
                  tipo,
                  cor,
                  limiteMensal: Number(limiteMensal) || 0,
                  subcategorias: subs,
                  relevanteIrpf,
                  regraFiscal: regraFiscal.trim() || undefined,
                }
              : c
          ),
        }),
        `Categoria editada: ${nome.trim()}`
      );
    } else {
      const nova: Category = {
        id: generateId('cat'),
        nome: nome.trim(),
        tipo,
        cor,
        icone: 'Tag',
        limiteMensal: Number(limiteMensal) || 0,
        subcategorias: subs,
        relevanteIrpf,
        regraFiscal: regraFiscal.trim() || undefined,
        ativa: true,
      };
      onUpdateWorkspace(
        (prev) => ({ ...prev, categories: [...prev.categories, nova] }),
        `Categoria criada: ${nova.nome}`
      );
    }
    setShowForm(false);
    setEditingId(null);
    setNome('');
    setSubcategoriasText('');
    setRegraFiscal('');
  };

  const list = workspace.categories.filter((c) =>
    filterType === 'todas' ? true : c.tipo === filterType
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Categorias de Receitas e Despesas
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Personalize subcategorias, limites mensais, cores e sinalização fiscal para o IRPF.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            {(['todas', 'receita', 'despesa'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  filterType === t
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t === 'todas' ? 'Todas' : t === 'receita' ? 'Receitas' : 'Despesas'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setNome('');
              setShowForm(!showForm);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4" /> Nova Categoria
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome da categoria"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as 'receita' | 'despesa')}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="despesa">Despesa</option>
              <option value="receita">Receita</option>
            </select>
            <input
              type="number"
              step="0.01"
              value={limiteMensal}
              onChange={(e) => setLimiteMensal(e.target.value)}
              placeholder="Limite mensal (R$)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-600 dark:text-slate-300">Cor:</label>
              <input
                type="color"
                value={cor}
                onChange={(e) => setCor(e.target.value)}
                className="w-10 h-8 rounded cursor-pointer border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={subcategoriasText}
              onChange={(e) => setSubcategoriasText(e.target.value)}
              placeholder="Subcategorias separadas por vírgula"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={regraFiscal}
              onChange={(e) => setRegraFiscal(e.target.value)}
              placeholder="Observação ou regra fiscal (opcional)"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={relevanteIrpf}
                onChange={(e) => setRelevanteIrpf(e.target.checked)}
              />
              Categoria pode ser relevante para o Imposto de Renda
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white"
              >
                Salvar Categoria
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((cat) => (
          <div
            key={cat.id}
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5 ${
              !cat.ativa ? 'opacity-60' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: cat.cor }}
                />
                <div>
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                    {cat.nome}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {cat.tipo === 'receita' ? 'Receita' : 'Despesa'}
                    {cat.relevanteIrpf ? ' · Relevante IRPF' : ''}
                    {!cat.ativa ? ' · Desativada' : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="p-1.5 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Editar categoria"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWorkspace(
                      (prev) => ({
                        ...prev,
                        categories: prev.categories.map((c) =>
                          c.id === cat.id ? { ...c, ativa: !c.ativa } : c
                        ),
                      }),
                      `${cat.ativa ? 'Desativada' : 'Reativada'} categoria ${cat.nome}`
                    )
                  }
                  className="px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                >
                  {cat.ativa ? 'Desativar' : 'Ativar'}
                </button>
              </div>
            </div>

            {cat.subcategorias.length > 0 && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Subcategorias: {cat.subcategorias.join(', ')}
              </p>
            )}
            {cat.limiteMensal > 0 && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Limite sugerido:{' '}
                <span className="font-mono-num font-semibold">{formatBRL(cat.limiteMensal)}</span>
              </p>
            )}
            {cat.regraFiscal && (
              <p className="text-[11px] text-blue-700 dark:text-blue-400 leading-snug">
                {cat.regraFiscal}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

interface BudgetGoalsViewProps {
  workspace: WorkspaceData;
  competencia: string;
  ano: number;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
}

export const BudgetGoalsView: React.FC<BudgetGoalsViewProps> = ({
  workspace,
  competencia,
  ano,
  onUpdateWorkspace,
}) => {
  const [scenario, setScenario] = useState<BudgetScenario>('realista');
  const [newBudgetCatId, setNewBudgetCatId] = useState(
    workspace.categories.find((c) => c.tipo === 'despesa')?.id || ''
  );
  const [newBudgetVal, setNewBudgetVal] = useState('');

  // Nova Meta
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalNome, setGoalNome] = useState('');
  const [goalCat, setGoalCat] = useState('Reserva');
  const [goalAlvo, setGoalAlvo] = useState('');
  const [goalAtual, setGoalAtual] = useState('0');
  const [goalData, setGoalData] = useState('2027-12-20');
  const [goalAporte, setGoalAporte] = useState('');

  // Novo aporte em meta existente
  const [aportingGoalId, setAportingGoalId] = useState<string | null>(null);
  const [aporteVal, setAporteVal] = useState('');

  const breakdown = computeCategoryBreakdown(workspace, competencia);
  const monthBudgets = workspace.budgets.filter(
    (b) => b.anoCalendario === ano && b.mes === competencia && b.cenario === scenario
  );

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newBudgetVal);
    if (!newBudgetCatId || !Number.isFinite(val) || val <= 0) return;

    onUpdateWorkspace((prev) => {
      const exists = prev.budgets.find(
        (b) =>
          b.anoCalendario === ano &&
          b.mes === competencia &&
          b.cenario === scenario &&
          b.categoriaId === newBudgetCatId
      );
      if (exists) {
        return {
          ...prev,
          budgets: prev.budgets.map((b) =>
            b.id === exists.id ? { ...b, valorOrcado: val } : b
          ),
        };
      }
      return {
        ...prev,
        budgets: [
          ...prev.budgets,
          {
            id: generateId('bud'),
            anoCalendario: ano,
            mes: competencia,
            categoriaId: newBudgetCatId,
            valorOrcado: val,
            cenario: scenario,
          },
        ],
      };
    }, `Orçamento (${scenario}) atualizado para ${formatMonthYearBR(competencia)}`);
    setNewBudgetVal('');
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const alvo = Number(goalAlvo);
    if (!goalNome.trim() || !alvo) return;
    const nova: Goal = {
      id: generateId('goal'),
      nome: goalNome.trim(),
      categoria: goalCat,
      valorAlvo: alvo,
      valorAtual: Number(goalAtual) || 0,
      dataAlvo: goalData,
      aporteMensalPlanejado: Number(goalAporte) || 500,
      aportes: [],
    };
    onUpdateWorkspace(
      (prev) => ({ ...prev, goals: [...prev.goals, nova] }),
      `Meta financeira criada: ${nova.nome}`
    );
    setGoalNome('');
    setGoalAlvo('');
    setShowGoalForm(false);
  };

  const handleAddAporte = (goalId: string) => {
    const val = Number(aporteVal);
    if (!val || val <= 0) return;
    onUpdateWorkspace(
      (prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                valorAtual: g.valorAtual + val,
                aportes: [
                  {
                    id: generateId('ap'),
                    data: new Date().toISOString().slice(0, 10),
                    valor: val,
                    observacao: 'Aporte manual',
                  },
                  ...g.aportes,
                ],
              }
            : g
        ),
      }),
      `Aporte de ${formatBRL(val)} registrado em meta`
    );
    setAportingGoalId(null);
    setAporteVal('');
  };

  const totalOrcado = monthBudgets.reduce((acc, b) => acc + b.valorOrcado, 0);
  const totalRealizado = monthBudgets.reduce((acc, b) => {
    const real = breakdown.find((x) => x.category.id === b.categoriaId)?.realized || 0;
    return acc + real;
  }, 0);

  return (
    <div className="space-y-8">
      {/* ORÇAMENTO */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Orçamento e Planejamento — {formatMonthYearBR(competencia)}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Alertas em três níveis: Azul (controlado), Atenção (&ge;80%) e Vermelho (ultrapassado).
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
            {(['conservador', 'realista', 'otimista'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScenario(sc)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${
                  scenario === sc
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSaveBudget}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3"
        >
          <select
            value={newBudgetCatId}
            onChange={(e) => setNewBudgetCatId(e.target.value)}
            className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            {workspace.categories
              .filter((c) => c.tipo === 'despesa' && c.ativa)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
          </select>
          <input
            type="number"
            step="0.01"
            required
            value={newBudgetVal}
            onChange={(e) => setNewBudgetVal(e.target.value)}
            placeholder="Valor orçado (R$)"
            className="w-44 px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
          >
            Definir Orçamento ({scenario})
          </button>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
            <span>
              Total orçado ({scenario}):{' '}
              <strong className="font-mono-num text-slate-900 dark:text-white">
                {formatBRL(totalOrcado)}
              </strong>
            </span>
            <span>
              Realizado nas categorias orçadas:{' '}
              <strong className="font-mono-num text-slate-900 dark:text-white">
                {formatBRL(totalRealizado)}
              </strong>
            </span>
            <span>
              Saldo disponível:{' '}
              <strong
                className={`font-mono-num ${
                  totalOrcado - totalRealizado >= 0
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatBRL(totalOrcado - totalRealizado)}
              </strong>
            </span>
          </div>

          {monthBudgets.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              Nenhuma categoria orçada para o cenário {scenario} neste mês. Use o formulário acima para definir metas por categoria.
            </p>
          ) : (
            <div className="space-y-4">
              {monthBudgets.map((b) => {
                const cat = workspace.categories.find((c) => c.id === b.categoriaId);
                const realized =
                  breakdown.find((x) => x.category.id === b.categoriaId)?.realized || 0;
                const pct = b.valorOrcado > 0 ? (realized / b.valorOrcado) * 100 : 0;
                const level =
                  pct > 100 ? 'Ultrapassado' : pct >= 80 ? 'Atenção' : 'Controlado';
                const barColor =
                  pct > 100 ? 'bg-red-600' : pct >= 80 ? 'bg-amber-500' : 'bg-blue-700';
                const textColor =
                  pct > 100
                    ? 'text-red-600 dark:text-red-400'
                    : pct >= 80
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-blue-700 dark:text-blue-400';

                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {cat?.nome || 'Categoria'}
                        </span>
                        <span className={`ml-2 font-semibold ${textColor}`}>· {level}</span>
                      </div>
                      <div className="font-mono-num text-slate-700 dark:text-slate-300">
                        {formatBRL(realized)} / {formatBRL(b.valorOrcado)} ({formatPercent(pct)})
                      </div>
                    </div>
                    <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* METAS FINANCEIRAS */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              Metas Financeiras 2027
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acompanhamento de aportes mensais necessários, progresso e projeção de conclusão.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowGoalForm(!showGoalForm)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4" /> Nova Meta
          </button>
        </div>

        {showGoalForm && (
          <form
            onSubmit={handleCreateGoal}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <input
              type="text"
              required
              value={goalNome}
              onChange={(e) => setGoalNome(e.target.value)}
              placeholder="Nome da meta (ex.: Troca de carro)"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              step="0.01"
              required
              value={goalAlvo}
              onChange={(e) => setGoalAlvo(e.target.value)}
              placeholder="Valor alvo (R$)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              step="0.01"
              value={goalAtual}
              onChange={(e) => setGoalAtual(e.target.value)}
              placeholder="Saldo já acumulado (R$)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="date"
              required
              value={goalData}
              onChange={(e) => setGoalData(e.target.value)}
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              step="0.01"
              value={goalAporte}
              onChange={(e) => setGoalAporte(e.target.value)}
              placeholder="Aporte mensal planejado (R$)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              Salvar Meta
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workspace.goals.map((g) => {
            const pct = g.valorAlvo > 0 ? (g.valorAtual / g.valorAlvo) * 100 : 0;
            const remaining = Math.max(0, g.valorAlvo - g.valorAtual);
            const monthsNeeded =
              g.aporteMensalPlanejado > 0
                ? Math.ceil(remaining / g.aporteMensalPlanejado)
                : 0;

            return (
              <div
                key={g.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {g.categoria} · Alvo {formatDateBR(g.dataAlvo)}
                    </span>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {g.nome}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateWorkspace(
                        (prev) => ({ ...prev, goals: prev.goals.filter((x) => x.id !== g.id) }),
                        `Meta removida: ${g.nome}`
                      )
                    }
                    className="p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <div className="flex items-baseline justify-between font-mono-num text-xs">
                    <span className="font-bold text-blue-700 dark:text-blue-400 text-sm">
                      {formatBRL(g.valorAtual)}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      de {formatBRL(g.valorAlvo)} ({formatPercent(pct)})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-600 rounded-full"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5">
                  <p>
                    Aporte planejado: <span className="font-mono-num font-semibold">{formatBRL(g.aporteMensalPlanejado)}/mês</span>
                  </p>
                  <p>
                    Previsão no ritmo atual:{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {remaining === 0 ? 'Meta concluída' : `${monthsNeeded} mês(es)`}
                    </span>
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setAportingGoalId(aportingGoalId === g.id ? null : g.id);
                      setAporteVal(String(g.aporteMensalPlanejado));
                    }}
                    className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    + Registrar aporte
                  </button>
                  <span className="text-[11px] text-slate-400">
                    {g.aportes.length} aporte(s)
                  </span>
                </div>

                {aportingGoalId === g.id && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      step="0.01"
                      value={aporteVal}
                      onChange={(e) => setAporteVal(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 text-xs font-mono-num rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddAporte(g.id)}
                      className="px-3 py-1.5 text-xs font-semibold rounded bg-green-700 text-white"
                    >
                      Aportar
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
