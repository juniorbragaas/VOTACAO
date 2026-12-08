import { DB_CHANGED_EVENT } from './database';

export type TipoConexaoBanco = 'local' | 'sqlserver' | 'mdb';

export interface ConfiguracaoConexao {
  tipo: TipoConexaoBanco;
  connectionString: string;
  caminhoArquivoMdb?: string;
  atualizadoEm: string;
}

const CONEXAO_STORAGE_KEY = 'votacao_conexao_db_v1';

export const CONEXAO_LOCAL_PADRAO_STRING =
  'Provider=LocalStorage;Database=votacao_sistema_db_v1;Modo=Navegador;';

export function criarConfiguracaoPadrao(): ConfiguracaoConexao {
  return {
    tipo: 'local',
    connectionString: CONEXAO_LOCAL_PADRAO_STRING,
    caminhoArquivoMdb: '',
    atualizadoEm: new Date().toISOString(),
  };
}

export function gerarModeloConnectionString(
  tipo: TipoConexaoBanco,
  caminhoMdb = ''
): string {
  if (tipo === 'local') {
    return CONEXAO_LOCAL_PADRAO_STRING;
  }
  if (tipo === 'sqlserver') {
    return 'Server=localhost;Database=Votacao;User Id=sa;Password=SuaSenha;TrustServerCertificate=True;';
  }
  const caminhoLimpo = caminhoMdb.trim() || 'C:\\Dados\\Votacao.mdb';
  return `Provider=Microsoft.ACE.OLEDB.12.0;Data Source=${caminhoLimpo};Persist Security Info=False;`;
}

export function validarConfiguracaoConexao(
  tipo: TipoConexaoBanco,
  connectionString: string
): { valido: boolean; erro?: string } {
  const conn = connectionString.trim();
  if (!conn) {
    return {
      valido: false,
      erro: 'Informe a string de conexão do banco de dados.',
    };
  }

  if (tipo === 'local') {
    const temChaveLocal = /(^|;)\s*(provider|storage|database|data source)\s*=/i.test(conn);
    if (!temChaveLocal) {
      return {
        valido: false,
        erro: 'String de armazenamento local inválida. Informe ao menos Provider= ou Database=.',
      };
    }
    return { valido: true };
  }

  if (tipo === 'sqlserver') {
    const temServidor = /(^|;)\s*(server|data source|addr|address|network address)\s*=/i.test(conn);
    const temBanco = /(^|;)\s*(database|initial catalog)\s*=/i.test(conn);
    if (!temServidor || !temBanco) {
      return {
        valido: false,
        erro: 'String SQL Server inválida. Informe ao menos Server (ou Data Source) e Database (ou Initial Catalog).',
      };
    }
    return { valido: true };
  }

  const temFonteMdb =
    /(^|;)\s*(data source|dbq)\s*=/i.test(conn) || /\.(mdb|accdb)(\b|;|$)/i.test(conn);
  if (!temFonteMdb) {
    return {
      valido: false,
      erro: 'String Access (.mdb) inválida. Informe Data Source= ou o caminho para um arquivo .mdb.',
    };
  }

  return { valido: true };
}

export function mascararSegredosConnectionString(connectionString: string): string {
  return connectionString.replace(
    /((?:password|pwd)\s*=\s*)([^;]*)/gi,
    '$1***'
  );
}

export function descreverConexaoAtiva(config: ConfiguracaoConexao): string {
  const conn = config.connectionString.trim();
  if (config.tipo === 'local' || !conn) {
    if (!conn || conn === CONEXAO_LOCAL_PADRAO_STRING) {
      return 'Armazenamento Local Conectado';
    }
    const dbMatch = /(?:^|;)\s*(?:database|data source)\s*=\s*([^;]+)/i.exec(conn);
    const banco = dbMatch?.[1]?.trim();
    if (banco && banco !== 'votacao_sistema_db_v1') {
      return `Armazenamento Local (${banco})`;
    }
    return 'Armazenamento Local Conectado';
  }

  const mascarada = mascararSegredosConnectionString(conn);
  if (config.tipo === 'sqlserver') {
    const serverMatch = /(?:^|;)\s*(?:server|data source)\s*=\s*([^;]+)/i.exec(mascarada);
    const dbMatch = /(?:^|;)\s*(?:database|initial catalog)\s*=\s*([^;]+)/i.exec(mascarada);
    const servidor = serverMatch?.[1]?.trim();
    const banco = dbMatch?.[1]?.trim();
    if (servidor && banco) {
      return `SQL Server (${servidor} / ${banco})`;
    }
    return `SQL Server (${mascarada})`;
  }

  const dsMatch = /(?:^|;)\s*(?:data source|dbq)\s*=\s*([^;]+)/i.exec(mascarada);
  const caminho = (dsMatch?.[1] || config.caminhoArquivoMdb || mascarada).trim();
  return `Arquivo .mdb Local (${caminho})`;
}

function persistirConexaoSilencioso(config: ConfiguracaoConexao): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(CONEXAO_STORAGE_KEY, JSON.stringify(config));
}

export function loadConexaoConfig(): ConfiguracaoConexao {
  try {
    if (typeof localStorage === 'undefined') {
      return criarConfiguracaoPadrao();
    }
    const raw = localStorage.getItem(CONEXAO_STORAGE_KEY);
    if (!raw) {
      const padrao = criarConfiguracaoPadrao();
      persistirConexaoSilencioso(padrao);
      return padrao;
    }
    const parsed = JSON.parse(raw) as Partial<ConfiguracaoConexao>;
    if (
      parsed.tipo !== 'local' &&
      parsed.tipo !== 'sqlserver' &&
      parsed.tipo !== 'mdb'
    ) {
      const padrao = criarConfiguracaoPadrao();
      persistirConexaoSilencioso(padrao);
      return padrao;
    }

    const connectionStringBruta =
      typeof parsed.connectionString === 'string' ? parsed.connectionString.trim() : '';

    if (parsed.tipo === 'local' && !connectionStringBruta) {
      const padrao = criarConfiguracaoPadrao();
      persistirConexaoSilencioso(padrao);
      return padrao;
    }

    return {
      tipo: parsed.tipo,
      connectionString: connectionStringBruta,
      caminhoArquivoMdb: typeof parsed.caminhoArquivoMdb === 'string' ? parsed.caminhoArquivoMdb : '',
      atualizadoEm: typeof parsed.atualizadoEm === 'string' ? parsed.atualizadoEm : new Date().toISOString(),
    };
  } catch {
    return criarConfiguracaoPadrao();
  }
}

export function saveConexaoConfig(
  tipo: TipoConexaoBanco,
  connectionString: string,
  caminhoArquivoMdb = ''
): ConfiguracaoConexao {
  const config: ConfiguracaoConexao = {
    tipo,
    connectionString: connectionString.trim(),
    caminhoArquivoMdb: caminhoArquivoMdb.trim(),
    atualizadoEm: new Date().toISOString(),
  };
  persistirConexaoSilencioso(config);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DB_CHANGED_EVENT));
  }
  return config;
}

export function resetConexaoConfig(): ConfiguracaoConexao {
  return saveConexaoConfig('local', CONEXAO_LOCAL_PADRAO_STRING, '');
}
