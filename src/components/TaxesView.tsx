import React, { useState } from 'react';
import { CheckCircle2, Info, Plus, Trash2 } from 'lucide-react';
import type { TaxEntry, TaxKind, TaxSphere, WorkspaceData } from '../types/finance';
import { computeTaxSummary } from '../utils/calculations';
import { formatBRL, formatDateBR, formatMonthYearBR, formatPercent, generateId } from '../utils/formatters';
import { TaxSphereChart } from './Charts';

interface TaxesViewProps {
  workspace: WorkspaceData;
  competencia: string;
  ano: number;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
}

const TAX_KINDS: TaxKind[] = [
  'IPTU',
  'IPVA',
  'IRRF',
  'INSS',
  'FGTS',
  'Imposto de Renda',
  'Imposto sobre Investimentos',
  'Imposto sobre Aluguel',
  'Taxa Municipal',
  'Taxa Estadual',
  'Taxa Federal',
  'Licenciamento',
  'Outros',
];

export const TaxesView: React.FC<TaxesViewProps> = ({
  workspace,
  competencia,
  ano,
  onUpdateWorkspace,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [filterEsfera, setFilterEsfera] = useState<'todas' | TaxSphere>('todas');
  const [tipo, setTipo] = useState<TaxKind>('IPTU');
  const [esfera, setEsfera] = useState<TaxSphere>('municipal');
  const [descricao, setDescricao] = useState('');
  const [valorOriginal, setValorOriginal] = useState('');
  const [jurosMultas, setJurosMultas] = useState('0');
  const [dataVencimento, setDataVencimento] = useState(`${competencia}-20`);
  const [situacao, setSituacao] = useState<'previsto' | 'pendente' | 'pago' | 'vencido'>('pendente');
  const [orgao, setOrgao] = useState('Prefeitura Municipal');
  const [bemOuRendimento, setBemOuRendimento] = useState('');
  const [numeroParcela, setNumeroParcela] = useState('');

  const summary = computeTaxSummary(workspace, ano, competencia);
  const yearTaxes = workspace.taxes.filter((t) => t.anoCalendario === ano);
  const userTaxes = yearTaxes
    .filter((t) => !t.encargoEmpregador && (filterEsfera === 'todas' || t.esfera === filterEsfera))
    .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento));
  const fgtsEntries = yearTaxes.filter((t) => t.encargoEmpregador);

  const handleAddTax = (e: React.FormEvent) => {
    e.preventDefault();
    const orig = Number(valorOriginal) || 0;
    const juros = Number(jurosMultas) || 0;
    if (!descricao.trim() || orig <= 0) return;

    const isFgts = tipo === 'FGTS';
    const novo: TaxEntry = {
      id: generateId('tax'),
      anoCalendario: ano,
      tipo,
      esfera: isFgts ? 'federal' : esfera,
      encargoEmpregador: isFgts,
      descricao: descricao.trim(),
      valorOriginal: orig,
      jurosMultas: juros,
      valorTotalPago: situacao === 'pago' ? orig + juros : 0,
      competencia: dataVencimento.slice(0, 7),
      dataVencimento,
      dataPagamento: situacao === 'pago' ? dataVencimento : undefined,
      situacao,
      orgaoArrecadador: orgao.trim() || 'Órgão Público',
      bemOuRendimento: bemOuRendimento.trim() || undefined,
      numeroParcela: numeroParcela.trim() || undefined,
    };

    onUpdateWorkspace(
      (prev) => ({ ...prev, taxes: [novo, ...prev.taxes] }),
      `Tributo cadastrado em Meus Impostos: ${novo.tipo} — ${novo.descricao}`
    );
    setDescricao('');
    setValorOriginal('');
    setJurosMultas('0');
    setShowForm(false);
  };

  const handleMarkPaid = (taxId: string) => {
    onUpdateWorkspace(
      (prev) => ({
        ...prev,
        taxes: prev.taxes.map((t) =>
          t.id === taxId
            ? {
                ...t,
                situacao: 'pago',
                dataPagamento: new Date().toISOString().slice(0, 10),
                valorTotalPago: t.valorOriginal + t.jurosMultas,
              }
            : t
        ),
      }),
      `Imposto marcado como pago`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Meus Impostos — Exercício {ano}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Controle tributos municipais, estaduais e federais pagos e previstos, juros/multas e vencimentos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" /> Cadastrar Imposto ou Taxa
        </button>
      </div>

      {/* Aviso explícito de transparência fiscal */}
      <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-700 dark:text-blue-400" />
        <span>
          O indicador de <strong>Carga financeira de impostos</strong> representa apenas os tributos cadastrados pelo usuário no Bandeira Control, não sendo uma apuração fiscal oficial. Depósitos de FGTS do empregador são mantidos em bloco separado e não somam à sua carga tributária paga.
        </span>
      </div>

      {/* KPIs de Impostos */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Impostos pagos no mês ({formatMonthYearBR(competencia)})
          </span>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatBRL(summary.pagosMes)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Impostos pagos no ano ({ano})
          </span>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-red-600 dark:text-red-400">
            {formatBRL(summary.pagosAno)}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Previsto total: <span className="font-mono-num">{formatBRL(summary.previstosAno)}</span>
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Carga financeira de impostos
          </span>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-blue-700 dark:text-blue-400">
            {formatPercent(summary.cargaFinanceiraPct)}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Sobre renda cadastrada de <span className="font-mono-num">{formatBRL(summary.rendaTotalAno)}</span>
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Juros e multas pagos ({ano})
          </span>
          <p
            className={`mt-1.5 font-mono-num text-2xl font-bold ${
              summary.jurosMultasAno > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-green-700 dark:text-green-400'
            }`}
          >
            {formatBRL(summary.jurosMultasAno)}
          </p>
        </div>
      </section>

      {showForm && (
        <form
          onSubmit={handleAddTax}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={tipo}
              onChange={(e) => {
                const k = e.target.value as TaxKind;
                setTipo(k);
                if (k === 'IPTU' || k === 'Taxa Municipal') setEsfera('municipal');
                else if (k === 'IPVA' || k === 'Licenciamento' || k === 'Taxa Estadual') setEsfera('estadual');
                else setEsfera('federal');
              }}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {TAX_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <select
              value={esfera}
              onChange={(e) => setEsfera(e.target.value as TaxSphere)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="municipal">Esfera Municipal</option>
              <option value="estadual">Esfera Estadual</option>
              <option value="federal">Esfera Federal</option>
            </select>
            <input
              type="text"
              required
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descrição (ex.: IPTU Parcela 4/10)"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              step="0.01"
              required
              value={valorOriginal}
              onChange={(e) => setValorOriginal(e.target.value)}
              placeholder="Valor original (R$)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              step="0.01"
              value={jurosMultas}
              onChange={(e) => setJurosMultas(e.target.value)}
              placeholder="Juros e multas (R$)"
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="date"
              required
              value={dataVencimento}
              onChange={(e) => setDataVencimento(e.target.value)}
              className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              value={situacao}
              onChange={(e) => setSituacao(e.target.value as TaxEntry['situacao'])}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="pendente">Pendente</option>
              <option value="previsto">Previsto</option>
              <option value="pago">Pago</option>
              <option value="vencido">Vencido</option>
            </select>
            <input
              type="text"
              value={orgao}
              onChange={(e) => setOrgao(e.target.value)}
              placeholder="Órgão arrecadador"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={bemOuRendimento}
              onChange={(e) => setBemOuRendimento(e.target.value)}
              placeholder="Bem ou rendimento relacionado"
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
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
              Salvar Tributo
            </button>
          </div>
        </form>
      )}

      {/* Esferas + FGTS separado */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Impostos Pagos por Esfera ({ano})
          </h2>
          <TaxSphereChart
            municipal={summary.porEsfera.municipal}
            estadual={summary.porEsfera.estadual}
            federal={summary.porEsfera.federal}
          />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              FGTS — Depósitos Vinculados (Empregador)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separado dos tributos pagos pelo trabalhador. Total acumulado em {ano}:{' '}
              <strong className="font-mono-num text-green-700 dark:text-green-400">
                {formatBRL(summary.fgtsDepositosAno)}
              </strong>
            </p>
          </div>
          {fgtsEntries.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Nenhum registro de FGTS neste exercício.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {fgtsEntries.map((fg) => (
                <div key={fg.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-200">{fg.descricao}</p>
                    <p className="text-[11px] text-slate-500">{formatDateBR(fg.dataVencimento)}</p>
                  </div>
                  <span className="font-mono-num font-semibold text-green-700 dark:text-green-400">
                    {formatBRL(fg.valorOriginal)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tabela de Impostos e Calendário */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Calendário e Histórico Tributário ({userTaxes.length})
          </h2>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['todas', 'municipal', 'estadual', 'federal'] as const).map((esf) => (
              <button
                key={esf}
                type="button"
                onClick={() => setFilterEsfera(esf)}
                className={`px-2.5 py-1 text-xs font-semibold rounded capitalize ${
                  filterEsfera === esf
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {esf}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40">
                <th className="py-3 px-4">Imposto / Descrição</th>
                <th className="py-3 px-3">Esfera / Órgão</th>
                <th className="py-3 px-3">Vencimento</th>
                <th className="py-3 px-3">Situação</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {userTaxes.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {t.tipo} — {t.descricao}
                    </div>
                    {t.bemOuRendimento && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Vínculo: {t.bemOuRendimento}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 capitalize text-slate-700 dark:text-slate-300">
                    <div>{t.esfera}</div>
                    <div className="text-[11px] text-slate-400">{t.orgaoArrecadador}</div>
                  </td>
                  <td className="py-3 px-3 font-mono-num text-slate-700 dark:text-slate-300">
                    {formatDateBR(t.dataVencimento)}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`font-semibold capitalize ${
                        t.situacao === 'pago'
                          ? 'text-green-700 dark:text-green-400'
                          : t.situacao === 'vencido'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {t.situacao}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900 dark:text-white">
                    <div>{formatBRL(t.valorOriginal)}</div>
                    {t.jurosMultas > 0 && (
                      <div className="text-[11px] text-red-600 dark:text-red-400 font-normal">
                        + {formatBRL(t.jurosMultas)} juros/multa
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      {t.situacao !== 'pago' && (
                        <button
                          type="button"
                          onClick={() => handleMarkPaid(t.id)}
                          title="Marcar como pago"
                          className="p-1.5 text-green-700 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950 rounded"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateWorkspace(
                            (prev) => ({
                              ...prev,
                              taxes: prev.taxes.filter((x) => x.id !== t.id),
                            }),
                            `Imposto removido: ${t.descricao}`
                          )
                        }
                        title="Excluir"
                        className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
