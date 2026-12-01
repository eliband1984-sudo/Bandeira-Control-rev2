export type TransactionType =
  | 'receita'
  | 'despesa'
  | 'transferencia'
  | 'pagamento_cartao'
  | 'imposto'
  | 'investimento'
  | 'reembolso'
  | 'financiamento'
  | 'emprestimo';

export type TransactionStatus =
  | 'previsto'
  | 'pendente'
  | 'pago'
  | 'vencido'
  | 'cancelado'
  | 'reembolsado';

export type PaymentMethod =
  | 'pix'
  | 'debito'
  | 'credito'
  | 'boleto'
  | 'transferencia'
  | 'dinheiro'
  | 'debito_automatico';

export type CostCenter = 'pessoal' | 'familiar';
export type ExpenseNature = 'fixa' | 'variavel';

export interface TransactionSplit {
  id: string;
  categoriaId: string;
  valor: number;
  percentual: number;
}

export interface Transaction {
  id: string;
  anoCalendario: number;
  tipo: TransactionType;
  descricao: string;
  valor: number;
  dataCompra: string; // YYYY-MM-DD
  dataVencimento: string; // YYYY-MM-DD
  dataPagamento?: string; // YYYY-MM-DD
  categoriaId: string;
  subcategoria?: string;
  contaId?: string;
  cartaoId?: string;
  contaDestinoId?: string;
  formaPagamento: PaymentMethod;
  situacao: TransactionStatus;
  competencia: string; // YYYY-MM
  observacoes?: string;
  tags: string[];
  anexoNome?: string;
  anexoDataUrl?: string;
  favorecido?: string;
  cpfCnpj?: string;
  numeroDocumento?: string;
  centroCusto: CostCenter;
  membroFamiliaId?: string;
  naturezaDespesa: ExpenseNature;
  recorrente: boolean;
  parcelado: boolean;
  valorTotalCompra?: number;
  totalParcelas?: number;
  parcelaAtual?: number;
  dataEncerramento?: string;
  grupoParcelamentoId?: string;
  rateio?: TransactionSplit[];
  criadoEm: string;
  atualizadoEm: string;
}

export type AccountType =
  | 'conta_corrente'
  | 'poupanca'
  | 'carteira_digital'
  | 'dinheiro'
  | 'investimento';

export interface Account {
  id: string;
  nome: string;
  instituicao: string;
  tipo: AccountType;
  saldoInicial: number;
  saldoAtual: number;
  cor: string;
  ativa: boolean;
  titularId?: string;
}

export interface CreditCard {
  id: string;
  nome: string;
  instituicao: string;
  tipoCartao: 'credito' | 'beneficios';
  bandeira: string;
  ultimosDigitos: string;
  limiteTotal: number;
  diaFechamento: number;
  diaVencimento: number;
  contaPagamentoId: string;
  cor: string;
  ativo: boolean;
}

export type AssetDebtCategory =
  | 'imovel'
  | 'veiculo'
  | 'consorcio'
  | 'financiamento'
  | 'emprestimo'
  | 'outro_bem'
  | 'outra_divida';

export interface AssetDebt {
  id: string;
  tipo: 'bem' | 'divida';
  categoria: AssetDebtCategory;
  nome: string;
  valorAtual: number;
  parcelaMensal?: number;
  saldoDevedor?: number;
  dataAquisicao?: string;
  observacoes?: string;
  anoCalendario: number;
}

export interface Category {
  id: string;
  nome: string;
  tipo: 'receita' | 'despesa';
  subcategorias: string[];
  icone: string;
  cor: string;
  limiteMensal: number;
  regraFiscal?: string;
  relevanteIrpf: boolean;
  ativa: boolean;
}

export type TaxKind =
  | 'IPTU'
  | 'IPVA'
  | 'IRRF'
  | 'INSS'
  | 'FGTS'
  | 'Imposto de Renda'
  | 'Imposto sobre Investimentos'
  | 'Imposto sobre Aluguel'
  | 'Taxa Municipal'
  | 'Taxa Estadual'
  | 'Taxa Federal'
  | 'Licenciamento'
  | 'Outros';

export type TaxSphere = 'municipal' | 'estadual' | 'federal';

export interface TaxEntry {
  id: string;
  anoCalendario: number;
  tipo: TaxKind;
  esfera: TaxSphere;
  encargoEmpregador: boolean; // True para FGTS depositado pelo empregador
  descricao: string;
  valorOriginal: number;
  jurosMultas: number;
  valorTotalPago: number;
  competencia: string; // YYYY-MM
  dataVencimento: string;
  dataPagamento?: string;
  situacao: 'previsto' | 'pendente' | 'pago' | 'vencido';
  orgaoArrecadador: string;
  bemOuRendimento?: string;
  numeroParcela?: string;
  comprovanteNome?: string;
  observacoes?: string;
}

export type IrpfExpenseCategory =
  | 'Hospitais'
  | 'Planos de saúde'
  | 'Exames'
  | 'Educação'
  | 'Previdência'
  | 'Pensão alimentícia'
  | 'Dependentes'
  | 'Doações'
  | 'Honorários profissionais'
  | 'Outras despesas';

export type IrpfClassification =
  | 'potencialmente_dedutivel'
  | 'nao_dedutivel'
  | 'parcialmente_dedutivel'
  | 'sujeito_a_limite'
  | 'informacao_necessaria'
  | 'pendente_validacao'
  | 'documento_incompleto';

export interface IrpfExpense {
  id: string;
  anoCalendario: number;
  categoria: IrpfExpenseCategory;
  providerId?: string;
  nomePrestador: string;
  cpfCnpj: string;
  registroProfissional?: string;
  especialidade?: string;
  nomeBeneficiario: string;
  relacaoBeneficiario: 'titular' | 'dependente';
  dependenteId?: string;
  descricaoServico: string;
  dataServico: string;
  dataPagamento: string;
  valorPago: number;
  valorReembolsado: number;
  valorLiquido: number;
  formaPagamento: PaymentMethod;
  numeroDocumento: string;
  anexoRecibo?: string;
  anexoNotaFiscal?: string;
  anexoComprovante?: string;
  observacoes?: string;
  situacaoDocumentacao: 'completo' | 'pendente' | 'incompleto';
  classificacaoPreliminar: IrpfClassification;
  regraAtualizadaEm: string;
}

export interface Provider {
  id: string;
  nomeRazaoSocial: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  tipoPrestador: 'Pessoa Jurídica' | 'Profissional Liberal' | 'Instituição de Ensino' | 'Operadora de Saúde' | 'Outro';
  especialidade: string;
  conselhoRegistro?: string;
  numeroRegistro?: string;
  telefone?: string;
  email?: string;
  endereco?: string;
  observacoes?: string;
}

export type BudgetScenario = 'conservador' | 'realista' | 'otimista';

export interface BudgetItem {
  id: string;
  anoCalendario: number;
  mes: string; // YYYY-MM ou 'anual'
  categoriaId: string;
  valorOrcado: number;
  cenario: BudgetScenario;
}

export interface GoalContribution {
  id: string;
  data: string;
  valor: number;
  observacao?: string;
}

export interface Goal {
  id: string;
  nome: string;
  categoria: string;
  valorAlvo: number;
  valorAtual: number;
  dataAlvo: string;
  aporteMensalPlanejado: number;
  aportes: GoalContribution[];
}

export type ChecklistStatus =
  | 'nao_iniciado'
  | 'em_andamento'
  | 'documento_pendente'
  | 'concluido'
  | 'nao_aplicavel';

export interface IrpfChecklistItem {
  id: string;
  anoCalendario: number;
  titulo: string;
  grupo: string;
  status: ChecklistStatus;
  observacao?: string;
}

export interface DocumentRecord {
  id: string;
  anoCalendario: number;
  titulo: string;
  tipo: 'Comprovante' | 'Recibo Médico' | 'Nota Fiscal' | 'Informe de Rendimentos' | 'Boleto Imposto' | 'Contrato' | 'Outro';
  arquivoNome: string;
  dataReferencia: string;
  valor?: number;
  vinculo?: string;
  situacao: 'validado' | 'pendente_revisao';
  dataUrl?: string;
}

export interface Dependent {
  id: string;
  nome: string;
  parentesco: string;
  dataNascimento: string;
  cpf?: string;
  incluirIrpf: boolean;
  observacoes?: string;
}

export interface FamilyMember {
  id: string;
  nome: string;
  papel: 'Titular' | 'Cônjuge' | 'Filho(a)' | 'Outro';
  email?: string;
  rendaMensalReferencia?: number;
}

export interface UserProfile {
  id: string;
  nome: string;
  email: string;
  fotoUrl?: string;
  cpfOpcional?: string;
  estadoCivil: 'Solteiro(a)' | 'Casado(a)' | 'União Estável' | 'Divorciado(a)' | 'Viúvo(a)';
  numeroDependentes: number;
  anoFinanceiroPadrao: number;
  modoGestao: 'individual' | 'familiar';
  twoFactorEnabled: boolean;
  sessionTimeoutMinutes: number;
  lgpdConsentimentoEm: string;
  notificacoes: {
    vencimentos: boolean;
    limiteCartao: boolean;
    orcamento: boolean;
    impostos: boolean;
    irpfDocumentos: boolean;
    resumoMensal: boolean;
  };
}

export interface TaxRuleInfo {
  anoCalendario: number;
  titulo: string;
  descricao: string;
  ultimaAtualizacao: string;
  fonteReferencia: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  entidade: string;
  acao: 'criacao' | 'edicao' | 'exclusao' | 'exportacao';
  resumo: string;
}

export interface AccessLogEntry {
  id: string;
  timestamp: string;
  evento: string;
  detalhe: string;
}

export interface WorkspaceData {
  profile: UserProfile;
  familyMembers: FamilyMember[];
  dependents: Dependent[];
  accounts: Account[];
  creditCards: CreditCard[];
  assetsDebts: AssetDebt[];
  categories: Category[];
  transactions: Transaction[];
  taxes: TaxEntry[];
  irpfExpenses: IrpfExpense[];
  providers: Provider[];
  budgets: BudgetItem[];
  goals: Goal[];
  checklist: IrpfChecklistItem[];
  documents: DocumentRecord[];
  taxRules: TaxRuleInfo[];
  auditLogs: AuditLogEntry[];
  accessLogs: AccessLogEntry[];
}

export interface ComputedAlert {
  id: string;
  nivel: 'azul' | 'atencao' | 'critico';
  categoria: string;
  titulo: string;
  descricao: string;
  acaoSugerida?: string;
  targetTab?: NavTab;
}

export interface AssistantInsight {
  id: string;
  tipo: 'Informação apurada' | 'Projeção' | 'Simulação' | 'Recomendação' | 'Validação profissional necessária';
  severidade: 'positivo' | 'neutro' | 'atencao' | 'alerta';
  titulo: string;
  mensagem: string;
}

export type NavTab =
  | 'dashboard'
  | 'transacoes'
  | 'contas_cartoes'
  | 'categorias'
  | 'orcamento_metas'
  | 'impostos'
  | 'irpf'
  | 'prestadores_dependentes'
  | 'checklist_documentos'
  | 'relatorios'
  | 'indicadores'
  | 'alertas'
  | 'assistente'
  | 'perfil_familia'
  | 'seguranca'
  | 'documentacao';
