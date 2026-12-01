import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Plus, Trash2 } from 'lucide-react';
import type {
  IrpfClassification,
  IrpfExpense,
  IrpfExpenseCategory,
  PaymentMethod,
  WorkspaceData,
} from '../types/finance';
import { computeIrpfSummary } from '../utils/calculations';
import {
  formatBRL,
  formatCpfCnpjInput,
  formatDateBR,
  generateId,
  isValidCpfOrCnpjFormat,
  maskCpfCnpj,
} from '../utils/formatters';

interface IrpfOrganizerViewProps {
  workspace: WorkspaceData;
  ano: number;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
}

const IRPF_CATEGORIES: IrpfExpenseCategory[] = [
  'Hospitais',
  'Planos de saúde',
  'Exames',
  'Educação',
  'Previdência',
  'Pensão alimentícia',
  'Dependentes',
  'Doações',
  'Honorários profissionais',
  'Outras despesas',
];

const CLASSIFICATION_LABELS: Record<IrpfClassification, string> = {
  potencialmente_dedutivel: 'Potencialmente dedutível',
  nao_dedutivel: 'Não dedutível',
  parcialmente_dedutivel: 'Parcialmente dedutível',
  sujeito_a_limite: 'Sujeito a limite',
  informacao_necessaria: 'Informação necessária para a declaração',
  pendente_validacao: 'Pendente de validação',
  documento_incompleto: 'Documento incompleto',
};

export const IrpfOrganizerView: React.FC<IrpfOrganizerViewProps> = ({
  workspace,
  ano,
  onUpdateWorkspace,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [filterRel, setFilterRel] = useState<'todos' | 'titular' | 'dependente'>('todos');
  const [categoria, setCategoria] = useState<IrpfExpenseCategory>('Hospitais');
  const [providerId, setProviderId] = useState('');
  const [nomePrestador, setNomePrestador] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [registroProfissional, setRegistroProfissional] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [relacao, setRelacao] = useState<'titular' | 'dependente'>('titular');
  const [dependenteId, setDependenteId] = useState('');
  const [nomeBeneficiario, setNomeBeneficiario] = useState(workspace.profile.nome);
  const [descricaoServico, setDescricaoServico] = useState('');
  const [dataPagamento, setDataPagamento] = useState(`${ano}-03-15`);
  const [valorPago, setValorPago] = useState('');
  const [valorReembolsado, setValorReembolsado] = useState('0');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [formaPagamento, setFormaPagamento] = useState<PaymentMethod>('pix');
  const [anexoNome, setAnexoNome] = useState('');
  const [classificacao, setClassificacao] = useState<IrpfClassification>('potencialmente_dedutivel');

  const summary = computeIrpfSummary(workspace.irpfExpenses, ano);
  const items = workspace.irpfExpenses
    .filter((e) => e.anoCalendario === ano && (filterRel === 'todos' || e.relacaoBeneficiario === filterRel))
    .sort((a, b) => b.dataPagamento.localeCompare(a.dataPagamento));

  const handleSelectProvider = (id: string) => {
    setProviderId(id);
    const p = workspace.providers.find((x) => x.id === id);
    if (p) {
      setNomePrestador(p.nomeRazaoSocial);
      setCpfCnpj(p.cpfCnpj);
      setEspecialidade(p.especialidade);
      if (p.conselhoRegistro || p.numeroRegistro) {
        setRegistroProfissional(`${p.conselhoRegistro || ''} ${p.numeroRegistro || ''}`.trim());
      }
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const pago = Number(valorPago) || 0;
    const reemb = Number(valorReembolsado) || 0;
    if (!nomePrestador.trim() || !descricaoServico.trim() || pago <= 0) return;

    const hasValidCpfCnpj = isValidCpfOrCnpjFormat(cpfCnpj);
    const hasDoc = Boolean(numeroDocumento.trim());
    const docStatus: IrpfExpense['situacaoDocumentacao'] =
      hasValidCpfCnpj && hasDoc ? 'completo' : hasValidCpfCnpj || hasDoc ? 'pendente' : 'incompleto';

    const finalClassif: IrpfClassification =
      docStatus === 'incompleto'
        ? 'documento_incompleto'
        : reemb > 0 && classificacao === 'potencialmente_dedutivel'
        ? 'parcialmente_dedutivel'
        : classificacao;

    const novo: IrpfExpense = {
      id: generateId('irpf'),
      anoCalendario: ano,
      categoria,
      providerId: providerId || undefined,
      nomePrestador: nomePrestador.trim(),
      cpfCnpj: cpfCnpj.trim(),
      registroProfissional: registroProfissional.trim() || undefined,
      especialidade: especialidade.trim() || undefined,
      nomeBeneficiario: nomeBeneficiario.trim() || workspace.profile.nome,
      relacaoBeneficiario: relacao,
      dependenteId: relacao === 'dependente' ? dependenteId || undefined : undefined,
      descricaoServico: descricaoServico.trim(),
      dataServico: dataPagamento,
      dataPagamento,
      valorPago: pago,
      valorReembolsado: reemb,
      valorLiquido: Math.max(0, pago - reemb),
      formaPagamento,
      numeroDocumento: numeroDocumento.trim(),
      anexoComprovante: anexoNome || undefined,
      situacaoDocumentacao: docStatus,
      classificacaoPreliminar: finalClassif,
      regraAtualizadaEm: `${ano}-01-15`,
    };

    onUpdateWorkspace(
      (prev) => ({ ...prev, irpfExpenses: [novo, ...prev.irpfExpenses] }),
      `Despesa registrada no Organizador IRPF: ${novo.nomePrestador}`
    );

    setNomePrestador('');
    setCpfCnpj('');
    setDescricaoServico('');
    setValorPago('');
    setValorReembolsado('0');
    setNumeroDocumento('');
    setAnexoNome('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Organizador do Imposto de Renda — Ano-Calendário {ano}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organize comprovantes médicos, educação, previdência e reembolsos sem misturar valores brutos e líquidos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" /> Registrar Despesa IRPF
        </button>
      </div>

      {/* Mensagem obrigatória sobre não afirmar dedutibilidade automaticamente */}
      <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 flex items-start gap-3 text-xs text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-700 dark:text-blue-400" />
        <div className="space-y-1">
          <p className="font-semibold">
            “Esta despesa pode ser relevante para a declaração do Imposto de Renda, mas sua dedutibilidade depende das regras vigentes, da documentação e da situação individual do contribuinte.”
          </p>
          <p className="text-blue-800/80 dark:text-blue-300/80">
            Regras de conferência documental referenciadas ao ano-calendário {ano} (atualizado em {formatDateBR(`${ano}-01-15`)}). Este organizador não substitui contador ou a declaração oficial da Receita Federal.
          </p>
        </div>
      </div>

      {/* Resumo Titular vs Dependentes, Bruto vs Reembolsado vs Líquido, Documentos */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Valor bruto pago</span>
          <p className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
            {formatBRL(summary.valorBruto)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Valor reembolsado</span>
          <p className="mt-1 font-mono-num text-xl font-bold text-amber-600 dark:text-amber-400">
            {formatBRL(summary.valorReembolsado)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Valor líquido suportado</span>
          <p className="mt-1 font-mono-num text-xl font-bold text-blue-700 dark:text-blue-400">
            {formatBRL(summary.valorLiquido)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Titular / Dependentes</span>
          <p className="mt-1 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
            {formatBRL(summary.totalTitular)} / {formatBRL(summary.totalDependentes)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Documentação</span>
          <p className="mt-1 text-sm font-semibold">
            <span className="text-green-700 dark:text-green-400">{summary.docsDisponiveis} completos</span> ·{' '}
            <span className="text-red-600 dark:text-red-400">{summary.docsPendentes} pendentes</span>
          </p>
        </div>
      </section>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as IrpfExpenseCategory)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {IRPF_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={providerId}
              onChange={(e) => handleSelectProvider(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="">Selecionar prestador cadastrado (opcional)</option>
              {workspace.providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nomeFantasia || p.nomeRazaoSocial}
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              value={nomePrestador}
              onChange={(e) => setNomePrestador(e.target.value)}
              placeholder="Nome da instituição ou profissional"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />

            <input
              type="text"
              value={cpfCnpj}
              onChange={(e) => setCpfCnpj(formatCpfCnpjInput(e.target.value))}
              placeholder="CPF ou CNPJ do prestador"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />

            <input
              type="text"
              value={registroProfissional}
              onChange={(e) => setRegistroProfissional(e.target.value)}
              placeholder="Registro profissional (CRM, CRO, CRP...)"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />

            <select
              value={relacao}
              onChange={(e) => {
                const v = e.target.value as 'titular' | 'dependente';
                setRelacao(v);
                if (v === 'titular') {
                  setNomeBeneficiario(workspace.profile.nome);
                } else if (workspace.dependents[0]) {
                  setDependenteId(workspace.dependents[0].id);
                  setNomeBeneficiario(workspace.dependents[0].nome);
                }
              }}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="titular">Beneficiário: Titular</option>
              <option value="dependente">Beneficiário: Dependente</option>
            </select>

            {relacao === 'dependente' && workspace.dependents.length > 0 ? (
              <select
                value={dependenteId}
                onChange={(e) => {
                  setDependenteId(e.target.value);
                  const d = workspace.dependents.find((x) => x.id === e.target.value);
                  if (d) setNomeBeneficiario(d.nome);
                }}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {workspace.dependents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nome} ({d.parentesco})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={nomeBeneficiario}
                onChange={(e) => setNomeBeneficiario(e.target.value)}
                placeholder="Nome do paciente / aluno / beneficiário"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            )}

            <input
              type="text"
              required
              value={descricaoServico}
              onChange={(e) => setDescricaoServico(e.target.value)}
              placeholder="Descrição do serviço"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />

            <input
              type="date"
              required
              value={dataPagamento}
              onChange={(e) => setDataPagamento(e.target.value)}
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />

            <input
              type="number"
              step="0.01"
              required
              value={valorPago}
              onChange={(e) => setValorPago(e.target.value)}
              placeholder="Valor pago bruto (R$)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />

            <input
              type="number"
              step="0.01"
              value={valorReembolsado}
              onChange={(e) => setValorReembolsado(e.target.value)}
              placeholder="Valor reembolsado (R$)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />

            <input
              type="text"
              value={numeroDocumento}
              onChange={(e) => setNumeroDocumento(e.target.value)}
              placeholder="Nº da Nota Fiscal ou Recibo"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />

            <select
              value={formaPagamento}
              onChange={(e) => setFormaPagamento(e.target.value as PaymentMethod)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="pix">Pix</option>
              <option value="credito">Cartão de Crédito</option>
              <option value="debito">Cartão de Débito</option>
              <option value="boleto">Boleto</option>
              <option value="transferencia">Transferência</option>
              <option value="debito_automatico">Débito Automático</option>
              <option value="dinheiro">Dinheiro</option>
            </select>

            <select
              value={classificacao}
              onChange={(e) => setClassificacao(e.target.value as IrpfClassification)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {Object.entries(CLASSIFICATION_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>

            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setAnexoNome(e.target.files?.[0]?.name || '')}
              className="text-xs text-slate-600 dark:text-slate-300"
            />
          </div>

          <div className="flex justify-end gap-2">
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
              Registrar no Organizador
            </button>
          </div>
        </form>
      )}

      {/* Filtro Titular / Dependente */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit">
        {(['todos', 'titular', 'dependente'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilterRel(f)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${
              filterRel === f
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {f === 'todos' ? 'Todos' : f === 'titular' ? 'Titular' : 'Dependentes'}
          </button>
        ))}
      </div>

      {/* Lista detalhada */}
      <div className="space-y-3">
        {items.map((item) => {
          const missingCpf = !isValidCpfOrCnpjFormat(item.cpfCnpj);
          const missingDoc = !item.numeroDocumento;

          return (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.categoria} · {item.relacaoBeneficiario === 'titular' ? 'Titular' : 'Dependente'}:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">{item.nomeBeneficiario}</strong> ·{' '}
                    {formatDateBR(item.dataPagamento)}
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {item.nomePrestador} — {item.descricaoServico}
                  </h3>
                  <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    CPF/CNPJ:{' '}
                    <span className="font-mono-num font-semibold">
                      {item.cpfCnpj ? maskCpfCnpj(item.cpfCnpj) : 'Ausente'}
                    </span>
                    {item.registroProfissional ? ` · Reg.: ${item.registroProfissional}` : ''}
                    {item.numeroDocumento ? ` · Doc.: ${item.numeroDocumento}` : ' · Sem nº de recibo/NF'}
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="text-right font-mono-num">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Bruto: {formatBRL(item.valorPago)}
                      {item.valorReembolsado > 0 ? ` · Reemb.: ${formatBRL(item.valorReembolsado)}` : ''}
                    </div>
                    <div className="text-base font-bold text-blue-700 dark:text-blue-400">
                      Líquido: {formatBRL(item.valorLiquido)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateWorkspace(
                        (prev) => ({
                          ...prev,
                          irpfExpenses: prev.irpfExpenses.filter((x) => x.id !== item.id),
                        }),
                        `Despesa IRPF removida: ${item.nomePrestador}`
                      )
                    }
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Classificação preliminar: {CLASSIFICATION_LABELS[item.classificacaoPreliminar]}
                  </span>
                  {item.situacaoDocumentacao === 'completo' ? (
                    <span className="inline-flex items-center gap-1 text-green-700 dark:text-green-400 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Documentação completa
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" />{' '}
                      {missingCpf
                        ? 'Alerta: CPF ou CNPJ ausente'
                        : missingDoc
                        ? 'Alerta: recibo sem número/identificação'
                        : 'Documento pendente'}
                    </span>
                  )}
                </div>

                {item.situacaoDocumentacao !== 'completo' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateWorkspace(
                        (prev) => ({
                          ...prev,
                          irpfExpenses: prev.irpfExpenses.map((x) =>
                            x.id === item.id
                              ? {
                                  ...x,
                                  situacaoDocumentacao: 'completo',
                                  classificacaoPreliminar: 'pendente_validacao',
                                }
                              : x
                          ),
                        }),
                        `Documentação marcada como conferida: ${item.nomePrestador}`
                      )
                    }
                    className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    Marcar documentação conferida
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
