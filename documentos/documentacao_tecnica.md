# Documentação Técnica — AVALIAÇÃO DE MODELOS (VOTACAO)

Este documento detalha a arquitetura, as tecnologias, as bibliotecas, a estrutura de arquivos, o modelo de dados e o funcionamento interno dos módulos do sistema **AVALIAÇÃO DE MODELOS (VOTACAO)**.

---

## 1. Stack Tecnológica e Bibliotecas

Configuração declarada em `package.json`:

| Tecnologia / Pacote | Versão | Finalidade no Sistema |
| :--- | :--- | :--- |
| **React** (`react`, `react-dom`) | `^19.0.0` | Biblioteca de interface baseada em componentes funcionais e hooks (`useState`, `useEffect`, `useRef`). |
| **TypeScript** (`typescript`) | `~5.7.3` | Tipagem estática rigorosa (`"strict": true`) em domínio, serviços e componentes. |
| **Vite** (`vite`, `@vitejs/plugin-react`) | `^6.2.0` | Empacotador e servidor de desenvolvimento configurado em `vite.config.ts` na porta `3000` (`0.0.0.0`). |
| **Tailwind CSS v4** (`tailwindcss`, `@tailwindcss/vite`) | `^4.0.9` | Estilização utilitária importada via `@import "tailwindcss";` em `src/index.css`. |
| **sql.js** (`sql.js`, `@types/sql.js`) | `^1.16.0` | Motor SQLite completo compilado para WebAssembly (`sql-wasm-inline.js`), permitindo execução local de SQL complexo no navegador. |
| **jsPDF** (`jspdf`) | `^2.5.2` | Geração programática de documentos PDF no cliente. |
| **jsPDF-AutoTable** (`jspdf-autotable`) | `^3.8.4` | Renderização de tabelas paginadas em PDF com estilos customizados por coluna e cabeçalho fixo. |
| **Lucide React** (`lucide-react`) | `^0.468.0` | Pacote de ícones disponível como dependência de interface. |
| **Node Test Runner + tsx** | `node:test` + `tsx` | Execução rápida de testes unitários em TypeScript sem etapa prévia de build manual. |

---

## 2. Arquitetura e Estrutura de Diretórios

A aplicação segue uma arquitetura em camadas desacopladas dentro de `src/`:

```text
├── index.html                          # Entrada HTML e metadados SEO/OpenGraph
├── package.json                        # Dependências e scripts npm (dev, build, preview, lint)
├── tsconfig.json                       # Configuração TypeScript strict
├── vite.config.ts                      # Configuração Vite (porta 3000, Tailwind plugin, HMR desativado)
├── README.md                           # Apresentação, vantagens, público-alvo e guia rápido
├── documentos/                         # Documentação viva do projeto
│   ├── User_cases.md                   # Casos de uso detalhados
│   ├── tasks.md                        # Histórico de tarefas criadas e modificadas
│   ├── requisitos.md                   # Requisitos funcionais e não funcionais
│   ├── documentacao_tecnica.md         # Documentação técnica (este arquivo)
│   └── padroes.md                      # Padrões adotados no projeto
└── src/
    ├── main.tsx                        # Bootstrap da aplicação React
    ├── index.css                       # Importação global do Tailwind CSS v4 e tipografia base
    ├── App.tsx                         # Shell principal, menu condicional, modal de senha e rodapé
    ├── types/                          # Declarações de tipos auxiliares (ex.: sql.js inline)
    ├── domain/
    │   ├── types.ts                    # Entidades, enum CategoriaParticipante e regra de idade/categoria
    │   ├── regrasSistema.ts            # Regra de liberação de menus e validação da senha de Consultas
    │   ├── categoriaRegra.test.ts      # Testes unitários do cálculo de idade/categoria
    │   └── regrasSistema.test.ts       # Testes unitários de liberação de menus e senha
    ├── components/
    │   ├── CadastroPaginationBar.tsx   # Barra reutilizável de paginação + botão Salvar PDF
    │   └── DialogModal.tsx             # Modal padronizada de alertas, avisos, erros e confirmações
    ├── services/
    │   ├── database.ts                 # Persistência em localStorage, seed, auditoria e serviços CRUD
    │   ├── sqlEngine.ts                # Motor SQL (sql.js + pré-processador TOP N + funções Access)
    │   ├── pdfExporter.ts              # Montagem e exportação de tabelas e planilha manual em PDF
    │   ├── conexaoConfig.ts            # Gestão/persistência da connection string (Local, SQL Server, .mdb)
    │   ├── backupConsultas.ts          # Geração e download do backup .sql de consultas salvas
    │   ├── backupBancoCompleto.ts      # Geração e download do backup .sql completo de todo o banco
    │   └── *.test.ts                   # Suítes unitárias de cada serviço
    └── views/
        ├── SobreView.tsx               # Tela institucional Sobre o Sistema
        ├── CadastradosView.tsx         # Cadastro de Participantes
        ├── JuradosView.tsx             # Cadastro de Jurados
        ├── CriteriosView.tsx           # Cadastro de Critérios
        ├── ApuracaoNotasView.tsx       # Apuração de Notas + modal de Preenchimento Manual
        ├── ResultadosSqlView.tsx       # Consultas SQL + modal CRUD + modal Configurar Conexão + Backups
        └── DiculgacaoView.tsx          # Resultados Votação + execução + PDF + Backup Completo do Banco
```

---

## 3. Modelo de Dados e Esquema Relacional

Os dados são armazenados no estado `DatabaseState` sob a chave `localStorage` **`votacao_sistema_db_v1`** e espelhados em tabelas relacionais SQLite durante execuções SQL:

### 3.1 Tabelas Principais
1. **`Participantes`**
   - `Id` (INTEGER PK), `Nome` (TEXT), `DataNascimento` (TEXT `YYYY-MM-DD`), `Categoria` (INTEGER: `1 = Adulto`, `2 = Teen`).
2. **`Jurados`**
   - `Id` (INTEGER PK), `Nome` (TEXT), `Descricao` (TEXT).
3. **`Criterios`**
   - `Id` (INTEGER PK), `Nome` (TEXT).
4. **`Voto`**
   - `Id` (INTEGER PK), `IdJurado` (INTEGER), `IdParticipante` (INTEGER), `IdCriterio` (INTEGER), `Nota` (INTEGER).
5. **`Auditoria`**
   - `Id` (INTEGER PK), `Acao` (TEXT), `Detalhes` (TEXT), `Usuario` (TEXT), `DataHora` (TEXT ISO-8601).
6. **`Consultas`**
   - `Id` (INTEGER PK), `Titulo` (TEXT), `SQL` (TEXT).

### 3.2 Views de Conveniência no Motor SQL
Para compatibilidade com consultas no singular ou plural, `sqlEngine.ts` cria automaticamente:
- `Participante` → `SELECT * FROM Participantes`
- `Jurado` → `SELECT * FROM Jurados`
- `Criterio` → `SELECT * FROM Criterios`
- `Votos` → `SELECT * FROM Voto`
- `Consulta` → `SELECT * FROM Consultas`

---

## 4. Funcionamento dos Módulos Principais

### 4.1 Domínio e Regras de Negócio (`src/domain/`)
- **Cálculo de Categoria (`types.ts`):** `calcularIdade(dataNascimento, dataReferencia)` valida calendário gregoriano e calcula a idade exata considerando mês e dia; `calcularCategoriaPorNascimento` retorna `CategoriaParticipante.Teen` (`2`) se `idade < 17`, caso contrário `CategoriaParticipante.Adulto` (`1`).
- **Controle de Fluxo (`regrasSistema.ts`):**
  - `possuiCadastrosMinimos(state)` verifica se `Participantes`, `Jurados` e `Criterios` possuem ao menos 1 registro cada antes de liberar os menus operacionais em `App.tsx`.
  - `validarSenhaConsultas(senha)` valida a senha fixa `Votacao@2026@` na modal de acesso restrito de **Consultas**.

### 4.2 Persistência e Sincronização (`src/services/database.ts`)
- Mantém `seed` demonstrativo inicial (6 participantes, 3 jurados, 4 critérios, 72 notas, 1 auditoria, 4 consultas SQL).
- Toda alteração dispara `window.dispatchEvent(new CustomEvent('votacao:db-changed'))`, permitindo ao `App.tsx` reagir em tempo real para liberar/ocultar menus e atualizar o rodapé.
- Operações de inclusão, alteração, exclusão, apuração e limpeza gravam entradas na tabela `Auditoria`.

### 4.3 Motor SQL (`src/services/sqlEngine.ts`)
- Carrega `sql.js` em singleton assíncrono (`getSqlModule()`).
- **`preprocessarSqlAccess`:** tokeniza SQL respeitando comentários (`--`, `/* */`), strings e identificadores delimitados, convertendo `SELECT [DISTINCT|ALL] TOP N` (inclusive em subconsultas, `UNION`, `INTERSECT`, `EXCEPT`) para `LIMIT N`.
- **Funções estilo Access registradas:** `NOW()`, `DATE()`, `NZ()`, `UCASE()`, `LCASE()`, `LEN()`, `LEFT()`, `RIGHT()`, `MID()`, `CINT()`, `CDBL()`.
- **Ciclo de execução:** instancia banco SQLite em memória → cria tabelas/views e popula estado atual → executa todos os statements via `db.iterateStatements` → compara estado antes/depois via `sincronizarEstadoDeSqlite` → salva no `localStorage` se houver modificação.

### 4.4 Exportação PDF (`src/services/pdfExporter.ts`)
- Usa `jsPDF` + `jspdf-autotable` com orientação dinâmica (`landscape` quando `columns.length > 5`, senão `portrait`).
- Montadores específicos garantem fidelidade ao que está na tela:
  - `montarTabelaParticipantesPdf`: converte data ISO para `dd/MM/yyyy` e categoria para `Adulto`/`Teen`.
  - `montarTabelaJuradosPdf` e `montarTabelaCriteriosPdf`: preservam colunas e texto normalizado em Unicode `NFC`.
  - `montarPlanilhaManualNotasPdf`: gera planilha em branco com coluna `Participante` e uma coluna por critério (apenas nome, sem código).

### 4.5 Configuração de Conexão (`src/services/conexaoConfig.ts`)
- Armazenada na chave `votacao_conexao_db_v1`.
- **Padrão ativo gravado automaticamente:** se não existir configuração salva (ou se estiver vazia em modo local), `loadConexaoConfig()` grava automaticamente `{ tipo: 'local', connectionString: 'Provider=LocalStorage;Database=votacao_sistema_db_v1;Modo=Navegador;' }`.
- Suporta três tipos: `'local'`, `'sqlserver'` e `'mdb'`, com validação específica por tipo (`validarConfiguracaoConexao`) e mascaramento de senhas (`mascararSegredosConnectionString`) no cabeçalho e rodapé.

### 4.6 Backups SQL (`backupConsultas.ts` e `backupBancoCompleto.ts`)
- **`backupConsultas.ts`:** gera script `.sql` com todos os registros da tabela `Consultas` ordenados por `Id`, escapando `'` para `''`.
- **`backupBancoCompleto.ts`:** gera dump `.sql` transacional (`CREATE TABLE IF NOT EXISTS`, `BEGIN TRANSACTION`, `DELETE` ordenado, `INSERT INTO` para todas as 6 tabelas e `COMMIT`) testado em round-trip real com `executarSqlComEstado`.

---

## 5. Scripts e Verificação Automatizada

- `npm run dev` — Inicia servidor Vite na porta `3000`.
- `npm run lint` — Executa checagem estática TypeScript (`tsc --noEmit`).
- `npm run build` — Gera build de produção em `dist/`.
- **Testes unitários (`node:test` via `npx --yes tsx --test`):**
  ```bash
  npx --yes tsx --test src/services/backupBancoCompleto.test.ts src/services/backupConsultas.test.ts src/services/conexaoConfig.test.ts src/domain/regrasSistema.test.ts src/domain/categoriaRegra.test.ts src/services/pdfExporter.test.ts src/services/sqlEngine.test.ts src/services/consultasCrud.test.ts
  ```
  Cobre atualmente **29 casos de teste** automatizados.
