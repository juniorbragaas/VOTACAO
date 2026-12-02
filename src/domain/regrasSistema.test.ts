import test from 'node:test';
import assert from 'node:assert/strict';
import {
  possuiCadastrosMinimos,
  SENHA_ACESSO_CONSULTAS,
  validarSenhaConsultas,
} from './regrasSistema';
import { CategoriaParticipante } from './types';
import {
  gerarDocumentoTabelaPdf,
  montarPlanilhaManualNotasPdf,
} from '../services/pdfExporter';

test('possuiCadastrosMinimos exige pelo menos 1 participante, 1 jurado e 1 critério', () => {
  const p = [{ Id: 1, Nome: 'Ana', DataNascimento: '2001-04-15', Categoria: CategoriaParticipante.Adulto }];
  const j = [{ Id: 1, Nome: 'Carlos', Descricao: 'Diretor' }];
  const c = [{ Id: 1, Nome: 'Passarela' }];

  assert.equal(possuiCadastrosMinimos({ Participantes: [], Jurados: [], Criterios: [] }), false);
  assert.equal(possuiCadastrosMinimos({ Participantes: [], Jurados: j, Criterios: c }), false);
  assert.equal(possuiCadastrosMinimos({ Participantes: p, Jurados: [], Criterios: c }), false);
  assert.equal(possuiCadastrosMinimos({ Participantes: p, Jurados: j, Criterios: [] }), false);
  assert.equal(possuiCadastrosMinimos({ Participantes: p, Jurados: j, Criterios: c }), true);
});

test('validarSenhaConsultas libera somente para a senha exata Votacao@2026@', () => {
  assert.equal(SENHA_ACESSO_CONSULTAS, 'Votacao@2026@');
  assert.equal(validarSenhaConsultas('Votacao@2026@'), true);
  assert.equal(validarSenhaConsultas('votacao@2026@'), false);
  assert.equal(validarSenhaConsultas('Votacao@2026@ '), false);
  assert.equal(validarSenhaConsultas(''), false);
  assert.equal(validarSenhaConsultas('123456'), false);
});

test('montarPlanilhaManualNotasPdf monta colunas sem código e células em branco', () => {
  const participantes = [
    { Id: 1, Nome: 'Ana Clara Ferreira', DataNascimento: '2001-04-15', Categoria: CategoriaParticipante.Adulto },
    { Id: 4, Nome: 'Isabela Martins Costa', DataNascimento: '2009-02-19', Categoria: CategoriaParticipante.Teen },
  ];
  const criterios = [
    { Id: 4, Nome: 'Elegância' },
    { Id: 1, Nome: 'Passarela' },
  ];

  const planilha = montarPlanilhaManualNotasPdf('Carlos Eduardo Nogueira', participantes, criterios);
  assert.deepEqual(planilha.columns, ['Participante', 'Elegância', 'Passarela']);
  assert.deepEqual(planilha.rows, [
    { Participante: 'Ana Clara Ferreira', Elegância: '', Passarela: '' },
    { Participante: 'Isabela Martins Costa', Elegância: '', Passarela: '' },
  ]);

  const doc = gerarDocumentoTabelaPdf(planilha.columns, planilha.rows, planilha.titulo, {
    columnStyles: planilha.columnStyles,
    subtituloExtra: planilha.subtituloExtra,
  });
  const pdfOutput = doc.output('datauristring');
  const rawPdf = Buffer.from(pdfOutput.split(',')[1], 'base64').toString('latin1');
  assert.ok(rawPdf.startsWith('%PDF-'));
  assert.ok(rawPdf.includes('Ana Clara Ferreira'));
  assert.ok(rawPdf.includes('Passarela'));
  assert.ok(!rawPdf.includes('1 - Passarela'));
});
