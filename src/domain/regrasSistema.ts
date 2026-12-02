import { DatabaseState } from './types';

export const SENHA_ACESSO_CONSULTAS = 'Votacao@2026@';

export function possuiCadastrosMinimos(
  state: Pick<DatabaseState, 'Participantes' | 'Jurados' | 'Criterios'>
): boolean {
  return (
    state.Participantes.length > 0 &&
    state.Jurados.length > 0 &&
    state.Criterios.length > 0
  );
}

export function validarSenhaConsultas(senhaDigitada: string): boolean {
  return senhaDigitada === SENHA_ACESSO_CONSULTAS;
}
