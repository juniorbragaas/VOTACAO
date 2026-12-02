import { jsPDF } from 'jspdf';
import autoTable, { Styles } from 'jspdf-autotable';
import { Criterio, formatarCategoria, Jurado, Participante } from '../domain/types';

export interface TabelaPdfOptions {
  subtituloExtra?: string;
  columnStyles?: Record<number, Partial<Styles>>;
}

export interface TabelaPdfPayload {
  titulo: string;
  columns: string[];
  rows: Record<string, string>[];
  columnStyles?: Record<number, Partial<Styles>>;
}

export function formatarDataBr(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function normalizarTextoPdf(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  return String(valor).replace(/\r\n/g, '\n').normalize('NFC');
}

export function removerCaracteresInvalidos(valor: string): string {
  const limpo = valor.replace(/[\\/:*?"<>|]/g, '_').trim();
  return limpo || 'resultado';
}

export function montarTabelaParticipantesPdf(participantes: Participante[]): TabelaPdfPayload {
  const columns = ['ID', 'Nome do Participante', 'Data de Nascimento', 'Categoria'];
  const rows = participantes.map((p) => ({
    ID: normalizarTextoPdf(p.Id),
    'Nome do Participante': normalizarTextoPdf(p.Nome),
    'Data de Nascimento': normalizarTextoPdf(formatarDataBr(p.DataNascimento)),
    Categoria: normalizarTextoPdf(formatarCategoria(p.Categoria)),
  }));

  return {
    titulo: 'Cadastro de Participantes',
    columns,
    rows,
    columnStyles: {
      0: { cellWidth: 46, halign: 'left' },
      1: { cellWidth: 'auto', halign: 'left' },
      2: { cellWidth: 115, halign: 'left' },
      3: { cellWidth: 85, halign: 'left' },
    },
  };
}

export function montarTabelaJuradosPdf(jurados: Jurado[]): TabelaPdfPayload {
  const columns = ['ID', 'Nome', 'Descrição'];
  const rows = jurados.map((j) => ({
    ID: normalizarTextoPdf(j.Id),
    Nome: normalizarTextoPdf(j.Nome),
    Descrição: normalizarTextoPdf(j.Descricao),
  }));

  return {
    titulo: 'Cadastro de Jurados',
    columns,
    rows,
    columnStyles: {
      0: { cellWidth: 46, halign: 'left' },
      1: { cellWidth: 175, halign: 'left' },
      2: { cellWidth: 'auto', halign: 'left' },
    },
  };
}

export function montarTabelaCriteriosPdf(criterios: Criterio[]): TabelaPdfPayload {
  const columns = ['ID', 'Nome'];
  const rows = criterios.map((c) => ({
    ID: normalizarTextoPdf(c.Id),
    Nome: normalizarTextoPdf(c.Nome),
  }));

  return {
    titulo: 'Cadastro de Critérios',
    columns,
    rows,
    columnStyles: {
      0: { cellWidth: 50, halign: 'left' },
      1: { cellWidth: 'auto', halign: 'left' },
    },
  };
}

export function montarPlanilhaManualNotasPdf(
  juradoNome: string,
  participantes: Participante[],
  criterios: Criterio[]
): TabelaPdfPayload & { subtituloExtra: string } {
  const nomesCriterios = criterios.map((c) => normalizarTextoPdf(c.Nome));
  const columns = ['Participante', ...nomesCriterios];
  const rows = participantes.map((p) => {
    const linha: Record<string, string> = {
      Participante: normalizarTextoPdf(p.Nome),
    };
    for (const nomeCrit of nomesCriterios) {
      linha[nomeCrit] = '';
    }
    return linha;
  });

  const columnStyles: Record<number, Partial<Styles>> = {
    0: { cellWidth: 'auto', halign: 'left' },
  };
  nomesCriterios.forEach((_, idx) => {
    columnStyles[idx + 1] = { cellWidth: 78, halign: 'center' };
  });

  const juradoLimpo = normalizarTextoPdf(juradoNome).trim();
  return {
    titulo: juradoLimpo
      ? `Preenchimento Manual de Notas - ${juradoLimpo}`
      : 'Preenchimento Manual de Notas',
    columns,
    rows,
    columnStyles,
    subtituloExtra: 'Planilha em branco',
  };
}

export function gerarDocumentoTabelaPdf(
  columns: string[],
  rows: Record<string, unknown>[],
  titulo: string,
  options: TabelaPdfOptions = {}
): jsPDF {
  const orientacao = columns.length > 5 ? 'landscape' : 'portrait';
  const doc = new jsPDF({ orientation: orientacao, unit: 'pt', format: 'a4' });

  const tituloFinal = normalizarTextoPdf(titulo).trim() || 'Relatório de Resultados';
  const agora = new Date().toLocaleString('pt-BR');
  const subtituloPartes = [
    'AVALIAÇÃO DE MODELOS',
    `Gerado em ${agora}`,
    `${rows.length} registro(s)`,
  ];
  if (options.subtituloExtra && options.subtituloExtra.trim()) {
    subtituloPartes.push(normalizarTextoPdf(options.subtituloExtra).trim());
  }

  const larguraUtil = doc.internal.pageSize.getWidth() - 80;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(27, 54, 93);
  const linhasTitulo = doc.splitTextToSize(tituloFinal, larguraUtil) as string[];
  doc.text(linhasTitulo, 40, 42);

  const ySubtitulo = 42 + linhasTitulo.length * 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const linhasSubtitulo = doc.splitTextToSize(subtituloPartes.join('  •  '), larguraUtil) as string[];
  doc.text(linhasSubtitulo, 40, ySubtitulo);

  const startY = ySubtitulo + linhasSubtitulo.length * 12 + 8;

  const head = [columns.map((col) => normalizarTextoPdf(col))];
  const body = rows.map((row) => columns.map((col) => normalizarTextoPdf(row[col])));
  const runAutoTable =
    typeof autoTable === 'function'
      ? autoTable
      : (autoTable as unknown as { default: typeof autoTable }).default;

  runAutoTable(doc, {
    startY,
    margin: { left: 40, right: 40, bottom: 38 },
    head,
    body,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
      halign: 'left',
      valign: 'middle',
      lineColor: [51, 65, 85],
      lineWidth: 0.5,
      cellPadding: { top: 7, right: 8, bottom: 7, left: 8 },
    },
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: { top: 6, right: 8, bottom: 6, left: 8 },
      textColor: [30, 41, 59],
      halign: 'left',
      valign: 'middle',
      overflow: 'linebreak',
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: options.columnStyles,
  });

  const totalPaginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    doc.setPage(pagina);
    const pageSize = doc.internal.pageSize;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Página ${pagina} de ${totalPaginas}`,
      pageSize.getWidth() - 40,
      pageSize.getHeight() - 20,
      { align: 'right' }
    );
  }

  return doc;
}

export function exportarTabelaPdf(
  columns: string[],
  rows: Record<string, unknown>[],
  titulo: string,
  options: TabelaPdfOptions = {}
): string {
  const tituloFinal = normalizarTextoPdf(titulo).trim() || 'Relatório de Resultados';
  const nomeArquivo = `${removerCaracteresInvalidos(tituloFinal)}.pdf`;
  const doc = gerarDocumentoTabelaPdf(columns, rows, tituloFinal, options);
  doc.save(nomeArquivo);
  return nomeArquivo;
}
