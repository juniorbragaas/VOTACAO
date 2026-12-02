import React, { useEffect, useState } from 'react';
import { CadastroPaginationBar } from '../components/CadastroPaginationBar';
import { DialogConfig } from '../components/DialogModal';
import { Jurado } from '../domain/types';
import { juradoService } from '../services/database';
import { exportarTabelaPdf, montarTabelaJuradosPdf } from '../services/pdfExporter';

interface JuradosViewProps {
  showDialog: (config: DialogConfig) => void;
}

const REGISTROS_POR_PAGINA = 10;

export const JuradosView: React.FC<JuradosViewProps> = ({ showDialog }) => {
  const [todos, setTodos] = useState<Jurado[]>([]);
  const [termo, setTermo] = useState('');
  const [termoAplicado, setTermoAplicado] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [editId, setEditId] = useState(0);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');

  const carregar = (filtro = '') => {
    const lista = juradoService.pesquisar(filtro);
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

  const abrirNovo = () => {
    setEditId(0);
    setNome('');
    setDescricao('');
    setModalAberto(true);
  };

  const abrirEdicao = () => {
    if (selectedId === null) {
      showDialog({ title: 'Aviso', message: 'Selecione um jurado para editar.', type: 'info' });
      return;
    }
    const j = juradoService.obterPorId(selectedId);
    if (!j) {
      showDialog({ title: 'Aviso', message: 'Jurado não encontrado.', type: 'info' });
      return;
    }
    setEditId(j.Id);
    setNome(j.Nome);
    setDescricao(j.Descricao);
    setModalAberto(true);
  };

  const salvarModal = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      juradoService.salvar({ Id: editId, Nome: nome, Descricao: descricao });
      setModalAberto(false);
      carregar(termo);
    } catch (err) {
      showDialog({
        title: 'Validação',
        message: err instanceof Error ? err.message : 'Erro ao salvar jurado.',
        type: 'warning',
      });
    }
  };

  const excluirSelecionado = () => {
    if (selectedId === null) {
      showDialog({ title: 'Aviso', message: 'Selecione um jurado para excluir.', type: 'info' });
      return;
    }
    const j = todos.find((item) => item.Id === selectedId);
    if (!j) return;

    showDialog({
      title: 'Confirmar exclusão',
      message: `Deseja excluir o jurado '${j.Nome}'?`,
      type: 'confirm',
      onConfirm: () => {
        try {
          juradoService.excluir(j.Id);
          carregar(termo);
          showDialog({ title: 'Sucesso', message: 'Jurado excluído com sucesso.', type: 'info' });
        } catch (err) {
          showDialog({
            title: 'Erro ao excluir jurado',
            message: err instanceof Error ? err.message : String(err),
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
        message: 'Não há jurados para salvar em PDF.',
        type: 'info',
      });
      return;
    }

    try {
      const tabela = montarTabelaJuradosPdf(todos);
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
      <div className="flex flex-wrap items-center gap-2.5 border-b border-[#E2E8F0] bg-white px-4 py-3.5">
        <label className="text-sm font-bold text-[#1E293B]">Buscar:</label>
        <input
          type="text"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') carregar(termo);
          }}
          placeholder="Nome ou descrição..."
          className="h-8 w-64 rounded border border-[#CBD5E1] px-2.5 text-sm text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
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
          + Novo Jurado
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

      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#1E293B] text-white">
              <th className="w-20 border-r border-[#334155] px-3 py-2.5 font-bold">ID</th>
              <th className="w-72 border-r border-[#334155] px-3 py-2.5 font-bold">Nome</th>
              <th className="px-3 py-2.5 font-bold">Descrição</th>
            </tr>
          </thead>
          <tbody>
            {itensPagina.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-sm text-[#64748B]">
                  Nenhum jurado cadastrado.
                </td>
              </tr>
            ) : (
              itensPagina.map((j) => {
                const selected = j.Id === selectedId;
                return (
                  <tr
                    key={j.Id}
                    onClick={() => setSelectedId(j.Id)}
                    onDoubleClick={() => {
                      setSelectedId(j.Id);
                      setEditId(j.Id);
                      setNome(j.Nome);
                      setDescricao(j.Descricao);
                      setModalAberto(true);
                    }}
                    className={`cursor-pointer border-b border-[#E2E8F0] transition-colors ${
                      selected ? 'bg-[#DBEAFE] text-black' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="px-3 py-2">{j.Id}</td>
                    <td className="px-3 py-2 font-medium">{j.Nome}</td>
                    <td className="px-3 py-2">{j.Descricao}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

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

      {modalAberto && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={salvarModal}
            className="w-full max-w-lg rounded border border-[#CBD5E1] bg-[#F8FAFC] p-6 shadow-xl"
          >
            <h2 className="mb-5 text-base font-bold text-[#1E293B]">
              {editId === 0 ? 'NOVO JURADO' : `EDITAR JURADO (ID: ${editId})`}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1E293B]">Nome:</label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="h-9 w-full rounded border border-[#CBD5E1] bg-white px-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1E293B]">Descrição:</label>
                <input
                  type="text"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  className="h-9 w-full rounded border border-[#CBD5E1] bg-white px-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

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
