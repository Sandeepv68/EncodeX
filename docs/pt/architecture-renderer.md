# Renderer, estado & subsistemas

<!-- drift: audio-codecs=27 copilot-operations=13 locales=56 renderer-pages=15 renderer-stores=25 renderer-components=104 error-codes=29 -->

## Arquitetura do renderer

### Árvore de renderização

As quinze páginas são divididas com uma `import()` dinâmico e carregadas sob uma `ErrorBoundary` por página. Enquanto o chunk da página carrega, a rota mostra o esqueleto de carregamento dessa própria página: <!-- drift: renderer-pages=15 -->

| Página          | Rota           | Objetivo                                                       |
| --------------- | -------------- | -------------------------------------------------------------- |
| Dashboard       | `/`            | Cartões de ações rápidas                                       |
| Convert         | `/convert`     | Formulário de conversão de mídia (codec, bitrate, escala, hwaccel, ...) |
| MediaInfo       | `/media-info`  | Análise + tabela de detalhes por stream                        |
| ImageCompress   | `/image-compress` | Compressão de imagens + EXIF + histogramas                  |
| AudioExtract    | `/audio-extract` | Extração de faixas de áudio para qualquer um dos 27 codecs   |
| VideoCut        | `/video-cut`   | Player + timeline com zoom + corte                             |
| Remux           | `/remux`       | Mudança de contêiner com stream copy + streams/capítulos adicionados |
| Demux           | `/demux`       | Extração por stream com conversão opcional por tipo            |
| BatchQueue      | `/batch`       | Gestão da fila (adicionar/remover/cancelar tudo)               |
| Workflows       | `/workflows`   | Editor visual de pipelines (paleta, canvas, inspetor, painel de execução) — atrás da flag `workflows_page` |
| Copilot         | `/copilot`     | Planejamento em linguagem natural com provedores de IA opcionais |
| Logs            | `/logs`        | Visualizador de logs em tempo real com filtro por nível, busca, exportação e janela separada |
| History         | `/history`     | Histórico de operações pesquisável com busca, filtros e detalhes |
| Settings        | `/settings`    | Tema, telemetria, servidor MCP, provedor de IA, hwaccel        |
| About           | `/about`       | Informações do app, créditos, botão "Verificar atualizações"   |

### Hooks

- `useConversion` — orquestra uma conversão a partir da página Convert.
- `useMediaTask` — ciclo de vida compartilhado (inscrever-se em `onConversionProgress` -> executar tarefa -> `COMPLETED_PROGRESS` ou `showError`). Um gate com `useRef` descarta eventos de progresso de execuções obsoletas.
- `useErrorHandler` — utilitários de tratamento de erros.
- `useFormErrors` — erros de validação por campo.
- `useCapabilities` — busca as capacidades dos encoders e aplica filtros de tipo de encoder / hwaccel aos seletores de codecs.
- `useWorkflows` — superfície de ações única do editor de workflows: edições do grafo, validação, IPC da biblioteca, início/cancelamento/reexecução de uma execução, sondagem de mídia e assinatura dos eventos de progresso.

## Gerenciamento de estado

Stores Zustand em `src/renderer/stores/`:

| Store             | Responsabilidade                                                    |
| ----------------- | ------------------------------------------------------------------- |
| `conversionStore` | Estado do formulário de conversão                                   |
| `audioExtractStore` | Estado do formulário de extração de áudio                          |
| `errorStore`      | `currentError` + `errorHistory` (limite 50), `showError`, `showErrorMessage`, ações de limpeza |
| `queueStore`      | Espelha os jobs da fila de lotes a partir dos eventos do processo principal |
| `workflowStore`   | Definição de workflow ativa, edições do grafo, validação, disponibilidade de backend, histórico de execuções e status por nó |
| `settingsStore`   | Configurações + persistência em `localStorage` (`encodex-theme`, etc.) |
| `logStore`        | Entradas de log agregadas (limite 2000), estado do filtro, download  |
| `historyStore`    | Entradas do histórico de operações, estado de busca/filtro, entrada selecionada, cache de miniaturas |
| `toastStore`      | Fila de toasts                                                      |
| `updateStore`     | Estado do ciclo de vida das atualizações (check, available, downloading, downloaded, error) |

Os stores são o único lugar onde o estado da UI muda; os componentes assinam com `useXStore(selector)`.

## Fila de lotes

O `src/main/queue/job-queue.ts` é um processador FIFO com concorrência limitada que estende `EventEmitter`:

- `addJob` atribui um `randomUUID`, adiciona um `QueueJob` (status `QUEUED`, progresso 0), emite `added` e dispara `processNext()`.
- `processNext()` é o único lugar onde jobs são iniciados: ele lança novos jobs `QUEUED` enquanto houver menos de `concurrency` conversões em andamento (rastreadas por `activeJobs`), de modo que no máximo `concurrency` (1–4) jobs rodem em paralelo. Cada job iniciado passa para `RUNNING`, recebe um transcoder da fábrica e tem `progress`/`error`/`end` conectados; em estados terminais, o slot do job é liberado e `processNext()` o preenche novamente. Alterar o limite de concorrência durante a execução reabastece os slots na fila.
- `cancelJob` cancela o transcoder de um job e o remove; `cancelAll` cancela todos os transcoders ativos, esvazia a fila e emite `cancelled`. A fila também suporta pause/resume, reordenação move-to, edição de opções de jobs na fila, export/import, limpar concluídos, ações de energia ao terminar e persistência durável em `queue-state.json` (`src/main/queue/persistence.ts`).

A camada IPC (`ipc/queue.ts`) simplesmente repassa os eventos da fila ao renderer por `queue-added`, `queue-removed`, `queue-status-change`, `queue-progress` e `queue-cancelled`, e o `queueStore` os espelha no estado React.

## 🔀 Editor de workflows

`pages/Workflows.tsx` renderiza a rota `/workflows` dentro de um `ReactFlowProvider`. `components/workflows/` fornece `WorkflowToolbar` (biblioteca, salvar, executar/cancelar), `WorkflowNodePalette` (origem de arraste), `WorkflowNodeLibrary` (definições salvas), `WorkflowCanvas` (canvas React Flow com a `WorkflowEdge` própria), os renderizadores de nó em `nodes/` (`InputNode`, `OperationNode`, `OutputNode`, mais os compartilhados `WorkflowNodeCard` e `WorkflowNodeStatus`), `WorkflowInspector` (opções do nó e backend), `WorkflowDetailPanel` (detalhes do nó selecionado), os formulários de propriedades por nó em `fields/` (transcode, extração de áudio, corte, remux, demux, compressão de imagem e o `WorkflowStreamPicker` compartilhado), `WorkflowRunPanel` (linha do tempo de nós, badges de nó, console da execução, reexecução e override da entrada em tempo de execução) e `WorkflowLibraryDrawer`.

O modelo tem oito tipos de nó — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output` — dos quais seis são executáveis. O antigo tipo de nó "stage" não existe mais: cada passo entre a entrada e a saída é um nó de operação.

`hooks/useWorkflows.ts` envolve as edições do `workflowStore` com validação e chamadas à ponte, converte falhas em toasts/erros de app e assina `onWorkflowStatus` / `onWorkflowProgress` / `onWorkflowEvent`. O progresso de uma execução ainda não registrada localmente fica em buffer (limitado por execução e por id de execução) e é liberado quando `startRun` cria o registro local. `probeInput` chama `getMediaInfo` para inferir o tipo de mídia e filtrar operações dinamicamente, e o BMF é desativado quando `getBmfStatus()` informa que as ferramentas estão faltando.

`stores/workflowStore.ts` guarda a definição ativa, o estado de alterações, os problemas de validação, a disponibilidade de backends e um histórico limitado de execuções com um mapa de status por nó; `updateRun()` dobra cada `WorkflowProgressEvent` nesse estado. As definições em si são persistidas no processo principal, não no `localStorage`.

## Player de vídeo

O player da página Video Cut é construído sobre o `FrameDecoder` (`src/main/player/frame-decoder.ts`), que cria um processo FFmpeg com dois pipes de saída:

```
FFmpeg: input (with -re realtime and -copyts)
  -> video: -map 0:v:0 -f rawvideo -pix_fmt rgb24 -s {w}x{h} -an -sn -dn -> pipe:1 (stdout)
  -> audio: -map 0:a:0 -f s16le -ac {channels} -ar {sampleRate} -> pipe:3 (extra stdio fd)
  -> frame timestamps parsed from the -vf showinfo log on stderr (pts_time)
```

- Os frames de vídeo são remontados a partir do stream rawvideo (`largura x altura x 3` bytes) e casados com os valores `pts_time` analisados do stderr. Se os timestamps travarem, um flush de emergência emite frames com uma estimativa monotônica de PTS para que a reprodução nunca fique permanentemente bloqueada.
- O áudio é emitido em chunks S16LE de tamanho fixo (~50 ms na taxa solicitada, padrão 48 kHz / 2 canais).
- `seek()` mata e recria o decodificador no novo timestamp. Um contador `generation` compartilhado é incrementado a cada open/seek; frames com generation obsoleta são descartados pelo renderer.
- O `ipc/player.ts` roda **dois** decodificadores (vídeo + áudio) para que backpressure em um stream não trave o outro, limita a resolução de decodificação e repassa frames/chunks por `player-frame` / `player-audio`.
- O renderer (`components/MediaPlayer.tsx`) desenha os frames em um Canvas HTML e alimenta a Web Audio API com PCM convertido para float, sincronização A/V baseada em relógio, coalescência de seeks e detecção de stalls.

## Timeline de mídia

O `timeline/timeline-media.ts` alimenta a timeline com zoom da página Video Cut:

- **Forma de onda** — decodifica o stream de áudio selecionado a 8 kHz e calcula buckets de amplitude min/max (40/s, até 24.000 buckets) numa janela de 30 s. A extração é dividida em segmentos FFmpeg paralelos, lacunas entre segmentos são interpoladas (`fillWaveformGaps`) e todas as execuções passam por um pool global de slots `MAX_CONCURRENT_FFMPEG`.
- **Montagem de miniaturas** — decodifica até 100 miniaturas (160x90) em uma única montagem PNG (10 colunas), então a codifica em base64 em uma única URL `data:`. A codificação PNG é feita no próprio processo (`crc32`, `pngChunk`, `encodePng`), sem necessidade de bibliotecas de imagem.

O renderer (`components/VideoTimeline.tsx`) renderiza forma de onda + montagem como uma faixa com zoom e scrub, sombreamento manter/esmaecer e alças de corte arrastáveis.

## Processamento de imagens

Os módulos `src/main/image-*.ts` atendem à página Image Compress:

- `image-info.ts` — extrai EXIF via `exifr` e calcula histogramas RGB + luma passando a imagem pelo FFmpeg para dados brutos de pixel.
- `image-preview.ts` — produz previews base64 reduzidos.
- `image-file-info.ts` — lê dimensões e tamanho do arquivo.
- `video-preview.ts` — produz uma miniatura de quadro único para arquivos de vídeo.

A *compressão de imagens em si* é apenas uma conversão: a página Image Compress constrói um `ConversionOptions` (codec, qscale, scale) e o executa pelo mesmo pipeline de transcoder usado para vídeo/áudio, restrito a codecs de imagem.

## Tratamento de erros

O sistema de erros (`src/shared/errors.ts`) define 29 códigos tipados <!-- drift: error-codes=29 --> — `FILE_NOT_FOUND`, `FFMPEG_NOT_FOUND`, `FFPROBE_NOT_FOUND`, `CONVERSION_FAILED`, `INVALID_FORMAT`, `PROBE_FAILED`, `QUEUE_ERROR`, `PLAYER_ERROR`, `CANCELLED`, `BMF_NOT_AVAILABLE`, `OUTPUT_NOT_SPECIFIED`, `INPUT_NOT_SPECIFIED`, `OUTPUT_EXISTS`, `INVALID_QUEUE_FILE`, `INVALID_WORKFLOW_FILE`, `FILTERS_REQUIRE_RE_ENCODE`, `INVALID_VIDEO_FILTERS`, `STREAM_NOT_FOUND`, `INCOMPATIBLE_CONTAINER`, `AUXILIARY_INPUT_NOT_FOUND`, `PERMISSION_DENIED`, `OPERATION_TIMED_OUT`, `UNSAFE_ARGUMENTS`, `TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`, `AI_NOT_CONFIGURED`, `AI_CONNECTOR_FAILED`, `AI_RESPONSE_INVALID`, `UNKNOWN` — cada um com uma mensagem padrão voltada ao usuário.

O fluxo é sempre o mesmo:

```mermaid
flowchart TD
    T["throw new Error(...)"] --> F["formatError(err)<br/>shared/errors.ts"]
    F -->|"normalizes to AppError with code / message / detail / timestamp<br/>infers code from message keywords or system errno (ENOENT, EACCES, ...)"| S["errorStore.showError()<br/>stores in currentError + errorHistory (cap 50)"]
    S --> SN["ToastContainer<br/>unified toast viewport, 4s default"]
    S --> BA["ErrorBanner<br/>inline per-page, closable"]
    S --> BO["ErrorBoundary<br/>React crash catch-all,<br/>nested per-page + per-component"]
```

Os handlers IPC envolvem cada operação em `try/catch` e relançam `formatError(err)`, de modo que os códigos de erro sobrevivem à fronteira entre processos e o renderer sempre recebe uma `AppError` tipada.

## Logging

Um `Logger` com timestamp (`src/shared/logger.ts`) é usado em todos os processos, e cada linha de log é gerada a partir de uma constante de template compartilhada (`log-constants.ts`) para que as strings permaneçam consistentes e pesquisáveis.

Os dois processos não compartilham memória, então `src/main/logs/log-hub.ts` é o único ponto de encontro: um anel em memória limitado (2000 entradas) com `{ timestamp, level, text, source, seq }` pelo qual cada entrada passa.

- O processo principal publica sua própria saída de `console` no hub (`patchConsole` em `index.ts`).
- O renderer espelha sua própria saída de console no hub (`src/renderer/logs/detached.ts`), que também semeia o store de uma janela a partir do histórico do hub e o mantém atualizado.
- Cada entrada recebe um `seq` monotônico, de modo que um consumidor consegue ordenar entradas de várias fontes e descartar as que já aplicou.
- `src/main/logs/logs-window.ts` gerencia uma janela de Logs separada que carrega o mesmo bundle do renderer com o marcador `detached=1` e assina o hub; `src/main/ipc/logs.ts` expõe os handlers.

Nada é gravado em disco — o log existe apenas em memória.

A página Logs (`pages/Logs.tsx`) oferece filtro por nível (DEBUG/INFO/WARN/ERROR), busca de texto livre, um botão de limpeza que também esvazia o histórico compartilhado, exportação `.txt` das entradas visíveis, um botão para separar a janela e um painel de auditoria. Atalhos: `Ctrl+L` (focar a página Logs), `Ctrl+Shift+D` (separar a janela) e `F` (buscar).

## Observabilidade

Observabilidade é responsabilidade do processo principal; o renderer nunca guarda uma credencial.

- `src/main/analytics/posthogMainProvider.ts` é o único módulo que constrói o cliente PostHog. Ele também captura exceções, expõe AI Observability e exporta os logs do aplicativo para `<POSTHOG_HOST>/i/v1/logs` por meio de um exportador OTLP do OpenTelemetry.
- `src/renderer/analytics/posthogRendererProvider.ts` apenas repassa por IPC — o token do projeto nunca chega ao renderer.
- As antigas árvores `src/main/monitoring/`, `src/renderer/monitoring/` e `src/shared/monitoring/`, os canais IPC `MONITORING_*` e o arquivo `userData/monitoring-consent.json` sumiram; não resta código de Sentry nem de Aptabase em `src/`.
- As feature flags (`workflows_page`, `analytics_group_gate`) são avaliadas no processo principal e expostas ao renderer pela ponte de analytics; a página Workflows só aparece quando `workflows_page` está ativa.

## Internacionalização & RTL

- i18next é inicializado em `renderer/i18n/config.ts` com 56 locales em 56 idiomas.
- `DirectionProvider` (cache Emotion com `stylis-plugin-rtl`) alterna o layout para RTL nas locales árabe e hebraica (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`).
- `useLanguageDirection` detecta a direção da locale atual; a direção do app deriva dela e troca automaticamente na mudança de idioma.
- `localeMeta.ts` guarda metadados de locales e bandeiras para o `LanguageMenu`.

## Temas

- `ColorModeContext` fornece modo claro/escuro consciente do sistema com alternância manual; a preferência persiste no `localStorage` sob a chave `encodex-theme`.
- `theme.ts` define os temas claro/escuro do MUI; `colors.ts` contém a paleta compartilhada.
- O estilo usa Emotion (engine padrão do MUI) com constantes de estilo por componente extraídas para `renderer/styles/`.

## Referência dos fluxos principais de dados

### Conversão (GUI)

```mermaid
flowchart LR
    A["React page"] --> B["Zustand store"] --> C["electronAPI.convertFile"] --> D3["ipcMain.handle(convert-file)"] --> E["factory.createTranscoder(type)"] --> F["ITranscoder.convert()"] --> G["FFmpeg process"] --> H["progress events"] --> I["send(conversion-progress)"] --> J["onConversionProgress"] --> K["useMediaTask"] --> L["ProgressBar"]
```

### Fila de lotes

```mermaid
flowchart LR
    A["QueueJob card"] --> B["electronAPI.queueAdd"] --> C["JobQueue.addJob"] --> D4["processNext()"] --> E["transcoder.convert()"] --> F["progress / end / error events"] --> G["queue events"] --> H["IPC events"] --> I["queueStore"] --> J["QueueJobCard"]
```

### Reprodução de vídeo

```mermaid
flowchart LR
    A["VideoCut page"] --> B["playerOpen"] --> C["FrameDecoder.spawnFfmpeg<br/>video pipe:1 + audio pipe:3"] --> D5["frame / audio events"] --> E["send(player-frame / player-audio)"] --> G["onPlayerFrame / onPlayerAudio"] --> H["MediaPlayer<br/>Canvas + Web Audio,<br/>A/V sync"]
```

### Timeline

```mermaid
flowchart LR
    A["VideoCut page"] --> B["extractWaveform + extractThumbnails"] --> C["timeline-media.ts<br/>parallel FFmpeg segments, throttled"] --> D6["WaveformData / ThumbnailStrip"] --> E["VideoTimeline.tsx<br/>zoom / trim / scrub"]
```

### Atualizações integradas

```mermaid
flowchart LR
    A["About page"] --> B["updateStore.checkForUpdates"] --> C["electronAPI.checkForUpdates"] --> D7["updater.ts fetches GitHub Releases API"] --> E7["compares semver versions"] --> F7["send(update-available / update-not-available)"] --> G7["updateStore"] --> H7["UpdateDialog"] --> I7["downloadUpdate -> installer to temp dir"] --> J7["send(update-progress) -> progress bar"] --> K7["send(update-downloaded) -> Install + Restart button"] --> L7["installUpdate -> shell.openPath(installer) + app.quit()"]
```
