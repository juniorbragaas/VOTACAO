# AVALIAÇÃO DE MODELOS (VOTACAO) — Sistema de Gestão e Apuração de Concursos

## O que é o Sistema?

O **AVALIAÇÃO DE MODELOS (VOTACAO)** é uma plataforma web corporativa para gestão completa de concursos e avaliações com júri técnico. O sistema centraliza o cadastro de participantes, jurados e critérios de avaliação, controla a liberação operacional do concurso, permite o lançamento individual de notas por jurado (digital ou via planilha manual impressa em PDF), executa consultas SQL avançadas sobre os resultados e oferece ferramentas administrativas de conexão e backup completo do banco de dados.

---

## Principais Vantagens

- **Categorização Automática sem Erros Manuais:** Calcula automaticamente a idade pela data de nascimento e classifica o participante como **Teen** (`< 17` anos) ou **Adulto** (`>= 17` anos), bloqueando alterações manuais indevidas.
- **Fluxo Operacional Seguro:** Os menus de **Apuração de Notas**, **Consultas** e **Resultados Votação** só são liberados após o cadastro mínimo de ao menos 1 participante, 1 jurado e 1 critério.
- **Agilidade na Apuração e Impressão:** Oferece lançamento rápido em grade por jurado, geração instantânea de planilha de **Preenchimento Manual** em branco (modal e PDF) e exportação em **PDF** diretamente na barra de paginação de todos os cadastros, mantendo fielmente a formatação da tela.
- **Consultas SQL Avançadas Embarcadas:** Conta com motor SQL completo (`sql.js` / SQLite WebAssembly) com suporte a `JOIN`s, subconsultas, CTEs, agregações e sintaxe estilo Access (`TOP N`, funções e aliases), protegido por senha de acesso (`Votacao@2026@`).
- **Backups `.sql` e Flexibilidade de Conexão:** Permite configurar e persistir strings de conexão (**Armazenamento Local** salvo por padrão, **SQL Server** ou arquivo **`.mdb` local**) além de gerar backups `.sql` exclusivos das consultas ou **Backup Completo do Banco** com todas as tabelas.
- **Execução Imediata no Navegador:** Roda localmente sem exigir instalação complexa de infraestrutura para operar, registrar auditoria e emitir relatórios.

---

## Público-Alvo

- **Organizadores e Produtores de Concursos:** Eventos de modelos, miss/mister, desfiles de moda, concursos culturais, artísticos e escolares.
- **Mesas Julgadoras e Jurados:** Avaliadores que necessitam de interface simples para atribuir notas por critério ou fichas impressas padronizadas para preenchimento presencial.
- **Equipes de Secretaria, Apuração e Auditoria:** Profissionais responsáveis pela conferência de classificações, geração de relatórios oficiais em PDF, consultas SQL personalizadas e cópias de segurança dos dados.

---

## Funcionalidades Principais

1. **Cadastros (`Participantes`, `Jurados`, `Critérios`):** CRUD completo, busca, paginação (10 registros por página) e botão **Salvar PDF** integrado à barra de paginação.
2. **Apuração de Notas:** Matriz `Participante x Critério` por jurado (exibindo apenas o nome dos critérios), botão **Preenchimento Manual** em branco com PDF, salvamento em lote e opção de zerar notas.
3. **Consultas SQL (Acesso Restrito):** Autenticação por senha, CRUD de consultas salvas em modal, execução SQL com visualização em grade, exportação em PDF, **Configurar Conexão**, **Backup Consultas (.sql)**, **Backup Completo (.sql)** e **Limpar banco**.
4. **Resultados Votação:** Execução rápida de consultas salvas de classificação, exportação em PDF e botão **Backup Completo do Banco**.

---

## Como Executar o Projeto

### Pré-requisitos
- Node.js (v18+ recomendado) e `npm`.

### Instalação e Execução em Desenvolvimento
```bash
npm install
npm run dev
```
Acesse no navegador: `http://localhost:3000`

### Verificação de Tipos, Build e Testes
```bash
# Checagem TypeScript
npm run lint

# Build de produção
npm run build

# Testes unitários (regras, motor SQL, PDF, conexão e backups)
npx --yes tsx --test src/services/backupBancoCompleto.test.ts src/services/backupConsultas.test.ts src/services/conexaoConfig.test.ts src/domain/regrasSistema.test.ts src/domain/categoriaRegra.test.ts src/services/pdfExporter.test.ts src/services/sqlEngine.test.ts src/services/consultasCrud.test.ts
```

---

## Documentação do Projeto (`documentos/`)

Toda a documentação detalhada encontra-se organizada na pasta `documentos/`:

- [`documentos/User_cases.md`](documentos/User_cases.md) — Casos de uso completos do sistema.
- [`documentos/requisitos.md`](documentos/requisitos.md) — Requisitos funcionais e não funcionais.
- [`documentos/tasks.md`](documentos/tasks.md) — Registro de tarefas criadas e modificadas no projeto.
- [`documentos/documentacao_tecnica.md`](documentos/documentacao_tecnica.md) — Arquitetura, bibliotecas, modelo de dados e funcionamento técnico.
- [`documentos/padroes.md`](documentos/padroes.md) — Padrões arquiteturais, de código, UI/UX, segurança e qualidade.

> **Observação de Manutenção:** Toda vez que forem realizadas alterações no sistema, **todos os documentos da pasta `documentos/` e este `README.md` devem ser atualizados** para manter a documentação sincronizada com o código.
