# Casos de Uso do Sistema — AVALIAÇÃO DE MODELOS (VOTACAO)

Este documento descreve os casos de uso do sistema **AVALIAÇÃO DE MODELOS (VOTACAO)**, contemplando atores, pré-condições, fluxos principais, fluxos alternativos e pós-condições.

---

## 1. Atores do Sistema

| Ator | Descrição |
| :--- | :--- |
| **Organizador / Administrador** | Responsável por cadastrar participantes, jurados e critérios, liberar o fluxo de votação, acessar a área restrita de consultas SQL, configurar a string de conexão e realizar backups. |
| **Jurado / Avaliador** | Avaliador que registra notas para cada participante conforme os critérios definidos ou utiliza a planilha impressa de preenchimento manual. |
| **Operador / Secretaria** | Usuário que acompanha cadastros, emite relatórios em PDF, consulta resultados da votação e realiza backup completo dos dados. |

---

## 2. Catálogo de Casos de Uso

### UC-01 — Visualizar Apresentação do Sistema
- **Ator Principal:** Organizador / Operador / Jurado
- **Pré-condições:** Aplicação carregada no navegador.
- **Fluxo Principal:**
  1. O usuário acessa a tela inicial **Sobre o Sistema** (`SobreView`).
  2. O sistema exibe o resumo institucional, as principais funcionalidades e o rodapé com a conexão de banco de dados ativa.
- **Pós-condições:** O usuário compreende a finalidade e os módulos disponíveis no sistema.

---

### UC-02 — Gerenciar Participantes (com Cálculo Automático de Categoria)
- **Ator Principal:** Organizador / Operador
- **Pré-condições:** Usuário navega até **Cadastros ▾ → Participantes** (`CadastradosView`).
- **Fluxo Principal:**
  1. O sistema lista os participantes ordenados alfabeticamente, paginados de 10 em 10 registros, exibindo data de nascimento no formato `dd/MM/yyyy` e categoria (`Adulto` ou `Teen`).
  2. O usuário pode filtrar por nome, ID ou categoria, navegar entre páginas ou clicar em **Salvar PDF** junto à barra de paginação.
  3. Ao clicar em **Novo** ou **Editar**, o sistema abre a modal de participante.
  4. O usuário informa o **Nome Completo** e a **Data de Nascimento**.
  5. O sistema calcula automaticamente a idade na data atual e preenche o campo somente leitura **Categoria**:
     - Idade `< 17` anos → Categoria `2` (**Teen**).
     - Idade `>= 17` anos → Categoria `1` (**Adulto**).
  6. Ao salvar, o sistema persiste o registro, recalcula a categoria no serviço (`participanteService.salvar`), grava log de auditoria e atualiza a grade.
- **Fluxos Alternativos / Exceções:**
  - **FA-01 (Exclusão):** Ao selecionar um participante e clicar em **Excluir**, o sistema solicita confirmação; após confirmar, exclui o participante e seus votos vinculados.
  - **FE-01 (Validação):** Nome vazio/curto (`< 3` caracteres), data ausente ou data futura exibem alerta de validação sem salvar.
- **Pós-condições:** Participante salvo/atualizado/excluído com integridade de categoria e auditoria registrada.

---

### UC-03 — Gerenciar Jurados
- **Ator Principal:** Organizador / Operador
- **Pré-condições:** Usuário acessa **Cadastros ▾ → Jurados** (`JuradosView`).
- **Fluxo Principal:**
  1. O sistema lista os jurados paginados (10 registros por página), com filtro por nome, descrição ou ID e botão **Salvar PDF** na barra de paginação.
  2. O usuário cria ou edita um jurado informando **Nome** (mínimo 3 caracteres, único) e **Descrição**.
  3. O sistema persiste o jurado e registra auditoria.
- **Fluxos Alternativos / Exceções:**
  - **FA-01 (Exclusão):** Solicita confirmação e remove o jurado e todos os votos lançados por ele.
  - **FE-01 (Duplicidade):** Impede cadastro de dois jurados com o mesmo nome.
- **Pós-condições:** Lista de jurados atualizada e sincronizada com o estado do banco.

---

### UC-04 — Gerenciar Critérios de Avaliação
- **Ator Principal:** Organizador / Operador
- **Pré-condições:** Usuário acessa **Cadastros ▾ → Critérios** (`CriteriosView`).
- **Fluxo Principal:**
  1. O sistema exibe os critérios ordenados alfabeticamente, paginados (10 por página), com filtro e botão **Salvar PDF** junto à paginação.
  2. O usuário cadastra ou edita o **Nome** do critério (mínimo 2 caracteres, único).
  3. O sistema salva o critério e registra auditoria.
- **Fluxos Alternativos / Exceções:**
  - **FA-01 (Exclusão):** Solicita confirmação e remove o critério e os votos correspondentes.
- **Pós-condições:** Critérios disponíveis para a matriz de apuração de notas.

---

### UC-05 — Liberar Menus Operacionais do Concurso
- **Ator Principal:** Sistema (regra automática) / Organizador
- **Pré-condições:** Usuário interagindo com cadastros ou limpeza de banco.
- **Fluxo Principal:**
  1. O sistema avalia continuamente `possuiCadastrosMinimos(db)` (`Participantes >= 1`, `Jurados >= 1`, `Criterios >= 1`).
  2. Enquanto faltar qualquer um dos três cadastros, os menus **Apuração de Notas**, **Consultas** e **Resultados Votação** permanecem ocultos.
  3. Assim que existir pelo menos 1 registro em cada cadastro obrigatório, os três menus são exibidos automaticamente na barra de navegação.
- **Fluxos Alternativos:**
  - Se uma exclusão ou limpeza de banco zerar algum dos três cadastros, os menus são ocultados imediatamente e o usuário é redirecionado para **Sobre o Sistema** caso esteja em uma das telas restritas.
- **Pós-condições:** Impede início da votação ou apuração com configuração incompleta.

---

### UC-06 — Lançar e Apurar Notas por Jurado
- **Ator Principal:** Jurado / Operador
- **Pré-condições:** Menus liberados (`UC-05`); usuário acessa **Apuração de Notas** (`ApuracaoNotasView`).
- **Fluxo Principal:**
  1. O sistema garante entradas iniciais na tabela `Voto` para todas as combinações `Jurado x Participante x Critério`.
  2. O usuário seleciona o jurado desejado na caixa **Selecione o jurado:**.
  3. A grade exibe as linhas de participantes e as colunas de critérios contendo **apenas o nome do critério** (sem código/ID).
  4. O usuário preenche as notas numéricas e clica em **Salvar notas**.
  5. O sistema grava todas as notas do jurado selecionado e registra auditoria (`APURACAO_NOTAS`).
- **Fluxos Alternativos:**
  - **FA-01 (Zerar notas):** Ao clicar em **Zerar notas** e confirmar, todas as notas de todos os jurados são redefinidas para `0`.
- **Pós-condições:** Pontuações atualizadas para consultas SQL e resultados finais.

---

### UC-07 — Gerar Planilha de Preenchimento Manual de Notas
- **Ator Principal:** Organizador / Jurado
- **Pré-condições:** Usuário na tela **Apuração de Notas** (`ApuracaoNotasView`) com jurado selecionado, participantes e critérios cadastrados.
- **Fluxo Principal:**
  1. Ao lado da caixa **Selecione o jurado:**, o usuário clica no botão **Preenchimento Manual**.
  2. O sistema abre uma modal exibindo a planilha com os participantes e os nomes dos critérios (sem código), com todas as células de notas em branco.
  3. O usuário pode clicar em **Limpar notas na tela** (para esvaziar os inputs visíveis da tela de apuração) ou em **Salvar PDF** para baixar a planilha em branco em formato PDF para preenchimento impresso.
- **Pós-condições:** Planilha manual pronta para impressão ou lançamento manual limpo na tela.

---

### UC-08 — Autenticar Acesso à Tela de Consultas SQL
- **Ator Principal:** Organizador / Administrador
- **Pré-condições:** Menu **Consultas** visível (`UC-05`).
- **Fluxo Principal:**
  1. O usuário clica no menu **Consultas**.
  2. Antes de abrir a tela, o sistema exibe a modal **ACESSO RESTRITO – CONSULTAS** solicitando a senha.
  3. O usuário informa `Votacao@2026@` e clica em **Entrar**.
  4. O sistema valida a senha via `validarSenhaConsultas` e abre `ResultadosSqlView`.
- **Fluxos Alternativos / Exceções:**
  - **FE-01 (Senha incorreta):** Exibe alerta inline `"Senha incorreta. Informe a senha de acesso para abrir Consultas."` e mantém a modal aberta.
  - **FA-01 (Cancelar):** Fecha a modal sem alterar a tela atual.
- **Pós-condições:** Acesso autorizado à área de consultas SQL e administração de banco.

---

### UC-09 — Gerenciar e Executar Consultas SQL (Subconsultas e JOINs)
- **Ator Principal:** Organizador / Administrador
- **Pré-condições:** Tela **Consultas** desbloqueada (`UC-08`).
- **Fluxo Principal:**
  1. O sistema exibe a tabela **Consultas Salvas** com busca/filtro por título, SQL ou ID.
  2. O usuário pode clicar em **+ Nova Consulta**, **Editar** ou **Excluir** para realizar o CRUD completo via modal.
  3. Ao clicar em **Executar SQL** (ou **Executar** na linha da consulta), o motor SQL (`sqlEngine.ts`) executa o comando contra os dados atuais — suportando `SELECT`, `INNER/LEFT JOIN`, subconsultas, CTEs, agregações, `TOP N` e comandos DML.
  4. O sistema exibe colunas e linhas na área **Resultado** e habilita o botão **Salvar PDF** para exportar o resultado da consulta.
- **Fluxos Alternativos / Exceções:**
  - **FE-01 (Erro de sintaxe SQL):** Exibe modal de erro detalhando a falha SQL retornada pelo motor.
- **Pós-condições:** Resultado exibido e, em caso de comandos DML, estado persistido no banco local.

---

### UC-10 — Configurar String de Conexão do Banco de Dados
- **Ator Principal:** Organizador / Administrador
- **Pré-condições:** Tela **Consultas** aberta (`UC-08`).
- **Fluxo Principal:**
  1. O sistema já inicia com a configuração padrão em uso gravada automaticamente (**Armazenamento Local — Padrão Atual**, com a string `Provider=LocalStorage;Database=votacao_sistema_db_v1;Modo=Navegador;`).
  2. O usuário clica em **Configurar Conexão**.
  3. A modal exibe o tipo e a string de conexão atualmente salvos, permitindo manter o padrão atual ou alternar para **SQL Server** (com botão **Preencher modelo SQL Server**) ou **Arquivo .mdb Local (Access)** (com campo de caminho e seletor de arquivo `.mdb`/`.accdb`).
  4. Ao clicar em **Salvar Conexão**, o sistema valida a string conforme o tipo selecionado, persiste em `localStorage`, fecha a modal e atualiza o indicador no cabeçalho da tela e no rodapé global.
- **Fluxos Alternativos:**
  - **FA-01 (Restaurar Padrão Local):** Ao clicar em **Restaurar Padrão Local**, redefine a configuração para `local` com a string padrão atual do sistema.
  - **FE-01 (String inválida):** Exibe mensagem de erro inline (`role="alert"`) indicando os parâmetros obrigatórios ausentes.
- **Pós-condições:** Configuração persistida entre recarregamentos da aplicação.

---

### UC-11 — Gerar Backup SQL de Consultas
- **Ator Principal:** Organizador / Administrador
- **Pré-condições:** Tela **Consultas** aberta com pelo menos uma consulta cadastrada.
- **Fluxo Principal:**
  1. O usuário clica em **Backup Consultas (.sql)**.
  2. O sistema lê todas as consultas cadastradas (`consultasService.obterTodas()`), independentemente de haver filtro de busca ativo na grade.
  3. O sistema gera um arquivo `backup_consultas_YYYY-MM-DD_HH-mm-ss.sql` contendo `INSERT INTO Consultas (Id, Titulo, SQL) VALUES (...);` com escape adequado de aspas simples e faz o download automático.
- **Pós-condições:** Arquivo `.sql` com todas as consultas salvo no computador do usuário.

---

### UC-12 — Gerar Backup Completo do Banco de Dados
- **Ator Principal:** Operador / Organizador
- **Pré-condições:** Menus liberados (`UC-05`).
- **Fluxo Principal:**
  1. Na tela **Resultados Votação** (botão **Backup Completo do Banco**) ou na tela **Consultas** (botão **Backup Completo (.sql)**), o usuário aciona o backup.
  2. O sistema consolida todo o estado do banco (`Participantes`, `Jurados`, `Criterios`, `Voto`, `Auditoria` e `Consultas`), gera comandos `CREATE TABLE IF NOT EXISTS`, `BEGIN TRANSACTION`, limpeza prévia (`DELETE`), todos os `INSERT`s ordenados por `Id` e `COMMIT;`.
  3. O navegador baixa o arquivo `backup_banco_completo_YYYY-MM-DD_HH-mm-ss.sql` e exibe resumo com a contagem total de registros exportados.
- **Pós-condições:** Cópia integral e restaurável do banco de dados salva em formato `.sql`.

---

### UC-13 — Consultar e Exportar Resultados da Votação
- **Ator Principal:** Operador / Organizador
- **Pré-condições:** Menus liberados (`UC-05`); usuário acessa **Resultados Votação** (`DiculgacaoView`).
- **Fluxo Principal:**
  1. O usuário escolhe uma das consultas salvas na lista suspensa **Consulta salva:**.
  2. Clica em **Consultar** para executar o SQL e visualizar a classificação ou detalhamento em grade.
  3. Opcionalmente clica em **Salvar PDF** para gerar relatório formatado com o título da consulta.
- **Pós-condições:** Classificação apresentada em tela e/ou exportada em PDF.

---

### UC-14 — Limpar Tabelas Operacionais do Banco
- **Ator Principal:** Organizador / Administrador
- **Pré-condições:** Tela **Consultas** aberta (`UC-08`).
- **Fluxo Principal:**
  1. O usuário clica em **Limpar banco**.
  2. O sistema exibe confirmação explícita alertando que as tabelas `Jurados`, `Participantes` e `Voto` serão apagadas.
  3. Após confirmação, limpa as três tabelas, registra log na tabela `Auditoria` e dispara atualização global (`DB_CHANGED_EVENT`), ocultando os menus operacionais até que novos cadastros sejam realizados.
- **Pós-condições:** Banco limpo para novo concurso, preservando critérios, auditoria e consultas salvas.
