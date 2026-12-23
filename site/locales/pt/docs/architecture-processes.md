# Processos, sistema de build & inicialização

<!-- drift:video-codecs=51 audio-codecs=27 pixel-formats=56 log-constants=599 ipc-channels=135 -->

## Modelo de processos

### Processo principal (`src/main/`)

Ambiente Node.js. Possui o ciclo de vida da aplicação e todas as capacidades privilegiadas:

- Cria as `BrowserWindow`s splash e principal e registra os handlers IPC (`index.ts`).
- Hospeda o ponto de entrada do CLI (`cli/`).
- Resolve o caminho dos binários FFmpeg/FFprobe e analisa as capacidades dos encoders (`capabilities.ts`, `process-utils.ts`).
- Implementa os núcleos transcoders (`transcoders/`).
- Executa a fila de lotes com concorrência limitada (1-4 jobs paralelos) (`queue/job-queue.ts`).
- Persiste definições de workflow versionadas com escritas atômicas e cópia de segurança (`workflows/store.ts`) e executa pipelines compilados de forma sequencial (`workflows/runner.ts`, `workflows/step-executors.ts`), com diretórios temporários limitados por execução (`workflows/temp-files.ts`), uma política de conflito e um barramento de eventos tipado (`workflows/events.ts`). Resultados finais de execução são gravados no histórico de operações com a família `workflow`.
- Decodifica frames de vídeo e áudio PCM para o player embutido (`player/frame-decoder.ts`).
- Extrai formas de onda e montagens de miniaturas (`timeline/timeline-media.ts`).
- Lê dados EXIF, histogramas, dimensões de imagem e previews (`image-*.ts`, `video-preview.ts`).
- Hospeda o pipeline de planejamento do Copilot e conectores de provedores de IA (`ai/`), o backend de observabilidade baseado em PostHog (`analytics/`), a política de segurança (`security/`) e o servidor MCP embutido (`mcp/`). Não existe mais um subsistema de monitoramento: as árvores `src/main/monitoring/`, `src/renderer/monitoring/` e `src/shared/monitoring/`, os canais IPC `MONITORING_*` e o arquivo `userData/monitoring-consent.json` foram removidos.
- Possui o hub de logs em memória compartilhado e a janela de Logs separada (`logs/`), e faz a ponte da saída de `console` do renderer para ele (`patchConsole` em `index.ts`).

### Script preload (`src/preload/index.ts`)

Roda em um contexto isolado. Usa `contextBridge.exposeInMainWorld('electronAPI', api)` para expor ao renderer uma API curada e tipada. Cada método é um wrapper fino sobre `ipcRenderer.invoke` (request/response) ou `ipcRenderer.send` (fire-and-forget), e cada inscrição de evento retorna uma função de limpeza que remove seu listener. Nada mais de Electron ou Node vaza para o renderer.

### Processo renderer (`src/renderer/`)

Ambiente de navegador servido pelo Vite em desenvolvimento e carregado de `dist/renderer/index.html` em produção. React puro — sem APIs Node. Interage com o processo principal apenas através de `window.electronAPI` (tipada em `electron-api.d.ts`).

### Camada compartilhada (`src/shared/`)

TypeScript puro, importado pelos três processos. Contém o registro de canais IPC, tipos de domínio, sistema de erros, logger, constantes, listas de codecs, helpers de validação e constantes de mensagens de log, os contratos de Copilot/IA (`ai/`, `copilot.ts`), o catálogo de filtros de vídeo (`video-filters.ts`), as utilidades de remux (`remux-utils.ts`), o contrato do log de auditoria (`audit.ts`), o modelo de domínio de workflows (tipos de nó, validação, compilação, limites, schemas), a fachada de analytics independente de provedor (`analytics/`) e os contratos de configuração e UI do MCP. Como o `package.json` não usa fronteiras de pacotes separadas, este diretório é referenciado via imports relativos da raiz de cada processo.

## Sistema de build

Três projetos TypeScript mais Vite produzem três pastas de saída:

| Script                   | Compila                     | Saída             |
| ------------------------ | --------------------------- | ----------------- |
| `build:renderer`         | `vite build`                | `dist/renderer/`  |
| `build:main`             | `tsc -p tsconfig.main.json` | `dist/main/`      |
| `build:preload`          | `tsc -p tsconfig.preload.json` | `dist/preload/` |

O `npm run build` executa os três em sequência. O processo principal carrega o preload de `dist/preload/index.js` e o renderer de `dist/renderer/index.html` (produção) ou do servidor dev do Vite (desenvolvimento, flag `--dev` ou `NODE_ENV=development`).

O Electron-builder empacota o app para Windows (NSIS), macOS (DMG) e Linux (AppImage), agrupando `ffmpeg-static` e `ffprobe-static` como `extraResources` para que os binários viajem com o app. O workflow de release no CI baixa os binários pré-compilados de cada plataforma/arquitetura alvo via `scripts/fetch-media-binaries.mjs`.

### Resolução de binários

Toda resolução de binários FFmpeg/FFprobe é centralizada em `src/main/media-binaries.ts` (`getFfmpegPath` / `getFfprobePath`), consumida por cada transcoder, o decodificador de frames, timeline media, previews de imagem/vídeo e o CLI. A cadeia de fallback é:

1. **App empacotado**: os binários agrupados como `extraResources` sob o diretório `resources` do Electron (`resources/ffmpeg-static/...` e `resources/ffprobe-static/...`, este último usando o subcaminho específico de plataforma/arquitetura).
2. **Não empacotado (dev/CLI/testes)**: os binários instalados `node_modules/ffmpeg-static` e `node_modules/ffprobe-static` (resolvidos via chave `import` no mapa `exports` de cada pacote, então também funciona a partir de ESM).
3. O comando do sistema (`ffmpeg` / `ffprobe`) do `PATH`.

## Sequência de inicialização

1. `main/index.ts` roda. Ele inspeciona `process.argv` em `isCliMode()`.
2. **Modo CLI** (`--cli`/`--help` explícitos, ou >=2 argumentos posicionais): não registra janelas. Em `app.whenReady()`, chama `runCli()` e sai com códigos `SUCCESS` ou `ERROR`.
3. **Modo GUI**: habilita o switch `autoplay-policy`, cria uma janela splash não interativa (exibida imediatamente), depois a janela principal sem moldura (`show: false`).
4. `registerIpcHandlers(mainWindow)` conecta todos os módulos IPC, incluindo `registerWorkflowHandlers` (CRUD da biblioteca, import/export, start/cancel e repasse dos eventos do runner) e a ponte de analytics; a janela principal assina o hub de logs compartilhado, e `patchConsole` substitui `console.*` para que logs do processo principal sejam repassados ao renderer pelo canal `log-message`.
5. A janela principal é exibida no `ready-to-show`, momento em que a splash é fechada.
6. Em produção, o renderer é carregado de `dist/renderer/index.html`; em desenvolvimento, de `http://localhost:5173` com DevTools abertos.

## Modo CLI

O `src/main/cli/cli.ts` usa **commander** com subcomandos. Quando `runCli()` executa:

1. Um shim legado mapeia o uso plano (`encodex in.mp4 out.mp4` -> `convert`, `encodex --info in.mp4` -> `info`) para o subcomando correspondente.
2. Cada subcomando faz o parse das próprias opções mais as globais compartilhadas (`--transcoder`, `--theme`, `--verbose`, `--quiet`, `--no-color`, `--json`, `--timeout`).
3. `info`/`capabilities` imprimem tabelas legíveis por padrão e JSON com `--json`.
4. `convert`/`compress`/`extract-audio`/`batch` constroem um objeto `ConversionOptions` e chamam `transcoder.convert(...)` (batch dirige uma `JobQueue` em memória com um `MultiBar`).
5. O progresso vai para o `stdout` (com um watchdog timeout), as linhas de status/sucesso respeitam o roteamento `--json`/`--quiet`/`--verbose`, e o processo termina via `mapCliErrorToExitCode` (usage=2, cancelado=3, não encontrado=4, timeout=5, sucesso=0).

O CLI reutiliza exatamente o mesmo pipeline de transcoder da GUI — não há caminho de codificação separado para manter.

## Tempo de execução de workflows

A execução de workflows nunca acontece no renderer. O editor edita uma `WorkflowDefinition` versionada; `workflow-save` a persiste via `WorkflowStore` em `userData/workflows/definitions.json` (escritas atômicas mais uma cópia `.bak`), enquanto `workflow-start` entrega a definição e uma sobrescrita opcional de `WorkflowRuntime` ao `WorkflowRunner` do processo.

A superfície IPC fica em `src/main/ipc/workflows.ts`: nove canais de invocação (`workflow-list`, `workflow-get`, `workflow-save`, `workflow-delete`, `workflow-duplicate`, `workflow-import`, `workflow-export`, `workflow-start`, `workflow-cancel`) e três canais push (`workflow-status`, `workflow-progress`, `workflow-event`). A página Workflows fica atrás da feature flag do PostHog `workflows_page`.

```mermaid
flowchart LR
    A["Página Workflows<br/>useWorkflows + workflowStore"] -->|"workflowSave / workflowStart"| B["preload electronAPI"]
    B --> C["ipc/workflows.ts<br/>handlers validados com zod"]
    C --> D["WorkflowStore<br/>definitions.json + backup"]
    C --> E["WorkflowRunner.start<br/>parse / compile / verificação BMF"]
    E --> F["executePlan<br/>lista ordenada de WorkflowStep"]
    F --> G["executeWorkflowStep<br/>fábrica de transcoders por etapa"]
    G --> H["eventos progress / end / error"]
    H --> I["WorkflowEventBus<br/>status / progress / event"]
    I -->|"workflow-status / workflow-progress / workflow-event"| J["useWorkflows.applyRunEvent"]
    J --> K["workflowStore.updateRun<br/>badges / linha do tempo de nós / console do run"]
```

- `parseWorkflowDefinition` impõe os limites compartilhados (quantidade de nós/arestas, comprimento de strings, profundidade e tamanho do JSON, chaves proibidas) antes de qualquer persistência ou execução; `compileWorkflow` valida o grafo, ordena topologicamente os nós executáveis, resolve as referências <code>&#123;&#123;nodeId.field&#125;&#125;</code> e atribui um caminho de saída temporário por etapa.
- Uma execução é verificada de antemão quanto à disponibilidade do BMF quando alguma etapa escolhe esse backend (`BMF_NOT_AVAILABLE` se as ferramentas faltarem) e então emite os estados `queued` e `running` antes de percorrer o plano sequencialmente.
- Cada etapa obtém um `ITranscoder` da fábrica injetada, traduz seu tipo de nó para `ConversionOptions` (`step-executors.ts`) e alimenta o progresso via `aggregateProgress`, de modo que o percentual da execução reflita as etapas concluídas mais o percentual da etapa ativa.
- A configuração `conflictPolicy` (`overwrite`, `unique-suffix` ou `prompt`) decide o que acontece quando o caminho de saída resolvido já existe.
- `workflow-cancel` chama o callback de cancelamento da etapa ativa e marca como `cancelled` o nó atual e todos os restantes; o handler de fechamento do app chama `cancelAllWorkflowRuns()` para que nenhum transcoder fique órfão.
- Cada execução recebe um diretório temporário limitado (`app-data/workflows/tmp` ou a área temporária do sistema); arquivos intermediários são removidos no `finally`, a menos que `keepIntermediateFiles` esteja ativo.
- `forwardWorkflowEvents` espelha o barramento de eventos nos três canais push `workflow-*`. O renderer armazena em buffer os eventos de execuções ainda não registradas e os libera assim que `startRun` cria o registro local.
- Uma execução terminal é gravada no histórico de operações com a família `workflow`.

## Logs e observabilidade

A observabilidade mora em um único lugar: `src/main/analytics/`.

- `posthogMainProvider.ts` é o único módulo que constrói o cliente PostHog. Além dos eventos de uso, ele trata a captura de exceções, a AI Observability e uma exportação de logs OTLP via OpenTelemetry para `<POSTHOG_HOST>/i/v1/logs`.
- `providerFactory.ts` escolhe o provedor, `consent.ts` persiste o único documento de consentimento `userData/analytics-consent.json`, `ipcBridge.ts` expõe a superfície de analytics ao renderer, `flags.ts` guarda as duas feature flags (`workflows_page`, `analytics_group_gate`), `groups.ts` e `groupGate.ts` cuidam dos grupos de analytics, e `hardware.ts` / `buildInfo.ts` fornecem propriedades grosseiras sem PII.
- `src/renderer/analytics/posthogRendererProvider.ts` apenas repassa por IPC — o renderer nunca vê o token do projeto.
- As antigas árvores `src/main/monitoring/`, `src/renderer/monitoring/` e `src/shared/monitoring/`, os canais IPC `MONITORING_*` e o arquivo `userData/monitoring-consent.json` não existem mais; não resta código de Sentry nem de Aptabase em `src/`.

O logging é separado da analytics e permanece local:

- `src/main/logs/log-hub.ts` mantém um anel em memória de tamanho limitado (2000 entradas) com `{ timestamp, level, text, source, seq }` no qual ambos os processos publicam e do qual ambos leem.
- `src/main/logs/logs-window.ts` gerencia a janela de Logs separada; `src/main/ipc/logs.ts` expõe os handlers; `src/renderer/logs/detached.ts` espelha o hub no renderer.
- Nada é gravado em disco — o log existe apenas em memória, e a página Logs pode exportar as entradas visíveis como arquivo `.txt`.

## Camada de código compartilhado

A decisão arquitetural mais importante é que todos os contratos entre processos vivem em `src/shared/`:

- **`types.ts`** — `ConversionOptions`, `MediaInfo`, `MediaStreamInfo`, `QueueJob`, `ConversionProgress`, `PlayerFrame`, `PlayerAudioChunk`, `WaveformData`, `ThumbnailStrip`, `EncoderCapabilities`, `LogEntry`, `FileItem`, `ConversionOperation`, `UpdateInfo`, `UpdateAsset`, `UpdateProgress`.
- **`workflows/`** — os tipos versionados de definição/plano/evento, os schemas zod e as guardas de JSON limitado, as capacidades por tipo de nó, a resolução de referências, o validador, o compilador, os defaults e a tipagem da ponte do renderer compartilhados entre o editor e o runner do processo principal.
- **`analytics/`** — a fachada de analytics independente de provedor (`AnalyticsService`, eventos tipados, sanitização) mais as chaves compartilhadas de feature flags (`workflows_page`, `analytics_group_gate`).
- **`ipc-channels.ts`** — o objeto constante `IPC`, fonte única de verdade para toda string de canal (135 canais). Main, preload e renderer todos importam dele, então um nome de canal nunca pode divergir entre processos.
- **`errors.ts`** — o sistema de erros tipado (veja [Tratamento de erros](/pt/docs/architecture-renderer#error-handling)).
- **`constants.ts` / `app-constants.ts`** — limites numéricos e valores de layout da UI (tamanhos de janela, buckets da forma de onda, dimensões de miniaturas, teto do histórico de erros etc.).
- **`transcoder-constants.ts` / `hwaccel-settings.ts`** — flags FFmpeg, padrões, padrões de progresso e configurações de aceleração por hardware.
- **`media-options.ts` / `codec-containers.ts` / `codec-classification.ts`** — as listas curadas de 51 codecs de vídeo, 27 codecs de áudio, 56 formatos de pixel, regras de compatibilidade de contêiner e helpers de família de codecs.
- **`validation.ts`** — funções puras para validação de tempo/escala/bitrate/faixa, usadas tanto pelos formulários do renderer quanto pelo CLI.
- **`logger.ts` / `log-constants.ts`** — um logger com timestamp e 599 templates compartilhados de mensagens de log para que os logs sejam consistentes entre processos.
