import React from 'react';

interface CadastroPaginationBarProps {
  paginaAtual: number;
  totalPaginas: number;
  primeiroRegistro: number;
  ultimoRegistro: number;
  totalRegistros: number;
  onAnterior: () => void;
  onProxima: () => void;
  onSalvarPdf: () => void;
  pdfDisabled?: boolean;
}

export const CadastroPaginationBar: React.FC<CadastroPaginationBarProps> = ({
  paginaAtual,
  totalPaginas,
  primeiroRegistro,
  ultimoRegistro,
  totalRegistros,
  onAnterior,
  onProxima,
  onSalvarPdf,
  pdfDisabled = false,
}) => {
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-white px-4 py-1.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={paginaAtual <= 1}
          onClick={onAnterior}
          className="h-8 cursor-pointer rounded bg-[#F1F5F9] px-3.5 text-xs font-bold text-[#475569] hover:bg-[#E2E8F0] disabled:cursor-not-allowed disabled:opacity-50"
        >
          ◀ Anterior
        </button>
        <span className="px-2 text-xs text-[#475569]">
          Página {paginaAtual} de {totalPaginas} • {primeiroRegistro}-{ultimoRegistro} de{' '}
          {totalRegistros} registros
        </span>
        <button
          type="button"
          disabled={paginaAtual >= totalPaginas}
          onClick={onProxima}
          className="h-8 cursor-pointer rounded bg-[#F1F5F9] px-3.5 text-xs font-bold text-[#475569] hover:bg-[#E2E8F0] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Próxima ▶
        </button>
      </div>

      <button
        type="button"
        disabled={pdfDisabled || totalRegistros === 0}
        onClick={onSalvarPdf}
        className="h-8 cursor-pointer rounded bg-[#DC267F] px-4 text-xs font-bold text-white hover:bg-[#BE185D] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Salvar PDF
      </button>
    </div>
  );
};
