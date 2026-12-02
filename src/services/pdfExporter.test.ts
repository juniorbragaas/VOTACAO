import test from 'node:test';
import assert from 'node:assert/strict';
import { CategoriaParticipante } from '../domain/types';
import {
  formatarDataBr,
  gerarDocumentoTabelaPdf,
  montarTabelaCriteriosPdf,
  montarTabelaJuradosPdf,
  montarTabelaParticipantesPdf,
  normalizarTextoPdf,
} from './pdfExporter';

test('formatarDataBr formata datas ISO para dd/MM/yyyy como exibido na tela', () => {
  assert.equal(formatarDataBr('2001-04-15'), '15/04/2001');
  assert.equal(formatarDataBr('2009-02-19'), '19/02/2009');
  assert.equal(formatarDataBr(''), '');
  assert.equal(formatarDataBr('15/04/2001'), '15/04/2001');
});

test('normalizarTextoPdf preserva acentuação em NFC, maiúsculas/minúsculas e quebras de linha', () => {
  const nfd = 'Eleg\u0061\u0302ncia & Simpatia\r\nLinha 2';
  assert.equal(normalizarTextoPdf(nfd), 'Elegância & Simpatia\nLinha 2');
  assert.equal(normalizarTextoPdf(null), '');
  assert.equal(normalizarTextoPdf(undefined), '');
});

test('montarTabelaParticipantesPdf preserva cabeçalhos e formatação exibida na tela', () => {
  const payload = montarTabelaParticipantesPdf([
    {
      Id: 1,
      Nome: 'Ana Clara Ferreira',
      DataNascimento: '2001-04-15',
      Categoria: CategoriaParticipante.Adulto,
    },
    {
      Id: 4,
      Nome: 'Isabela Martins Costa',
      DataNascimento: '2009-02-19',
      Categoria: CategoriaParticipante.Teen,
    },
  ]);

  assert.equal(payload.titulo, 'Cadastro de Participantes');
  assert.deepEqual(payload.columns, [
    'ID',
    'Nome do Participante',
    'Data de Nascimento',
    'Categoria',
  ]);
  assert.deepEqual(payload.rows, [
    {
      ID: '1',
      'Nome do Participante': 'Ana Clara Ferreira',
      'Data de Nascimento': '15/04/2001',
      Categoria: 'Adulto',
    },
    {
      ID: '4',
      'Nome do Participante': 'Isabela Martins Costa',
      'Data de Nascimento': '19/02/2009',
      Categoria: 'Teen',
    },
  ]);
});

test('montarTabelaJuradosPdf e montarTabelaCriteriosPdf preservam cabeçalhos e textos da tela', () => {
  const juradosPayload = montarTabelaJuradosPdf([
    { Id: 2, Nome: 'Fernanda Vasconcelos', Descricao: 'Fotógrafa Editorial e Produtora' },
  ]);
  assert.equal(juradosPayload.titulo, 'Cadastro de Jurados');
  assert.deepEqual(juradosPayload.columns, ['ID', 'Nome', 'Descrição']);
  assert.deepEqual(juradosPayload.rows, [
    {
      ID: '2',
      Nome: 'Fernanda Vasconcelos',
      Descrição: 'Fotógrafa Editorial e Produtora',
    },
  ]);

  const criteriosPayload = montarTabelaCriteriosPdf([{ Id: 4, Nome: 'Elegância' }]);
  assert.equal(criteriosPayload.titulo, 'Cadastro de Critérios');
  assert.deepEqual(criteriosPayload.columns, ['ID', 'Nome']);
  assert.deepEqual(criteriosPayload.rows, [{ ID: '4', Nome: 'Elegância' }]);
});

test('gerarDocumentoTabelaPdf gera PDF válido preservando dados formatados e paginação total', () => {
  const participantes = Array.from({ length: 45 }, (_, idx) => ({
    Id: idx + 1,
    Nome: `Participante Modelo ${idx + 1} - São Paulo`,
    DataNascimento: '2002-11-08',
    Categoria: idx % 2 === 0 ? CategoriaParticipante.Adulto : CategoriaParticipante.Teen,
  }));

  const tabela = montarTabelaParticipantesPdf(participantes);
  const doc = gerarDocumentoTabelaPdf(tabela.columns, tabela.rows, tabela.titulo, {
    columnStyles: tabela.columnStyles,
    subtituloExtra: 'Filtro: "Modelo"',
  });

  const pdfOutput = doc.output('datauristring');
  assert.ok(pdfOutput.startsWith('data:application/pdf;filename=generated.pdf;base64,'));
  const rawPdf = Buffer.from(pdfOutput.split(',')[1], 'base64').toString('latin1');
  assert.ok(rawPdf.startsWith('%PDF-'));
  assert.ok(doc.getNumberOfPages() >= 2, 'esperado PDF com múltiplas páginas para 45 registros');
  assert.ok(rawPdf.includes('08/11/2002'));
  assert.ok(rawPdf.includes('Adulto'));
  assert.ok(rawPdf.includes('Teen'));
  assert.ok(rawPdf.includes('Cadastro de Participantes'));
  assert.ok(rawPdf.includes(`de ${doc.getNumberOfPages()}`));
});
