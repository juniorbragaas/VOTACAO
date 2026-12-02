import React, { useEffect, useState } from 'react';
import { DialogConfig } from '../components/DialogModal';
import { Criterio, Jurado, Participante } from '../domain/types';
import {
  apuracaoNotasService,
  criterioService,
  juradoService,
  participanteService,
} from '../services/database';
import { exportarTabelaPdf, montarPlanilhaManualNotasPdf } from '../services/pdfExporter';

interface ApuracaoNotasViewProps {
  showDialog: (config: DialogConfig) => void;
}

export const ApuracaoNotasView: React.FC<ApuracaoNotasViewProps> = ({ showDialog }) => {
  const [jurados, setJurados] = useState<Jurado[]>([]);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [criterios, setCriterios] = useState<Criterio[]>([]);
  const [juradoId, setJuradoId] = useState<number>(0);
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('Carregando jurados e critérios...');
  const [modalManualAberto, setModalManualAberto] = useState(false);

  const carregarNotasJurado = (
    idJurado: number,
    listaJurados: Jurado[],
    listaParticipantes: Participante[],
    listaCriterios: Criterio[]
  ) => {
    if (!idJurado) {
      setNotas({});
      return;
    }
    const registros = apuracaoNotasService.obterNotasPorJurado(idJurado);
    const mapa: Record<string, string> = {};
    for (const p of listaParticipantes) {
      for (const c of listaCriterios) {
        const encontrado = registros.find(
          (r) => r.IdParticipante === p.Id && r.IdCriterio === c.Id
        );
        mapa[`${p.Id}_${c.Id}`] = String(encontrado ? encontrado.Nota : 0);
      }
    }
    setNotas(mapa);
    const juradoAtual = listaJurados.find((j) => j.Id === idJurado);
    if (juradoAtual) {
      setStatus(
        `Avaliando: ${juradoAtual.Nome} | ${listaParticipantes.length} participantes | ${listaCriterios.length} critérios`
      );
    }
  };

  useEffect(() => {
    apuracaoNotasService.garantirNotasEmBranco();
    const listaJurados = juradoService.obterTodos();
    const listaParticipantes = participanteService.obterTodos();
    const listaCriterios = criterioService.obterTodos();

    setJurados(listaJurados);
    setParticipantes(listaParticipantes);
    setCriterios(listaCriterios);

    if (listaJurados.length > 0) {
      const primeiroId = listaJurados[0].Id;
      setJuradoId(primeiroId);
      carregarNotasJurado(primeiroId, listaJurados, listaParticipantes, listaCriterios);
    } else {
      setJuradoId(0);
      setNotas({});
      setStatus(
        `${listaJurados.length} jurados, ${listaParticipantes.length} participantes e ${listaCriterios.length} critérios carregados.`
      );
    }
  }, []);

  const handleTrocarJurado = (novoId: number) => {
    setJuradoId(novoId);
    carregarNotasJurado(novoId, jurados, participantes, criterios);
  };

  const handleChangeNota = (idParticipante: number, idCriterio: number, valor: string) => {
    if (valor !== '' && !/^-?\d*$/.test(valor)) return;
    setNotas((prev) => ({
      ...prev,
      [`${idParticipante}_${idCriterio}`]: valor,
    }));
  };

  const handleSalvar = () => {
    if (!juradoId) {
      showDialog({
        title: 'Aviso',
        message: 'Selecione um jurado antes de salvar.',
        type: 'info',
      });
      return;
    }

    try {
      const payload: Array<{ IdParticipante: number; IdCriterio: number; Nota: number }> = [];
      for (const p of participantes) {
        for (const c of criterios) {
          const raw = (notas[`${p.Id}_${c.Id}`] ?? '').trim();
          const parsed = raw === '' ? 0 : parseInt(raw, 10);
          payload.push({
            IdParticipante: p.Id,
            IdCriterio: c.Id,
            Nota: Number.isNaN(parsed) ? 0 : parsed,
          });
        }
      }
      apuracaoNotasService.salvarNotas(juradoId, payload);
      carregarNotasJurado(juradoId, jurados, participantes, criterios);
      showDialog({
        title: 'Sucesso',
        message: 'Notas salvas com sucesso.',
        type: 'info',
      });
    } catch (err) {
      showDialog({
        title: 'Erro ao salvar notas',
        message: err instanceof Error ? err.message : String(err),
        type: 'error',
      });
    }
  };

  const handleZerar = () => {
    showDialog({
      title: 'Zerar notas',
      message: 'Deseja apagar todas as avaliações e recriar o painel com zero?',
      type: 'confirm',
      onConfirm: () => {
        try {
          apuracaoNotasService.zerarTodasNotas();
          carregarNotasJurado(juradoId, jurados, participantes, criterios);
          showDialog({
            title: 'Sucesso',
            message: 'Todas as notas foram zeradas com sucesso.',
            type: 'info',
          });
        } catch (err) {
          showDialog({
            title: 'Erro ao zerar notas',
            message: err instanceof Error ? err.message : String(err),
            type: 'error',
          });
        }
      },
    });
  };

  const juradoSelecionado = jurados.find((j) => j.Id === juradoId) ?? null;

  const handleLimparNotasNaTela = () => {
    const emBranco: Record<string, string> = {};
    for (const p of participantes) {
      for (const c of criterios) {
        emBranco[`${p.Id}_${c.Id}`] = '';
      }
    }
    setNotas(emBranco);
    setModalManualAberto(false);
  };

  const handleSalvarPdfManual = () => {
    if (!participantes.length || !criterios.length) {
      showDialog({
        title: 'Aviso',
        message: 'Não há participantes ou critérios cadastrados para gerar a planilha manual.',
        type: 'info',
      });
      return;
    }

    try {
      const planilha = montarPlanilhaManualNotasPdf(
        juradoSelecionado?.Nome ?? '',
        participantes,
        criterios
      );
      const nomeArquivo = exportarTabelaPdf(planilha.columns, planilha.rows, planilha.titulo, {
        columnStyles: planilha.columnStyles,
        subtituloExtra: planilha.subtituloExtra,
      });
      showDialog({
        title: 'Sucesso',
        message: `Planilha manual '${nomeArquivo}' gerada com sucesso.`,
        type: 'info',
      });
    } catch (err) {
      showDialog({
        title: 'Erro',
        message: `Erro ao gerar o PDF: ${err instanceof Error ? err.message : String(err)}`,
        type: 'error',
      });
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#F8FAFC]">
      {/* Header escuro */}
      <div className="bg-[#1E293B] px-5 py-4">
        <h2 className="text-lg font-bold tracking-wide text-white">APURAÇÃO DE NOTAS</h2>
        <p className="mt-1 text-xs text-[#CBD5E1]">{status}</p>
      </div>

      {/* Filtro de jurado */}
      <div className="flex flex-wrap items-center gap-3 border-b border-[#E2E8F0] bg-white px-5 py-4">
        <label htmlFor="select-jurado-apuracao" className="text-sm font-bold text-[#1E293B]">
          Selecione o jurado:
        </label>
        <select
          id="select-jurado-apuracao"
          value={juradoId}
          onChange={(e) => handleTrocarJurado(Number(e.target.value))}
          className="h-9 w-full max-w-sm rounded border border-[#CBD5E1] bg-white px-3 text-sm text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
        >
          {jurados.length === 0 ? (
            <option value={0}>Nenhum jurado cadastrado</option>
          ) : (
            jurados.map((j) => (
              <option key={j.Id} value={j.Id}>
                {j.Nome}
              </option>
            ))
          )}
        </select>

        <button
          type="button"
          disabled={!juradoId || participantes.length === 0 || criterios.length === 0}
          onClick={() => setModalManualAberto(true)}
          className="h-9 cursor-pointer rounded bg-[#2563EB] px-4 text-xs font-bold text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Preenchimento Manual
        </button>
      </div>

      {/* Grid editável */}
      <div className="flex-1 overflow-auto bg-white">
        {participantes.length === 0 || criterios.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            Cadastre participantes, jurados e critérios para iniciar a apuração de notas.
          </div>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#1E293B] text-white">
                <th className="min-w-[220px] border-r border-[#334155] px-3 py-2.5 text-left font-bold">
                  Participante
                </th>
                {criterios.map((c) => (
                  <th
                    key={c.Id}
                    className="min-w-[115px] border-r border-[#334155] px-3 py-2.5 text-center font-bold last:border-r-0"
                  >
                    {c.Nome}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {participantes.map((p) => (
                <tr key={p.Id} className="border-b border-[#E2E8F0] hover:bg-[#F8FAFC]">
                  <td className="border-r border-[#E2E8F0] px-3 py-2 font-medium text-[#1E293B]">
                    {p.Nome}
                  </td>
                  {criterios.map((c) => (
                    <td
                      key={c.Id}
                      className="border-r border-[#E2E8F0] p-1 text-center last:border-r-0"
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        value={notas[`${p.Id}_${c.Id}`] ?? '0'}
                        onChange={(e) => handleChangeNota(p.Id, c.Id, e.target.value)}
                        onFocus={(e) => e.target.select()}
                        className="h-8 w-20 rounded border border-transparent bg-transparent text-center text-sm text-[#1E293B] hover:border-[#CBD5E1] focus:border-[#2563EB] focus:bg-[#EFF6FF] focus:outline-none"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Rodapé de ações */}
      <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] bg-white px-5 py-3">
        <button
          type="button"
          onClick={handleZerar}
          className="h-8 cursor-pointer rounded bg-[#94A3B8] px-4 text-xs font-bold text-white hover:bg-[#64748B]"
        >
          Zerar notas
        </button>
        <button
          type="button"
          onClick={handleSalvar}
          className="h-8 cursor-pointer rounded bg-[#16A34A] px-5 text-xs font-bold text-white hover:bg-[#15803D]"
        >
          Salvar notas
        </button>
      </div>

      {/* Modal de Preenchimento Manual de Notas */}
      {modalManualAberto && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-manual-notas-titulo"
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded border border-[#CBD5E1] bg-white shadow-xl">
            <div className="flex items-center justify-between bg-[#1E293B] px-5 py-3.5">
              <div>
                <h3 id="modal-manual-notas-titulo" className="text-sm font-bold text-white">
                  PREENCHIMENTO MANUAL DE NOTAS
                </h3>
                <p className="mt-0.5 text-xs text-[#CBD5E1]">
                  Jurado: {juradoSelecionado?.Nome ?? '—'} • Planilha montada sem notas nos critérios
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4">
              <table className="w-full border-collapse border border-[#CBD5E1] text-sm">
                <thead>
                  <tr className="bg-[#1E293B] text-white">
                    <th className="min-w-[210px] border border-[#334155] px-3 py-2 text-left font-bold">
                      Participante
                    </th>
                    {criterios.map((c) => (
                      <th
                        key={c.Id}
                        className="min-w-[110px] border border-[#334155] px-3 py-2 text-center font-bold"
                      >
                        {c.Nome}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {participantes.map((p) => (
                    <tr key={p.Id} className="even:bg-[#F8FAFC]">
                      <td className="border border-[#CBD5E1] px-3 py-2.5 font-medium text-[#1E293B]">
                        {p.Nome}
                      </td>
                      {criterios.map((c) => (
                        <td
                          key={c.Id}
                          aria-label={`${p.Nome} - ${c.Nome}`}
                          className="h-9 border border-[#CBD5E1] px-3 py-2 text-center text-[#94A3B8]"
                        />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
              <button
                type="button"
                onClick={handleLimparNotasNaTela}
                className="h-8 cursor-pointer rounded bg-[#475569] px-4 text-xs font-bold text-white hover:bg-[#334155]"
              >
                Limpar notas na tela
              </button>
              <button
                type="button"
                onClick={handleSalvarPdfManual}
                className="h-8 cursor-pointer rounded bg-[#DC267F] px-4 text-xs font-bold text-white hover:bg-[#BE185D]"
              >
                Salvar PDF
              </button>
              <button
                type="button"
                onClick={() => setModalManualAberto(false)}
                className="h-8 cursor-pointer rounded bg-[#94A3B8] px-4 text-xs font-bold text-white hover:bg-[#64748B]"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
