# Requisitos do Sistema — AVALIAÇÃO DE MODELOS (VOTACAO)

Este documento especifica os **Requisitos Funcionais (RF)** e **Requisitos Não Funcionais (RNF)** implementados e mantidos no sistema.

---

## 1. Requisitos Funcionais (RF)

| Código | Descrição | Módulo / Origem |
| :--- | :--- | :--- |
| **RF-01** | **Gerenciamento de Participantes:** Permitir cadastrar, pesquisar (por nome, ID ou categoria), editar, excluir e paginar (10 registros/página) participantes com validação de nome (`>= 3` caracteres) e data de nascimento válida e não futura. | `CadastradosView.tsx`, `database.ts` |
| **RF-02** | **Cálculo Automático de Categoria por Idade:** Calcular automaticamente a categoria do participante a partir da data de nascimento (`idade < 17` → `2` / `Teen`; `idade >= 17` → `1` / `Adulto`), mantendo o campo bloqueado para preenchimento manual na interface e recalculando na persistência. | `types.ts`, `CadastradosView.tsx`, `database.ts` |
| **RF-03** | **Gerenciamento de Jurados:** Permitir cadastrar, pesquisar, editar, excluir e paginar (10 registros/página) jurados com validação de nome obrigatório (`>= 3` caracteres), unicidade de nome e descrição obrigatória, removendo votos associados na exclusão. | `JuradosView.tsx`, `database.ts` |
| **RF-04** | **Gerenciamento de Critérios:** Permitir cadastrar, pesquisar, editar, excluir e paginar (10 registros/página) critérios de avaliação com validação de nome (`>= 2` caracteres) e unicidade, removendo votos associados na exclusão. | `CriteriosView.tsx`, `database.ts` |
| **RF-05** | **Exportação em PDF nos Cadastros:** Disponibilizar o botão **Salvar PDF** junto à linha de paginação em todos os cadastros (`Participantes`, `Jurados` e `Critérios`), convertendo todos os registros filtrados/exibidos mantendo cabeçalhos e formatação de tela (ex.: data `dd/MM/yyyy` e rótulo de categoria). | `CadastroPaginationBar.tsx`, `pdfExporter.ts` |
| **RF-06** | **Regra de Liberação de Menus:** Exibir os menus **Apuração de Notas**, **Consultas** e **Resultados Votação** somente quando houver pelo menos 1 participante, 1 jurado e 1 critério cadastrados simultaneamente. | `regrasSistema.ts`, `App.tsx` |
| **RF-07** | **Apuração de Notas por Jurado:** Permitir selecionar um jurado, exibir a matriz `Participante x Critério` mostrando apenas o nome dos critérios nos cabeçalhos (sem código/ID), editar notas numéricas, salvar em lote e zerar todas as notas com confirmação. | `ApuracaoNotasView.tsx`, `database.ts` |
| **RF-08** | **Preenchimento Manual de Notas:** Disponibilizar botão **Preenchimento Manual** ao lado da caixa de seleção de jurado na tela **Apuração de Notas**, abrindo uma planilha sem preenchimento de notas nos critérios (apenas nome dos critérios nas colunas), com opção de limpar as notas na tela e exportar a planilha em branco em PDF. | `ApuracaoNotasView.tsx`, `pdfExporter.ts` |
| **RF-09** | **Proteção por Senha na Tela de Consultas:** Exigir a senha `Votacao@2026@` em uma modal de autenticação antes de permitir a abertura da tela **Consultas**. | `App.tsx`, `regrasSistema.ts` |
| **RF-10** | **CRUD de Consultas Salvas em Modal:** Exibir a lista de consultas salvas na tela **Consultas** com filtro de pesquisa e operações de criação, edição e exclusão realizadas em modal dedicada. | `ResultadosSqlView.tsx`, `database.ts` |
| **RF-11** | **Execução Avançada de SQL:** Executar comandos SQL completos contra o banco do sistema por meio do botão **Executar SQL** (ou **Executar** na linha), suportando `SELECT`, `INNER/LEFT JOIN`, subconsultas (escalares, `IN`, `EXISTS`, tabelas derivadas), CTEs (`WITH`), agregações, sintaxe Access (`TOP N`, `NZ`, `UCASE`, `LCASE`, `LEN`, `LEFT`, `RIGHT`, `MID`, `CINT`, `CDBL`, `NOW`, `DATE`), aliases no singular/plural e comandos DML (`INSERT`, `UPDATE`, `DELETE`), com exportação do resultado em PDF. | `sqlEngine.ts`, `ResultadosSqlView.tsx` |
| **RF-12** | **Configuração de String de Conexão do Banco:** Disponibilizar botão **Configurar Conexão** na tela **Consultas** para configurar a string de conexão suportando **Armazenamento Local (Padrão Atual)** — salvo automaticamente por padrão desde a inicialização —, **SQL Server** (com modelo preenchível) e **Arquivo .mdb Local (Access)** (com caminho e seletor `.mdb`/`.accdb`), exibindo resumo no cabeçalho da tela de consultas e no rodapé global. | `conexaoConfig.ts`, `ResultadosSqlView.tsx`, `App.tsx` |
| **RF-13** | **Backup SQL de Consultas:** Disponibilizar botão **Backup Consultas (.sql)** dentro da tela **Consultas** para gerar e baixar arquivo `.sql` contendo instruções `INSERT INTO Consultas` de todos os registros criados na tabela `Consultas` (independentemente de filtro ativo). | `backupConsultas.ts`, `ResultadosSqlView.tsx` |
| **RF-14** | **Backup Completo do Banco de Dados:** Disponibilizar botão **Backup Completo do Banco** na tela **Resultados Votação** (e **Backup Completo (.sql)** na tela **Consultas**) para gerar e baixar script `.sql` transacional com definição das tabelas e todos os registros de `Participantes`, `Jurados`, `Criterios`, `Voto`, `Auditoria` e `Consultas`. | `backupBancoCompleto.ts`, `DiculgacaoView.tsx`, `ResultadosSqlView.tsx` |
| **RF-15** | **Divulgação de Resultados da Votação:** Permitir selecionar qualquer consulta salva na tela **Resultados Votação**, executar o SQL e exportar o resultado em PDF. | `DiculgacaoView.tsx` |
| **RF-16** | **Limpeza Controlada e Auditoria:** Permitir limpar as tabelas operacionais (`Jurados`, `Participantes` e `Voto`) na tela **Consultas** mediante confirmação, registrando todas as operações relevantes na tabela `Auditoria`. | `database.ts`, `ResultadosSqlView.tsx` |

---

## 2. Requisitos Não Funcionais (RNF)

| Código | Categoria | Descrição |
| :--- | :--- | :--- |
| **RNF-01** | **Arquitetura e Portabilidade** | O sistema opera como Single Page Application (SPA) em React 19 + TypeScript + Vite na porta `3000`, executando inteiramente no navegador sem depender de servidor externo para o fluxo local. |
| **RNF-02** | **Persistência e Reatividade** | Os dados do concurso são persistidos em `localStorage` (`votacao_sistema_db_v1`) e a configuração de conexão em `votacao_conexao_db_v1`, com sincronização instantânea entre componentes via evento customizado `votacao:db-changed` e evento `storage`. |
| **RNF-03** | **Segurança e Integridade** | O acesso à tela SQL é protegido por senha (`Votacao@2026@`); senhas presentes em strings de conexão SQL Server são mascaradas (`Password=***`) ao exibir o resumo em tela/rodapé; valores textuais em backups `.sql` recebem escape de aspas simples (`''`) e normalização de quebras de linha. |
| **RNF-04** | **Usabilidade e Acessibilidade** | Modais implementam atributos semânticos (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`), alertas inline utilizam `role="alert"`, campos possuem `<label>` explícito e ações destrutivas exigem confirmação em `DialogModal`. |
| **RNF-05** | **Qualidade na Exportação PDF** | Documentos PDF gerados com `jsPDF` + `jspdf-autotable` adotam formato A4 (retrato ou paisagem automática para mais de 5 colunas), normalização Unicode `NFC` para preservação de acentuação em português e numeração automática de páginas (`Página X de Y`). |
| **RNF-06** | **Desempenho** | O motor SQL utiliza `sql.js` (SQLite compilado para WebAssembly inline) em transações em memória, garantindo execução rápida de `JOIN`s e subconsultas sem latência de rede; tabelas de cadastro paginam em blocos de 10 itens. |
| **RNF-07** | **Confiabilidade e Testabilidade** | Regras de negócio, cálculo de idade/categoria, motor SQL, geradores de backup, exportação PDF e configurações de conexão são isolados em funções puras cobertas por testes automatizados com `node:test` e `tsx`. |
| **RNF-08** | **Compatibilidade** | Interface construída com Tailwind CSS v4 e HTML5 padrão, compatível com navegadores modernos desktop e mobile (Chrome, Edge, Firefox). |
| **RNF-09** | **Manutenibilidade Documental** | Toda alteração funcional, estrutural ou técnica no sistema deve ser acompanhada da atualização obrigatória de todos os documentos da pasta `documentos/` e do `README.md`. |
