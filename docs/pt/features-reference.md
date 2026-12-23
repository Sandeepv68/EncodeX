# Funcionalidades

<!-- drift: video-codecs=51 audio-codecs=27 pixel-formats=56 builtin-profiles=115 profile-categories=8 shortcuts=71 shortcut-sections=11 locales=56 locale-subtags=36 error-codes=29 copilot-operations=13 video-filter-presets=8 mcp-tools=36 mcp-registrations=37 mcp-gui-tools=6 -->

O EncodeX é uma ferramenta multimídia de conversão multiplataforma que traz o poder do FFmpeg para uma interface desktop moderna e intuitiva. Construído com Electron, React e TypeScript, permite converter mídia entre formatos, extrair áudio, cortar vídeos e comprimir imagens — tudo por meio de uma UI limpa e responsiva com fila de lotes, um editor visual de fluxos de trabalho, aceleração por hardware, modo CLI e internacionalização completa.

## Novo em 1.0.0-beta.13

- **Fluxos de trabalho** — o recurso Automações é renomeado e reconstruído como editor visual de pipelines: um canvas de nós com oito tipos de nó, formulários de propriedades por nó que espelham as páginas dedicadas, um console de execução com progresso por nó e uma biblioteca de definições salvas com importação/exportação.
- **Fluxos de trabalho em todo lugar** — Remux, Demux, Corte, Transcodificação e Extração de áudio agora também existem como nós de fluxo de trabalho, com os mesmos padrões e ajudantes de suas páginas.
- **Observabilidade só com PostHog** — os backends Sentry e Aptabase foram removidos. Captura de erros, feature flags, AI Observability e os logs do aplicativo passam todos pelo PostHog, e a página de Logs ganhou busca, painel de auditoria e exportação OpenTelemetry.
- **Dashboard renovado** — o dashboard recebe bolhas de *primeiros passos* em estilo de cartão de crédito e uma saudação de boas-vindas giratória.
- **Ajuda de atalhos refinada** — o diálogo de atalhos do aplicativo agora mostra um ícone por seção.

## Novo em 1.0.0-beta.12

- **Pasta de saída global** — escolha uma pasta padrão compartilhada por todas as operações em Configurações → Geral. Ela começa em `Videos\EncodeX` no Windows e no Linux, ou `Movies/EncodeX` no macOS, e é criada automaticamente ao salvar a configuração ou quando for necessária pela primeira vez. Cada operação ainda pode usar uma pasta diferente.
- **Sugestões consistentes** — os caminhos de saída são preenchidos automaticamente em Converter, Extração de áudio, Compressão de imagens, Corte de vídeo, Remux, Demux, Fila de lotes e operações MCP.

## Novo em 1.0.0-beta.10

- **Correção do atualizador** — o diretório de cache de atualizações agora é criado antes do download, portanto as atualizações não falham mais com `ENOENT` no Windows.

## Novo em 1.0.0-beta.9

- **Rollout do PostHog** — eventos de produto, pageviews, exceções e logs agora passam pelo pipeline de analytics com consentimento.
- **Portal apenas de produção** — painéis, insights, cohorts, replays, segmentação de pesquisas e alertas de logs são filtrados para produção e excluem contas de teste.

## Novo em 1.0.0-beta.8

- **Correção do atualizador** — uma atualização disponível agora é encaminhada ao renderer, de modo que **Check for Updates** não fica mais preso em "Verificando atualizações".

## Novo em 1.0.0-beta.7

- **Ajustes de diálogo** — o botão de fechar agora fica no fim do cabeçalho e os divisores do cabeçalho e rodapé usam uma cor mais clara conforme o tema.

## Novo em 1.0.0-beta.6

- **Copilot renovado** — interface de conversação redesenhada, chats salvos, provedor Ollama local, descoberta de modelos e tratamento de novas tentativas, além de operações de transcrição, resumo, capítulos, tradução e busca por similaridade.
- **Apps MCP 2.x** — visualizações React MCP App renderizadas dentro do EncodeX e de hosts de terceiros, painéis do Copilot embutidos, um transporte HTTP loopback independente e um procedimento de verificação de host.
- **Remux, Demux e filtros de vídeo** — fluxos de trabalho dedicados e sem perdas e cadeias de filtros selecionadas nas interfaces do app, da CLI e do MCP.
- **Fila e notificações** — uma fila de mux dedicada, compactação por aba, detalhes de tarefas em formato de tabela, uma página de Logs destacável e notificações desktop opcionais para resultados de tarefas em segundo plano.
- **Segurança e documentação** — ações com versão fixada, gates obrigatórios de auditoria/IPC/fuzz e uma atualização sincronizada da documentação, da wiki e do site com URLs canônicas.

## Visão geral das funcionalidades

### Conversão de mídia

Converta entre formatos de vídeo/áudio com controle granular sobre a seleção de codecs (51 codecs de vídeo entre famílias de encoders por software e hardware, 27 codecs de áudio), bitrate, resolução de saída (com preservação opcional do aspect ratio), formato de pixel (56 formatos agrupados por profundidade de bits), escala de qualidade (qscale), inclusão da faixa de áudio, seleção do núcleo transcoder e filtros de vídeo (8 presets curados: crop, framerate, deinterlace, denoise, sharpen, color, grayscale, blur). Vários arquivos podem ser enfileirados pela Fila de lotes (veja abaixo).

### Rotação e espelhamento de mídia

Gire vídeos e imagens em 90°, 180° ou 270° no sentido horário e espelhe horizontal ou verticalmente — tanto na página Converter quanto na fila em lote (painéis de transcodificação e compressão de imagens, além do diálogo de opções por tarefa). A rotação usa o filtro `transpose` do FFmpeg (`transpose=1` / `transpose=2,transpose=2` / `transpose=2`), combinado com `hflip`/`vflip` em uma única cadeia de filtros `-vf` junto com `scale`; o espelhamento sempre recodifica. No modo de cópia de fluxo, a rotação é salva sem perda como `-metadata:s:v rotate=N` apenas para saídas MP4/MOV/MKV; outros contêineres e saídas de imagem sempre usam o caminho de pixels (recodificação).

### Perfis de conversão

Aplique predefinições de codificação para preencher instantaneamente as configurações de conversão. Os perfis encapsulam uma configuração de codificação completa — formato de contêiner, codec de vídeo, codec de áudio, bitrate, CRF/qualidade, escala, formato de pixel e argumentos FFmpeg avançados — para que você não precise configurar cada ajuste manualmente.

- **115 perfis integrados** em 8 categorias: Web e Redes Sociais (YouTube, Instagram, TikTok, Facebook, X), Dispositivos (Apple, Android, consoles de games), Vídeo, Profissional (ProRes, DNxHD/HR, FFV1), Streaming (HLS, DASH), Áudio, Imagens e Avançado
- **Perfis personalizados** — crie, edite e exclua seus próprios perfis; salvos no armazenamento local
- **Uso recente** — acesso rápido aos últimos 5 perfis aplicados
- **Filtro por categoria** — navegue por categoria com selos de ícones
- **Suporte a lotes** — aplique perfis a trabalhos individuais ou a toda a fila

Os perfis estão disponíveis na página de Conversão e na Fila de lotes. Selecionar um perfil preenche automaticamente todos os campos de codificação relevantes, permitindo ainda sobrescrever manualmente.

### Cópia sem perdas

Cópia de stream de vídeo ou áudio sem re-encoding (`-c copy`). Útil para mudanças rápidas de contêiner, remuxing ou quando a preservação da qualidade é crítica.

### Remux e demux

- **Remux** — altera o contêiner copiando streams (sem re-encode), com mapeamento opcional de streams, legendas e áudio adicionados, capa, importação ou remoção de capítulos, seleção de codec de legenda e deslocamentos de sincronia de áudio.
- **Demux** — extrai cada stream de vídeo, áudio e legenda para seu próprio arquivo, com conversão opcional por tipo (contêiner de vídeo, codec de áudio, formato de legenda) e filtros de vídeo para o vídeo re-encodado.

Ambas as páginas — e a **Extração de áudio** — abrem um painel de preview `MediaPlayer` lado a lado assim que uma entrada é selecionada. O painel tem alças de arrastar e redimensionar, um botão ocultar/mostrar e um reset do layout do cabeçalho.

### Copilot (Assistente de IA)

O Copilot planeja trabalho a partir de um objetivo em linguagem natural sobre arquivos e pastas. Suporta 13 operações: seis baseadas na fila (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) e sete operações somente leitura de inteligência de mídia (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`). Os planos podem ser gerados pelo motor determinístico `rules` offline (padrão) ou pelos provedores OpenAI, Anthropic, Gemini ou um runtime local. Confirmar um plano reutiliza a Fila de lotes. As chaves de API são enviadas ao processo principal, criptografadas antes do armazenamento e nunca retornadas ao renderer; as configurações expõem apenas se uma chave existe e uma dica mascarada.

### Aceleração por hardware

Encoding acelerado por hardware com detecção automática das famílias de encoders disponíveis. Suporta NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox e encoders Microsoft Media Foundation. A aceleração pode ser ativada/desativada, com um seletor de modo — `auto` adiciona as flags FFmpeg `-hwaccel` correspondentes à família de encoders de hardware selecionada, `encode` depende da própria aceleração do encoder — e um filtro de tipo de encoder (`auto` / `hardware` / `software`) que restringe o seletor de codecs de vídeo a todos, apenas GPU ou apenas CPU. Os encoders disponíveis são analisados em runtime a partir do binário FFmpeg embutido, e os seletores de codecs são filtrados conforme o que o binário realmente oferece.

### Informações de mídia

Analise arquivos de mídia e inspecione informações detalhadas por stream: codec, profile, level, resolução, aspect ratio de exibição, formato de pixel, profundidade de bits, color range/space/transfer/primaries, frame rate, bitrate, sample rate, sample format, contagem/layout de canais, duração, tempo inicial, contagem de frames, idioma e tags. Funciona com streams de vídeo, áudio e legendas.

### Compressão de imagens

Comprima imagens (JPEG, PNG, WebP, BMP, GIF, TIFF, PPM, PGM, PBM) com escala de qualidade e redimensionamento de resolução configuráveis usando os codecs de imagem do FFmpeg. Inclui preview em tempo real, leitura do tamanho do arquivo e — para entradas JPEG/PNG/WebP — um painel completo de metadados EXIF com histogramas RGB e luma.

### Extração de áudio

Extraia faixas de áudio de arquivos de vídeo. Saída em AAC, MP3, AC3, FLAC, WAV, Vorbis, Opus, ALAC ou qualquer um dos 27 codecs de áudio suportados. O stream de áudio de origem é selecionável quando há múltiplas faixas.

### Corte de vídeo

Visualize e corte segmentos de vídeo com seleção de início/fim precisa a quadro ou por duração. Inclui um player embutido que decodifica quadros de vídeo (via pipe rawvideo do FFmpeg para um elemento Canvas HTML) e áudio (via um pipe S16LE PCM separado convertido para float e alimentado à Web Audio API) em sincronia, com uma timeline multitrilha com zoom: montagem de miniaturas de vídeo, forma de onda de áudio, sombreamento manter/esmaecer da região, alças de corte arrastáveis e cabeça de reprodução com scrub.

### Fila de lotes

Processe vários arquivos com operações configuráveis (transcodificação, extração de áudio, compressão de imagem, remux, demux). Os jobs são adicionados por um diálogo de revisão onde nomes de saída e opções podem ser ajustados antes de entrarem na fila.

- **Processamento paralelo** — até 4 jobs simultâneos (`MAX_QUEUE_CONCURRENCY = 4`); o limite padrão é 1, é configurável em runtime e é persistido.
- **Ciclo de vida da fila** — iniciar, pausar e retomar toda a fila; cancelar tudo; limpar jobs concluídos/falhos; remover jobs individuais.
- **Reordenação** — reordenação por arrastar e soltar dos jobs na fila (com área de soltar), apoiada pelo canal `QUEUE_MOVE_TO` que reporta a nova posição do job.
- **Edição de jobs** — substituir as opções (e opcionalmente o caminho de saída) de qualquer job na fila antes de iniciar (`QUEUE_UPDATE_OPTIONS`).
- **Export / import** — salvar a fila em um arquivo JSON e reimportá-la depois (`QUEUE_EXPORT` / `QUEUE_IMPORT`), validado com um código de erro dedicado `INVALID_QUEUE_FILE`.
- **Persistência** — o snapshot da fila (jobs + concorrência) é salvo de forma durável em `queue-state.json` no diretório user-data e restaurado na inicialização.
- **Filtros de status** — filtrar a lista de jobs por queued / running / done / failed, além de um campo de busca focável.
- **Ações de energia ao terminar** — opcionalmente desligar, suspender ou hibernar a máquina quando a fila esvaziar (`shutdown`, `pmset` ou `systemctl` por plataforma; Windows respeita uma flag de fechamento forçado).
- **Feedback ao vivo** — progresso por job em tempo real (percentual, tempo, velocidade, ETA) transmitido via IPC, tratamento de erros por job e um badge de contagem na navegação mostrando o trabalho pendente.

### Fluxos de trabalho

A página **Workflows** (`/workflows`) é um editor visual de pipelines. Construa um grafo de operações de mídia em um canvas e execute-o como um único job, com progresso por nó. Ela substitui o antigo recurso *Automações*, e o conceito de *etapa* não existe mais — um fluxo de trabalho agora é um grafo simples de nós e arestas.

- **Editor de três painéis** — uma biblioteca de nós (recolhível, com layout vertical ou horizontal), um canvas React Flow (minimapa, controles de zoom, arestas por arrastar, anéis de status de execução por nó) e um painel de detalhe com abas **Console** e **Inspector**. Acompanham uma gaveta de biblioteca com as definições salvas e uma barra de ferramentas (novo, biblioteca, salvar, salvar como, duplicar, excluir, importar, exportar, selecionar entrada, configurações, executar, cancelar).
- **Oito tipos de nó** — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output`.
- **Formulários de propriedades por nó** — cada nó de operação expõe controles que espelham sua página dedicada (Converter, Extração de áudio, Corte de vídeo, Remux, Demux, Compressão de imagens), incluindo um seletor de perfil de conversão no nó de transcodificação e um seletor de streams de origem nos nós remux/demux (uma tabela de caixas de seleção que recorre a um campo `-map` cru).
- **Validação** — 14 códigos de problema cobrem grafos vazios, entrada/saída ausentes, ids duplicados, ciclos, nós desconectados, mídia incompatível, backends indisponíveis, referências inválidas e opções faltantes.
- **Execução** — as etapas rodam em sequência, cada uma lendo a saída da anterior; a política de conflito (sobrescrever / sufixo único / perguntar), o modo de diretório temporário (dados do app ou temporário do sistema), *manter arquivos intermediários* e o cancelamento são configuráveis, e execuções terminais são registradas no histórico com a família `workflow`.
- **Definições salvas** — ficam em `workflows/definitions.json` (com um `.bak` irmão) e podem ser duplicadas, excluídas, importadas e exportadas como JSON portátil. Limites rígidos se aplicam: 100 fluxos de trabalho, 200 nós, 500 arestas e 4 MiB por arquivo.
- **Atrás de uma feature flag** — a página é controlada pela flag `workflows_page` do PostHog; a rota, a entrada de navegação e os cards do dashboard a respeitam.

### Múltiplos núcleos transcoder

- **API FFmpeg** — bindings Node.js fluent-ffmpeg com eventos de progresso programáticos
- **CLI FFmpeg** — invocação direta do CLI via processo filho, sem bindings nativos
- **Framework BMF** — ferramentas CLI BMF para cenários avançados de pipeline (requer instalação separada)

### Configurações

Página dedicada de configurações para tema, aceleração por hardware (ativar/desativar, modo, tipo de encoder), janela sempre no topo, iniciar com o sistema, concorrência da fila de lotes, ação de energia ao terminar, o servidor MCP (ativar/desativar, porta, token de acesso), o editor de provedor/modelo/chave de IA e a opção de desativar a telemetria (relatório de erros + analytics de uso, ativados por padrão). As preferências padrão persistem no `localStorage` e são sincronizadas com o processo principal; as configurações do MCP persistem em `mcp-settings.json`, e as chaves de IA são criptografadas pelo processo principal.

### Servidor MCP {#mcp-server}

O EncodeX pode atuar como um servidor [Model Context Protocol](https://modelcontextprotocol.io) para que assistentes de IA e clientes de automação o operem diretamente. Duas superfícies estão disponíveis:

- **Servidor stdio autônomo** — iniciado com `encodex --mcp` (ou `node dist/mcp/index.js`), falando JSON-RPC via stdio com o stdout reservado para mensagens do protocolo. Esse é o modo usado por hosts MCP que abrem um processo de servidor.
- **Servidor HTTP integrado** — um endpoint Streamable HTTP opcional em `http://127.0.0.1:8765/mcp`, ativado em **Configurações → MCP Server** enquanto a GUI está em execução. Ele compartilha o mesmo núcleo de ferramentas e a fila de jobs do app em execução.

A superfície stdio expõe 36 ferramentas visíveis ao modelo (37 registros, incluindo a `commit_operation`, somente para o app); a superfície HTTP integrada adiciona 6 ferramentas com paridade com a GUI (`get_queue_state`, `cancel_all_jobs`, `get_timeline`, `extract_preview`, `get_system_info`, `check_for_updates`), totalizando 42 ferramentas visíveis ao modelo (43 registros). Ambas as superfícies expõem 3 recursos (`encodex://profiles`, `encodex://capabilities`, `encodex://codecs`) e 4 modelos de prompt (`convert-video`, `extract-audio`, `compress-image`, `batch-convert`). As conversões são assíncronas: inicie um job e consulte `get_job` ou `list_jobs` para acompanhar o progresso e os resultados.

O servidor integrado conecta-se apenas a loopback, valida o cabeçalho `Origin`, suporta um bearer token opcional (comparado em tempo constante) e aceita somente `GET`, `POST` e `DELETE` em `/mcp`. Todas as sessões são encerradas à força quando o servidor para ou o app é fechado. As configurações do MCP (ativado, porta, token) persistem em `mcp-settings.json` no diretório user-data.

### Atalhos de teclado

Um registro central de atalhos (`src/renderer/constants/shortcuts.ts`) define 71 atalhos em 11 seções (global, convert, media info, image compress, audio extract, video cut, remux, demux, batch queue, logs, dashboard). Destaques:

- `Ctrl+/` — abrir o diálogo de ajuda de atalhos
- `Alt+0`…`Alt+9` — pular diretamente para uma página
- `Ctrl+O` / `Ctrl+Shift+S` / `Ctrl+Enter` — escolher entrada / escolher saída / iniciar o job (consistente entre páginas)
- `Ctrl+Shift+P` / `Ctrl+Shift+C` — pausar / cancelar o job ativo
- Fila de lotes: `Ctrl+E` exportar, `Ctrl+I` importar, `1`–`5` filtros de status, `F` focar busca
- Logs: `Ctrl+L` limpar, `Ctrl+Shift+D` baixar
- Player video cut: `Espaço` play/pause, `M` mudo, setas para buscar posição

As combinações são reconhecidas por `event.code`, então funcionam independentemente do layout do teclado. Os tooltips derivam seu texto de dica do mesmo registro, e o diálogo de ajuda do aplicativo agrupa os atalhos por seção com um ícone por seção.

### Blips de atividade & popover de job

Enquanto uma conversão, extração de áudio ou corte de vídeo está em execução, um blip piscante aparece na linha de navegação correspondente; a linha Batch Queue mostra uma contagem ao vivo dos jobs pendentes. Passar o mouse (ou focar via teclado) num blip abre um popover ancorado nele com o título do job, status localizado (incluindo estado pausado e badge de concorrência paralela), miniatura do arquivo de origem, nome do arquivo e uma barra de progresso ao vivo — além de uma pilha de miniaturas de jobs pendentes enquanto um lote avança. O popover usa sombra suave e sua seta aponta para o blip.

### Confirmação de fechamento

Fechar a janela com jobs ativos passa por um fluxo de confirmação: o processo principal consulta o renderer (`WINDOW_CLOSE_REQUESTED`), que mostra um diálogo listando o trabalho ativo antes de confirmar o fechamento (`WINDOW_CONFIRM_CLOSE`). Uma tela splash aparece na inicialização enquanto a janela principal carrega.

### Dashboard

Uma página inicial com tiles de ações rápidas para cada ferramenta (teclas numéricas `1`–`8` pulam direto para elas) e branding sazonal de easter egg (veja abaixo). O dashboard também traz bolhas de *primeiros passos* em estilo de cartão de crédito — um fundo plano de bolhas com três círculos grandes na cor de destaque — que conduzem um novo usuário pelas ferramentas principais, além de uma saudação de boas-vindas giratória que percorre cinco locales aleatórios com uma transição de esmaecimento antes de se fixar no idioma do usuário (tocada uma vez por execução do app).

### Easter Eggs

Em datas festivas, o Dashboard troca o logo padrão do app por arte temática — Natal, Halloween, Ano Novo, 4 de julho, Páscoa, Diwali e Holi. Cada festa fica ativa numa janela de 7 dias ao redor de sua data; Diwali e Holi seguem o calendário lunissolar hindu por meio de datas curadas (2026–2035) com cálculo astronômico de fallback para outros anos.

### Logs

A página de **Logs** (`/logs`) agrega a saída do console dos processos principal e renderer via IPC. Suporta filtragem por nível (DEBUG/INFO/WARN/ERROR), busca de texto completo, limpeza e download das entradas filtradas como `.txt`. A página pode ser destacada em sua própria janela, que continua recebendo o fluxo enquanto a janela principal está ocupada, e mostra as entradas de auditoria mais recentes ao lado do fluxo de logs. Atalhos: `Ctrl+L` limpa, `Ctrl+Shift+D` baixa o log filtrado e `F` foca a busca.

As entradas são `{ timestamp, level, text, source, seq }` e ficam em um anel na memória com as 2000 mais recentes — nada é gravado em disco a menos que o usuário exporte. A implementação está em `src/main/logs/log-hub.ts`, `src/main/logs/logs-window.ts` e `src/renderer/logs/detached.ts`.

### Monitoramento de erros

Captura de erros apoiada pelo PostHog, com consentimento controlado pelo usuário nas Configurações. Exceções não capturadas e rejeições de promise não tratadas são capturadas nos dois processos, erros do renderer são encaminhados pelo canal `analytics-capture-exception` e a saída de `Logger.error()` é conectada ao mesmo fluxo.

O PostHog é o único backend: os backends Sentry e Aptabase sumiram, junto com os canais IPC `MONITORING_*`, o arquivo `userData/monitoring-consent.json` e as variáveis de ambiente `SENTRY_*` / `APTABASE_*`. O relatório de exceções (`captureException`), o AI Observability, as feature flags e uma exportação de logs OpenTelemetry OTLP passam todos pelo PostHog.

### Analytics de uso

Analytics de uso categórico e independente de provedor (PostHog), movido pelo mesmo interruptor de consentimento das Configurações que a captura de erros. 138 eventos em 15 grupos; os eventos nunca contêm conteúdo de mídia, nomes de arquivos, caminhos ou tamanhos. Um gate de emissão por grupo (`ANALYTICS_GROUPS`) e a flag remota `analytics_group_gate` podem silenciar grupos ruidosos sem uma nova versão. O AI Observability é somente de metadados, a menos que `POSTHOG_AI_CAPTURE_CONTENT=true` seja explicitamente definido. Existem duas feature flags no total: `workflows_page` e `analytics_group_gate`.

### Notificações

Notificações toast (success/info/warning/error) com duração configurável para feedback não bloqueante, sobrepostas à snackbar global de erros.

### Moldura de janela personalizada

Janela do aplicativo sem moldura com barra de título personalizada fornecendo controles minimizar / alternar maximizar / fechar, área arrastável e suporte a sempre no topo. Uma tela splash não interativa é exibida enquanto a janela principal carrega.

### Tema claro / escuro

Detecção de tema consciente do sistema com alternância manual. A preferência de tema persiste no `localStorage` (chave `encodex-theme`).

### Suporte a RTL

Layout da direita para a esquerda para locales árabe e hebraica (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`). A direção alterna automaticamente na troca de idioma por um plugin de estilo RTL do Emotion.

### Internacionalização

56 locales:

| Idioma      | Locales                                    |
| ----------- | ------------------------------------------ |
| Inglês      | `en-US`, `en-GB`, `en-IN`, `en-CA`, `en-AU`, `en-SG`, `en-ZA`, `en-NZ`, `en-IE` |
| Espanhol    | `es-ES`, `es-MX`, `es-AR`, `es-CL`         |
| Francês     | `fr-FR`, `fr-CA`, `fr-BE`                  |
| Hindi       | `hi-IN`                                    |
| Alemão      | `de-DE`, `de-BE`                           |
| Italiano    | `it-IT`                                    |
| Holandês    | `nl-NL`, `nl-BE`                           |
| Sueco       | `sv-SE`                                    |
| Norueguês   | `nb-NO`                                    |
| Português   | `pt-BR`, `pt-PT`                           |
| Ucraniano   | `uk-UA`                                    |
| Russo       | `ru-RU`                                    |
| Polonês     | `pl-PL`                                    |
| Tailandês   | `th-TH`                                    |
| Cingalês    | `si-LK`                                    |
| Mongol      | `mn-MN`                                    |
| Malaio      | `ms-MY`, `ms-SG`                           |
| Chinês      | `zh-SG`, `zh-TW`                           |
| Japonês     | `ja-JP`                                    |
| Coreano     | `ko-KR`                                    |
| Indonésio   | `id-ID`                                    |
| Filipino    | `fil-PH`, `tl-PH`                          |
| Afrikaans   | `af-ZA`                                    |
| Hebraico    | `he-IL`                                    |
| Árabe       | `ar-SA`, `ar-AE`, `ar-JO`                  |
| Nepalês     | `ne-NP`                                    |
| Khmer       | `km-KH`                                    |
| Vietnamita  | `vi-VN`                                    |
| Laosiano    | `lo-LA`                                    |
| Maori       | `mi-NZ`                                    |
| Islandês    | `is-IS`                                    |
| Groenlandês | `kl-GL`                                    |
| Irlandês    | `ga-IE`                                    |
| Finlandês   | `fi-FI`                                    |
| Dinamarquês | `da-DK`                                    |

### Atualizações integradas

Gerenciador de atualizações personalizado que verifica o GitHub Releases por novas versões, notifica o usuário sobre a disponibilidade, baixa o instalador específico da plataforma (`.exe` / `.dmg` / `.AppImage`) dentro do app com relatório de progresso em tempo real e lança o instalador quando o usuário escolhe instalar (ou agenda a instalação para o próximo reinício). A comparação de versões segue a precedência do semver, incluindo identificadores de pré-lançamento; metadados de build são ignorados. Quando o GitHub publica um digest `sha256` ou `sha512` do asset, o download é verificado contra ele. As atualizações não são instaladas automaticamente. O fluxo de atualização é totalmente integrado à página Sobre com um botão "Verificar atualizações" e um diálogo global.

### Tratamento de erros

Sistema de erros estruturado com 29 códigos de erro tipados (`ErrorCode`), mensagens localizadas voltadas ao usuário, snackbar global de erros, banners de erro inline, notificações toast, React error boundaries aninhadas e histórico de erros integrado (limite 50). Todos os erros são normalizados por `formatError()` e propagados via IPC.

### MCP Apps e modelos locais

- **Visualizações interativas (MCP Apps)**: 11 visualizações `ui://` autossuficientes (fila, trabalho, informações de mídia, conversão, confirmação, inspetor, plano, laboratório, erro, lote, fluxo). As ferramentas que alteram o estado retornam primeiro uma proposta; o trabalho só é executado após aprovação do usuário.
- **Execução de modelos locais**: o provedor local (`src/mcp/local-model-client.ts`, `ENCODEX_LOCAL_MODEL_URL`, `ENCODEX_LOCAL_MODEL_MODEL`), a transcrição de voz (`src/mcp/stt-engine.ts`, `ENCODEX_WHISPER_BIN`, `ENCODEX_WHISPER_MODEL`) e a tradução (`src/mcp/translate-engine.ts`) rodam no próprio dispositivo; sem motor configurado, geram erros tipados (`TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`).
- **Estimativa de tamanho de saída**: `src/shared/estimate.ts` estima o tamanho da saída antes da conversão - um limite superior experimental, sempre identificado como estimativa.
- **Trilha de auditoria**: cada operação que altera o estado (conversões, edições da fila, confirmações de plano) registra entradas estruturadas por `src/shared/audit.ts` e pelo canal IPC `audit-entry`.


## Formatos de mídia suportados

### Codecs de vídeo (51)

| Grupo                      | Codecs                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Software (28)**          | H.264 (libx264, libx264rgb), H.265/HEVC (libx265, Kvazaar), VP8 (libvpx), VP9 (libvpx-vp9), AV1 (libaom-av1, SVT-AV1, rav1e), MPEG-4 (libxvid, mpeg4), MPEG-1, MPEG-2, Theora, JPEG 2000 (libopenjpeg), WebP (libwebp, libwebp_anim), ProRes (prores, prores_ks), Huffyuv, FFV1, Ut Video, MJPEG, PNG, TIFF, VC-2, AVS (libxavs, libxavs2) |
| **NVIDIA NVENC (3)**       | H.264 (h264_nvenc), H.265 (hevc_nvenc), AV1 (av1_nvenc)                                                                                                                                                                                                                                                                                    |
| **Intel QSV (5)**          | H.264, H.265, MPEG-2, VP9, AV1                                                                                                                                                                                                                                                                                                             |
| **AMD AMF (3)**            | H.264, H.265, AV1                                                                                                                                                                                                                                                                                                                          |
| **VAAPI (6)**              | H.264, H.265, MJPEG, VP8, VP9, AV1                                                                                                                                                                                                                                                                                                         |
| **Apple VideoToolbox (4)** | H.264, H.265, ProRes, VP9                                                                                                                                                                                                                                                                                                                  |
| **Media Foundation (2)**   | H.264, H.265                                                                                                                                                                                                                                                                                                                               |

### Codecs de áudio (27)

| Grupo             | Codecs                                                    |
| ----------------- | --------------------------------------------------------- |
| **AAC/MPEG**      | AAC (nativo, FDK), MP3 (LAME, libshine), MP2 (libtwolame) |
| **Dolby**         | AC-3, E-AC-3, TrueHD, DTS, MLP                            |
| **Sem perdas**    | FLAC, ALAC, WavPack                                       |
| **Streaming**     | Vorbis, Opus, Speex, AMR-WB                               |
| **PCM**           | s16le, s24le, f32le, s16be, u8, A-law, Mu-law             |
| **Windows Media** | WMA v1, WMA v2                                            |
| **Outros**        | ADPCM IMA (WAV)                                           |

### Formatos de pixel (56)

| Grupo                | Formatos                                                                               |
| ------------------- | -------------------------------------------------------------------------------------- |
| **YUV 8-bit**       | yuv420p, yuv422p, yuv444p, yuv410p, yuv411p, yuv440p, yuvj420p, yuvj422p, yuvj444p     |
| **YUV 10-bit**      | yuv420p10le, yuv422p10le, yuv444p10le                                                  |
| **YUV 12-bit**      | yuv420p12le, yuv422p12le, yuv444p12le                                                  |
| **YUV 16-bit**      | yuv420p16le, yuv444p16le                                                               |
| **YUV semi-planar** | nv12, nv21, nv16, nv20le                                                               |
| **YUV com alpha**   | yuva420p, yuva422p, yuva444p, yuva420p10le, yuva444p10le, yuva444p16le                 |
| **RGB empacotado**  | rgb24, bgr24, rgb0, bgr0, rgba, bgra, argb, abgr, rgb48le, bgr48le, rgba64le, bgra64le |
| **RGB planar**      | gbrp, gbrp10le, gbrp12le, gbrp16le, gbrap, gbrap10le, gbrap16le                        |
| **Monocromático**   | gray, gray10le, gray12le, gray16le, grayf32le, ya8, ya16le                             |
| **HDR**             | p010le, p016le, x2rgb10le                                                              |

### Extensões de arquivo de entrada

| Categoria | Extensões                                                                                                                                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vídeo    | `mp4`, `m4v`, `avi`, `mkv`, `mov`, `qt`, `flv`, `f4v`, `wmv`, `asf`, `webm`, `3gp`, `3g2`, `mpg`, `mpeg`, `mts`, `m2ts`, `ts`, `mxf`, `ogv`, `ogg`, `vob`, `divx`, `dv`, `rm`, `rmvb`, `h264`, `h265`, `hevc` |
| Áudio    | `mp3`, `aac`, `wav`, `flac`, `ogg`, `opus`, `m4a`, `wma`, `alac`, `aiff`, `aif`, `au`, `caf`, `pcm`, `mid`, `midi`                                                                                            |
| Imagem   | `jpg`, `jpeg`, `png`, `webp`, `bmp`, `gif`, `tiff`, `tif`, `svg`, `ico`, `heic`, `heif`, `avif`, `ppm`, `pgm`, `pbm`, `xbm`                                                                                   |
| Legendas | `srt`, `ass`, `ssa`, `vtt`, `sub`, `idx`, `smi`                                                                                                                                                               |

## Utilitários de validação

| Função                       | Descrição                   | Formatos aceitos                                      |
| ---------------------------- | --------------------------- | ----------------------------------------------------- |
| `isValidTime(value)`         | Valida strings de tempo     | `HH:MM:SS`, `HH:MM:SS.mmm`, segundos como número      |
| `isValidScale(value)`        | Valida resolução/escala     | `WxH`, `W:H`, percentual `1%`–`999%`, número positivo |
| `isValidBitrate(value)`      | Valida strings de bitrate   | ex. `128k`, `1M`, `2000K`                             |
| `isInRange(value, min, max)` | Verifica faixa numérica     | Qualquer número finito                                |

## Constantes transcoder

| Constante                                         | Valor                                                                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `TRANSCODER_TYPES`                                | `['FFMPEG', 'FFTOOL', 'BMF']`                                                                                                                                      |
| `TRANSCODER_LABELS`                               | `{ FFMPEG: 'FFmpeg (API)', FFTOOL: 'FFmpeg (CLI)', BMF: 'BMF Framework' }`                                                                                         |
| `FFMPEG_FLAGS`                                    | `-c`, `-vcodec`, `-acodec`, `-b:v`, `-b:a`, `-qscale:v`, `-vf`, `-pix_fmt`, `-color_range`, `-ss`, `-to`, `-t`, `-y`, `-i`, `-an`, `-sn`, `-dn`, `-re`, `-copyts`  |
| `FFPROBE_FLAGS`                                   | `-v quiet -print_format json -show_format -show_streams`                                                                                                           |
| `TRANSCODER_COMMANDS`                             | `bmf_ffmpeg`, `bmf_ffprobe`, `ffmpeg`, `ffprobe`                                                                                                                   |
| `TRANSCODER_DEFAULTS.PROGRESS_INTERVAL_MS`        | `500`                                                                                                                                                              |
| `TRANSCODER_DEFAULTS.PLAYER_DEFAULT_WIDTH/HEIGHT` | `640` / `360`                                                                                                                                                      |
| `TRANSCODER_DEFAULTS.PLAYER_FPS_CAP`              | `30`                                                                                                                                                               |
| `TRANSCODER_DEFAULTS.FFPROBE_TIMEOUT_MS`          | `30000`                                                                                                                                                            |
| `CONVERSION_DEFAULTS.VIDEO_CODEC`                 | `libx264`                                                                                                                                                          |
| `CONVERSION_DEFAULTS.AUDIO_CODEC`                 | `aac`                                                                                                                                                              |
| `CONVERSION_DEFAULTS.QSCALE`                      | `23`                                                                                                                                                               |
| `CONVERSION_DEFAULTS.PIXEL_FORMAT`                | `yuv420p`                                                                                                                                                          |
| `CONVERSION_DEFAULTS.SCALE`                       | `1920x1080`                                                                                                                                                        |
| `CONVERSION_DEFAULTS.VIDEO_BITRATE`               | `2000k`                                                                                                                                                            |
| `CONVERSION_DEFAULTS.AUDIO_BITRATE`               | `192k`                                                                                                                                                             |
| `QSCALE_RANGE.MIN/MAX`                            | `1` / `31`                                                                                                                                                         |
