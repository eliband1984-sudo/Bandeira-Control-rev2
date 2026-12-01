import React, { useState } from 'react';
import { CreditCard as CardIcon, Landmark, Plus, Trash2, Wallet, CheckCircle2 } from 'lucide-react';
import type {
  Account,
  AccountType,
  AssetDebt,
  AssetDebtCategory,
  CreditCard,
  WorkspaceData,
} from '../types/finance';
import { computeCardSummaries, computePatrimony } from '../utils/calculations';
import { formatBRL, formatPercent, generateId } from '../utils/formatters';

interface AccountsCardsPatrimonyViewProps {
  workspace: WorkspaceData;
  competencia: string;
  ano: number;
  onUpdateWorkspace: (updater: (prev: WorkspaceData) => WorkspaceData, auditSummary: string) => void;
  onPayCardInvoice: (cardId: string, amount: number, accountId: string) => void;
}

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  conta_corrente: 'Conta-corrente',
  poupanca: 'Conta-poupança',
  carteira_digital: 'Carteira digital',
  dinheiro: 'Dinheiro',
  investimento: 'Investimentos',
};

const ASSET_CATEGORY_LABELS: Record<AssetDebtCategory, string> = {
  imovel: 'Imóvel',
  veiculo: 'Veículo',
  consorcio: 'Consórcio',
  financiamento: 'Financiamento',
  emprestimo: 'Empréstimo',
  outro_bem: 'Outro bem',
  outra_divida: 'Outra dívida',
};

export const AccountsCardsPatrimonyView: React.FC<AccountsCardsPatrimonyViewProps> = ({
  workspace,
  competencia,
  ano,
  onUpdateWorkspace,
  onPayCardInvoice,
}) => {
  const [subTab, setSubTab] = useState<'contas' | 'cartoes' | 'patrimonio'>('contas');

  // Form Conta
  const [showAccForm, setShowAccForm] = useState(false);
  const [accNome, setAccNome] = useState('');
  const [accInst, setAccInst] = useState('');
  const [accTipo, setAccTipo] = useState<AccountType>('conta_corrente');
  const [accSaldo, setAccSaldo] = useState('');

  // Form Cartão
  const [showCardForm, setShowCardForm] = useState(false);
  const [cardNome, setCardNome] = useState('');
  const [cardInst, setCardInst] = useState('');
  const [cardTipo, setCardTipo] = useState<'credito' | 'beneficios'>('credito');
  const [cardBandeira, setCardBandeira] = useState('Visa');
  const [cardDigitos, setCardDigitos] = useState('');
  const [cardLimite, setCardLimite] = useState('');
  const [cardFech, setCardFech] = useState('15');
  const [cardVenc, setCardVenc] = useState('25');

  // Pagamento de fatura
  const [payingCardId, setPayingCardId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payAccountId, setPayAccountId] = useState(workspace.accounts[0]?.id || '');

  // Form Patrimônio (Bens e Dívidas)
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [assetTipo, setAssetTipo] = useState<'bem' | 'divida'>('bem');
  const [assetCat, setAssetCat] = useState<AssetDebtCategory>('imovel');
  const [assetNome, setAssetNome] = useState('');
  const [assetValor, setAssetValor] = useState('');
  const [assetParcela, setAssetParcela] = useState('');

  const cardSummaries = computeCardSummaries(workspace, competencia);
  const patrimony = computePatrimony(workspace, competencia);

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accNome.trim()) return;
    const novo: Account = {
      id: generateId('acc'),
      nome: accNome.trim(),
      instituicao: accInst.trim() || 'Instituição Financeira',
      tipo: accTipo,
      saldoInicial: Number(accSaldo) || 0,
      saldoAtual: Number(accSaldo) || 0,
      cor: accTipo === 'investimento' ? '#16A34A' : '#1D4ED8',
      ativa: true,
    };
    onUpdateWorkspace(
      (prev) => ({ ...prev, accounts: [...prev.accounts, novo] }),
      `Conta adicionada: ${novo.nome}`
    );
    setAccNome('');
    setAccInst('');
    setAccSaldo('');
    setShowAccForm(false);
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardNome.trim()) return;
    const novo: CreditCard = {
      id: generateId('card'),
      nome: cardNome.trim(),
      instituicao: cardInst.trim() || 'Banco Emissor',
      tipoCartao: cardTipo,
      bandeira: cardBandeira,
      ultimosDigitos: cardDigitos.slice(0, 4) || '0000',
      limiteTotal: Number(cardLimite) || 1000,
      diaFechamento: Math.min(28, Math.max(1, Number(cardFech) || 15)),
      diaVencimento: Math.min(28, Math.max(1, Number(cardVenc) || 25)),
      contaPagamentoId: workspace.accounts[0]?.id || '',
      cor: '#1E3A8A',
      ativo: true,
    };
    onUpdateWorkspace(
      (prev) => ({ ...prev, creditCards: [...prev.creditCards, novo] }),
      `Cartão adicionado: ${novo.nome}`
    );
    setCardNome('');
    setCardInst('');
    setCardDigitos('');
    setCardLimite('');
    setShowCardForm(false);
  };

  const handleAddAssetDebt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetNome.trim()) return;
    const val = Number(assetValor) || 0;
    const novo: AssetDebt = {
      id: generateId(assetTipo === 'bem' ? 'ast' : 'dbt'),
      tipo: assetTipo,
      categoria: assetCat,
      nome: assetNome.trim(),
      valorAtual: val,
      saldoDevedor: assetTipo === 'divida' ? val : undefined,
      parcelaMensal: assetTipo === 'divida' ? Number(assetParcela) || 0 : undefined,
      anoCalendario: ano,
    };
    onUpdateWorkspace(
      (prev) => ({ ...prev, assetsDebts: [...prev.assetsDebts, novo] }),
      `${assetTipo === 'bem' ? 'Bem' : 'Dívida'} cadastrado(a): ${novo.nome}`
    );
    setAssetNome('');
    setAssetValor('');
    setAssetParcela('');
    setShowAssetForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Contas, Cartões e Patrimônio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Saldos, faturas atuais e futuras, limites, bens e dívidas familiares.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
          {(
            [
              ['contas', 'Contas e Carteiras'],
              ['cartoes', 'Cartões de Crédito'],
              ['patrimonio', 'Patrimônio Líquido'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                subTab === id
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* CONTAS */}
      {subTab === 'contas' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Saldo consolidado em contas e investimentos:{' '}
              <strong className="font-mono-num text-slate-900 dark:text-white">
                {formatBRL(patrimony.totalContas + patrimony.totalInvestimentos)}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => setShowAccForm(!showAccForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4" /> Nova Conta
            </button>
          </div>

          {showAccForm && (
            <form
              onSubmit={handleAddAccount}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                value={accNome}
                onChange={(e) => setAccNome(e.target.value)}
                placeholder="Nome da conta"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={accInst}
                onChange={(e) => setAccInst(e.target.value)}
                placeholder="Banco / Instituição"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <select
                value={accTipo}
                onChange={(e) => setAccTipo(e.target.value as AccountType)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {Object.entries(ACCOUNT_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  required
                  value={accSaldo}
                  onChange={(e) => setAccSaldo(e.target.value)}
                  placeholder="Saldo (R$)"
                  className="flex-1 px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
                >
                  Salvar
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {workspace.accounts.map((acc) => (
              <div
                key={acc.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {ACCOUNT_TYPE_LABELS[acc.tipo]} · {acc.instituicao}
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {acc.nome}
                    </h3>
                  </div>
                  <Wallet className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Saldo atual</span>
                    <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                      {formatBRL(acc.saldoAtual)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateWorkspace(
                        (prev) => ({
                          ...prev,
                          accounts: prev.accounts.filter((a) => a.id !== acc.id),
                        }),
                        `Conta removida: ${acc.nome}`
                      )
                    }
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                    title="Remover conta"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CARTÕES */}
      {subTab === 'cartoes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acompanhe limite disponível, faturas futuras de parcelamentos e realize pagamentos totais ou parciais.
            </p>
            <button
              type="button"
              onClick={() => setShowCardForm(!showCardForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4" /> Novo Cartão
            </button>
          </div>

          {showCardForm && (
            <form
              onSubmit={handleAddCard}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                value={cardNome}
                onChange={(e) => setCardNome(e.target.value)}
                placeholder="Nome do cartão"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={cardInst}
                onChange={(e) => setCardInst(e.target.value)}
                placeholder="Banco emissor"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <select
                value={cardTipo}
                onChange={(e) => setCardTipo(e.target.value as 'credito' | 'beneficios')}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="credito">Cartão de Crédito</option>
                <option value="beneficios">Cartão de Benefícios</option>
              </select>
              <input
                type="text"
                value={cardBandeira}
                onChange={(e) => setCardBandeira(e.target.value)}
                placeholder="Bandeira (Visa, Master)"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                maxLength={4}
                value={cardDigitos}
                onChange={(e) => setCardDigitos(e.target.value)}
                placeholder="4 últimos dígitos"
                className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                required
                value={cardLimite}
                onChange={(e) => setCardLimite(e.target.value)}
                placeholder="Limite total (R$)"
                className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                min="1"
                max="28"
                value={cardFech}
                onChange={(e) => setCardFech(e.target.value)}
                placeholder="Dia fechamento"
                className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                min="1"
                max="28"
                value={cardVenc}
                onChange={(e) => setCardVenc(e.target.value)}
                placeholder="Dia vencimento"
                className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
              >
                Cadastrar Cartão
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {cardSummaries.map((cs) => (
              <div
                key={cs.card.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cs.card.instituicao} · {cs.card.bandeira} •••• {cs.card.ultimosDigitos}
                    </p>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {cs.card.nome}
                    </h3>
                  </div>
                  <CardIcon className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Fatura atual</span>
                    <p className="font-mono-num text-base font-bold text-red-600 dark:text-red-400 mt-0.5">
                      {formatBRL(cs.faturaAtual)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Próximas faturas</span>
                    <p className="font-mono-num text-base font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                      {formatBRL(cs.proximasFaturas)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Limite disponível</span>
                    <p className="font-mono-num text-base font-bold text-green-700 dark:text-green-400 mt-0.5">
                      {formatBRL(cs.limiteDisponivel)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Utilização do limite ({formatBRL(cs.limiteUtilizado)} de {formatBRL(cs.card.limiteTotal)})
                    </span>
                    <span
                      className={`font-mono-num font-semibold ${
                        cs.percentualUso >= 80
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      {formatPercent(cs.percentualUso)}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        cs.percentualUso >= 80 ? 'bg-red-600' : 'bg-blue-700'
                      }`}
                      style={{ width: `${Math.min(100, cs.percentualUso)}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Fecha dia {cs.card.diaFechamento} · Vence dia {cs.card.diaVencimento} ·{' '}
                    {cs.comprasParceladasCount} parcelamento(s) ativo(s)
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setPayingCardId(payingCardId === cs.card.id ? null : cs.card.id);
                      setPayAmount(String(cs.faturaAtual.toFixed(2)));
                      setPayAccountId(cs.card.contaPagamentoId || workspace.accounts[0]?.id || '');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Pagar Fatura
                  </button>
                </div>

                {payingCardId === cs.card.id && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-32 px-2.5 py-1.5 text-xs font-mono-num rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      placeholder="Valor R$"
                    />
                    <select
                      value={payAccountId}
                      onChange={(e) => setPayAccountId(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {workspace.accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.nome} ({formatBRL(a.saldoAtual)})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const amt = Number(payAmount);
                        if (amt > 0 && payAccountId) {
                          onPayCardInvoice(cs.card.id, amt, payAccountId);
                          setPayingCardId(null);
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold rounded bg-green-700 text-white"
                    >
                      Confirmar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PATRIMÔNIO LÍQUIDO */}
      {subTab === 'patrimonio' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total de Bens, Saldos e Investimentos
              </span>
              <p className="mt-1.5 font-mono-num text-2xl font-bold text-green-700 dark:text-green-400">
                {formatBRL(patrimony.totalAtivos)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total de Dívidas e Faturas Abertas
              </span>
              <p className="mt-1.5 font-mono-num text-2xl font-bold text-red-600 dark:text-red-400">
                {formatBRL(patrimony.totalPassivos)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Patrimônio Líquido (Ativos − Passivos)
              </span>
              <p className="mt-1.5 font-mono-num text-2xl font-bold text-blue-700 dark:text-blue-400">
                {formatBRL(patrimony.patrimonioLiquido)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Landmark className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Bens, Imóveis, Veículos e Obrigações
            </h2>
            <button
              type="button"
              onClick={() => setShowAssetForm(!showAssetForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
            >
              <Plus className="w-4 h-4" /> Adicionar Bem ou Dívida
            </button>
          </div>

          {showAssetForm && (
            <form
              onSubmit={handleAddAssetDebt}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <select
                value={assetTipo}
                onChange={(e) => setAssetTipo(e.target.value as 'bem' | 'divida')}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="bem">Bem / Direito</option>
                <option value="divida">Dívida / Obrigação</option>
              </select>
              <select
                value={assetCat}
                onChange={(e) => setAssetCat(e.target.value as AssetDebtCategory)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {Object.entries(ASSET_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={assetNome}
                onChange={(e) => setAssetNome(e.target.value)}
                placeholder="Descrição do bem ou dívida"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                step="0.01"
                required
                value={assetValor}
                onChange={(e) => setAssetValor(e.target.value)}
                placeholder={assetTipo === 'bem' ? 'Valor atual (R$)' : 'Saldo devedor (R$)'}
                className="px-3 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="flex gap-2">
                {assetTipo === 'divida' && (
                  <input
                    type="number"
                    step="0.01"
                    value={assetParcela}
                    onChange={(e) => setAssetParcela(e.target.value)}
                    placeholder="Parcela/mês"
                    className="w-28 px-2.5 py-2 text-xs font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                )}
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
                >
                  Salvar
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspace.assetsDebts.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <span
                    className={`text-[11px] font-semibold ${
                      item.tipo === 'bem'
                        ? 'text-green-700 dark:text-green-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {item.tipo === 'bem' ? 'Bem' : 'Dívida'} · {ASSET_CATEGORY_LABELS[item.categoria]}
                  </span>
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                    {item.nome}
                  </h3>
                  {item.parcelaMensal ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Parcela mensal: <span className="font-mono-num">{formatBRL(item.parcelaMensal)}</span>
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                    {formatBRL(item.saldoDevedor ?? item.valorAtual)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateWorkspace(
                        (prev) => ({
                          ...prev,
                          assetsDebts: prev.assetsDebts.filter((x) => x.id !== item.id),
                        }),
                        `Registro patrimonial removido: ${item.nome}`
                      )
                    }
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
