import React, { useEffect, useState } from 'react';
import { CadastroPaginationBar } from '../components/CadastroPaginationBar';
import { DialogConfig } from '../components/DialogModal';
import {
  calcularCategoriaPorNascimento,
  calcularIdade,
  formatarCategoria,
  Participante,
} from '../domain/types';
import { participanteService } from '../services/database';
import {
  exportarTabelaPdf,
  formatarDataBr,
  montarTabelaParticipantesPdf,
} from '../services/pdfExporter';

interface CadastradosViewProps {
  showDialog: (config: DialogConfig) => void;
}

const REGISTROS_POR_PAGINA = 10;

function obterHojeIsoLocal(): string {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(
    agora.getDate()
  ).padStart(2, '0')}`;
}

export const CadastradosView: React.FC<CadastradosViewProps> = ({ showDialog }) => {
  const [todos, setTodos] = useState<Participante[]>([]);
  const [termo, setTermo] = useState('');
  const [termoAplicado, setTermoAplicado] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [editId, setEditId] = useState(0);
  const [nome, setNome] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');

  const carregar = (filtro = '') => {
    const lista = participanteService.pesquisar(filtro);
    setTodos(lista);
    setTermoAplicado(filtro.trim());
    setPaginaAtual(1);
    setSelectedId(null);
  };

  useEffect(() => {
    carregar();
  }, []);

  const totalPaginas = Math.max(1, Math.ceil(todos.length / REGISTROS_POR_PAGINA));
  const paginaSegura = Math.min(Math.max(1, paginaAtual), totalPaginas);
  const indiceInicio = (paginaSegura - 1) * REGISTROS_POR_PAGINA;
  const indiceFim = Math.min(indiceInicio + REGISTROS_POR_PAGINA, todos.length);
  const itensPagina = todos.slice(indiceInicio, indiceFim);
  const primeiroReg = todos.length === 0 ? 0 : indiceInicio + 1;

  const hojeIso = obterHojeIsoLocal();
  const resumoCategoria = (() => {
    if (!dataNascimento || dataNascimento > hojeIso) {
      return { rotulo: '—', idade: null as number | null };
    }
    try {
      const idade = calcularIdade(dataNascimento);
      const cat = calcularCategoriaPorNascimento(dataNascimento);
      return { rotulo: formatarCategoria(cat), idade };
    } catch {
      return { rotulo: '—', idade: null as number | null };
    }
  })();

  const abrirNovo = () => {
    setEditId(0);
    setNome('');
    setDataNascimento(obterHojeIsoLocal());
    setModalAberto(true);
  };

  const abrirEdicao = () => {
    if (selectedId === null) {
      showDialog({
        title: 'Atenção',
        message: 'Selecione um participante para editar.',
        type: 'info',
      });
      return;
    }
    const p = participanteService.obterPorId(selectedId);
    if (!p) {
      showDialog({ title: 'Aviso', message: 'Participante não encontrado.', type: 'info' });
      return;
    }
    setEditId(p.Id);
    setNome(p.Nome);
    setDataNascimento(p.DataNascimento);
    setModalAberto(true);
  };

  const salvarModal = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      participanteService.salvar({
        Id: editId,
        Nome: nome,
        DataNascimento: dataNascimento,
      });
      setModalAberto(false);
      carregar(termo);
    } catch (err) {
      showDialog({
        title: 'Validação',
        message: err instanceof Error ? err.message : 'Erro ao salvar participante.',
        type: 'warning',
      });
    }
  };

  const excluirSelecionado = () => {
    if (selectedId === null) {
      showDialog({
        title: 'Atenção',
        message: 'Selecione um participante para excluir.',
        type: 'info',
      });
      return;
    }
    const p = todos.find((item) => item.Id === selectedId);
    if (!p) return;

    showDialog({
      title: 'Confirmação de Exclusão',
      message: `Deseja realmente excluir o participante '${p.Nome}' (ID: ${p.Id})?`,
      type: 'confirm',
      onConfirm: () => {
        try {
          participanteService.excluir(p.Id);
          carregar(termo);
          showDialog({
            title: 'Sucesso',
            message: 'Participante excluído com sucesso!',
            type: 'info',
          });
        } catch (err) {
          showDialog({
            title: 'Erro',
            message: `Erro ao excluir participante: ${err instanceof Error ? err.message : String(err)}`,
            type: 'error',
          });
        }
      },
    });
  };

  const handleSalvarPdf = () => {
    if (todos.length === 0) {
      showDialog({
        title: 'Aviso',
        message: 'Não há participantes para salvar em PDF.',
        type: 'info',
      });
      return;
    }

    try {
      const tabela = montarTabelaParticipantesPdf(todos);
      const nomeArquivo = exportarTabelaPdf(tabela.columns, tabela.rows, tabela.titulo, {
        columnStyles: tabela.columnStyles,
        subtituloExtra: termoAplicado ? `Filtro: "${termoAplicado}"` : undefined,
      });
      showDialog({
        title: 'Sucesso',
        message: `Relatório PDF '${nomeArquivo}' gerado com sucesso.`,
        type: 'info',
      });
    } catch (err) {
      showDialog({
        title: 'Erro',
        message: `Erro ao salvar o relatório PDF: ${err instanceof Error ? err.message : String(err)}`,
        type: 'error',
      });
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#F8FAFC]">
      {/* Barra de ações */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-[#E2E8F0] bg-white px-4 py-3.5">
        <label className="text-sm font-bold text-[#1E293B]">Buscar:</label>
        <input
          type="text"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') carregar(termo);
          }}
          placeholder="Nome ou categoria..."
          className="h-8 w-56 rounded border border-[#CBD5E1] px-2.5 text-sm text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => carregar(termo)}
          className="h-8 cursor-pointer rounded bg-[#2563EB] px-4 text-xs font-bold text-white hover:bg-[#1D4ED8]"
        >
          Filtrar
        </button>
        <button
          type="button"
          onClick={abrirNovo}
          className="h-8 cursor-pointer rounded bg-[#059669] px-4 text-xs font-bold text-white hover:bg-[#047857]"
        >
          + Novo Participante
        </button>
        <button
          type="button"
          onClick={abrirEdicao}
          className="h-8 cursor-pointer rounded bg-[#D97706] px-4 text-xs font-bold text-white hover:bg-[#B45309]"
        >
          Editar
        </button>
        <button
          type="button"
          onClick={excluirSelecionado}
          className="h-8 cursor-pointer rounded bg-[#DC2626] px-4 text-xs font-bold text-white hover:bg-[#B91C1C]"
        >
          Excluir
        </button>
        <button
          type="button"
          onClick={() => {
            setTermo('');
            carregar('');
          }}
          className="h-8 cursor-pointer rounded bg-[#64748B] px-4 text-xs font-bold text-white hover:bg-[#475569]"
        >
          Recarregar
        </button>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#1E293B] text-white">
              <th className="w-20 border-r border-[#334155] px-3 py-2.5 font-bold">ID</th>
              <th className="border-r border-[#334155] px-3 py-2.5 font-bold">
                Nome do Participante
              </th>
              <th className="w-48 border-r border-[#334155] px-3 py-2.5 font-bold">
                Data de Nascimento
              </th>
              <th className="w-36 px-3 py-2.5 font-bold">Categoria</th>
            </tr>
          </thead>
          <tbody>
            {itensPagina.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-[#64748B]">
                  Nenhum participante cadastrado.
                </td>
              </tr>
            ) : (
              itensPagina.map((p) => {
                const selected = p.Id === selectedId;
                return (
                  <tr
                    key={p.Id}
                    onClick={() => setSelectedId(p.Id)}
                    onDoubleClick={() => {
                      setSelectedId(p.Id);
                      setEditId(p.Id);
                      setNome(p.Nome);
                      setDataNascimento(p.DataNascimento);
                      setModalAberto(true);
                    }}
                    className={`cursor-pointer border-b border-[#E2E8F0] transition-colors ${
                      selected ? 'bg-[#DBEAFE] text-black' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="px-3 py-2">{p.Id}</td>
                    <td className="px-3 py-2 font-medium">{p.Nome}</td>
                    <td className="px-3 py-2">{formatarDataBr(p.DataNascimento)}</td>
                    <td className="px-3 py-2">{formatarCategoria(p.Categoria)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Paginação e Exportação PDF */}
      <CadastroPaginationBar
        paginaAtual={paginaSegura}
        totalPaginas={totalPaginas}
        primeiroRegistro={primeiroReg}
        ultimoRegistro={indiceFim}
        totalRegistros={todos.length}
        onAnterior={() => setPaginaAtual((p) => Math.max(1, p - 1))}
        onProxima={() => setPaginaAtual((p) => Math.min(totalPaginas, p + 1))}
        onSalvarPdf={handleSalvarPdf}
      />

      {/* Modal Novo / Editar */}
      {modalAberto && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-participante-titulo"
        >
          <form
            onSubmit={salvarModal}
            className="w-full max-w-xl rounded border border-[#CBD5E1] bg-[#F8FAFC] p-6 shadow-xl"
          >
            <h2 id="modal-participante-titulo" className="mb-5 text-base font-bold text-[#1E293B]">
              {editId === 0 ? 'NOVO PARTICIPANTE' : `EDITAR PARTICIPANTE (ID: ${editId})`}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label
                  htmlFor="participante-nome"
                  className="mb-1 block text-xs font-bold text-[#1E293B]"
                >
                  Nome Completo:
                </label>
                <input
                  id="participante-nome"
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="h-9 w-full rounded border border-[#CBD5E1] bg-white px-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                  autoFocus
                />
              </div>
              <div className="sm:col-span-4">
                <label
                  htmlFor="participante-nascimento"
                  className="mb-1 block text-xs font-bold text-[#1E293B]"
                >
                  Data de Nascimento:
                </label>
                <input
                  id="participante-nascimento"
                  type="date"
                  max={hojeIso}
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="h-9 w-full rounded border border-[#CBD5E1] bg-white px-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="participante-categoria"
                  className="mb-1 block text-xs font-bold text-[#1E293B]"
                >
                  Categoria:
                </label>
                <input
                  id="participante-categoria"
                  type="text"
                  value={resumoCategoria.rotulo}
                  readOnly
                  disabled
                  title="Calculada automaticamente pela data de nascimento"
                  className="h-9 w-full cursor-not-allowed rounded border border-[#CBD5E1] bg-[#E2E8F0] px-2.5 text-sm font-semibold text-[#334155]"
                />
              </div>
            </div>

            <p className="mt-2.5 text-xs text-[#475569]">
              Categoria automática pela idade
              {resumoCategoria.idade !== null ? ` (${resumoCategoria.idade} anos)` : ''}: menor de
              17 anos = <strong>Teen</strong> • 17 anos ou mais = <strong>Adulto</strong>.
            </p>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="submit"
                className="h-8 w-28 cursor-pointer rounded bg-[#16A34A] text-xs font-bold text-white hover:bg-[#15803D]"
              >
                Salvar
              </button>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="h-8 w-28 cursor-pointer rounded bg-[#94A3B8] text-xs font-bold text-white hover:bg-[#64748B]"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
