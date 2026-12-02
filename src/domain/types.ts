export enum CategoriaParticipante {
  Adulto = 1,
  Teen = 2,
}

export function formatarCategoria(categoria: CategoriaParticipante | number): string {
  return Number(categoria) === CategoriaParticipante.Teen ? 'Teen' : 'Adulto';
}

export function calcularIdade(dataNascimento: string, dataReferencia: Date = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataNascimento.trim());
  if (!match) {
    throw new Error('A data de nascimento informada é inválida.');
  }

  const ano = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);

  const dataTeste = new Date(ano, mes - 1, dia);
  if (
    dataTeste.getFullYear() !== ano ||
    dataTeste.getMonth() !== mes - 1 ||
    dataTeste.getDate() !== dia
  ) {
    throw new Error('A data de nascimento informada é inválida.');
  }

  const refAno = dataReferencia.getFullYear();
  const refMes = dataReferencia.getMonth() + 1;
  const refDia = dataReferencia.getDate();

  let idade = refAno - ano;
  if (refMes < mes || (refMes === mes && refDia < dia)) {
    idade -= 1;
  }

  return idade;
}

export function calcularCategoriaPorNascimento(
  dataNascimento: string,
  dataReferencia: Date = new Date()
): CategoriaParticipante {
  const idade = calcularIdade(dataNascimento, dataReferencia);
  return idade < 17 ? CategoriaParticipante.Teen : CategoriaParticipante.Adulto;
}

export interface Participante {
  Id: number;
  Nome: string;
  DataNascimento: string; // YYYY-MM-DD
  Categoria: CategoriaParticipante;
}

export interface Jurado {
  Id: number;
  Nome: string;
  Descricao: string;
}

export interface Criterio {
  Id: number;
  Nome: string;
}

export interface AvaliacaoNota {
  Id: number;
  IdJurado: number;
  IdParticipante: number;
  IdCriterio: number;
  Nota: number;
}

export interface LogAuditoria {
  Id: number;
  Acao: string;
  Detalhes: string;
  Usuario: string;
  DataHora: string;
}

export interface ConsultaSalva {
  Id: number;
  Titulo: string;
  SQL: string;
}

export interface DatabaseState {
  Participantes: Participante[];
  Jurados: Jurado[];
  Criterios: Criterio[];
  Voto: AvaliacaoNota[];
  Auditoria: LogAuditoria[];
  Consultas: ConsultaSalva[];
  nextIds: {
    Participantes: number;
    Jurados: number;
    Criterios: number;
    Voto: number;
    Auditoria: number;
    Consultas: number;
  };
}

export interface SqlExecutionResult {
  isQuery: boolean;
  columns: string[];
  rows: Record<string, unknown>[];
  affectedRows: number;
}
