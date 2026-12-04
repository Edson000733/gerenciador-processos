import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search, Plus, FileText, CheckCircle2, Clock, DollarSign, FileCheck,
  Paperclip, Sun, Moon, X, Filter, AlertCircle, Phone, Trash2, Pencil,
  Layers, User, Printer, Settings2
} from 'lucide-react';

import { supabase } from '../utils/supabase';

const ETAPAS = [
  'ABERTURA',
  'EM INSTRUÇÃO',
  'EMPENHADO',
  'AGUARDANDO NF',
  'EM LIQUIDAÇÃO',
  'AGUARDANDO PAGAMENTO',
  'CONCLUÍDO'
];

const IDX_EMPENHO = ETAPAS.indexOf('EMPENHADO');
const ETAPAS_PRE = ETAPAS.slice(0, IDX_EMPENHO);
const ETAPAS_POS = ETAPAS.slice(IDX_EMPENHO + 1);

const corEtapa = (s: string, dark: boolean) =>
  s === 'CONCLUÍDO' || s === 'EMPENHADO'
    ? dark
      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]'
      : 'bg-emerald-600'
    : ETAPAS_PRE.includes(s)
      ? dark
        ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]'
        : 'bg-blue-600'
      : dark
        ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]'
        : 'bg-amber-600';

const hoje = () => new Date().toLocaleDateString('pt-BR');

const anoDoProcesso = (p: any) => {
  if (p.ano) return String(p.ano);

  const anoData = String(p.dataCriacao || '').match(/\/(\d{4})$/)?.[1];
  if (anoData) return anoData;

  const anoNumeroProcesso = String(p.processo || '').match(/\/(\d{4})-/)?.[1];
  return anoNumeroProcesso || String(new Date().getFullYear());
};

const brl = (v: number | string) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(v) || 0);

// Dados preenchidos exclusivamente no registro do empenho
const emptyEmpenho = {
  numero: '',
  data: '',
  valor: '',
  beneficiario: '',
  cnpj: '',
  telefone: '',
  darfRetencao: '',
  documentoAnexo: ''
};

// Dados administrativos do processo
const emptyProcesso = {
  processo: '',
  unidDemandante: 'Fac Odonto UG 153139',
  tipo: 'Consumo',
  requisitante: '',
  objeto: '',
  classificacao: 'CUSTEIO',
  fonte: 'Participativo',
  modalidade: 'ATA'
};

function Field({
  id,
  label,
  dark,
  as = 'input',
  children,
  ...props
}: any) {
  const cls = `w-full p-2.5 rounded-lg border outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 font-semibold transition ${
    dark
      ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder-slate-500'
      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
  }`;

  const El = as;

  return (
    <div>
      <label htmlFor={id} className={`block font-bold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
        {label}
      </label>
      <El id={id} className={cls} {...props}>
        {children}
      </El>
    </div>
  );
}

function Modal({
  open,
  onClose,
  title,
  icon,
  dark,
  children,
  size = 'max-w-lg'
}: any) {
  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) =>
      e.key === 'Escape' && onClose();

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${size} max-h-[90vh] overflow-y-auto scroll-thin rounded-2xl border p-6 shadow-2xl relative ${
          dark
            ? 'bg-[#141c33] border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className={`text-base font-bold mb-4 flex items-center gap-2 ${dark ? 'text-white' : 'text-slate-900'}`}>
          {icon}
          {title}
        </h3>

        {children}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  colorDark,
  colorLight,
  glowColor,
  dark,
  onClick,
  active
}: any) {
  const color = dark ? colorDark : colorLight;

  const base = `p-4 rounded-xl border shadow-sm text-left w-full transition ${
    dark
      ? 'bg-[#141c33] border-slate-700/80'
      : 'bg-white border-slate-300 shadow-slate-200/60'
  }`;

  const content = (
    <>
      <div className={`flex items-center justify-between text-xs font-bold ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
        <span>{label}</span>
        <Icon className={`w-4 h-4 ${color}`} aria-hidden="true" />
      </div>

      <div className={`mt-2 text-xl font-black tracking-tight ${color} ${dark && glowColor ? glowColor : ''}`}>
        {value}
      </div>

      {onClick && (
        <div className={`mt-1 text-[10px] font-bold ${
          active
            ? dark ? 'text-blue-400' : 'text-blue-700'
            : dark ? 'text-slate-400' : 'text-slate-500'
        }`}>
          {active ? 'Filtro ativo · clique para limpar' : 'Clique para filtrar'}
        </div>
      )}
    </>
  );

  if (!onClick) return <div className={base}>{content}</div>;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${base} cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
        active
          ? dark
            ? 'ring-2 ring-blue-500 border-blue-400 bg-blue-950/40 shadow-blue-500/20'
            : 'ring-2 ring-blue-600 border-blue-600 bg-blue-50 shadow-blue-100'
          : dark
            ? 'hover:border-slate-500 hover:bg-slate-800'
            : 'hover:border-slate-400 hover:bg-slate-50'
      }`}
    >
      {content}
    </button>
  );
}

const STATUS_FILTROS: Record<string, any> = {
  TODOS: {
    label: 'Todos',
    test: () => true
  },
  CONCLUIDOS: {
    label: 'Concluídos',
    test: (p: any) => p.statusGeral === 'CONCLUÍDO'
  },
  ANDAMENTO: {
    label: 'Em Andamento',
    test: (p: any) => p.statusGeral !== 'CONCLUÍDO'
  },
  SEM_EMPENHO: {
    label: 'Aguardando Empenho',
    test: (p: any) => !p.empenho
  }
};

export default function App() {
  const [dark, setDark] = useState(true);

  // AUTENTICAÇÃO
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // BANCO DE DADOS
  const [processos, setProcessos] = useState<any[]>([]);
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
  const [showYearSelector, setShowYearSelector] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dadosCarregados, setDadosCarregados] = useState(false);
  const [erroBanco, setErroBanco] = useState('');

  const idsAnteriores = useRef<string[]>([]);
  const filaSincronizacao = useRef<Promise<void>>(Promise.resolve());

  // PRESERVAÇÃO DA NAVEGAÇÃO
  const listaProcessosRef = useRef<HTMLUListElement | null>(null);
  const scrollRestaurado = useRef(false);

  const [navegacaoRestaurada, setNavegacaoRestaurada] = useState(false);
  const [dadosUsuarioId, setDadosUsuarioId] = useState<string | null>(null);

  // ESTADOS DA INTERFACE
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('TODOS');
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [isHistOpen, setIsHistOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [unidPrintFilter, setUnidPrintFilter] = useState('TODAS');

  const [novo, setNovo] = useState<any>(emptyProcesso);
  const [ocorrencia, setOcorrencia] = useState({
    data: hoje(),
    status: 'EM INSTRUÇÃO',
    descricao: '',
    documentoAnexo: ''
  });
  const [isEmpOpen, setIsEmpOpen] = useState(false);
  const [empForm, setEmpForm] = useState<any>(emptyEmpenho);
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingHistId, setEditingHistId] = useState<string | null>(null);

  // VERIFICA A SESSÃO DO USUÁRIO
  useEffect(() => {
    let ativo = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!ativo) return;

      if (error) {
        setLoginError(error.message);
      }

      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      ativo = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // CARREGA OS PROCESSOS E RESTAURA A NAVEGAÇÃO
  useEffect(() => {
    if (!user) {
      setProcessos([]);
      setSelectedId(null);
      setDadosCarregados(false);
      setDadosUsuarioId(null);
      setNavegacaoRestaurada(false);
      idsAnteriores.current = [];
      scrollRestaurado.current = false;
      return;
    }

    let ativo = true;

    const carregarProcessos = async () => {
      setDadosCarregados(false);
      setDadosUsuarioId(null);
      setNavegacaoRestaurada(false);
      setErroBanco('');
      scrollRestaurado.current = false;

      const chaveEstado = `gerenciador-processos-ui-${user.id}`;

      let estadoSalvo: any = {};

      try {
        estadoSalvo = JSON.parse(
          localStorage.getItem(chaveEstado) || '{}'
        );
      } catch {
        estadoSalvo = {};
      }

      const { data, error } = await supabase
        .from('processos')
        .select('id, dados');

      if (!ativo) return;

      if (error) {
        setErroBanco('Erro ao carregar os processos: ' + error.message);
        return;
      }

      const lista = (data || []).map((item: any) => ({
        ...item.dados,
        ano: anoDoProcesso(item.dados)
      }));

      setProcessos(lista);

      const anoAtual = String(new Date().getFullYear());

      const anosDisponiveis = lista.map(
        (p: any) => String(p.ano)
      );

      const anoSalvo = String(estadoSalvo.selectedYear || '');

      const anoInicial = anosDisponiveis.includes(anoSalvo)
        ? anoSalvo
        : anosDisponiveis.includes(anoAtual)
          ? anoAtual
          : anosDisponiveis.sort(
              (a: string, b: string) => Number(b) - Number(a)
            )[0] || anoAtual;

      setSelectedYear(anoInicial);

      const idSalvo = estadoSalvo.selectedId;

      const processoSalvo = lista.find(
        (p: any) =>
          p.id === idSalvo &&
          String(p.ano) === anoInicial
      );

      const processoInicial = processoSalvo ||
        lista.find(
          (p: any) => String(p.ano) === anoInicial
        );

      setSelectedId(processoInicial?.id || null);

      setSearchTerm(estadoSalvo.searchTerm || '');
      setFilterClass(estadoSalvo.filterClass || 'TODOS');

      setStatusFilter(
        STATUS_FILTROS[estadoSalvo.statusFilter]
          ? estadoSalvo.statusFilter
          : 'TODOS'
      );

      idsAnteriores.current = lista.map(
        (p: any) => p.id
      );

      setDadosUsuarioId(user.id);
      setDadosCarregados(true);
    };

    carregarProcessos();

    return () => {
      ativo = false;
    };
  }, [user]);

  // RESTAURA A POSIÇÃO DA PÁGINA E DA LISTA
  useEffect(() => {
    if (
      !user ||
      !dadosCarregados ||
      dadosUsuarioId !== user.id
    ) {
      return;
    }

    const chaveEstado = `gerenciador-processos-ui-${user.id}`;

    let estadoSalvo: any = {};

    try {
      estadoSalvo = JSON.parse(
        localStorage.getItem(chaveEstado) || '{}'
      );
    } catch {
      estadoSalvo = {};
    }

    const frame = window.requestAnimationFrame(() => {
      window.scrollTo(
        0,
        Number(estadoSalvo.windowScrollY) || 0
      );

      if (listaProcessosRef.current) {
        listaProcessosRef.current.scrollTop =
          Number(estadoSalvo.listaScrollTop) || 0;
      }

      scrollRestaurado.current = true;
      setNavegacaoRestaurada(true);
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [user, dadosCarregados, dadosUsuarioId]);

  // SALVA AUTOMATICAMENTE A NAVEGAÇÃO
  useEffect(() => {
    if (
      !user ||
      !dadosCarregados ||
      dadosUsuarioId !== user.id ||
      !navegacaoRestaurada ||
      !scrollRestaurado.current
    ) {
      return;
    }

    const chaveEstado = `gerenciador-processos-ui-${user.id}`;

    const salvarEstado = () => {
      try {
        const estado = {
          selectedYear,
          selectedId,
          searchTerm,
          filterClass,
          statusFilter,
          windowScrollY: window.scrollY,
          listaScrollTop:
            listaProcessosRef.current?.scrollTop || 0
        };

        localStorage.setItem(
          chaveEstado,
          JSON.stringify(estado)
        );
      } catch (error) {
        console.error(
          'Não foi possível salvar a navegação:',
          error
        );
      }
    };

    window.addEventListener('scroll', salvarEstado, true);
    window.addEventListener('pagehide', salvarEstado);
    window.addEventListener('beforeunload', salvarEstado);

    salvarEstado();

    return () => {
      window.removeEventListener('scroll', salvarEstado, true);
      window.removeEventListener('pagehide', salvarEstado);
      window.removeEventListener('beforeunload', salvarEstado);
    };
  }, [
    user,
    dadosCarregados,
    dadosUsuarioId,
    navegacaoRestaurada,
    selectedYear,
    selectedId,
    searchTerm,
    filterClass,
    statusFilter
  ]);

  // GRAVA AUTOMATICAMENTE AS ALTERAÇÕES NO SUPABASE
  useEffect(() => {
    if (
      !user ||
      !dadosCarregados ||
      dadosUsuarioId !== user.id
    ) {
      return;
    }

    const listaAtual = [...processos];

    filaSincronizacao.current = filaSincronizacao.current
      .then(async () => {
        const registros = listaAtual.map((p: any) => ({
          id: p.id,
          dados: p
        }));

        if (registros.length > 0) {
          const { error } = await supabase
            .from('processos')
            .upsert(registros, { onConflict: 'id' });

          if (error) throw error;
        }

        const idsAtuais = listaAtual.map((p: any) => p.id);

        const idsRemovidos = idsAnteriores.current.filter(
          (id) => !idsAtuais.includes(id)
        );

        if (idsRemovidos.length > 0) {
          const { error } = await supabase
            .from('processos')
            .delete()
            .in('id', idsRemovidos);

          if (error) throw error;
        }

        idsAnteriores.current = idsAtuais;
        setErroBanco('');
      })
      .catch((error: any) => {
        console.error('Erro na sincronização:', error);
        setErroBanco(
          'Não foi possível salvar os dados no banco: ' + error.message
        );
      });
  }, [processos, user, dadosCarregados, dadosUsuarioId]);

  // ENTRAR NO SISTEMA
  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoginLoading(true);
    setLoginError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha
    });

    if (error) {
      setLoginError('E-mail ou senha incorretos. Verifique seus dados.');
    }

    setLoginLoading(false);
  };

  // SAIR DO SISTEMA
  const sair = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setErroBanco('Não foi possível sair: ' + error.message);
    }
  };

  const toggleStatus = (key: string) =>
    setStatusFilter((cur) => (cur === key ? 'TODOS' : key));

  const anosDisponiveis = useMemo(() => {
    const anos = [...new Set([
      String(new Date().getFullYear()),
      ...processos.map((p) => anoDoProcesso(p))
    ])];

    return anos.sort((a, b) => Number(b) - Number(a));
  }, [processos]);

  const processosAno = useMemo(
    () => processos.filter((p) => anoDoProcesso(p) === selectedYear),
    [processos, selectedYear]
  );

  const selecionarAno = (ano: string) => {
    setSelectedYear(ano);
    setSelectedId(processos.find((p) => anoDoProcesso(p) === ano)?.id || null);
    setSearchTerm('');
    setFilterClass('TODOS');
    setStatusFilter('TODOS');
    setShowYearSelector(false);
  };

  const selected = useMemo(
    () => processosAno.find((p) => p.id === selectedId) || null,
    [processosAno, selectedId]
  );

  const totalBruto = processosAno.reduce(
    (a, p) => a + (Number(p.valorBruto) || 0),
    0
  );

  const totalRet = processosAno.reduce(
    (a, p) => a + (Number(p.darfRetencao) || 0),
    0
  );

  const concluidos = processosAno.filter(
    (p) => p.statusGeral === 'CONCLUÍDO'
  ).length;

  const semEmpenho = processosAno.filter((p) => !p.empenho).length;

  const etapasOcorrencia = selected?.empenho
    ? ETAPAS_POS
    : ETAPAS_PRE.slice(1);

  const openOcorrencia = () => {
    if (!selected) return;

    setEditingHistId(null);

    setOcorrencia({
      data: hoje(),
      status: etapasOcorrencia[0],
      descricao: '',
      documentoAnexo: ''
    });

    setIsHistOpen(true);
  };

  const openEditOcorrencia = (h: any) => {
    setEditingHistId(h.id);

    setOcorrencia({
      data: h.data,
      status: h.status,
      descricao: h.descricao,
      documentoAnexo: h.documentoAnexo || ''
    });

    setIsHistOpen(true);
  };

  const removeOcorrencia = (h: any) => {
    if (!selected) return;

    if (selected.historico.length <= 1) {
      alert('O processo precisa ter ao menos uma movimentação.');
      return;
    }

    if (!confirm(`Excluir a movimentação de ${h.data} (${h.status})?`)) {
      return;
    }

    setProcessos((atuais) =>
      atuais.map((p) => {
        if (p.id !== selected.id) return p;

        const historico = p.historico.filter(
          (x: any) => x.id !== h.id
        );

        const aindaEmpenhado = historico.some(
          (x: any) => x.status === 'EMPENHADO'
        );

        return {
          ...p,
          historico,
          empenho: aindaEmpenhado ? p.empenho : '',
          statusGeral: historico[historico.length - 1].status
        };
      })
    );
  };

  const openNovo = () => {
    setEditingId(null);
    setNovo({ ...emptyProcesso });
    setIsNewOpen(true);
  };

  // EDIÇÃO SOMENTE DOS DADOS ADMINISTRATIVOS DO PROCESSO
  // Os dados financeiros e do fornecedor permanecem no registro existente.
  const openEditProcesso = () => {
    if (!selected) return;

    setEditingId(selected.id);

    setNovo({
      processo: selected.processo,
      unidDemandante: selected.unidDemandante || 'Fac Odonto UG 153139',
      tipo: selected.tipo || 'Consumo',
      requisitante: selected.requisitante || '',
      objeto: selected.objeto || '',
      classificacao: selected.classificacao,
      fonte: selected.fonte,
      modalidade: selected.modalidade,
      empenho: selected.empenho || ''
    });

    setIsNewOpen(true);
  };

  // ABRE O FORMULÁRIO DE REGISTRO DO EMPENHO
  const openEmpenho = () => {
    if (!selected) return;

    setEmpForm({
      ...emptyEmpenho,
      data: hoje(),
      valor: selected.valorBruto
        ? String(selected.valorBruto)
        : '',
      beneficiario: selected.beneficiario || '',
      cnpj: selected.cnpj || '',
      telefone: selected.telefone || '',
      darfRetencao: selected.darfRetencao
        ? String(selected.darfRetencao)
        : ''
    });

    setIsEmpOpen(true);
  };

  // REGISTRAR EMPENHO E DADOS DO FORNECEDOR
  const registrarEmpenho = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selected) return;

    const valorBruto = parseFloat(empForm.valor) || 0;
    const darfRetencao = parseFloat(empForm.darfRetencao) || 0;

    const item = {
      id: String(Date.now()),
      data: empForm.data,
      status: 'EMPENHADO',
      descricao: `Nota de Empenho ${empForm.numero} emitida no valor de ${brl(valorBruto)}.`,
      documentoAnexo:
        empForm.documentoAnexo ||
        `Nota de Empenho nº ${empForm.numero}.pdf`
    };

    setProcessos((atuais) =>
      atuais.map((p) =>
        p.id === selected.id
          ? {
              ...p,
              empenho: empForm.numero,
              beneficiario: empForm.beneficiario,
              cnpj: empForm.cnpj,
              telefone: empForm.telefone,
              valorBruto,
              darfRetencao,
              statusGeral: 'EMPENHADO',
              historico: [...p.historico, item]
            }
          : p
      )
    );

    setIsEmpOpen(false);
    setEmpForm({ ...emptyEmpenho });
  };

  // FILTRAGEM
  const filtered = useMemo(() => {
    const t = searchTerm.toLowerCase();

    return processosAno.filter(
      (p) =>
        [
          p.empenho || '',
          p.processo || '',
          p.beneficiario || '',
          p.requisitante || '',
          p.objeto || '',
          p.unidDemandante || '',
          p.tipo || ''
        ].some((f) => String(f).toLowerCase().includes(t)) &&
        (filterClass === 'TODOS' ||
          p.classificacao === filterClass ||
          String(p.fonte || '').toUpperCase() === filterClass) &&
        STATUS_FILTROS[statusFilter].test(p)
    );
  }, [processosAno, searchTerm, filterClass, statusFilter]);

  // PROCESSOS FILTRADOS EXCLUSIVAMENTE PARA IMPRESSÃO
  const filteredPrint = useMemo(() => {
    if (unidPrintFilter === 'TODAS') return filtered;
    return filtered.filter((p) => p.unidDemandante === unidPrintFilter);
  }, [filtered, unidPrintFilter]);

  const card = dark
    ? 'bg-[#141c33] border-slate-700/80 text-slate-100'
    : 'bg-white border-slate-300 text-slate-800 shadow-md shadow-slate-200/50';

  const muted = dark ? 'text-slate-400' : 'text-slate-600';

  // CRIAR OU EDITAR PROCESSO
  const createProcesso = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingId) {
      setProcessos((atuais) =>
        atuais.map((p) =>
          p.id === editingId
            ? {
                ...p,
                ...novo,
                // Preserva os dados do empenho e do fornecedor já registrados.
                // A edição administrativa não altera valores financeiros.
                empenho: p.empenho
                  ? novo.empenho || p.empenho
                  : p.empenho,
                beneficiario: p.beneficiario || '',
                cnpj: p.cnpj || '',
                telefone: p.telefone || '',
                valorBruto: Number(p.valorBruto) || 0,
                darfRetencao: Number(p.darfRetencao) || 0
              }
            : p
        )
      );

      setIsNewOpen(false);
      setEditingId(null);
      setNovo({ ...emptyProcesso });

      return;
    }

    const id = String(Date.now());

    const obj = {
      ...novo,
      id,
      ano: selectedYear,
      empenho: '',
      beneficiario: '',
      cnpj: '',
      telefone: '',
      valorBruto: 0,
      darfRetencao: 0,
      statusGeral: 'ABERTURA',
      dataCriacao: hoje(),
      historico: [
        {
          id: id + 'h',
          data: hoje(),
          status: 'ABERTURA',
          descricao: 'Abertura do processo no sistema.',
          documentoAnexo: ''
        }
      ]
    };

    setProcessos((atuais) => [obj, ...atuais]);
    setSelectedId(id);
    setIsNewOpen(false);
    setNovo({ ...emptyProcesso });
  };

  // ADICIONAR OU EDITAR MOVIMENTAÇÃO
  const addOcorrencia = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selected) return;

    if (editingHistId) {
      setProcessos((atuais) =>
        atuais.map((p) => {
          if (p.id !== selected.id) return p;

          const historico = p.historico.map((h: any) =>
            h.id === editingHistId
              ? { ...h, ...ocorrencia }
              : h
          );

          return {
            ...p,
            historico,
            statusGeral: historico[historico.length - 1].status
          };
        })
      );

      setEditingHistId(null);
      setIsHistOpen(false);

      return;
    }

    const item = {
      ...ocorrencia,
      id: String(Date.now())
    };

    setProcessos((atuais) =>
      atuais.map((p) =>
        p.id === selected.id
          ? {
              ...p,
              statusGeral: ocorrencia.status,
              historico: [...p.historico, item]
            }
          : p
      )
    );

    setIsHistOpen(false);

    setOcorrencia({
      data: hoje(),
      status: 'EM LIQUIDAÇÃO',
      descricao: '',
      documentoAnexo: ''
    });
  };

  // EXCLUIR PROCESSO
  const removeProcesso = () => {
    if (!selected) return;

    if (!confirm(`Excluir o processo ${selected.processo}?`)) {
      return;
    }

    const rest = processos.filter(
      (p) => p.id !== selected.id
    );

    setProcessos(rest);

    setSelectedId(
      rest.find(
        (p) => anoDoProcesso(p) === selectedYear
      )?.id || null
    );
  };

  const handlePrint = () => {
    setIsPrintModalOpen(false);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const etapaIdx = selected
    ? ETAPAS.indexOf(selected.statusGeral)
    : -1;

  // TELA DE CARREGAMENTO
  if (authLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center font-bold ${dark ? 'bg-[#0a0f1d] text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
        Verificando acesso ao sistema...
      </div>
    );
  }

  // TELA DE LOGIN
  if (!user) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${dark ? 'bg-[#0a0f1d]' : 'bg-slate-100'}`}>
        <form
          onSubmit={entrar}
          className={`w-full max-w-md border rounded-2xl p-8 shadow-2xl ${dark ? 'bg-[#141c33] border-slate-700' : 'bg-white border-slate-300'}`}
        >
          <div className="flex justify-center mb-5">
            <div className="p-3 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-600/30">
              <FileText className="w-8 h-8" />
            </div>
          </div>

          <h1 className={`text-xl font-black text-center tracking-wide ${dark ? 'text-white' : 'text-slate-900'}`}>
            SISTEMA DE ACOMPANHAMENTO
          </h1>

          <p className={`text-xs text-center mt-2 mb-7 font-bold ${muted}`}>
            Informe suas credenciais para acessar o sistema.
          </p>

          <div className="flex flex-col gap-4">
            <div>
              <label className={`block text-xs font-bold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                E-mail
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full p-3 rounded-lg border outline-none font-semibold focus:border-blue-500 ${
                  dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className={`block text-xs font-bold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                Senha
              </label>

              <input
                type="password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className={`w-full p-3 rounded-lg border outline-none font-semibold focus:border-blue-500 ${
                  dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
                placeholder="Sua senha"
              />
            </div>

            {loginError && (
              <p className="text-xs font-bold text-rose-500">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full p-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-black shadow-lg shadow-blue-600/30 transition disabled:opacity-50"
            >
              {loginLoading ? 'Entrando...' : 'Entrar no Sistema'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // AGUARDA O CARREGAMENTO DOS DADOS
  if (
    !dadosCarregados ||
    dadosUsuarioId !== user.id
  ) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 font-bold ${dark ? 'bg-[#0a0f1d] text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
        <p>Carregando processos...</p>

        {erroBanco && (
          <p className="text-rose-500 mt-3 text-xs font-black">
            {erroBanco}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors ${dark ? 'bg-[#0a0f1d] text-slate-100' : 'bg-slate-100 text-slate-900'}`}>

      <style>{`
        @media print {
          body { background: white !important; color: black !important; }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
        }
        .print-only { display: none; }
      `}</style>

      {/* RELATÓRIO PARA IMPRESSÃO */}
      <div className="print-only p-8">
        <h1 className="text-xl font-bold mb-1">
          RELATÓRIO RESUMIDO DE PROCESSOS {unidPrintFilter !== 'TODAS' ? `- UNID: ${unidPrintFilter}` : ''}
        </h1>

        <p className="text-xs text-slate-600 mb-4">
          Gerado em: {hoje()} · Ano: {selectedYear} · Unidade: {unidPrintFilter} · Total de Processos Exibidos: {filteredPrint.length}
        </p>

        <table className="w-full border-collapse border border-slate-300 text-left text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 p-2 font-bold">Nº PROCESSO</th>
              <th className="border border-slate-300 p-2 font-bold">UNID. DEMANDANTE</th>
              <th className="border border-slate-300 p-2 font-bold">TIPO</th>
              <th className="border border-slate-300 p-2 font-bold">EMPENHO</th>
              <th className="border border-slate-300 p-2 font-bold">REQUISITANTE</th>
              <th className="border border-slate-300 p-2 font-bold">BENEFICIÁRIO</th>
              <th className="border border-slate-300 p-2 font-bold">OBJETO</th>
              <th className="border border-slate-300 p-2 font-bold">VALOR BRUTO</th>
              <th className="border border-slate-300 p-2 font-bold">STATUS</th>
            </tr>
          </thead>

          <tbody>
            {filteredPrint.map((p) => (
              <tr key={p.id}>
                <td className="border border-slate-300 p-2 font-mono font-bold">{p.processo}</td>
                <td className="border border-slate-300 p-2">{p.unidDemandante || '-'}</td>
                <td className="border border-slate-300 p-2">{p.tipo || '-'}</td>
                <td className="border border-slate-300 p-2">{p.empenho || 'Pendente'}</td>
                <td className="border border-slate-300 p-2">{p.requisitante || '-'}</td>
                <td className="border border-slate-300 p-2">{p.beneficiario || '-'}</td>
                <td className="border border-slate-300 p-2">{p.objeto || '-'}</td>
                <td className="border border-slate-300 p-2">{brl(p.valorBruto)}</td>
                <td className="border border-slate-300 p-2 font-semibold">{p.statusGeral}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* PAINEL PRINCIPAL */}
      <div className="no-print">
        <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${dark ? 'bg-[#141c33]/90 border-slate-800' : 'bg-white/90 border-slate-200 shadow-sm'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">

            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-500/40 shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </div>

              <div className="min-w-0">
                <h1 className={`text-sm sm:text-lg font-black tracking-tight truncate ${dark ? 'text-white' : 'text-slate-900'}`}>
                  SISTEMA DE ACOMPANHAMENTO DE PROCESSOS
                </h1>

                <p className={`text-xs ${muted} truncate font-semibold`}>
                  Ficha de Registro e Histórico de Ocorrências
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowYearSelector((aberto) => !aberto)}
                  aria-expanded={showYearSelector}
                  aria-label={`Selecionar ano. Ano atual: ${selectedYear}`}
                  title="Organizar processos por ano"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold ${
                    dark
                      ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200'
                      : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  <Settings2 className={`w-3.5 h-3.5 ${dark ? 'text-sky-400' : 'text-blue-600'}`} />
                  <span>Ano: {selectedYear}</span>
                </button>

                {showYearSelector && (
                  <div className={`absolute right-0 top-full mt-2 z-50 w-52 rounded-xl border p-3 shadow-2xl ${
                    dark ? 'bg-[#141c33] border-slate-700' : 'bg-white border-slate-300'
                  }`}>
                    <label htmlFor="seletor-ano" className={`block text-xs font-bold mb-2 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Visualizar processos do ano
                    </label>
                    <select
                      id="seletor-ano"
                      value={selectedYear}
                      onChange={(e) => selecionarAno(e.target.value)}
                      className={`w-full p-2 rounded-lg border text-sm outline-none font-bold ${
                        dark
                          ? 'bg-slate-900 border-slate-700 text-slate-100'
                          : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      {anosDisponiveis.map((ano) => (
                        <option key={ano} value={ano}>{ano}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <button
                onClick={sair}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold shrink-0 ${
                  dark
                    ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200'
                    : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                }`}
              >
                Sair
              </button>

              <button
                onClick={() => setIsPrintModalOpen(true)}
                title="Imprimir Relatório"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold shrink-0 transition ${
                  dark
                    ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200'
                    : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <Printer className={`w-4 h-4 ${dark ? 'text-sky-400' : 'text-blue-600'}`} />
                <span className="hidden sm:inline">Imprimir Resumo</span>
              </button>

              <button
                onClick={() => setDark(!dark)}
                aria-label={dark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
                className={`p-2 rounded-lg border shrink-0 ${
                  dark
                    ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-amber-400'
                    : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                }`}
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">

          {erroBanco && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-500 text-xs font-black">
              {erroBanco}
            </div>
          )}

          {/* RESUMO MÉTRICAS */}
          <section aria-label="Resumo" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <StatCard
              dark={dark}
              label="Valor Bruto"
              value={brl(totalBruto)}
              icon={DollarSign}
              colorDark="text-sky-400"
              colorLight="text-sky-700"
              glowColor="drop-shadow-[0_0_8px_rgba(56,189,248,0.4)]"
            />

            <StatCard
              dark={dark}
              label="DARF / Retenção"
              value={brl(totalRet)}
              icon={AlertCircle}
              colorDark="text-rose-400"
              colorLight="text-rose-700"
              glowColor="drop-shadow-[0_0_8px_rgba(251,113,133,0.4)]"
            />

            <StatCard
              dark={dark}
              label="Valor Líquido"
              value={brl(totalBruto - totalRet)}
              icon={FileCheck}
              colorDark="text-emerald-400"
              colorLight="text-emerald-700"
              glowColor="drop-shadow-[0_0_8px_rgba(52,211,153,0.4)]"
            />

            <StatCard
              dark={dark}
              label="Concluídos"
              value={concluidos}
              icon={CheckCircle2}
              colorDark="text-emerald-400"
              colorLight="text-emerald-700"
              onClick={() => toggleStatus('CONCLUIDOS')}
              active={statusFilter === 'CONCLUIDOS'}
            />

            <StatCard
              dark={dark}
              label="Em Andamento"
              value={processosAno.length - concluidos}
              icon={Clock}
              colorDark="text-amber-400"
              colorLight="text-amber-700"
              onClick={() => toggleStatus('ANDAMENTO')}
              active={statusFilter === 'ANDAMENTO'}
            />

            <StatCard
              dark={dark}
              label="Aguardando Empenho"
              value={semEmpenho}
              icon={FileText}
              colorDark="text-sky-400"
              colorLight="text-sky-700"
              onClick={() => toggleStatus('SEM_EMPENHO')}
              active={statusFilter === 'SEM_EMPENHO'}
            />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* LISTA DE PROCESSOS */}
            <section
              aria-label="Processos cadastrados"
              className={`lg:col-span-5 rounded-2xl border p-4 flex flex-col lg:h-[740px] ${card}`}
            >
              <div className={`flex flex-col gap-3 pb-3 border-b ${dark ? 'border-slate-800' : 'border-slate-200'}`}>

                <div className="flex items-center justify-between">
                  <h2 className={`font-black text-xs uppercase tracking-wider ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Processos Cadastrados
                  </h2>

                  <button
                    onClick={openNovo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-black shadow-md shadow-blue-600/30 transition"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Novo Processo
                  </button>
                </div>

                <div className="relative">
                  <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${dark ? 'text-slate-400' : 'text-slate-500'}`} aria-hidden="true" />

                  <label htmlFor="busca" className="sr-only">
                    Buscar processos
                  </label>

                  <input
                    id="busca"
                    type="search"
                    placeholder="Buscar por processo, requisitante ou beneficiário..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`w-full pl-9 pr-4 py-2 text-xs font-semibold rounded-lg border outline-none focus:border-blue-500 ${
                      dark
                        ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder-slate-500'
                        : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrar por classificação e fonte">
                  <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />

                  {['TODOS', 'CUSTEIO', 'INVESTIMENTO', 'PROAP', 'PARTICIPATIVO'].map((c) => (
                    <button
                      key={c}
                      onClick={() => setFilterClass(c)}
                      aria-pressed={filterClass === c}
                      className={`px-2.5 py-1 rounded-md font-bold whitespace-nowrap text-[11px] transition ${
                        filterClass === c
                          ? 'bg-blue-600 text-white shadow-sm'
                          : dark
                            ? 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700/80'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                      }`}
                    >
                      {c === 'PARTICIPATIVO' ? 'Participativo' : c}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrar por situação">
                  <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />

                  {Object.entries(STATUS_FILTROS).map(([key, f]: [string, any]) => {
                    const count = processosAno.filter(f.test).length;
                    const on = statusFilter === key;

                    return (
                      <button
                        key={key}
                        onClick={() => setStatusFilter(key)}
                        aria-pressed={on}
                        className={`px-2.5 py-1 rounded-md font-bold whitespace-nowrap text-[11px] inline-flex items-center gap-1.5 transition ${
                          on
                            ? 'bg-blue-600 text-white shadow-sm'
                            : dark
                              ? 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700/80'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                        }`}
                      >
                        {f.label}

                        <span className={`px-1.5 rounded-full text-[10px] ${
                          on
                            ? 'bg-white/20'
                            : dark
                              ? 'bg-slate-800 border border-slate-700'
                              : 'bg-slate-200 text-slate-800'
                        }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className={`text-[11px] ${muted} font-semibold`} aria-live="polite">
                  Exibindo <b>{filtered.length}</b> de {processosAno.length} processo(s)
                  {statusFilter !== 'TODOS' && (
                    <>
                      {' · '}
                      <span className={`font-bold ${dark ? 'text-blue-400' : 'text-blue-700'}`}>
                        {STATUS_FILTROS[statusFilter].label}
                      </span>
                    </>
                  )}
                </p>
              </div>

              <ul
                ref={listaProcessosRef}
                className="flex-1 overflow-y-auto scroll-thin pt-3 flex flex-col gap-2.5 pr-1"
              >
                {filtered.length === 0 ? (
                  <li className="text-center py-12 text-slate-400 text-xs font-bold">
                    Nenhum processo encontrado com esses termos.
                  </li>
                ) : (
                  filtered.map((item) => {
                    const sel = item.id === selected?.id;
                    const done = item.statusGeral === 'CONCLUÍDO';

                    return (
                      <li key={item.id}>
                        <button
                          onClick={() => setSelectedId(item.id)}
                          aria-current={sel}
                          className={`w-full text-left p-3.5 rounded-xl border transition shadow-sm ${
                            sel
                              ? dark
                                ? 'bg-blue-950/50 border-2 border-blue-500 ring-2 ring-blue-500/20 shadow-blue-500/20'
                                : 'bg-blue-50 border-2 border-blue-600 ring-2 ring-blue-600/20 shadow-md'
                              : dark
                                ? 'bg-slate-900/60 border-slate-700/80 hover:bg-slate-800/80'
                                : 'bg-white border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className={`font-black text-sm tracking-wide font-mono ${dark ? 'text-blue-400' : 'text-blue-700'}`}>
                                {item.processo}
                              </span>

                              <p className={`text-xs mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                                {item.empenho ? (
                                  <>
                                    Empenho:{' '}
                                    <span className={`font-bold ${dark ? 'text-slate-200' : 'text-slate-900'}`}>{item.empenho}</span>
                                  </>
                                ) : (
                                  <span className={`font-bold ${dark ? 'text-sky-400' : 'text-sky-700'}`}>
                                    Aguardando empenho
                                  </span>
                                )}
                              </p>
                            </div>

                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border shadow-sm ${
                              item.classificacao === 'CUSTEIO'
                                ? dark ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-amber-100 text-amber-900 border-amber-400'
                                : dark ? 'bg-purple-600 text-white border-purple-400' : 'bg-purple-100 text-purple-900 border-purple-400'
                            }`}>
                              {item.classificacao}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap gap-2 text-[10px]">
                            {item.unidDemandante && (
                              <span className={`px-1.5 py-0.5 rounded font-bold border ${
                                dark
                                  ? 'bg-slate-900 text-sky-300 border-sky-500/40'
                                  : 'bg-sky-50 text-sky-800 border-sky-300'
                              }`}>
                                {item.unidDemandante}
                              </span>
                            )}

                            {item.tipo && (
                              <span className={`px-1.5 py-0.5 rounded font-bold border ${
                                dark
                                  ? 'bg-slate-900 text-slate-300 border-slate-700'
                                  : 'bg-slate-100 text-slate-700 border-slate-300'
                              }`}>
                                {item.tipo}
                              </span>
                            )}
                          </div>

                          {item.requisitante && (
                            <div className={`mt-1.5 text-[11px] flex items-center gap-1 font-bold ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                              <User className={`w-3 h-3 ${dark ? 'text-blue-400' : 'text-blue-600'}`} />
                              Req: {item.requisitante}
                            </div>
                          )}

                          {item.beneficiario && (
                            <div className={`mt-1 text-xs font-black truncate ${dark ? 'text-slate-100' : 'text-slate-900'}`}>
                              {item.beneficiario}
                            </div>
                          )}

                          <div className={`mt-3 flex items-center justify-between text-[11px] pt-2 border-t ${
                            dark ? 'border-slate-800' : 'border-slate-200'
                          }`}>
                            <span className={`font-semibold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                              {item.dataCriacao}
                            </span>

                            <span className={`font-black ${
                              done
                                ? dark ? 'text-emerald-400' : 'text-emerald-700'
                                : dark ? 'text-amber-400' : 'text-amber-700'
                            }`}>
                              {item.statusGeral}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </section>

            {/* DETALHES DO PROCESSO */}
            <section
              aria-label="Detalhes do processo"
              className={`lg:col-span-7 rounded-2xl border p-6 lg:min-h-[740px] ${card}`}
            >
              {selected ? (
                <div className="flex flex-col gap-6">

                  <div className={`border-b pb-5 ${dark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">

                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2.5 py-1 font-black rounded-md bg-blue-600 text-white shadow-sm">
                          {selected.modalidade}
                        </span>

                        <span className={`text-xs px-2.5 py-1 font-black rounded-md border shadow-sm ${
                          selected.classificacao === 'CUSTEIO'
                            ? dark ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-amber-200 text-amber-950 border-amber-400'
                            : dark ? 'bg-purple-600 text-white border-purple-400' : 'bg-purple-200 text-purple-950 border-purple-400'
                        }`}>
                          {selected.classificacao}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={openEditProcesso}
                          aria-label="Editar processo"
                          title="Editar processo"
                          className={`p-1.5 rounded-lg border ${
                            dark
                              ? 'border-slate-700 bg-slate-900 text-sky-400 hover:bg-slate-800'
                              : 'border-slate-300 bg-slate-50 text-blue-700 hover:bg-slate-100'
                          }`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={removeProcesso}
                          aria-label="Excluir processo"
                          title="Excluir processo"
                          className={`p-1.5 rounded-lg border ${
                            dark
                              ? 'border-slate-700 bg-slate-900 text-rose-400 hover:bg-slate-800'
                              : 'border-slate-300 bg-slate-50 text-rose-700 hover:bg-slate-100'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {!selected.empenho && (
                          <button
                            onClick={openEmpenho}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-black shadow-md shadow-blue-600/30 transition"
                          >
                            <FileCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            Registrar Empenho
                          </button>
                        )}

                        <button
                          onClick={openOcorrencia}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black shadow-md shadow-emerald-600/30 transition"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Nova Movimentação
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row justify-between sm:items-end gap-2">
                      <div>
                        <p className={`text-[11px] font-black uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Nº PROCESSO
                        </p>

                        <h2 className={`text-xl sm:text-2xl font-black font-mono tracking-wide ${dark ? 'text-white' : 'text-slate-900'}`}>
                          {selected.processo}
                        </h2>

                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          {selected.unidDemandante && (
                            <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                              dark
                                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                                : 'bg-blue-100 text-blue-900 border-blue-300'
                            }`}>
                              Unid: {selected.unidDemandante}
                            </span>
                          )}

                          {selected.tipo && (
                            <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                              dark
                                ? 'bg-slate-800 text-slate-300 border-slate-700'
                                : 'bg-slate-200 text-slate-800 border-slate-300'
                            }`}>
                              Tipo: {selected.tipo}
                            </span>
                          )}
                        </div>

                        {selected.requisitante && (
                          <p className={`text-xs mt-1 flex items-center gap-1 font-bold ${dark ? 'text-sky-400' : 'text-blue-700'}`}>
                            <User className="w-3 h-3" />
                            Requisitante: <b>{selected.requisitante}</b>
                          </p>
                        )}

                        <p className={`text-xs mt-1 font-semibold ${muted}`}>
                          Empenho: {selected.empenho ? (
                            <span className={`font-mono font-bold ${dark ? 'text-blue-400' : 'text-blue-700'}`}>
                              {selected.empenho}
                            </span>
                          ) : (
                            <span className={`font-bold ${dark ? 'text-sky-400' : 'text-sky-700'}`}>
                              ainda não empenhado
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <div className={`text-xs font-bold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {selected.empenho ? 'Valor Líquido' : 'Valor Estimado'}
                        </div>

                        <div className={`text-2xl font-black ${
                          dark
                            ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]'
                            : 'text-emerald-700'
                        }`}>
                          {brl((selected.valorBruto || 0) - (selected.darfRetencao || 0))}
                        </div>
                      </div>
                    </div>

                    {/* BARRA DE PROGRESSO */}
                    <ol className="mt-6 grid grid-cols-7 gap-1.5" aria-label="Etapas do processo">
                      {ETAPAS.map((et, i) => (
                        <li
                          key={et}
                          className="flex flex-col gap-1.5"
                          aria-current={i === etapaIdx ? 'step' : undefined}
                        >
                          <div className={`h-2 rounded-full ${
                            i <= etapaIdx
                              ? dark
                                ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]'
                                : 'bg-emerald-600'
                              : dark
                                ? 'bg-slate-900 border border-slate-700'
                                : 'bg-slate-200 border border-slate-300'
                          }`} />

                          <span className={`text-[9px] sm:text-[10px] font-black leading-tight ${
                            i <= etapaIdx
                              ? dark ? 'text-white' : 'text-slate-900'
                              : 'text-slate-400'
                          }`}>
                            {et}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* DADOS DO BENEFICIÁRIO E FINANCEIROS */}
                  <div className={`p-4 rounded-xl border grid grid-cols-1 md:grid-cols-2 gap-4 ${
                    dark
                      ? 'bg-slate-900/90 border-slate-700'
                      : 'bg-slate-50 border-slate-300'
                  }`}>
                    <div>
                      <span className={`text-[11px] font-black block uppercase ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Beneficiário
                      </span>

                      <div className={`text-xs font-black mt-0.5 ${dark ? 'text-white' : 'text-slate-900'}`}>
                        {selected.beneficiario || 'Não informado'}
                      </div>

                      {selected.cnpj && (
                        <div className={`text-[11px] font-semibold mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                          CNPJ: {selected.cnpj}
                        </div>
                      )}

                      {selected.telefone && (
                        <div className={`text-[11px] mt-1 flex items-center gap-1 font-bold ${dark ? 'text-sky-400' : 'text-blue-700'}`}>
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          {selected.telefone}
                        </div>
                      )}
                    </div>

                    <div>
                      <span className={`text-[11px] font-black block uppercase ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Objeto
                      </span>

                      <div className={`text-xs font-bold mt-0.5 ${dark ? 'text-white' : 'text-slate-900'}`}>
                        {selected.objeto || 'Não informado'}
                      </div>
                    </div>

                    <div className={`pt-2 border-t ${dark ? 'border-slate-800' : 'border-slate-200'}`}>
                      <span className={`text-[11px] font-black block uppercase ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Classificação / Fonte
                      </span>

                      <div className={`text-xs mt-0.5 font-semibold ${dark ? 'text-slate-200' : 'text-slate-800'}`}>
                        Classificação: <b>{selected.classificacao}</b> | Fonte: <b>{selected.fonte}</b>
                      </div>
                    </div>

                    <div className={`pt-2 border-t ${dark ? 'border-slate-800' : 'border-slate-200'}`}>
                      <span className={`text-[11px] font-black block uppercase ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Detalhamento Financeiro
                      </span>

                      <div className={`text-xs mt-0.5 font-semibold ${dark ? 'text-slate-200' : 'text-slate-800'}`}>
                        Bruto: <b className={dark ? 'text-sky-400' : 'text-blue-700'}>{brl(selected.valorBruto)}</b>
                        <span className={dark ? 'text-rose-400' : 'text-rose-700'}>
                          {' '}| DARF: <b>{brl(selected.darfRetencao)}</b>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* HISTÓRICO */}
                  <div>
                    <h3 className={`text-xs font-black uppercase tracking-wider mb-4 flex items-center gap-2 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                      <Clock className={`w-4 h-4 ${dark ? 'text-sky-400' : 'text-blue-600'}`} aria-hidden="true" />
                      Histórico de Movimentações e Documentos
                    </h3>

                    <ol className={`relative pl-7 flex flex-col gap-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 ${
                      dark ? 'before:bg-slate-700' : 'before:bg-slate-300'
                    }`}>
                      {selected.historico.map((h: any) => (
                        <li key={h.id} className="relative">
                          <div className={`absolute -left-7 top-0.5 w-5 h-5 rounded-full flex items-center justify-center ring-4 ${
                            dark ? 'ring-[#141c33]' : 'ring-white'
                          } ${corEtapa(h.status, dark)}`}>
                            <div className="w-2 h-2 rounded-full bg-white" />
                          </div>

                          <div className={`p-3.5 rounded-xl border ${
                            dark
                              ? 'bg-slate-900/80 border-slate-700 hover:bg-slate-900'
                              : 'bg-slate-50 border-slate-300 hover:bg-slate-100'
                          }`}>
                            <div className="flex items-start justify-between gap-2">
                              <span className={`text-xs font-black ${dark ? 'text-sky-400' : 'text-blue-700'}`}>
                                {h.data} - <span className={`uppercase tracking-wide ${dark ? 'text-white' : 'text-slate-900'}`}>{h.status}</span>
                              </span>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => openEditOcorrencia(h)}
                                  aria-label={`Editar movimentação de ${h.data}`}
                                  title="Editar"
                                  className={`p-1 rounded-md ${
                                    dark ? 'text-slate-400 hover:text-sky-400 hover:bg-slate-800' : 'text-slate-500 hover:text-blue-700 hover:bg-slate-200'
                                  }`}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => removeOcorrencia(h)}
                                  aria-label={`Excluir movimentação de ${h.data}`}
                                  title="Excluir"
                                  className={`p-1 rounded-md ${
                                    dark ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800' : 'text-slate-500 hover:text-rose-700 hover:bg-slate-200'
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className={`text-xs mt-1.5 font-semibold ${
                              dark ? 'text-slate-200' : 'text-slate-700'
                            }`}>
                              {h.descricao}
                            </p>

                            {h.documentoAnexo && (
                              <div className={`mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-bold ${
                                dark
                                  ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                                  : 'bg-blue-50 border-blue-300 text-blue-800'
                              }`}>
                                <Paperclip className="w-3 h-3" aria-hidden="true" />
                                Documento Anexo: {h.documentoAnexo}
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 text-slate-400 text-xs font-bold text-center">
                  Nenhum processo cadastrado. Clique em "Novo Processo" para começar.
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      {/* MODAL OPÇÕES DE IMPRESSÃO */}
      <Modal
        open={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        dark={dark}
        size="max-w-md"
        title="Imprimir Relatório"
        icon={<Printer className={`w-4 h-4 ${dark ? 'text-sky-400' : 'text-blue-600'}`} />}
      >
        <div className="flex flex-col gap-4 text-xs">
          <p className={`font-semibold ${muted}`}>
            Selecione qual filtro deseja aplicar ao relatório impresso:
          </p>

          <Field
            dark={dark}
            id="print-unid-filter"
            as="select"
            label="Unidade Demandante"
            value={unidPrintFilter}
            onChange={(e: any) => setUnidPrintFilter(e.target.value)}
          >
            <option value="TODAS">Imprimir Tudo (Todas as Unidades)</option>
            <option value="Fac Odonto UG 153139">Fac Odonto UG 153139</option>
            <option value="Fac Medicina UG 153138">Fac Medicina UG 153138</option>
            <option value="ICES UG 152380">ICES UG 152380</option>
            <option value="IESC UG 153515">IESC UG 153515</option>
            <option value="IPPMG UG 153150">IPPMG UG 153150</option>
            <option value="NEEDIER UG 157019">NEEDIER UG 157019</option>
          </Field>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsPrintModalOpen(false)}
              className={`px-4 py-2 rounded-lg border font-bold ${
                dark
                  ? 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                  : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md shadow-blue-600/30 inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Gerar e Imprimir
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL NOVO / EDITAR PROCESSO */}
      <Modal
        open={isNewOpen}
        onClose={() => setIsNewOpen(false)}
        dark={dark}
        title={editingId ? 'Editar Processo' : 'Abrir Novo Processo'}
        icon={
          editingId
            ? <Pencil className={`w-4 h-4 ${dark ? 'text-sky-400' : 'text-blue-600'}`} />
            : <Plus className={`w-4 h-4 ${dark ? 'text-sky-400' : 'text-blue-600'}`} />
        }
      >
        <form onSubmit={createProcesso} className="flex flex-col gap-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field
              dark={dark}
              id="n-proc"
              label="Nº Processo *"
              required
              placeholder="23079.00123/2026-00"
              value={novo.processo}
              onChange={(e: any) => setNovo({ ...novo, processo: e.target.value })}
            />

            <Field
              dark={dark}
              id="n-unid"
              as="select"
              label="Unid Demandante"
              value={novo.unidDemandante}
              onChange={(e: any) => setNovo({ ...novo, unidDemandante: e.target.value })}
            >
              <option value="Fac Odonto UG 153139">Fac Odonto UG 153139</option>
              <option value="Fac Medicina UG 153138">Fac Medicina UG 153138</option>
              <option value="ICES UG 152380">ICES UG 152380</option>
              <option value="IESC UG 153515">IESC UG 153515</option>
              <option value="IPPMG UG 153150">IPPMG UG 153150</option>
              <option value="NEEDIER UG 157019">NEEDIER UG 157019</option>
            </Field>

            <Field
              dark={dark}
              id="n-tipo"
              as="select"
              label="Tipo"
              value={novo.tipo}
              onChange={(e: any) => setNovo({ ...novo, tipo: e.target.value })}
            >
              <option value="Consumo">Consumo</option>
              <option value="Permanente">Permanente</option>
              <option value="Serviço">Serviço</option>
            </Field>
          </div>

          <Field
            dark={dark}
            id="n-req"
            label="Setor Requisitante / Solicitante"
            placeholder="Ex: Almoxarifado / TI / Gabinete"
            value={novo.requisitante}
            onChange={(e: any) => setNovo({ ...novo, requisitante: e.target.value })}
          />

          {editingId && novo.empenho && (
            <Field
              dark={dark}
              id="n-emp"
              label="Nº Empenho"
              value={novo.empenho}
              onChange={(e: any) => setNovo({ ...novo, empenho: e.target.value })}
            />
          )}

          <Field
            dark={dark}
            id="n-obj"
            label="Objeto / Descrição Resumida"
            placeholder="Ex: Material de Limpeza / Papel"
            value={novo.objeto}
            onChange={(e: any) => setNovo({ ...novo, objeto: e.target.value })}
          />

          <div className="grid grid-cols-3 gap-3">
            <Field
              dark={dark}
              id="n-class"
              as="select"
              label="Classificação"
              value={novo.classificacao}
              onChange={(e: any) => setNovo({ ...novo, classificacao: e.target.value })}
            >
              <option value="CUSTEIO">CUSTEIO</option>
              <option value="INVESTIMENTO">INVESTIMENTO</option>
            </Field>

            <Field
              dark={dark}
              id="n-fonte"
              as="select"
              label="Fonte"
              value={novo.fonte}
              onChange={(e: any) => setNovo({ ...novo, fonte: e.target.value })}
            >
              {!['Participativo', 'PROAP', 'Outros'].includes(novo.fonte) && novo.fonte && (
                <option value={novo.fonte}>Valor atual: {novo.fonte}</option>
              )}
              <option value="Participativo">Participativo</option>
              <option value="PROAP">PROAP</option>
              <option value="Outros">Outros</option>
            </Field>

            <Field
              dark={dark}
              id="n-mod"
              as="select"
              label="Modalidade"
              value={novo.modalidade}
              onChange={(e: any) => setNovo({ ...novo, modalidade: e.target.value })}
            >
              {!['ATA', 'Dispensa de Licitação', 'Inexigibilidade', 'IRP', 'Pregão'].includes(novo.modalidade) && novo.modalidade && (
                <option value={novo.modalidade}>Valor atual: {novo.modalidade}</option>
              )}
              <option value="ATA">ATA</option>
              <option value="Dispensa de Licitação">Dispensa de Licitação</option>
              <option value="Inexigibilidade">Inexigibilidade</option>
              <option value="IRP">IRP</option>
              <option value="Pregão">Pregão</option>
            </Field>
          </div>

          <div className="pt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsNewOpen(false)}
              className={`px-4 py-2 rounded-lg border font-bold ${
                dark
                  ? 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                  : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md shadow-blue-600/30"
            >
              {editingId ? 'Salvar Alterações' : 'Salvar Processo'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL REGISTRAR MOVIMENTAÇÃO */}
      <Modal
        open={isHistOpen}
        onClose={() => setIsHistOpen(false)}
        dark={dark}
        size="max-w-md"
        title={editingHistId ? 'Editar Movimentação' : 'Adicionar Nova Ocorrência'}
        icon={
          editingHistId
            ? <Pencil className={`w-4 h-4 ${dark ? 'text-emerald-400' : 'text-emerald-600'}`} />
            : <Plus className={`w-4 h-4 ${dark ? 'text-emerald-400' : 'text-emerald-600'}`} />
        }
      >
        <form onSubmit={addOcorrencia} className="flex flex-col gap-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <Field
              dark={dark}
              id="o-data"
              label="Data"
              required
              placeholder="DD/MM/AAAA"
              value={ocorrencia.data}
              onChange={(e: any) => setOcorrencia({ ...ocorrencia, data: e.target.value })}
            />

            <Field
              dark={dark}
              id="o-status"
              as="select"
              label="Status da Etapa"
              value={ocorrencia.status}
              onChange={(e: any) => setOcorrencia({ ...ocorrencia, status: e.target.value })}
            >
              {(editingHistId ? ETAPAS : etapasOcorrencia).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Field>
          </div>

          <Field
            dark={dark}
            id="o-desc"
            as="textarea"
            rows={3}
            label="Descrição / Despacho"
            required
            placeholder="Ex: Nota Fiscal atestada e encaminhada para pagamento..."
            value={ocorrencia.descricao}
            onChange={(e: any) => setOcorrencia({ ...ocorrencia, descricao: e.target.value })}
          />

          <Field
            dark={dark}
            id="o-doc"
            label="Documento Anexo (nome do arquivo)"
            placeholder="Ex: NF_618_Atestada.pdf"
            value={ocorrencia.documentoAnexo}
            onChange={(e: any) => setOcorrencia({ ...ocorrencia, documentoAnexo: e.target.value })}
          />

          <div className="pt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsHistOpen(false)}
              className={`px-4 py-2 rounded-lg border font-bold ${
                dark
                  ? 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                  : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md shadow-emerald-600/30"
            >
              {editingHistId ? 'Salvar Alterações' : 'Registrar Ocorrência'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL REGISTRAR EMPENHO */}
      <Modal
        open={isEmpOpen}
        onClose={() => setIsEmpOpen(false)}
        dark={dark}
        size="max-w-md"
        title="Registrar Empenho"
        icon={<FileCheck className={`w-4 h-4 ${dark ? 'text-sky-400' : 'text-blue-600'}`} />}
      >
        <form onSubmit={registrarEmpenho} className="flex flex-col gap-3 text-xs">
          <p className={`text-[11px] ${muted} font-bold`}>
            Processo{' '}
            <span className={`font-mono font-bold ${dark ? 'text-blue-400' : 'text-blue-700'}`}>
              {selected?.processo}
            </span>
          </p>

          <div className="grid grid-cols-2 gap-3">
            <Field
              dark={dark}
              id="e-num"
              label="Nº Empenho"
              required
              placeholder="Ex: 2026NE0004"
              value={empForm.numero}
              onChange={(e: any) => setEmpForm({ ...empForm, numero: e.target.value })}
            />

            <Field
              dark={dark}
              id="e-data"
              label="Data"
              required
              placeholder="DD/MM/AAAA"
              value={empForm.data}
              onChange={(e: any) => setEmpForm({ ...empForm, data: e.target.value })}
            />
          </div>

          <Field
            dark={dark}
            id="e-beneficiario"
            label="Beneficiário *"
            required
            placeholder="Nome da empresa"
            value={empForm.beneficiario}
            onChange={(e: any) => setEmpForm({ ...empForm, beneficiario: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Field
              dark={dark}
              id="e-cnpj"
              label="CNPJ"
              placeholder="00.000.000/0001-00"
              value={empForm.cnpj}
              onChange={(e: any) => setEmpForm({ ...empForm, cnpj: e.target.value })}
            />

            <Field
              dark={dark}
              id="e-telefone"
              label="Telefone de Contato"
              type="tel"
              placeholder="(00) 00000-0000"
              value={empForm.telefone}
              onChange={(e: any) => setEmpForm({ ...empForm, telefone: e.target.value })}
            />
          </div>

          <Field
            dark={dark}
            id="e-valor"
            label="Valor Empenhado / Bruto (R$)"
            required
            type="number"
            step="0.01"
            min="0"
            value={empForm.valor}
            onChange={(e: any) => setEmpForm({ ...empForm, valor: e.target.value })}
          />

          <Field
            dark={dark}
            id="e-darf"
            label="DARF / Retenção (R$)"
            type="number"
            step="0.01"
            min="0"
            placeholder="0,00"
            value={empForm.darfRetencao}
            onChange={(e: any) => setEmpForm({ ...empForm, darfRetencao: e.target.value })}
          />

          <Field
            dark={dark}
            id="e-doc"
            label="Documento Anexo (nome do arquivo)"
            placeholder="Nota de Empenho.pdf"
            value={empForm.documentoAnexo}
            onChange={(e: any) => setEmpForm({ ...empForm, documentoAnexo: e.target.value })}
          />

          <div className="pt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEmpOpen(false)}
              className={`px-4 py-2 rounded-lg border font-bold ${
                dark
                  ? 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                  : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md shadow-blue-600/30"
            >
              Registrar Empenho
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
