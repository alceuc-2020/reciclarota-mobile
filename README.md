# ReciclaRota Mobile

![Logo ReciclaRota](assets/reciclarota_logo.png)

O  **ReciclaRota Mobile**  é um aplicativo mobile desenvolvido para motoristas e coletores de veículos de coleta seletiva urbana. Ele funciona de forma integrada a um painel web municipal de monitoramento, permitindo que os operadores visualizem rotas otimizadas, registrem a coleta de resíduos recicláveis em tempo real e reportem problemas ou ocorrências nas vias urbanas.
O aplicativo adota uma abordagem  **Offline-First** . Como a coleta ocorre em trânsito e muitas vezes em zonas com conectividade móvel instável ou inexistente, todo o roteamento e registro de coletas são persistidos localmente em banco de dados SQLite no dispositivo. Os dados ficam armazenados localmente por conta de motorista e preparados para sincronização com o servidor municipal assim que a conexão com a internet for restabelecida.

--------------------------------------------------------------------------------

## Sobre o App
O aplicativo é desenvolvido com React Native e Expo, utilizando TypeScript para tipagem estática e segurança do código. A arquitetura de componentes visuais segue estritamente a metodologia do  **Atomic Design**  (separação modular em Átomos, Moléculas, Organismos e Templates) para promover o reaproveitamento máximo de código.
### Funcionalidades Básicas (Checklist de Requisitos)
*  [x]  **Autenticação de Operadores, Troca de Conta e Identidade Visual:**  Tela de login (`index.tsx`) com logotipo oficial do aplicativo (`assets/reciclarota_logo.png`) exibido via componente `Image`, validação de códigos autorizados (`MOT-01`, `MOT-02`, `REC-102`), normalização do código digitado, alertas para entradas inválidas e chamada direta a `setCurrentDriver` para isolar e carregar os dados exclusivos da conta acessada.
*  [x]  **Visualização de Rotas do Dia, Banco Populado e Logout:**  Exibição dos **20 pontos de coleta exclusivos por motorista** (`routes.tsx`, `PointCard` e `StatusBadge`) carregados do banco de dados local (`MOT-01` e `MOT-02` com 20 registros cada), exibição do motorista logado, botão **"Novo Dia"** (`resetDriverDay`) para reiniciar apenas os registros da conta atual e botão **"Sair"** (`logout()` com `router.dismissAll()` / `router.replace('/')`) para alternar entre motoristas preservando os dados salvos no banco.
*  [x]  **Registro Offline de Coletas:**  Tela dedicada (`collection.tsx`) que consulta o ponto do motorista autenticado no banco local, oferece controle incremental de peso (`−` / `+` de 5 kg), campo numérico e atalhos rápidos (`5`, `15`, `30`, `45 kg`), validando motorista autenticado e peso maior que zero antes de gravar `COMPLETED` via `collectionRepository.updateCollection()`.
*  [/]  **Persistência Local Relacional e Fila de Sincronização:**  Banco de dados local **SQLite** (`expo-sqlite`) estruturado com o **Padrão Repository** (`src/database/collectionRepository.ts`), operando em conjunto com o estado global **Zustand** (`useRouteStore.ts`) e fila `pendingSyncQueue` para futura sincronização em segundo plano.
*  [ ]  **Registro de Ocorrências:**  Envio de alertas rápidos sobre lixeiras depredadas, vias obstruídas ou ausência de material reciclável no ponto.
### Funcionalidades Adicionais (Trabalhos Futuros)
*  [ ]  **Navegação GPS Ativa:**  Integração com mapas locais (Google Maps/Apple Maps) para navegação dinâmica no trânsito.
*  [ ]  **Agendamento Sob Demanda:**  Recebimento de ordens de serviço geradas por moradores locais em tempo real.
*  [ ]  **Métricas de Impacto Ambiental:**  Painel de estatísticas mostrando os quilos totais coletados e o equivalente de CO2 poupado pelo veículo.

--------------------------------------------------------------------------------

## Protótipos de Tela e Capturas do App
A interface foi projetada especificamente para uso em trânsito, focando em botões amplos, alto contraste e facilidade de leitura para os motoristas. O fluxo de navegação completo foi prototipado no Figma.
*   **Link público para o Figma:**  [Acesse o Protótipo do ReciclaRota Mobile no Figma](https://www.figma.com/file/COLE_AQUI_SEU_LINK_PUBLICO_DO_FIGMA)
💡  **Fluxo de Navegação:**  O protótipo demonstra o percurso completo do operador desde a autenticação, seleção de rota, visualização do mapa interativo com pontos de coleta e fluxo de preenchimento offline do formulário de coletas.

### Mapa de Telas
Caso queira conferir a exportação estática de todas as telas unificadas em um fluxo:

![Mapa de Telas do ReciclaRota](assets/mapa_de_telas_reciclarota.png)

### 📸 Card de Destaques e Telas em Execução (`MOT-01` Pendente vs. `MOT-02` Concluído)
Abaixo estão os registros visuais do aplicativo populado demonstrando o isolamento de estado entre contas: **`MOT-01`** com os pontos em aberto (**`PENDING`**) e **`MOT-02`** com coleta registrada (**`COMPLETED`**).

#### Card de Destaques
![Card de Destaques ReciclaRota](assets/card-destaques.png)

#### Comparativo de Contas Isoladas
| Conta `MOT-01` — Rota Pendente (`PENDING`) | Conta `MOT-02` — Coleta Concluída (`COMPLETED`) |
| :---: | :---: |
| ![Print MOT-01 Pendente](assets/print-mot01-pendente.png) | ![Print MOT-02 Concluído](assets/print-mot02-concluido.png) |

--------------------------------------------------------------------------------

## Modelagem e Construção do Banco de Dados
A persistência de dados do **ReciclaRota Mobile** foi construída de forma local e relacional para garantir operação ininterrupta (*Offline-First*), com isolamento completo entre as contas dos motoristas **`MOT-01`** e **`MOT-02`**.

### 1. Ferramentas Utilizadas
* **Banco de Dados Local:** **`expo-sqlite`** (`reciclarota.db`) com modo **WAL** (`PRAGMA journal_mode = WAL`) e abertura assíncrona sob demanda (`SQLite.openDatabaseAsync`), evitando travamentos na interface.
* **Linguagem e Tipagem:** **TypeScript** com interfaces estritas (`CollectionRecord`, `CollectionStatus`, `SeedPoint`) para garantir integridade entre a camada de dados e as telas.
* **Ambiente e Inspeção:** Desenvolvido no **VS Code** com inspeção direta das tabelas e queries SQL pelo inspetor nativo do **Expo CLI** (`Shift + M` → `Open expo-sqlite`).
* **Compatibilidade Multiplataforma (Fallback Web):** Quando executado no navegador (`Platform.OS === 'web'` via `yarn web`), o repositório alterna automaticamente para armazenamento local em **`localStorage`** para evitar bloqueios de `SharedArrayBuffer` / WebAssembly do navegador, mantendo o **SQLite nativo** 100% ativo nos dispositivos Android/iOS.
* **Estado de Sessão:** **Zustand** (`useRouteStore.ts`) com `AsyncStorage` para manter o motorista autenticado (`currentDriverCode`) e a fila de sincronização (`pendingSyncQueue`).

### 2. Como Foi Construído (Arquitetura com Padrão *Repository*)
Para não misturar comandos SQL dentro dos componentes visuais, a camada de persistência foi isolada na pasta **`src/database/`** seguindo o **Padrão Repository**:

1. **Conexão com o Banco (`src/database/sqliteDatabase.ts`):**
   * Exporta a função assíncrona `getDatabase()`, que abre o arquivo `reciclarota.db` via `SQLite.openDatabaseAsync('reciclarota.db')` em dispositivos móveis (Android/iOS) e retorna `null` na Web para acionar o fallback seguro.
2. **Repositório de Coletas (`src/database/collectionRepository.ts`):**
   * Implementa a classe **`CollectionRepository`** com todos os métodos tipados de criação, população inicial (*seed*), consulta, atualização e limpeza:
     * `up()`: cria a tabela `collections` (`CREATE TABLE IF NOT EXISTS`) com chave única composta `UNIQUE(driver_code, point_id)`, garantindo que os pontos de `MOT-01` e `MOT-02` nunca se misturem.
     * `down()`: remove a tabela (`DROP TABLE IF EXISTS collections`) caso seja necessário recriar a estrutura do zero.
     * `seedDefaultDrivers()` e `seedDriverRoute()`: populam automaticamente **20 entradas de coleta exclusivas para `MOT-01`** e **20 entradas exclusivas para `MOT-02`** (totalizando **40 registros** iniciais) dentro de uma transação (`withTransactionAsync`) com `INSERT OR IGNORE` para não duplicar dados ao reiniciar o app.
     * `findByDriver(driverCode)` e `countByDriver(driverCode)`: consultam os 20 pontos isolados do motorista logado ordenados numericamente (`ORDER BY CAST(point_id AS INTEGER) ASC`).
     * `updateCollection(driverCode, pointId, status, weightKg)`: atualiza o status para `COMPLETED` e grava o peso em kg no registro específico do motorista.
     * `resetDriverDay(driverCode)`: aciona o reset do botão **"Novo Dia"**, retornando para `PENDING` e `0 kg` apenas os registros da conta autenticada.
3. **Integração nas Telas (`src/app/routes.tsx` e `src/app/collection.tsx`):**
   * Em **`routes.tsx`**, ao abrir a tela, `seedDefaultDrivers()` garante que os 40 registros iniciais existam e `findByDriver(currentDriverCode)` carrega os 20 pontos da conta logada (com atualização automática via `useFocusEffect` ao retornar da coleta).
   * Em **`collection.tsx`**, a tela consulta o ponto no repositório e grava a coleta confirmada diretamente no banco via `updateCollection()`.

#### Schema SQL da Tabela Local (`collections` em `reciclarota.db`):
```sql
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  driver_code TEXT NOT NULL,   -- 'MOT-01', 'MOT-02', 'REC-102'
  point_id TEXT NOT NULL,      -- '1' até '20'
  point_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING' | 'COMPLETED'
  weight_kg REAL NOT NULL DEFAULT 0,
  UNIQUE(driver_code, point_id)
);
```

#### Exemplo da Estrutura de Dados Populada (`MOT-01` com 20 pontos e `MOT-02` com 20 pontos):
```json
{
  "MOT-01": [
    { "point_id": "1", "point_name": "Ecoponto Rápido - Praça Central", "status": "PENDING", "weight_kg": 0 },
    { "point_id": "2", "point_name": "Condomínio Residencial Green", "status": "PENDING", "weight_kg": 0 }
  ],
  "MOT-02": [
    { "point_id": "1", "point_name": "Ecoponto Bairro Santana", "status": "COMPLETED", "weight_kg": 45 },
    { "point_id": "2", "point_name": "Condomínio Parque dos Pinheiros", "status": "PENDING", "weight_kg": 0 }
  ]
}
```
### 3. Implementação Remota (Servidor Central - Arquitetura Prevista)
*   **Backend:**  API REST desenvolvida em Laravel 10.
*   **Banco de Dados:**  Banco relacional PostgreSQL hospedado na nuvem municipal.
#### Diagrama Entidade-Relacionamento (Parcial consumida pelo Mobile):
```text
+-------------------+         1 : N         +-------------------+
|      VEICULO      | --------------------- |       ROTA        |
+-------------------+                       +-------------------+
| id (PK) - INT     |                       | id (PK) - INT     |
| placa - VARCHAR   |                       | data - DATE       |
| motorista -VARCHAR|                       | status - VARCHAR  |
+-------------------+                       +-------------------+
                                                      | 1
+-------------------+                                 |
|   PONTO_COLETA    | 1                               |
+-------------------+ \                               |
| id (PK) - INT     |  \                              |
| nome - VARCHAR    |   \ N                           | N
| latitude - DOUBLE |    \ +-------------------------+
| longitude - DOUBLE|      |     REGISTRO_COLETA     |
+-------------------+      +-------------------------+
                           | id (PK) - INT           |
                           | status_visita - VARCHAR |
                           | peso_estimado_kg-FLOAT  |
                           | rota_id (FK)            |
                           | ponto_coleta_id (FK)    |
                           +-------------------------+

```
*   **Link público da modelagem:**  [Acesse o Diagrama do Banco no Diagrams.net/Draw.io](https://app.diagrams.net/#Gexemplo-link-diagrama)

--------------------------------------------------------------------------------

## Planejamento de Sprints

O cronograma do projeto está organizado em 5 Sprints quinzenais ao longo de 10 semanas, definindo metas claras e realistas de desenvolvimento. Abaixo estão marcadas as entregas executadas, as novas tarefas incorporadas durante o projeto e as justificativas para os itens não implementados nesta versão final.

### Cronograma de Desenvolvimento (Road-map)
| Sprint | Duração Prevista | Funcionalidades / Entregas Focadas | Status |
| ------ | ------ | ------ | ------ |
| **Sprint 1** | Semanas 1 e 2 | Setup inicial do Expo + TypeScript; Criação da estrutura de diretórios do Atomic Design; Desenvolvimento dos primeiros Átomos (StatusBadge, Buttons). | **100% Concluído** ✅ |
| **Sprint 2** | Semanas 3 e 4 | Criação das telas de Login (`index.tsx`), Dashboard de rotas (`routes.tsx`) e Coleta (`collection.tsx`); Navegação tipada instalada; Estado global com Zustand. | **100% Concluído** ✅ |
| **Sprint 3** | Semanas 5 e 6 | Criação do Card de Ponto de Coleta (`PointCard` - Molécula); Persistência offline de dados com **SQLite (`expo-sqlite`)** e Padrão *Repository*; Integração com Mapas nativos *(ajustada)*. | **Concluído com ajustes** ⚠️ |
| **Sprint 4** | Semanas 7 e 8 | Criação do formulário/registro de coleta gravando no SQLite; População de 20 pontos por motorista (`MOT-01` e `MOT-02`); Fila `pendingSyncQueue`; Verificação ativa de rede (`NetInfo`) *(não implementada)*. | **Parcialmente concluído** ⚠️ |
| **Sprint 5** | Semanas 9 e 10 | Geração de Build de produção (`.apk`) via EAS e publicação de Release no GitHub; Conexão definitiva com a API Laravel remota *(não implementada)*. | **Concluído com ajustes** ⚠️ |

### Detalhamento das Tarefas

#### Tarefas Executadas
* [x] **Sprint 1:** Setup inicial do Expo + TypeScript; criação da estrutura de diretórios do Atomic Design em `src/components/`; desenvolvimento do Átomo `StatusBadge`.
* [x] **Sprint 2:** Configuração do Expo Router (`src/app/_layout.tsx`), criação das 3 telas principais (`index.tsx`, `routes.tsx`, `collection.tsx`) e estado global com Zustand.
* [x] **Sprint 3:** Criação da Molécula `PointCard` combinando `StatusBadge` com informações do ecoponto e ação de toque (`onPress`), além da persistência local estruturada com `expo-sqlite` e `AsyncStorage`.
* [x] **Sprint 4:** Registro local de coleta no SQLite com atualização de status (`PENDING` / `COMPLETED`), validação de peso (`> 0 kg`) e armazenamento na fila de sincronização offline (`pendingSyncQueue`).
* [x] **Sprint 5:** Configuração do perfil `apk` no `eas.json`, geração do arquivo instalável Android (`.apk`) via EAS e publicação da Release final no GitHub com o `.apk` anexado.

#### Novas Tarefas Adicionadas Durante o Projeto
* [x] **Banco de Dados SQLite com Padrão *Repository* (`src/database/sqliteDatabase.ts` e `src/database/collectionRepository.ts`):** Migração da persistência de rotas para banco relacional `reciclarota.db` usando `expo-sqlite` (`openDatabaseAsync`), tabela `collections` com chave única `(driver_code, point_id)` e fallback automático em `localStorage` para execução fluida na Web.
* [x] **Carga Inicial de 20 Pontos por Motorista (`seedDefaultDrivers`):** Criação de **20 pontos de coleta exclusivos para `MOT-01`** e **20 pontos exclusivos para `MOT-02`** (40 registros no banco) populados automaticamente em transação na primeira execução.
* [x] **Identidade visual e logo do aplicativo (`assets/reciclarota_logo.png` e `index.tsx`):** Criação do logotipo oficial do ReciclaRota e exibição centralizada na tela de login utilizando o componente `Image` do React Native.
* [x] **Padronização de layout com Expo Router (`_layout.tsx`):** Configuração centralizada de cabeçalho (`headerStyle`, `headerTintColor`, `title`) para todas as telas da pilha de navegação.
* [x] **Validação de acesso e vínculo correto de sessão (`index.tsx`):** Bloqueio de login para campos vazios ou códigos não autorizados (`MOT-01`, `MOT-02`, `REC-102`), com alertas compatíveis com Web (`window.alert`) e Mobile (`Alert.alert`) e chamada oficial a `setCurrentDriver`.
* [x] **Isolamento de dados por conta e clonagem de rotas (`useRouteStore.ts`):** Persistência segmentada por motorista em `accountsData` no `AsyncStorage`, inicialização zerada (`PENDING`, `0 kg`), fila `pendingSyncQueue` sem duplicidades e função `logout` preservando os dados das demais contas (`MOT-01` pendente independente de `MOT-02` concluído).
* [x] **Botões "Novo Dia" e "Sair" na lista de rotas (`routes.tsx`):** Funcionalidade de reset isolado da conta logada ("Novo Dia" com diálogo de confirmação) e botão "Sair" (`logout()` + `router.dismissAll()` / `router.replace('/')`) para troca segura de motorista.
* [x] **Isolamento de dados simulados (`src/mocks/routesData.ts`):** Organização dos mocks de rotas e pontos de coleta para popular a interface de forma limpa e desacoplada.
* [x] **Tipagem estrita com TypeScript:** Criação e exportação das interfaces `CollectionPoint`, `ActiveRoute`, `Point`, `StatusBadgeProps` e `PointCardProps` para garantir segurança e contrato claro entre componentes e estado global.
* [x] **Fluxo de trabalho Git com Pull Requests:** Organização do desenvolvimento em branches separadas com abertura de PRs e merges controlados na branch `main`.

#### Tarefas Não Implementadas e Justificativas
* [ ] **Integração com Mapas nativos (Sprint 3):** *Justificativa:* Priorizou-se a listagem objetiva dos pontos de coleta com `PointCard` e `StatusBadge`, garantindo leitura rápida ao operador em trânsito e mantendo o mapa interativo como evolução futura.
* [ ] **Verificação ativa de rede com `NetInfo` (Sprint 4):** *Justificativa:* Como a integração com o servidor remoto não foi realizada nesta entrega, o monitoramento automático de conectividade via `NetInfo` não foi acoplado, mantendo o app operando integralmente em modo *Offline-First* local.
* [ ] **Conexão definitiva com a API Laravel remota (Sprint 5):** *Justificativa:* O escopo desta versão concentrou-se na consolidação da interface mobile, navegação, persistência local com Zustand + AsyncStorage (utilizando `src/mocks/routesData.ts`) e distribuição do aplicativo compilado em `.apk`.

### Metas por Checkpoints da Disciplina
* **Checkpoint 1 (Sprints 1 e 2):** Estrutura e padrões visuais funcionais, componentes de interface bem segmentados com Atomic Design e navegação fluida de login. ✅
* **Checkpoint 2 (Sprints 3 e 4):** Persistência offline-first em pleno funcionamento; capacidade de coletar e navegar sem conexão de dados ativa. ✅
* **Checkpoint 3 (Sprint 5):** Atualização final do `README.md`, geração do `.apk` via EAS, publicação da Release no GitHub, organização de PRs na `main` e vídeo de defesa da implementação. ✅

--------------------------------------------------------------------------------

## Distribuição e Instalação (APK)
* **Build Android via EAS:** Configurado o perfil `apk` no arquivo `eas.json` (`"buildType": "apk"`), identidade visual (`assets/reciclarota_logo.png`) e versionamento no `app.json` (`version` e `versionCode`), permitindo que o aplicativo rode diretamente em dispositivos Android sem depender do Expo Go.
* **Release no GitHub:** O arquivo `.apk` final está publicado na aba **Releases** do repositório para download e instalação direta.

--------------------------------------------------------------------------------

## Atualizações desde o último checkpoint
### 🎥 Demonstração em Vídeo
* **Vídeo de Defesa da Implementação (até 7 min):** `INSIRA_AQUI_O_LINK_DO_SEU_VIDEO_FINAL` *(Hospedado no YouTube, Google Drive ou Vimeo com acesso público / não listado, sem exigir login).* 
* **Vídeo anterior (Navegação de até 1 min):**
*  [Assista ao vídeo de demonstração navegando por todas as telas do aplicativo](https://youtu.be/stNuHHzunqM)
### 🛠️ Recursos dos Módulos Anteriores Aplicados
*   **Expo Router:**  Configuração de roteamento baseado em arquivos dentro da pasta src/app/, utilizando o arquivo _layout.tsx para definir e padronizar o cabeçalho (headerStyle, headerTintColor, title) das 3 telas (index.tsx, routes.tsx, collection.tsx).
*   **Estilização com StyleSheet e Mídia Local:**  Estilização responsiva das 3 telas principais do aplicativo e exibição do logotipo oficial (`assets/reciclarota_logo.png`) na tela de login via componente `Image`.
*   **Persistência Local com `expo-sqlite` e Padrão *Repository*:**  Banco relacional local (`reciclarota.db`) encapsulado em `src/database/collectionRepository.ts`, com 20 pontos exclusivos para `MOT-01` e 20 pontos para `MOT-02`, operações assíncronas (`openDatabaseAsync`, `getAllAsync`, `runAsync`, `withTransactionAsync`) e fallback automático em `localStorage` para a Web.
*   **Gerenciamento de Estado com Zustand e AsyncStorage:**  Controle da sessão do motorista autenticado (`currentDriverCode`) e da fila de sincronização offline (`pendingSyncQueue`).
*   **TypeScript:**  Tipagem estática rigorosa para os modelos de dados e interfaces de propriedades (CollectionPoint, ActiveRoute, Point, StatusBadgeProps, PointCardProps).
### 🧩 Conceitos de Boas Práticas para Criação de Componentes Reutilizáveis
*   **Atomic Design:**  Organização modular dos componentes personalizados na pasta src/components/:
    *   **Átomo (StatusBadge):**  Componente focado na exibição visual do status da coleta (PENDING ou COMPLETED).
    *   **Molécula (PointCard):**  Componente reutilizável que combina o StatusBadge com informações do ecoponto e ação de toque (onPress).
*   **Responsabilidade Única e Desacoplamento:**  Cada componente lida estritamente com sua apresentação, recebendo dados via props sem acoplamento direto com fontes de dados externas.
*   **Mocks Organizados:**  Isolamento dos dados simulados em src/mocks/routesData.ts para popular a interface de forma limpa.
