import React, { useState } from 'react';
import {
  AlertTriangle,
  Download,
  Info,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type { FamilyMember, NavTab, UserProfile, WorkspaceData } from '../types/finance';
import { computeAlerts, computeAssistantInsights, computeDashboardSummary } from '../utils/calculations';
import { exportBackupJSON } from '../utils/exporters';
import { formatBRL, formatCpfCnpjInput, formatDateTimeBR, generateId } from '../utils/formatters';

export const AlertsView: React.FC<{
  workspace: WorkspaceData;
  competencia: string;
  ano: number;
  onNavigate: (tab: NavTab) => void;
}> = ({ workspace, competencia, ano, onNavigate }) => {
  const [filterNivel, setFilterNivel] = useState<'todos' | 'critico' | 'atencao' | 'azul'>('todos');
  const alerts = computeAlerts(workspace, competencia, ano);
  const filtered = alerts.filter((a) => (filterNivel === 'todos' ? true : a.nivel === filterNivel));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Alertas e Notificações ({alerts.length})
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monitoramento contínuo de vencimentos, limites de cartão, orçamento, impostos, IRPF e duplicidades.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
          {(
            [
              ['todos', 'Todos'],
              ['critico', 'Críticos'],
              ['atencao', 'Atenção'],
              ['azul', 'Informativos'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterNivel(id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                filterNivel === id
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
          Nenhum alerta encontrado neste nível.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((al) => (
            <div
              key={al.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    al.nivel === 'critico'
                      ? 'text-red-600'
                      : al.nivel === 'atencao'
                      ? 'text-amber-500'
                      : 'text-blue-700'
                  }`}
                />
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {al.categoria} ·{' '}
                    {al.nivel === 'critico' ? 'Crítico' : al.nivel === 'atencao' ? 'Atenção' : 'Informativo'}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{al.titulo}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{al.descricao}</p>
                </div>
              </div>
              {al.targetTab && (
                <button
                  type="button"
                  onClick={() => onNavigate(al.targetTab!)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start sm:self-center"
                >
                  Resolver no módulo
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AssistantView: React.FC<{
  workspace: WorkspaceData;
  competencia: string;
  ano: number;
}> = ({ workspace, competencia, ano }) => {
  const insights = computeAssistantInsights(workspace, competencia, ano);
  const dash = computeDashboardSummary(workspace, competencia);
  const [cutPct, setCutPct] = useState(15);

  const economiaSimulada = (dash.despesasMes * cutPct) / 100;
  const saldoSimulado = dash.resultadoMensal + economiaSimulada;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          Assistente Financeiro Analítico
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Leitura automática dos seus números em {ano}, diferenciando fatos apurados, projeções, simulações e pontos que exigem validação profissional.
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-700 dark:text-blue-400" />
        <span>
          As análises abaixo são geradas a partir dos seus lançamentos e servem para apoio gerencial. Elas não constituem aconselhamento contábil, jurídico, tributário ou de investimento definitivo.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((ins) => (
          <div
            key={ins.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-blue-700 dark:text-blue-400">{ins.tipo}</span>
              <span className="text-slate-400 capitalize">{ins.severidade}</span>
            </div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {ins.titulo}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {ins.mensagem}
            </p>
          </div>
        ))}
      </div>

      {/* Simulador interativo */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">Simulação</span>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Simulador de Economia Mensal em Despesas Variáveis
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ajuste o percentual de redução nas despesas do mês para projetar o impacto no resultado mensal e anual.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <input
            type="range"
            min="5"
            max="35"
            step="5"
            value={cutPct}
            onChange={(e) => setCutPct(Number(e.target.value))}
            className="flex-1 accent-blue-700"
          />
          <span className="font-mono-num text-sm font-bold text-blue-700 dark:text-blue-400 w-16 text-right">
            -{cutPct}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
            <span className="text-slate-500">Economia mensal simulada</span>
            <p className="font-mono-num text-lg font-bold text-green-700 dark:text-green-400 mt-1">
              +{formatBRL(economiaSimulada)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
            <span className="text-slate-500">Novo resultado mensal projetado</span>
            <p className="font-mono-num text-lg font-bold text-blue-700 dark:text-blue-400 mt-1">
              {formatBRL(saldoSimulado)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
            <span className="text-slate-500">Impacto acumulado em 12 meses</span>
            <p className="font-mono-num text-lg font-bold text-slate-900 dark:text-white mt-1">
              {formatBRL(economiaSimulada * 12)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProfileFamilyView: React.FC<{
  workspace: WorkspaceData;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
}> = ({ workspace, onUpdateWorkspace }) => {
  const [profile, setProfile] = useState<UserProfile>(workspace.profile);
  const [savedMsg, setSavedMsg] = useState(false);

  const [newMemberNome, setNewMemberNome] = useState('');
  const [newMemberPapel, setNewMemberPapel] = useState<FamilyMember['papel']>('Cônjuge');
  const [newMemberRenda, setNewMemberRenda] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateWorkspace(
      (prev) => ({ ...prev, profile }),
      'Perfil do usuário e preferências atualizados'
    );
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 800 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfile((p) => ({ ...p, fotoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberNome.trim()) return;
    const novo: FamilyMember = {
      id: generateId('fam'),
      nome: newMemberNome.trim(),
      papel: newMemberPapel,
      rendaMensalReferencia: Number(newMemberRenda) || undefined,
    };
    onUpdateWorkspace(
      (prev) => ({ ...prev, familyMembers: [...prev.familyMembers, novo] }),
      `Membro da família adicionado: ${novo.nome}`
    );
    setNewMemberNome('');
    setNewMemberRenda('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Perfil do Usuário e Família
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Configure gestão individual ou familiar, ano financeiro padrão e preferências de notificação.
        </p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center gap-5">
          {profile.fotoUrl ? (
            <img
              src={profile.fotoUrl}
              alt={profile.nome}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-700 dark:text-blue-400">
              <User className="w-7 h-7" />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="inline-block px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
              Alterar foto opcional
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
            {profile.fotoUrl && (
              <button
                type="button"
                onClick={() => setProfile((p) => ({ ...p, fotoUrl: undefined }))}
                className="ml-3 text-xs text-red-600 hover:underline"
              >
                Remover foto
              </button>
            )}
            <p className="text-[11px] text-slate-500">CPF e dados pessoais são opcionais e protegidos.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nome completo
            </label>
            <input
              type="text"
              required
              value={profile.nome}
              onChange={(e) => setProfile({ ...profile, nome: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              CPF (opcional)
            </label>
            <input
              type="text"
              value={profile.cpfOpcional || ''}
              onChange={(e) =>
                setProfile({ ...profile, cpfOpcional: formatCpfCnpjInput(e.target.value) })
              }
              placeholder="000.000.000-00"
              className="w-full px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Estado civil
            </label>
            <select
              value={profile.estadoCivil}
              onChange={(e) =>
                setProfile({ ...profile, estadoCivil: e.target.value as UserProfile['estadoCivil'] })
              }
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="Solteiro(a)">Solteiro(a)</option>
              <option value="Casado(a)">Casado(a)</option>
              <option value="União Estável">União Estável</option>
              <option value="Divorciado(a)">Divorciado(a)</option>
              <option value="Viúvo(a)">Viúvo(a)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Modo de gestão
            </label>
            <select
              value={profile.modoGestao}
              onChange={(e) =>
                setProfile({ ...profile, modoGestao: e.target.value as 'individual' | 'familiar' })
              }
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="familiar">Familiar</option>
              <option value="individual">Individual</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Ano financeiro padrão
            </label>
            <select
              value={profile.anoFinanceiroPadrao}
              onChange={(e) =>
                setProfile({ ...profile, anoFinanceiroPadrao: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value={2027}>2027</option>
              <option value={2026}>2026</option>
              <option value={2028}>2028</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Número de dependentes
            </label>
            <input
              type="number"
              min="0"
              value={profile.numeroDependentes}
              onChange={(e) =>
                setProfile({ ...profile, numeroDependentes: Number(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
            Preferências de Notificações
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 dark:text-slate-300">
            {(
              [
                ['vencimentos', 'Contas próximas do vencimento'],
                ['limiteCartao', 'Cartão próximo do limite'],
                ['orcamento', 'Alertas de orçamento'],
                ['impostos', 'Vencimentos de impostos'],
                ['irpfDocumentos', 'Documentos pendentes IRPF'],
                ['resumoMensal', 'Fechamento financeiro mensal'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.notificacoes[key]}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      notificacoes: { ...profile.notificacoes, [key]: e.target.checked },
                    })
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          {savedMsg && (
            <span className="text-xs font-semibold text-green-700 dark:text-green-400">
              Perfil salvo com sucesso.
            </span>
          )}
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
          >
            Salvar Perfil
          </button>
        </div>
      </form>

      {/* Membros da Família */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Membros da Família ({workspace.familyMembers.length})
        </h2>

        <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={newMemberNome}
            onChange={(e) => setNewMemberNome(e.target.value)}
            placeholder="Nome do membro"
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <select
            value={newMemberPapel}
            onChange={(e) => setNewMemberPapel(e.target.value as FamilyMember['papel'])}
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="Cônjuge">Cônjuge</option>
            <option value="Filho(a)">Filho(a)</option>
            <option value="Titular">Titular</option>
            <option value="Outro">Outro</option>
          </select>
          <input
            type="number"
            step="0.01"
            value={newMemberRenda}
            onChange={(e) => setNewMemberRenda(e.target.value)}
            placeholder="Renda de referência (opcional)"
            className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4" /> Adicionar Membro
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {workspace.familyMembers.map((m) => (
            <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <span className="font-semibold text-slate-900 dark:text-white">{m.nome}</span>
                <span className="ml-2 text-slate-500">· {m.papel}</span>
                {m.rendaMensalReferencia ? (
                  <span className="ml-2 font-mono-num text-slate-500">
                    · Ref.: {formatBRL(m.rendaMensalReferencia)}
                  </span>
                ) : null}
              </div>
              {m.papel !== 'Titular' && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWorkspace(
                      (prev) => ({
                        ...prev,
                        familyMembers: prev.familyMembers.filter((x) => x.id !== m.id),
                      }),
                      `Membro removido: ${m.nome}`
                    )
                  }
                  className="p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const SecurityLgpdView: React.FC<{
  workspace: WorkspaceData;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
  onDeleteAccount: () => Promise<void>;
  onResetDemo?: () => Promise<void>;
}> = ({ workspace, onUpdateWorkspace, onDeleteAccount, onResetDemo }) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          Segurança, Privacidade e LGPD
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Autenticação em dois fatores, expiração de sessão, trilha de auditoria, backup e exclusão de dados.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            Controles de Acesso
          </h2>

          <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                Autenticação em dois fatores (2FA)
              </p>
              <p className="text-slate-500">Exige código de 6 dígitos no próximo login por e-mail/senha.</p>
            </div>
            <input
              type="checkbox"
              checked={workspace.profile.twoFactorEnabled}
              onChange={(e) =>
                onUpdateWorkspace(
                  (prev) => ({
                    ...prev,
                    profile: { ...prev.profile, twoFactorEnabled: e.target.checked },
                  }),
                  `2FA ${e.target.checked ? 'ativado' : 'desativado'}`
                )
              }
            />
          </label>

          <div className="flex items-center justify-between gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                Expiração automática da sessão
              </p>
              <p className="text-slate-500">Tempo máximo de validade do token de acesso.</p>
            </div>
            <select
              value={workspace.profile.sessionTimeoutMinutes}
              onChange={(e) =>
                onUpdateWorkspace(
                  (prev) => ({
                    ...prev,
                    profile: { ...prev.profile, sessionTimeoutMinutes: Number(e.target.value) },
                  }),
                  `Expiração de sessão ajustada para ${e.target.value} minutos`
                )
              }
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
            >
              <option value={15}>15 min</option>
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
              <option value={120}>120 min</option>
            </select>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Titularidade LGPD e Backup
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Consentimento registrado em{' '}
            <span className="font-mono-num font-semibold">
              {formatDateTimeBR(workspace.profile.lgpdConsentimentoEm)}
            </span>
            . O sistema nunca solicita nem armazena senhas bancárias.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() =>
                exportBackupJSON(
                  `bandeira_control_backup_${new Date().toISOString().slice(0, 10)}.json`,
                  workspace
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              <Download className="w-3.5 h-3.5" /> Exportar Backup Completo (JSON)
            </button>

            {onResetDemo && workspace.profile.email === 'demo@bandeiracontrol.com.br' && (
              <button
                type="button"
                onClick={onResetDemo}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Restaurar Dados Demo 2027
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Excluir conta e apagar todos os meus dados (LGPD Art. 18)
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-red-600 font-semibold">
                  Confirmar exclusão definitiva?
                </span>
                <button
                  type="button"
                  onClick={onDeleteAccount}
                  className="px-3 py-1.5 text-xs font-semibold rounded bg-red-600 text-white"
                >
                  Sim, excluir tudo
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Registro de Acessos e Histórico de Alterações */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Registro de Acessos Recentes
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-64 overflow-y-auto">
            {workspace.accessLogs.map((log) => (
              <div key={log.id} className="py-2">
                <div className="flex justify-between font-semibold text-slate-800 dark:text-slate-200">
                  <span>{log.evento}</span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {formatDateTimeBR(log.timestamp)}
                  </span>
                </div>
                <p className="text-slate-500 text-[11px]">{log.detalhe}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Histórico de Alterações (Rastreabilidade)
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-64 overflow-y-auto">
            {workspace.auditLogs.map((aud) => (
              <div key={aud.id} className="py-2">
                <div className="flex justify-between font-semibold text-slate-800 dark:text-slate-200">
                  <span>
                    {aud.entidade} · {aud.acao}
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {formatDateTimeBR(aud.timestamp)}
                  </span>
                </div>
                <p className="text-slate-500 text-[11px]">{aud.resumo}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ArchitectureDocsView: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Arquitetura, Regras de Negócio e Etapas — Bandeira Control
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Visão técnica e funcional estruturada pelas especialidades financeiras, contábeis, jurídicas (LGPD) e de engenharia.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Regras de Negócio e Conformidade Fiscal
          </h2>
          <ul className="list-disc pl-4 space-y-1.5">
            <li>Separação estrita entre finanças operacionais, Meus Impostos e Organizador do IRPF por ano-calendário.</li>
            <li>FGTS cadastrado exclusivamente como encargo/depósito do empregador, nunca somado à carga tributária paga pelo usuário.</li>
            <li>Reembolsos médicos abatidos do valor bruto para apuração do valor líquido suportado, evitando dupla consideração.</li>
            <li>Nenhuma despesa médica ou educacional é afirmada automaticamente como dedutível; exibe classificação preliminar e data da regra.</li>
            <li>Histórico de alterações preservado para rastreabilidade e correções sem perda de auditoria.</li>
          </ul>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Arquitetura Técnica e Segurança
          </h2>
          <ul className="list-disc pl-4 space-y-1.5">
            <li>Frontend React 19 + TypeScript + Tailwind CSS v4 (Modo Claro/Escuro) com gráficos SVG interativos e formatação pt-BR.</li>
            <li>Backend Express com autenticação por hash scrypt + salt aleatório e sessões Bearer assinadas com HMAC-SHA256 e expiração configurável.</li>
            <li>Dados persistidos no servidor por usuário, com backup JSON, exportação CSV/Excel e exclusão definitiva LGPD.</li>
            <li>Nenhuma senha bancária é solicitada ou armazenada; dados fiscais e CPF são opcionais e mascarados na interface.</li>
          </ul>
        </div>

        <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Plano de Desenvolvimento em 4 Fases
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
              <p className="font-bold text-blue-800 dark:text-blue-300">Fase 1 — MVP (Entregue)</p>
              <p className="mt-1">Login/2FA, Dashboard 2027, Contas, Cartões, Transações, Categorias, Orçamento, Relatórios, Meus Impostos, IRPF, Prestadores, Anexos e Exportação.</p>
            </div>
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
              <p className="font-bold text-blue-800 dark:text-blue-300">Fase 2 — Planejamento (Entregue)</p>
              <p className="mt-1">Metas com aportes, Patrimônio líquido, Projeções de parcelas futuras, Checklist fiscal de 20 itens, Alertas e Gestão Familiar.</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p className="font-bold text-slate-900 dark:text-white">Fase 3 — Inteligência (Base ativa)</p>
              <p className="mt-1">Assistente analítico por regras reais já ativo no MVP; evolução futura para leitura assistida de comprovantes (OCR com validação do usuário).</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p className="font-bold text-slate-900 dark:text-white">Fase 4 — Integrações (Roadmap)</p>
              <p className="mt-1">Importação OFX/CSV/Excel bancário, sincronização multi-dispositivo em nuvem e Open Finance autorizado.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
