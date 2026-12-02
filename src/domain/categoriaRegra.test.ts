import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularCategoriaPorNascimento,
  calcularIdade,
  CategoriaParticipante,
} from './types';

test('calcularIdade calcula idade exata considerando dia e mês de aniversário', () => {
  const referencia = new Date(2026, 11, 2); // 02/12/2026

  // Faz 17 anos amanhã -> ainda tem 16
  assert.equal(calcularIdade('2009-12-03', referencia), 16);
  // Faz 17 anos hoje -> tem 17
  assert.equal(calcularIdade('2009-12-02', referencia), 17);
  // Fez 17 anos ontem -> tem 17
  assert.equal(calcularIdade('2009-12-01', referencia), 17);
  // Ano bissexto
  assert.equal(calcularIdade('2008-02-29', referencia), 18);
});

test('calcularCategoriaPorNascimento aplica regra idade < 17 => 2 (Teen), senão 1 (Adulto)', () => {
  const referencia = new Date(2026, 11, 2); // 02/12/2026

  // 16 anos (menor que 17) => categoria 2 (Teen)
  assert.equal(calcularCategoriaPorNascimento('2009-12-03', referencia), 2);
  assert.equal(
    calcularCategoriaPorNascimento('2012-05-10', referencia),
    CategoriaParticipante.Teen
  );

  // 17 anos exatos (não é menor que 17) => categoria 1 (Adulto)
  assert.equal(calcularCategoriaPorNascimento('2009-12-02', referencia), 1);
  assert.equal(
    calcularCategoriaPorNascimento('2009-12-02', referencia),
    CategoriaParticipante.Adulto
  );

  // Maior de 17 anos => categoria 1 (Adulto)
  assert.equal(
    calcularCategoriaPorNascimento('2000-01-15', referencia),
    CategoriaParticipante.Adulto
  );
});

test('calcularIdade rejeita datas inválidas', () => {
  const referencia = new Date(2026, 11, 2);
  assert.throws(() => calcularIdade('', referencia), /inválida/i);
  assert.throws(() => calcularIdade('2025-02-30', referencia), /inválida/i);
  assert.throws(() => calcularIdade('15/04/2001', referencia), /inválida/i);
});
