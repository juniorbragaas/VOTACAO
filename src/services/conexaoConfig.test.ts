import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONEXAO_LOCAL_PADRAO_STRING,
  criarConfiguracaoPadrao,
  descreverConexaoAtiva,
  gerarModeloConnectionString,
  loadConexaoConfig,
  mascararSegredosConnectionString,
  resetConexaoConfig,
  validarConfiguracaoConexao,
} from './conexaoConfig';

test('criarConfiguracaoPadrao e gerarModeloConnectionString trazem a configuração local ativa por padrão', () => {
  const padrao = criarConfiguracaoPadrao();
  assert.equal(padrao.tipo, 'local');
  assert.equal(padrao.connectionString, CONEXAO_LOCAL_PADRAO_STRING);
  assert.equal(gerarModeloConnectionString('local'), CONEXAO_LOCAL_PADRAO_STRING);
  assert.equal(descreverConexaoAtiva(padrao), 'Armazenamento Local Conectado');

  const sqlModel = gerarModeloConnectionString('sqlserver');
  assert.ok(sqlModel.includes('Server='));
  assert.ok(sqlModel.includes('Database='));

  const mdbModel = gerarModeloConnectionString('mdb', 'C:\\Concurso\\Votacao.mdb');
  assert.equal(
    mdbModel,
    'Provider=Microsoft.ACE.OLEDB.12.0;Data Source=C:\\Concurso\\Votacao.mdb;Persist Security Info=False;'
  );
});

test('loadConexaoConfig salva por padrão a configuração atual quando não há registro salvo', () => {
  const store = new Map<string, string>();
  const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };

  try {
    const carregada = loadConexaoConfig();
    assert.equal(carregada.tipo, 'local');
    assert.equal(carregada.connectionString, CONEXAO_LOCAL_PADRAO_STRING);

    const salvoRaw = store.get('votacao_conexao_db_v1');
    assert.ok(salvoRaw, 'Deve persistir a configuração padrão automaticamente no storage');
    const salvo = JSON.parse(salvoRaw) as { tipo: string; connectionString: string };
    assert.equal(salvo.tipo, 'local');
    assert.equal(salvo.connectionString, CONEXAO_LOCAL_PADRAO_STRING);

    const restaurada = resetConexaoConfig();
    assert.equal(restaurada.tipo, 'local');
    assert.equal(restaurada.connectionString, CONEXAO_LOCAL_PADRAO_STRING);
  } finally {
    if (originalLocalStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
    }
  }
});

test('validarConfiguracaoConexao valida strings local, SQL Server e arquivo .mdb local', () => {
  assert.equal(validarConfiguracaoConexao('local', CONEXAO_LOCAL_PADRAO_STRING).valido, true);
  assert.equal(validarConfiguracaoConexao('local', '').valido, false);
  assert.equal(validarConfiguracaoConexao('local', 'invalido').valido, false);

  assert.equal(validarConfiguracaoConexao('sqlserver', '').valido, false);
  assert.equal(
    validarConfiguracaoConexao('sqlserver', 'Server=localhost;Database=Votacao;User Id=sa;Password=123;').valido,
    true
  );
  assert.equal(
    validarConfiguracaoConexao('sqlserver', 'Data Source=192.168.0.10;Initial Catalog=Votacao;Integrated Security=True;').valido,
    true
  );
  assert.equal(
    validarConfiguracaoConexao('sqlserver', 'Server=localhost;').valido,
    false
  );

  assert.equal(
    validarConfiguracaoConexao('mdb', 'Provider=Microsoft.ACE.OLEDB.12.0;Data Source=C:\\Dados\\Votacao.mdb;').valido,
    true
  );
  assert.equal(
    validarConfiguracaoConexao('mdb', 'Votacao.mdb').valido,
    true
  );
  assert.equal(
    validarConfiguracaoConexao('mdb', 'apenas_texto_invalido').valido,
    false
  );
});

test('descreverConexaoAtiva e mascararSegredosConnectionString ocultam senha ao exibir resumo', () => {
  const masked = mascararSegredosConnectionString(
    'Server=srv01;Database=Votacao;User Id=sa;Password=segredo123;TrustServerCertificate=True;'
  );
  assert.ok(!masked.includes('segredo123'));
  assert.ok(masked.includes('Password=***'));

  const resumoSql = descreverConexaoAtiva({
    tipo: 'sqlserver',
    connectionString: 'Server=srv01;Database=Votacao;User Id=sa;Password=segredo123;',
    atualizadoEm: '2026-12-08T00:00:00Z',
  });
  assert.equal(resumoSql, 'SQL Server (srv01 / Votacao)');

  const resumoMdb = descreverConexaoAtiva({
    tipo: 'mdb',
    connectionString: 'Provider=Microsoft.ACE.OLEDB.12.0;Data Source=C:\\Dados\\Votacao.mdb;',
    caminhoArquivoMdb: 'C:\\Dados\\Votacao.mdb',
    atualizadoEm: '2026-12-08T00:00:00Z',
  });
  assert.equal(resumoMdb, 'Arquivo .mdb Local (C:\\Dados\\Votacao.mdb)');
});
