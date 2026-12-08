import test from 'node:test';
import assert from 'node:assert/strict';
import { ConsultaSalva, DatabaseState } from '../domain/types';
import { gerarNomeArquivoBackupConsultas, gerarSqlBackupConsultas } from './backupConsultas';
import { executarSqlComEstado } from './sqlEngine';

test('gerarSqlBackupConsultas gera script SQL completo com todos registros e escape de aspas simples', () => {
  const consultas: ConsultaSalva[] = [
    {
      Id: 5,
      Titulo: "Ranking O'Brien",
      SQL: "SELECT p.Nome\nFROM Participantes p\nWHERE p.Nome <> 'Teste';",
    },
    {
      Id: 1,
      Titulo: 'Classificação Geral',
      SQL: 'SELECT * FROM Participantes;',
    },
  ];

  const sql = gerarSqlBackupConsultas(consultas, new Date(2026, 11, 8, 9, 30, 0));
  assert.ok(sql.includes('-- Total de registros: 2'));
  assert.ok(
    sql.includes(
      "INSERT INTO Consultas (Id, Titulo, SQL) VALUES (1, 'Classificação Geral', 'SELECT * FROM Participantes;');"
    )
  );
  assert.ok(
    sql.includes(
      "INSERT INTO Consultas (Id, Titulo, SQL) VALUES (5, 'Ranking O''Brien', 'SELECT p.Nome\nFROM Participantes p\nWHERE p.Nome <> ''Teste'';');"
    )
  );
  // Ordenado por Id crescente (1 antes de 5)
  assert.ok(sql.indexOf('VALUES (1,') < sql.indexOf('VALUES (5,'));
});

test('script gerado por gerarSqlBackupConsultas executa sem erros e restaura todas as consultas', async () => {
  const consultasOriginais: ConsultaSalva[] = [
    {
      Id: 1,
      Titulo: 'Classificação Geral',
      SQL: 'SELECT Nome, Categoria FROM Participantes ORDER BY Nome;',
    },
    {
      Id: 2,
      Titulo: "Filtro com 'Aspas' e Subconsulta",
      SQL: "SELECT Nome FROM Participantes WHERE Id IN (SELECT IdParticipante FROM Voto WHERE Nota >= 9 AND Nome <> 'X');",
    },
  ];

  const backupSql = gerarSqlBackupConsultas(consultasOriginais);

  const estadoVazio: DatabaseState = {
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

  const { nextState: restaurado } = await executarSqlComEstado(backupSql, estadoVazio);
  assert.equal(restaurado.Consultas.length, 2);
  assert.deepEqual(restaurado.Consultas[0], consultasOriginais[0]);
  assert.deepEqual(restaurado.Consultas[1], consultasOriginais[1]);
});

test('gerarNomeArquivoBackupConsultas segue formato .sql com data e hora', () => {
  const nome = gerarNomeArquivoBackupConsultas(new Date(2026, 11, 8, 3, 5, 9));
  assert.equal(nome, 'backup_consultas_2026-12-08_03-05-09.sql');
});
