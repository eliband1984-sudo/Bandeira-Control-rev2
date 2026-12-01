import React, { useEffect, useState } from 'react';
import { Paperclip, Plus, Trash2, X } from 'lucide-react';
import type {
  CostCenter,
  ExpenseNature,
  PaymentMethod,
  Transaction,
  TransactionSplit,
  TransactionStatus,
  TransactionType,
  WorkspaceData,
} from '../types/finance';
import { formatBRL, formatCpfCnpjInput, formatDateBR, generateId } from '../utils/formatters';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspace: WorkspaceData;
  defaultCompetencia: string;
  editingTransaction?: Transaction | null;
  onSaveTransactions: (newOrUpdated: Transaction[], isEdit: boolean) => void;
}

const TYPE_OPTIONS: Array<{ value: TransactionType; label: string }> = [
  { value: 'despesa', label: 'Despesa' },
  { value: 'receita', label: 'Receita' },
  { value: 'transferencia', label: 'Transferência entre contas' },
  { value: 'pagamento_cartao', label: 'Pagamento de cartão' },
  { value: 'imposto', label: 'Imposto' },
  { value: 'investimento', label: 'Investimento' },
  { value: 'reembolso', label: 'Reembolso' },
  { value: 'financiamento', label: 'Financiamento' },
  { value: 'emprestimo', label: 'Empréstimo' },
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  workspace,
  defaultCompetencia,
  editingTransaction,
  onSaveTransactions,
}) => {
  const [tipo, setTipo] = useState<TransactionType>('despesa');
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [dataCompra, setDataCompra] = useState(`${defaultCompetencia}-15`);
  const [dataVencimento, setDataVencimento] = useState(`${defaultCompetencia}-15`);
  const [dataPagamento, setDataPagamento] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [subcategoria, setSubcategoria] = useState('');
  const [contaId, setContaId] = useState('');
  const [contaDestinoId, setContaDestinoId] = useState('');
  const [cartaoId, setCartaoId] = useState('');
  const [formaPagamento, setFormaPagamento] = useState<PaymentMethod>('pix');
  const [situacao, setSituacao] = useState<TransactionStatus>('pago');
  const [competencia, setCompetencia] = useState(defaultCompetencia);
  const [favorecido, setFavorecido] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [centroCusto, setCentroCusto] = useState<CostCenter>('familiar');
  const [membroFamiliaId, setMembroFamiliaId] = useState('');
  const [naturezaDespesa, setNaturezaDespesa] = useState<ExpenseNature>('variavel');
  const [recorrente, setRecorrente] = useState(false);
  const [parcelado, setParcelado] = useState(false);
  const [totalParcelas, setTotalParcelas] = useState('2');
  const [parcelaAtual, setParcelaAtual] = useState('1');
  const [tagsText, setTagsText] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [anexoNome, setAnexoNome] = useState('');
  const [anexoDataUrl, setAnexoDataUrl] = useState('');
  const [useRateio, setUseRateio] = useState(false);
  const [rateio, setRateio] = useState<TransactionSplit[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingTransaction) {
      setTipo(editingTransaction.tipo);
      setDescricao(editingTransaction.descricao);
      setValor(String(editingTransaction.valor));
      setDataCompra(editingTransaction.dataCompra);
      setDataVencimento(editingTransaction.dataVencimento);
      setDataPagamento(editingTransaction.dataPagamento || '');
      setCategoriaId(editingTransaction.categoriaId);
      setSubcategoria(editingTransaction.subcategoria || '');
      setContaId(editingTransaction.contaId || '');
      setContaDestinoId(editingTransaction.contaDestinoId || '');
      setCartaoId(editingTransaction.cartaoId || '');
      setFormaPagamento(editingTransaction.formaPagamento);
      setSituacao(editingTransaction.situacao);
      setCompetencia(editingTransaction.competencia);
      setFavorecido(editingTransaction.favorecido || '');
      setCpfCnpj(editingTransaction.cpfCnpj || '');
      setNumeroDocumento(editingTransaction.numeroDocumento || '');
      setCentroCusto(editingTransaction.centroCusto);
      setMembroFamiliaId(editingTransaction.membroFamiliaId || '');
      setNaturezaDespesa(editingTransaction.naturezaDespesa);
      setRecorrente(editingTransaction.recorrente);
      setParcelado(editingTransaction.parcelado);
      setTotalParcelas(String(editingTransaction.totalParcelas || 2));
      setParcelaAtual(String(editingTransaction.parcelaAtual || 1));
      setTagsText(editingTransaction.tags.join(', '));
      setObservacoes(editingTransaction.observacoes || '');
      setAnexoNome(editingTransaction.anexoNome || '');
      setAnexoDataUrl(editingTransaction.anexoDataUrl || '');
      setUseRateio(Boolean(editingTransaction.rateio && editingTransaction.rateio.length > 0));
      setRateio(editingTransaction.rateio || []);
      setShowAdvanced(true);
    } else {
      const defaultAcc = workspace.accounts.find((a) => a.ativa)?.id || '';
      const defaultCat =
        workspace.categories.find((c) => c.tipo === 'despesa' && c.ativa)?.id || '';
      setTipo('despesa');
      setDescricao('');
      setValor('');
      setDataCompra(`${defaultCompetencia}-15`);
      setDataVencimento(`${defaultCompetencia}-15`);
      setDataPagamento(`${defaultCompetencia}-15`);
      setCategoriaId(defaultCat);
      setSubcategoria('');
      setContaId(defaultAcc);
      setContaDestinoId('');
      setCartaoId('');
      setFormaPagamento('pix');
      setSituacao('pago');
      setCompetencia(defaultCompetencia);
      setFavorecido('');
      setCpfCnpj('');
      setNumeroDocumento('');
      setCentroCusto('familiar');
      setMembroFamiliaId(workspace.familyMembers[0]?.id || '');
      setNaturezaDespesa('variavel');
      setRecorrente(false);
      setParcelado(false);
      setTotalParcelas('2');
      setParcelaAtual('1');
      setTagsText('');
      setObservacoes('');
      setAnexoNome('');
      setAnexoDataUrl('');
      setUseRateio(false);
      setRateio([]);
      setShowAdvanced(false);
    }
  }, [isOpen, editingTransaction, defaultCompetencia, workspace]);

  if (!isOpen) return null;

  const isIncomeCategory = tipo === 'receita' || tipo === 'reembolso';
  const filteredCategories = workspace.categories.filter(
    (c) => c.ativa && c.tipo === (isIncomeCategory ? 'receita' : 'despesa')
  );
  const selectedCategory = workspace.categories.find((c) => c.id === categoriaId);

  const parsedValue = Number(String(valor).replace(',', '.'));
  const parcelasCount = Math.max(2, Math.min(60, Number(totalParcelas) || 2));
  const valorPorParcela = parcelado && parsedValue > 0 ? parsedValue / parcelasCount : parsedValue;

  const computeEndDate = () => {
    const [y, m, d] = dataVencimento.split('-').map(Number);
    if (!y || !m || !d) return dataVencimento;
    const endDate = new Date(y, m - 1 + (parcelasCount - 1), d);
    return endDate.toISOString().slice(0, 10);
  };

  const handleSelectProvider = (providerId: string) => {
    const p = workspace.providers.find((x) => x.id === providerId);
    if (!p) return;
    setFavorecido(p.nomeRazaoSocial);
    setCpfCnpj(p.cpfCnpj);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('O comprovante deve ter no máximo 1 MB.');
      return;
    }
    setAnexoNome(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAnexoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddSplit = () => {
    const firstCat = filteredCategories[0]?.id || categoriaId;
    setRateio([
      ...rateio,
      { id: generateId('rat'), categoriaId: firstCat, valor: 0, percentual: 0 },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!descricao.trim()) {
      setError('Informe a descrição do lançamento.');
      return;
    }
    if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }
    if (!categoriaId && !useRateio) {
      setError('Selecione uma categoria.');
      return;
    }
    if (formaPagamento === 'credito' && !cartaoId) {
      setError('Selecione o cartão de crédito utilizado.');
      return;
    }
    if (tipo === 'transferencia' && (!contaId || !contaDestinoId || contaId === contaDestinoId)) {
      setError('Selecione contas de origem e destino diferentes para transferência.');
      return;
    }

    if (useRateio) {
      const somaRateio = rateio.reduce((acc, r) => acc + r.valor, 0);
      if (rateio.length < 2 || Math.abs(somaRateio - parsedValue) > 0.05) {
        setError(
          `O rateio deve ter ao menos 2 categorias e somar exatamente ${formatBRL(parsedValue)} (soma atual: ${formatBRL(somaRateio)}).`
        );
        return;
      }
    }

    const now = new Date().toISOString();
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const normalizedRateio = useRateio
      ? rateio.map((r) => ({
          ...r,
          percentual: parsedValue > 0 ? Number(((r.valor / parsedValue) * 100).toFixed(1)) : 0,
        }))
      : undefined;

    if (editingTransaction) {
      const updated: Transaction = {
        ...editingTransaction,
        anoCalendario: Number(competencia.split('-')[0]) || 2027,
        tipo,
        descricao: descricao.trim(),
        valor: parsedValue,
        dataCompra,
        dataVencimento,
        dataPagamento: situacao === 'pago' ? dataPagamento || dataVencimento : undefined,
        categoriaId: categoriaId || filteredCategories[0]?.id || '',
        subcategoria: subcategoria || undefined,
        contaId: formaPagamento === 'credito' ? undefined : contaId || undefined,
        contaDestinoId: contaDestinoId || undefined,
        cartaoId:
          formaPagamento === 'credito' || tipo === 'pagamento_cartao'
            ? cartaoId || undefined
            : undefined,
        formaPagamento,
        situacao,
        competencia,
        favorecido: favorecido.trim() || undefined,
        cpfCnpj: cpfCnpj.trim() || undefined,
        numeroDocumento: numeroDocumento.trim() || undefined,
        centroCusto,
        membroFamiliaId: membroFamiliaId || undefined,
        naturezaDespesa,
        recorrente,
        parcelado,
        valorTotalCompra: parcelado ? parsedValue * parcelasCount : undefined,
        totalParcelas: parcelado ? parcelasCount : undefined,
        parcelaAtual: parcelado ? Number(parcelaAtual) || 1 : undefined,
        dataEncerramento: parcelado ? computeEndDate() : undefined,
        tags,
        observacoes: observacoes.trim() || undefined,
        anexoNome: anexoNome || undefined,
        anexoDataUrl: anexoDataUrl || undefined,
        rateio: normalizedRateio,
        atualizadoEm: now,
      };
      onSaveTransactions([updated], true);
      onClose();
      return;
    }

    // Criação de novo lançamento (se parcelado, gera as parcelas distribuídas nos meses seguintes!)
    if (parcelado) {
      const grupoId = generateId('grp');
      const endDate = computeEndDate();
      const created: Transaction[] = [];
      const [baseYear, baseMonth] = competencia.split('-').map(Number);
      const [dueY, dueM, dueD] = dataVencimento.split('-').map(Number);
      const valorCada = Number((parsedValue / parcelasCount).toFixed(2));

      for (let i = 0; i < parcelasCount; i++) {
        const dComp = new Date(baseYear, baseMonth - 1 + i, 1);
        const compStr = `${dComp.getFullYear()}-${String(dComp.getMonth() + 1).padStart(2, '0')}`;
        const dDue = new Date(dueY, dueM - 1 + i, dueD);
        const dueStr = dDue.toISOString().slice(0, 10);

        created.push({
          id: generateId('tx'),
          anoCalendario: dComp.getFullYear(),
          tipo,
          descricao: `${descricao.trim()} (${i + 1}/${parcelasCount})`,
          valor: valorCada,
          dataCompra,
          dataVencimento: dueStr,
          dataPagamento: i === 0 && situacao === 'pago' ? dataPagamento || dueStr : undefined,
          categoriaId: categoriaId || filteredCategories[0]?.id || '',
          subcategoria: subcategoria || undefined,
          contaId: formaPagamento === 'credito' ? undefined : contaId || undefined,
          contaDestinoId: contaDestinoId || undefined,
          cartaoId: formaPagamento === 'credito' ? cartaoId || undefined : undefined,
          formaPagamento,
          situacao: i === 0 ? situacao : 'previsto',
          competencia: compStr,
          favorecido: favorecido.trim() || undefined,
          cpfCnpj: cpfCnpj.trim() || undefined,
          numeroDocumento: numeroDocumento.trim() || undefined,
          centroCusto,
          membroFamiliaId: membroFamiliaId || undefined,
          naturezaDespesa,
          recorrente: false,
          parcelado: true,
          valorTotalCompra: parsedValue,
          totalParcelas: parcelasCount,
          parcelaAtual: i + 1,
          dataEncerramento: endDate,
          grupoParcelamentoId: grupoId,
          tags: [...tags, 'parcelado'],
          observacoes: observacoes.trim() || undefined,
          anexoNome: anexoNome || undefined,
          anexoDataUrl: anexoDataUrl || undefined,
          rateio: normalizedRateio,
          criadoEm: now,
          atualizadoEm: now,
        });
      }
      onSaveTransactions(created, false);
      onClose();
      return;
    }

    const singleTx: Transaction = {
      id: generateId('tx'),
      anoCalendario: Number(competencia.split('-')[0]) || 2027,
      tipo,
      descricao: descricao.trim(),
      valor: parsedValue,
      dataCompra,
      dataVencimento,
      dataPagamento: situacao === 'pago' ? dataPagamento || dataVencimento : undefined,
      categoriaId: categoriaId || filteredCategories[0]?.id || '',
      subcategoria: subcategoria || undefined,
      contaId: formaPagamento === 'credito' ? undefined : contaId || undefined,
      contaDestinoId: contaDestinoId || undefined,
      cartaoId:
        formaPagamento === 'credito' || tipo === 'pagamento_cartao'
          ? cartaoId || undefined
          : undefined,
      formaPagamento,
      situacao,
      competencia,
      favorecido: favorecido.trim() || undefined,
      cpfCnpj: cpfCnpj.trim() || undefined,
      numeroDocumento: numeroDocumento.trim() || undefined,
      centroCusto,
      membroFamiliaId: membroFamiliaId || undefined,
      naturezaDespesa,
      recorrente,
      parcelado: false,
      tags,
      observacoes: observacoes.trim() || undefined,
      anexoNome: anexoNome || undefined,
      anexoDataUrl: anexoDataUrl || undefined,
      rateio: normalizedRateio,
      criadoEm: now,
      atualizadoEm: now,
    };

    onSaveTransactions([singleTx], false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-tx-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 id="modal-tx-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {editingTransaction ? 'Editar Lançamento' : 'Novo Lançamento Financeiro'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Registro rápido em menos de 30 segundos ou detalhamento completo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Fechar janela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Campos essenciais rápidos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tipo de lançamento
              </label>
              <select
                value={tipo}
                onChange={(e) => {
                  const nextType = e.target.value as TransactionType;
                  setTipo(nextType);
                  const nextIsInc = nextType === 'receita' || nextType === 'reembolso';
                  const firstCat = workspace.categories.find(
                    (c) => c.ativa && c.tipo === (nextIsInc ? 'receita' : 'despesa')
                  );
                  if (firstCat) setCategoriaId(firstCat.id);
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Valor {parcelado && !editingTransaction ? 'total da compra (R$)' : '(R$)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="0,00"
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Descrição
              </label>
              <input
                type="text"
                required
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex.: Supermercado, Consulta Médica, Salário, IPVA..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Categoria
              </label>
              <select
                value={categoriaId}
                onChange={(e) => {
                  setCategoriaId(e.target.value);
                  setSubcategoria('');
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Forma de pagamento
              </label>
              <select
                value={formaPagamento}
                onChange={(e) => setFormaPagamento(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="pix">Pix</option>
                <option value="credito">Cartão de Crédito</option>
                <option value="debito">Cartão de Débito</option>
                <option value="boleto">Boleto Bancário</option>
                <option value="transferencia">Transferência / TED</option>
                <option value="debito_automatico">Débito Automático</option>
                <option value="dinheiro">Dinheiro</option>
              </select>
            </div>

            {formaPagamento === 'credito' || tipo === 'pagamento_cartao' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Cartão
                </label>
                <select
                  value={cartaoId}
                  onChange={(e) => setCartaoId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  <option value="">Selecione o cartão</option>
                  {workspace.creditCards
                    .filter((c) => c.ativo)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome} (final {c.ultimosDigitos})
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {tipo === 'transferencia' ? 'Conta de origem' : 'Conta / Carteira'}
                </label>
                <select
                  value={contaId}
                  onChange={(e) => setContaId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {workspace.accounts
                    .filter((a) => a.ativa)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {tipo === 'transferencia' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Conta de destino
                </label>
                <select
                  value={contaDestinoId}
                  onChange={(e) => setContaDestinoId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  <option value="">Selecione a conta destino</option>
                  {workspace.accounts
                    .filter((a) => a.ativa && a.id !== contaId)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Situação
              </label>
              <select
                value={situacao}
                onChange={(e) => setSituacao(e.target.value as TransactionStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="pago">Pago / Recebido</option>
                <option value="pendente">Pendente</option>
                <option value="previsto">Previsto</option>
                <option value="vencido">Vencido</option>
                <option value="reembolsado">Reembolsado</option>
                <option value="cancelado">Cancelado</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Competência mensal
              </label>
              <input
                type="month"
                required
                value={competencia}
                onChange={(e) => setCompetencia(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Data de vencimento
              </label>
              <input
                type="date"
                required
                value={dataVencimento}
                onChange={(e) => setDataVencimento(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Parcelamento rápido */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={parcelado}
                  onChange={(e) => setParcelado(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700"
                />
                Compra parcelada
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recorrente}
                  onChange={(e) => setRecorrente(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700"
                />
                Transação recorrente
              </label>
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                {showAdvanced ? 'Ocultar detalhes extras' : '+ Mostrar todos os detalhes e rateio'}
              </button>
            </div>

            {parcelado && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 mb-1">
                    Quantidade de parcelas
                  </label>
                  <input
                    type="number"
                    min="2"
                    max="60"
                    value={totalParcelas}
                    onChange={(e) => setTotalParcelas(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono-num rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 mb-1">
                    Valor por parcela
                  </label>
                  <div className="px-2.5 py-1.5 font-mono-num font-semibold text-blue-700 dark:text-blue-400 bg-white dark:bg-slate-950 rounded-md border border-slate-200 dark:border-slate-700">
                    {formatBRL(valorPorParcela || 0)}
                  </div>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 mb-1">
                    Encerramento previsto
                  </label>
                  <div className="px-2.5 py-1.5 font-mono-num text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-950 rounded-md border border-slate-200 dark:border-slate-700">
                    {formatDateBR(computeEndDate())}
                  </div>
                </div>
              </div>
            )}
          </div>

          {showAdvanced && (
            <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Data da compra
                  </label>
                  <input
                    type="date"
                    value={dataCompra}
                    onChange={(e) => setDataCompra(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Data de pagamento
                  </label>
                  <input
                    type="date"
                    value={dataPagamento}
                    onChange={(e) => setDataPagamento(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Subcategoria
                  </label>
                  <select
                    value={subcategoria}
                    onChange={(e) => setSubcategoria(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">Opcional</option>
                    {(selectedCategory?.subcategorias || []).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Selecionar prestador cadastrado
                  </label>
                  <select
                    onChange={(e) => handleSelectProvider(e.target.value)}
                    defaultValue=""
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">Opcional — preencher favorecido</option>
                    {workspace.providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nomeFantasia || p.nomeRazaoSocial}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Favorecido / Instituição / Profissional
                  </label>
                  <input
                    type="text"
                    value={favorecido}
                    onChange={(e) => setFavorecido(e.target.value)}
                    placeholder="Nome ou razão social"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    CPF ou CNPJ (opcional)
                  </label>
                  <input
                    type="text"
                    value={cpfCnpj}
                    onChange={(e) => setCpfCnpj(formatCpfCnpjInput(e.target.value))}
                    placeholder="000.000.000-00 ou 00.000.000/0001-00"
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Nº do documento ou recibo
                  </label>
                  <input
                    type="text"
                    value={numeroDocumento}
                    onChange={(e) => setNumeroDocumento(e.target.value)}
                    placeholder="Ex.: NFSe-2027-102"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Membro da família
                  </label>
                  <select
                    value={membroFamiliaId}
                    onChange={(e) => setMembroFamiliaId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">Geral / Família</option>
                    {workspace.familyMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome} ({m.papel})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Centro de custo
                  </label>
                  <select
                    value={centroCusto}
                    onChange={(e) => setCentroCusto(e.target.value as CostCenter)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="familiar">Familiar</option>
                    <option value="pessoal">Pessoal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Natureza da despesa
                  </label>
                  <select
                    value={naturezaDespesa}
                    onChange={(e) => setNaturezaDespesa(e.target.value as ExpenseNature)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="variavel">Variável</option>
                    <option value="fixa">Fixa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Tags (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="mercado, casa, irpf"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Anexar comprovante
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 text-xs rounded-lg border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                    <Paperclip className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                    <span className="truncate">
                      {anexoNome ? anexoNome : 'Selecionar imagem ou PDF (até 1 MB)'}
                    </span>
                    <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              {/* Rateio entre categorias */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useRateio}
                      onChange={(e) => {
                        setUseRateio(e.target.checked);
                        if (e.target.checked && rateio.length === 0) {
                          const c1 = filteredCategories[0]?.id || categoriaId;
                          const c2 = filteredCategories[1]?.id || c1;
                          const half = Number(((parsedValue || 0) / 2).toFixed(2));
                          setRateio([
                            { id: generateId('rat'), categoriaId: c1, valor: half, percentual: 50 },
                            { id: generateId('rat'), categoriaId: c2, valor: (parsedValue || 0) - half, percentual: 50 },
                          ]);
                        }
                      }}
                    />
                    Ratear este lançamento entre diferentes categorias
                  </label>
                  {useRateio && (
                    <button
                      type="button"
                      onClick={handleAddSplit}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400"
                    >
                      <Plus className="w-3.5 h-3.5" /> Adicionar linha
                    </button>
                  )}
                </div>

                {useRateio && (
                  <div className="space-y-2">
                    {rateio.map((r, idx) => (
                      <div key={r.id} className="flex items-center gap-2">
                        <select
                          value={r.categoriaId}
                          onChange={(e) => {
                            const copy = [...rateio];
                            copy[idx] = { ...r, categoriaId: e.target.value };
                            setRateio(copy);
                          }}
                          className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          {filteredCategories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          step="0.01"
                          value={r.valor}
                          onChange={(e) => {
                            const copy = [...rateio];
                            copy[idx] = { ...r, valor: Number(e.target.value) || 0 };
                            setRateio(copy);
                          }}
                          className="w-28 px-2.5 py-1.5 text-xs font-mono-num rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={() => setRateio(rateio.filter((x) => x.id !== r.id))}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors"
            >
              {editingTransaction ? 'Salvar Alterações' : 'Confirmar Lançamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
