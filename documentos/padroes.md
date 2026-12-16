# Padrões Adotados no Sistema — AVALIAÇÃO DE MODELOS (VOTACAO)

Este documento define os padrões técnicos, visuais, arquiteturais e de governança seguidos no projeto **AVALIAÇÃO DE MODELOS (VOTACAO)**.

---

## 1. Padrões Arquiteturais e de Organização

1. **Separação de Responsabilidades:**
   - `src/domain/`: tipos de domínio, enums e regras puras de negócio (independentes de React e DOM).
   - `src/services/`: persistência, motor SQL, exportação PDF, backups `.sql` e configuração de conexão.
   - `src/components/`: componentes visuais reutilizáveis e desacoplados (`CadastroPaginationBar`, `DialogModal`).
   - `src/views/`: telas completas de cada módulo do sistema, mantendo lógica de cálculo e formatação fora do JSX.
2. **Funções Puras para Testabilidade:**
   - Sempre que possível, operações sobre o banco expõem funções puras que recebem `DatabaseState` (ex.: `executarSqlComEstado`, `pesquisarConsultasEmEstado`, `salvarConsultaEmEstado`, `gerarSqlBackupBancoCompleto`), permitindo testes determinísticos em Node sem navegador.
3. **Sem Dados Mockados em Produção:**
   - O sistema inicia com dados demonstrativos estruturados no estado inicial persistido em `localStorage` e todas as operações de CRUD, notas, SQL, conexão e backup atuam sobre o estado real armazenado.

---

## 2. Padrões de Código e TypeScript

1. **Tipagem Estrita:** `"strict": true` no `tsconfig.json`, sem uso de `any` implícito.
2. **Enums Padrão:** Uso de `enum` explícito para domínios enumerados (`CategoriaParticipante.Adulto = 1`, `CategoriaParticipante.Teen = 2`).
3. **Convenções de Nomenclatura:**
   - **Entidades e colunas de banco:** `PascalCase` (`Participantes`, `DataNascimento`, `IdParticipante`, `Titulo`, `SQL`), preservando compatibilidade direta com as consultas SQL e modelo legado Access/SQL Server.
   - **Arquivos de serviço/domínio/utilitários:** `camelCase.ts` (ex.: `backupBancoCompleto.ts`, `regrasSistema.ts`).
   - **Componentes e Views React:** `PascalCase.tsx` com componentes funcionais (`React.FC`).
   - **Testes unitários:** sufixo `.test.ts` colocalizado junto ao módulo testado.
4. **Imports no Topo:** Todas as importações declaradas no início de cada módulo.

---

## 3. Padrões de Interface, Layout e Acessibilidade (UI/UX)

1. **Tailwind CSS v4:** Toda estilização é feita com classes utilitárias Tailwind (importação única `@import "tailwindcss";` em `src/index.css`), evitando estilos inline ou múltiplos arquivos CSS.
2. **Paleta Corporativa Padronizada:**
   - Cabeçalho principal: `#1B365D` (azul marinho corporativo).
   - Cabeçalhos de telas/tabelas e rodapé: `#1E293B` (slate escuro).
   - Fundo da área de trabalho: `#F8FAFC` com cards/tabelas em `#FFFFFF` e bordas `#E2E8F0` / `#CBD5E1`.
   - Botões semânticos consistentes:
     - Primário / Executar / Consultar: `#2563EB`
     - Sucesso / Novo / Salvar: `#059669` / `#16A34A`
     - Edição: `#D97706`
     - Exclusão / Limpeza: `#DC2626` / `#B91C1C`
     - Exportação PDF: `#DC267F`
     - Backup SQL: `#0D9488` / `#0F766E`
     - Configurar Conexão: `#4F46E5`
     - Neutro / Filtros / Cancelar: `#475569` / `#64748B` / `#94A3B8`
3. **Padrão de Paginação em Cadastros:**
   - Limite fixo de `10` registros por página usando o componente único `CadastroPaginationBar`, sempre mantendo o botão **Salvar PDF** à direita na mesma barra.
4. **Formatação Regional (`pt-BR`):**
   - Datas armazenadas em ISO (`YYYY-MM-DD`) e exibidas na UI e nos PDFs como `dd/MM/yyyy`.
   - Ordenação alfabética usando `localeCompare(..., 'pt-BR', { sensitivity: 'base' })`.
   - Normalização de strings em `NFC` antes de renderizar em PDF.
5. **Acessibilidade e Segurança de Interação:**
   - Uso de elementos nativos (`<button>`, `<input>`, `<select>`, `<table>`).
   - Modais com `role="dialog"`, `aria-modal="true"` e `aria-labelledby`.
   - Mensagens de validação em formulário com `role="alert"`.
   - Sem uso de `window.alert` ou `window.open`; todos os avisos e confirmações passam por `DialogModal`.

---

## 4. Padrões de Persistência, Segurança e Backups

1. **Sincronização Global:** Toda gravação via `saveDb` ou `saveConexaoConfig` emite `DB_CHANGED_EVENT` para atualizar menus condicionais e rodapé imediatamente.
2. **Auditoria Obrigatória:** Toda operação de criação, edição, exclusão, apuração de notas ou limpeza de banco gera entrada datada na tabela `Auditoria`.
3. **Proteção de Credenciais e Acesso:**
   - A área SQL exige senha (`Votacao@2026@`) antes da montagem da tela.
   - Strings de conexão com `Password=` ou `Pwd=` têm o segredo mascarado (`***`) nos textos visíveis de cabeçalho e rodapé.
4. **Sanitização em Backups `.sql`:**
   - Quebras `\r\n` são normalizadas para `\n` e aspas simples `'` são escapadas para `''`.
   - Backups de consultas exportam todos os registros independentemente de filtros visuais; backups completos envolvem `CREATE TABLE IF NOT EXISTS`, `BEGIN TRANSACTION`, `DELETE` ordenado e `COMMIT`.

---

## 5. Padrões de Testes, Qualidade e Manutenção Documental

1. **Validação Pré-Entrega:** Toda alteração de código deve passar por:
   - Testes unitários (`npx --yes tsx --test ...`);
   - Checagem de tipos (`npm run lint`);
   - Build de produção (`npm run build`).
2. **Política Obrigatória de Atualização Documental:**
   - **Regra do Projeto:** Sempre que houver criação ou alteração de funcionalidades, regras de negócio, telas, dependências ou padrões, **todos os arquivos da pasta `documentos/` (`User_cases.md`, `tasks.md`, `requisitos.md`, `documentacao_tecnica.md`, `padroes.md`) e o `README.md` devem ser atualizados em conjunto** para refletir fielmente o estado atual do sistema.
