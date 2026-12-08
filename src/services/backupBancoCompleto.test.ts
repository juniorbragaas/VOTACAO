import test from 'node:test';
import assert from 'node:assert/strict';
import { CategoriaParticipante, DatabaseState } from '../domain/types';
import {
  contarRegistrosBanco,
  gerarNomeArquivoBackupBancoCompleto,
  gerarSqlBackupBancoCompleto,
} from './backupBancoCompleto';
import { executarSqlComEstado } from './sqlEngine';

function criarEstadoExemplo(): DatabaseState {
  return {
    Participantes: [
      { Id: 2, Nome: "D'Ávila Beatriz", DataNascimento: '2000-03-10', Categoria: CategoriaParticipante.Adulto },
      { Id: 1, Nome: 'Ana Clara', DataNascimento: '2011-05-20', Categoria: CategoriaParticipante.Teen },
    ],
    Jurados: [
      { Id: 1, Nome: 'Carlos Nogueira', Descricao: 'Diretor de Moda' },
    ],
    Criterios: [
      { Id: 1, Nome: 'Passarela' },
      { Id: 2, Nome: 'Simpatia' },
    ],
    Voto: [
      { Id: 1, IdJurado: 1, IdParticipante: 1, IdCriterio: 1, Nota: 9 },
      { Id: 2, IdJurado: 1, IdParticipante: 2, IdCriterio: 2, Nota: 10 },
    ],
    Auditoria: [
      {
        Id: 1,
        Acao: 'INICIALIZACAO',
        Detalhes: "Registro 'inicial' criado",
        Usuario: 'Sistema',
        DataHora: '2026-12-08T10:00:00.000Z',
      },
    ],
    Consultas: [
      {
        Id: 1,
        Titulo: "Top 'Vencedoras'",
        SQL: "SELECT Nome FROM Participantes WHERE Nome <> 'Teste';",
      },
    ],
    nextIds: {
      Participantes: 3,
      Jurados: 2,
      Criterios: 3,
      Voto: 3,
      Auditoria: 2,
      Consultas: 2,
    },
  };
}

function criarEstadoVazio(): DatabaseState {
  return {
    Participantes: [],
    Jurados: [],
    Criterios: [],
    Voto: [],
    Auditoria: [],
    Consultas: [],
    nextIds: {
      Participantes: 1,
      Jurados: 1,
      Criterios: 1,
      Voto: 1,
      Auditoria: 1,
      Consultas: 1,
    },
  };
}

test('contarRegistrosBanco soma corretamente todas as tabelas do banco', () => {
  const resumo = contarRegistrosBanco(criarEstadoExemplo());
  assert.deepEqual(resumo, {
    participantes: 2,
    jurados: 1,
    criterios: 2,
    votos: 2,
    auditoria: 1,
    consultas: 1,
    totalRegistros: 9,
  });
});

test('gerarSqlBackupBancoCompleto gera script SQL completo e restaura todas as tabelas em execução real', async () => {
  const origem = criarEstadoExemplo();
  const sqlBackup = gerarSqlBackupBancoCompleto(origem, {
    dataGeracao: new Date(2026, 11, 8, 14, 30, 5),
    descricaoConexao: 'Armazenamento Local Conectado',
  });

  assert.ok(sqlBackup.includes('BACKUP COMPLETO DO BANCO DE DADOS'));
  assert.ok(sqlBackup.includes("INSERT INTO Participantes (Id, Nome, DataNascimento, Categoria) VALUES (1, 'Ana Clara'"));
  assert.ok(sqlBackup.includes("INSERT INTO Participantes (Id, Nome, DataNascimento, Categoria) VALUES (2, 'D''Ávila Beatriz'"));
  assert.ok(sqlBackup.includes('INSERT INTO Jurados'));
  assert.ok(sqlBackup.includes('INSERT INTO Criterios'));
  assert.ok(sqlBackup.includes('INSERT INTO Voto'));
  assert.ok(sqlBackup.includes('INSERT INTO Auditoria'));
  assert.ok(sqlBackup.includes('INSERT INTO Consultas'));

  const { nextState: restauradoEmVazio } = await executarSqlComEstado(sqlBackup, criarEstadoVazio());
  assert.equal(restauradoEmVazio.Participantes.length, 2);
  assert.equal(restauradoEmVazio.Participantes[1].Nome, "D'Ávila Beatriz");
  assert.equal(restauradoEmVazio.Jurados.length, 1);
  assert.equal(restauradoEmVazio.Criterios.length, 2);
  assert.equal(restauradoEmVazio.Voto.length, 2);
  assert.equal(restauradoEmVazio.Auditoria.length, 1);
  assert.equal(restauradoEmVazio.Consultas.length, 1);
  assert.equal(restauradoEmVazio.Consultas[0].Titulo, "Top 'Vencedoras'");
});

test('gerarNomeArquivoBackupBancoCompleto gera nome padronizado .sql', () => {
  const nome = gerarNomeArquivoBackupBancoCompleto(new Date(2026, 11, 8, 9, 5, 3));
  assert.equal(nome, 'backup_banco_completo_2026-12-08_09-05-03.sql');
});
