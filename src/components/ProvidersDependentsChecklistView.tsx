import React, { useState } from 'react';
import { CheckSquare, FileText, FolderCheck, Plus, Trash2, Users } from 'lucide-react';
import type {
  ChecklistStatus,
  Dependent,
  DocumentRecord,
  Provider,
  WorkspaceData,
} from '../types/finance';
import { formatBRL, formatCpfCnpjInput, formatDateBR, formatPercent, generateId, maskCpfCnpj } from '../utils/formatters';

interface ProvidersDependentsProps {
  workspace: WorkspaceData;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
}

export const ProvidersDependentsView: React.FC<ProvidersDependentsProps> = ({
  workspace,
  onUpdateWorkspace,
}) => {
  const [subTab, setSubTab] = useState<'prestadores' | 'dependentes'>('prestadores');

  // Form Prestador
  const [showProvForm, setShowProvForm] = useState(false);
  const [provNome, setProvNome] = useState('');
  const [provFantasia, setProvFantasia] = useState('');
  const [provCpfCnpj, setProvCpfCnpj] = useState('');
  const [provTipo, setProvTipo] = useState<Provider['tipoPrestador']>('Pessoa Jurídica');
  const [provEspec, setProvEspec] = useState('');
  const [provConselho, setProvConselho] = useState('');
  const [provReg, setProvReg] = useState('');
  const [provTel, setProvTel] = useState('');

  // Form Dependente
  const [showDepForm, setShowDepForm] = useState(false);
  const [depNome, setDepNome] = useState('');
  const [depParentesco, setDepParentesco] = useState('Filho(a)');
  const [depNasc, setDepNasc] = useState('');
  const [depCpf, setDepCpf] = useState('');
  const [depIrpf, setDepIrpf] = useState(true);

  const handleAddProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!provNome.trim()) return;
    const novo: Provider = {
      id: generateId('prov'),
      nomeRazaoSocial: provNome.trim(),
      nomeFantasia: provFantasia.trim() || undefined,
      cpfCnpj: provCpfCnpj.trim(),
      tipoPrestador: provTipo,
      especialidade: provEspec.trim() || 'Geral',
      conselhoRegistro: provConselho.trim() || undefined,
      numeroRegistro: provReg.trim() || undefined,
      telefone: provTel.trim() || undefined,
    };
    onUpdateWorkspace(
      (prev) => ({ ...prev, providers: [novo, ...prev.providers] }),
      `Prestador cadastrado: ${novo.nomeRazaoSocial}`
    );
    setProvNome('');
    setProvFantasia('');
    setProvCpfCnpj('');
    setProvEspec('');
    setShowProvForm(false);
  };

  const handleAddDependent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depNome.trim()) return;
    const novo: Dependent = {
      id: generateId('dep'),
      nome: depNome.trim(),
      parentesco: depParentesco,
      dataNascimento: depNasc || '2020-01-01',
      cpf: depCpf.trim() || undefined,
      incluirIrpf: depIrpf,
    };
    onUpdateWorkspace(
      (prev) => ({
        ...prev,
        dependents: [...prev.dependents, novo],
        profile: { ...prev.profile, numeroDependentes: prev.dependents.length + 1 },
      }),
      `Dependente cadastrado: ${novo.nome}`
    );
    setDepNome('');
    setDepCpf('');
    setShowDepForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Instituições, Profissionais e Dependentes
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Base reutilizável nos lançamentos financeiros e no Organizador do Imposto de Renda.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('prestadores')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
              subTab === 'prestadores'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Prestadores ({workspace.providers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('dependentes')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
              subTab === 'dependentes'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Dependentes ({workspace.dependents.length})
          </button>
        </div>
      </div>

      {subTab === 'prestadores' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowProvForm(!showProvForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4" /> Novo Prestador / Instituição
            </button>
          </div>

          {showProvForm && (
            <form
              onSubmit={handleAddProvider}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                value={provNome}
                onChange={(e) => setProvNome(e.target.value)}
                placeholder="Nome ou Razão Social"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={provFantasia}
                onChange={(e) => setProvFantasia(e.target.value)}
                placeholder="Nome Fantasia (opcional)"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={provCpfCnpj}
                onChange={(e) => setProvCpfCnpj(formatCpfCnpjInput(e.target.value))}
                placeholder="CPF ou CNPJ"
                className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <select
                value={provTipo}
                onChange={(e) => setProvTipo(e.target.value as Provider['tipoPrestador'])}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="Pessoa Jurídica">Pessoa Jurídica</option>
                <option value="Profissional Liberal">Profissional Liberal</option>
                <option value="Instituição de Ensino">Instituição de Ensino</option>
                <option value="Operadora de Saúde">Operadora de Saúde</option>
                <option value="Outro">Outro</option>
              </select>
              <input
                type="text"
                value={provEspec}
                onChange={(e) => setProvEspec(e.target.value)}
                placeholder="Especialidade / Ramo"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={provConselho}
                  onChange={(e) => setProvConselho(e.target.value)}
                  placeholder="Conselho (CRM)"
                  className="w-28 px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="text"
                  value={provReg}
                  onChange={(e) => setProvReg(e.target.value)}
                  placeholder="Nº Registro"
                  className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <input
                type="text"
                value={provTel}
                onChange={(e) => setProvTel(e.target.value)}
                placeholder="Telefone (opcional)"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
                >
                  Salvar Prestador
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspace.providers.map((p) => (
              <div
                key={p.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {p.tipoPrestador} · {p.especialidade}
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {p.nomeRazaoSocial}
                  </h3>
                  <p className="text-xs font-mono-num text-slate-600 dark:text-slate-300">
                    CPF/CNPJ: {p.cpfCnpj ? maskCpfCnpj(p.cpfCnpj) : 'Não informado'}
                    {p.conselhoRegistro ? ` · ${p.conselhoRegistro} ${p.numeroRegistro || ''}` : ''}
                  </p>
                  {p.telefone && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{p.telefone}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWorkspace(
                      (prev) => ({
                        ...prev,
                        providers: prev.providers.filter((x) => x.id !== p.id),
                      }),
                      `Prestador removido: ${p.nomeRazaoSocial}`
                    )
                  }
                  className="p-1.5 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowDepForm(!showDepForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4" /> Novo Dependente
            </button>
          </div>

          {showDepForm && (
            <form
              onSubmit={handleAddDependent}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                value={depNome}
                onChange={(e) => setDepNome(e.target.value)}
                placeholder="Nome completo"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={depParentesco}
                onChange={(e) => setDepParentesco(e.target.value)}
                placeholder="Parentesco (Filho, Cônjuge)"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="date"
                value={depNasc}
                onChange={(e) => setDepNasc(e.target.value)}
                className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={depCpf}
                  onChange={(e) => setDepCpf(formatCpfCnpjInput(e.target.value))}
                  placeholder="CPF (opcional)"
                  className="flex-1 px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
                >
                  Salvar
                </button>
              </div>
              <label className="sm:col-span-4 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={depIrpf}
                  onChange={(e) => setDepIrpf(e.target.checked)}
                />
                Considerar no Organizador do Imposto de Renda
              </label>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspace.dependents.map((d) => (
              <div
                key={d.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-blue-700 dark:text-blue-400 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-sm text-slate-900 dark:text-white">{d.nome}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {d.parentesco} · Nasc.: {formatDateBR(d.dataNascimento)} · CPF:{' '}
                      <span className="font-mono-num">{d.cpf ? maskCpfCnpj(d.cpf) : 'Opcional'}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWorkspace(
                      (prev) => ({
                        ...prev,
                        dependents: prev.dependents.filter((x) => x.id !== d.id),
                      }),
                      `Dependente removido: ${d.nome}`
                    )
                  }
                  className="p-1.5 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface ChecklistDocumentsProps {
  workspace: WorkspaceData;
  ano: number;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
}

const CHECKLIST_STATUS_LABELS: Record<ChecklistStatus, string> = {
  nao_iniciado: 'Não iniciado',
  em_andamento: 'Em andamento',
  documento_pendente: 'Documento pendente',
  concluido: 'Concluído',
  nao_aplicavel: 'Não aplicável',
};

export const ChecklistDocumentsView: React.FC<ChecklistDocumentsProps> = ({
  workspace,
  ano,
  onUpdateWorkspace,
}) => {
  const [subTab, setSubTab] = useState<'checklist' | 'documentos'>('checklist');
  const [docTitulo, setDocTitulo] = useState('');
  const [docTipo, setDocTipo] = useState<DocumentRecord['tipo']>('Comprovante');
  const [docArquivo, setDocArquivo] = useState('');
  const [docData, setDocData] = useState(`${ano}-03-15`);
  const [docValor, setDocValor] = useState('');

  const yearChecklist = workspace.checklist.filter((c) => c.anoCalendario === ano);
  const applicable = yearChecklist.filter((c) => c.status !== 'nao_aplicavel');
  const completed = applicable.filter((c) => c.status === 'concluido').length;
  const progressPct = applicable.length > 0 ? (completed / applicable.length) * 100 : 0;

  const yearDocs = workspace.documents.filter((d) => d.anoCalendario === ano);

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitulo.trim()) return;
    const novo: DocumentRecord = {
      id: generateId('doc'),
      anoCalendario: ano,
      titulo: docTitulo.trim(),
      tipo: docTipo,
      arquivoNome: docArquivo || 'comprovante_anexado.pdf',
      dataReferencia: docData,
      valor: Number(docValor) || undefined,
      situacao: 'validado',
    };
    onUpdateWorkspace(
      (prev) => ({ ...prev, documents: [novo, ...prev.documents] }),
      `Documento arquivado: ${novo.titulo}`
    );
    setDocTitulo('');
    setDocArquivo('');
    setDocValor('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Checklist Anual IRPF e Documentos ({ano})
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Acompanhe a preparação documental para a declaração e mantenha seus comprovantes organizados.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('checklist')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
              subTab === 'checklist'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Checklist Anual ({formatPercent(progressPct, 0)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('documentos')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
              subTab === 'documentos'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Documentos ({yearDocs.length})
          </button>
        </div>
      </div>

      {subTab === 'checklist' ? (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                Progresso da preparação documental {ano}
              </span>
              <span className="font-mono-num font-bold text-blue-700 dark:text-blue-400">
                {completed} de {applicable.length} concluídos ({formatPercent(progressPct, 0)})
              </span>
            </div>
            <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700 rounded-full transition-all"
                style={{ width: `${Math.min(100, progressPct)}%` }}
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {yearChecklist.map((item) => (
              <div
                key={item.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{item.grupo}</span>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5">
                    {item.titulo}
                  </p>
                </div>
                <select
                  value={item.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as ChecklistStatus;
                    onUpdateWorkspace(
                      (prev) => ({
                        ...prev,
                        checklist: prev.checklist.map((c) =>
                          c.id === item.id ? { ...c, status: nextStatus } : c
                        ),
                      }),
                      `Checklist IRPF atualizado: ${item.titulo}`
                    );
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border bg-white dark:bg-slate-950 ${
                    item.status === 'concluido'
                      ? 'border-green-300 text-green-700 dark:border-green-800 dark:text-green-400'
                      : item.status === 'documento_pendente'
                      ? 'border-red-300 text-red-600 dark:border-red-800 dark:text-red-400'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {Object.entries(CHECKLIST_STATUS_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <form
            onSubmit={handleAddDoc}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
          >
            <input
              type="text"
              required
              value={docTitulo}
              onChange={(e) => setDocTitulo(e.target.value)}
              placeholder="Título do comprovante"
              className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              value={docTipo}
              onChange={(e) => setDocTipo(e.target.value as DocumentRecord['tipo'])}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="Comprovante">Comprovante</option>
              <option value="Recibo Médico">Recibo Médico</option>
              <option value="Nota Fiscal">Nota Fiscal</option>
              <option value="Informe de Rendimentos">Informe de Rendimentos</option>
              <option value="Boleto Imposto">Boleto Imposto</option>
              <option value="Contrato">Contrato</option>
              <option value="Outro">Outro</option>
            </select>
            <input
              type="date"
              value={docData}
              onChange={(e) => setDocData(e.target.value)}
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              step="0.01"
              value={docValor}
              onChange={(e) => setDocValor(e.target.value)}
              placeholder="Valor (opcional)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setDocArquivo(e.target.files?.[0]?.name || '')}
              className="sm:col-span-3 text-xs text-slate-600 dark:text-slate-300"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              Anexar Documento
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {yearDocs.map((doc) => (
              <div
                key={doc.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {doc.tipo} · {formatDateBR(doc.dataReferencia)}
                    </p>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {doc.titulo}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {doc.arquivoNome}
                      {doc.valor ? ` · ${formatBRL(doc.valor)}` : ''}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 mt-1 text-[11px] font-semibold ${
                        doc.situacao === 'validado'
                          ? 'text-green-700 dark:text-green-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <FolderCheck className="w-3 h-3" />
                      {doc.situacao === 'validado' ? 'Validado' : 'Pendente revisão'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWorkspace(
                      (prev) => ({
                        ...prev,
                        documents: prev.documents.filter((x) => x.id !== doc.id),
                      }),
                      `Documento removido: ${doc.titulo}`
                    )
                  }
                  className="p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
