# Arquitetura

<!-- drift: error-codes=29 mcp-tools=36 mcp-registrations=37 renderer-pages=15 renderer-stores=25 renderer-components=104 ipc-channels=135 test-files=419 e2e-specs=35 -->

O EncodeX é uma ferramenta multimídia de conversão multiplataforma construída sobre FFmpeg, React, TypeScript e Electron. É destinada a desenvolvedores que desejam entender como as peças se encaixam antes de contribuir.

<p align="center"><img src="/images/architecture.webp" alt="EncodeX architecture" width="1024" height="1024" loading="lazy" /></p>

## Princípios de design

O renderer nunca cria processos e nunca toca no sistema de arquivos diretamente. Todas as operações privilegiadas (diálogos de arquivos, execução do FFmpeg, análise, controle da janela) vivem no processo principal e são acessadas via IPC.

- **Separação em três processos** — main, preload e renderer, seguindo o modelo de segurança do Electron (`contextIsolation: true`, `nodeIntegration: false`).
- **Uma única abstração sobre os backends de mídia** — a interface `ITranscoder` esconde se a conversão é dirigida pelo `fluent-ffmpeg`, por um processo filho do CLI FFmpeg puro ou pelo framework BMF.
- **IPC como contrato tipado** — cada canal é uma constante em `src/shared/ipc-channels.ts`, e o renderer só fala com o processo principal através da ponte `window.electronAPI` exposta pelo script preload.
- **Tipos e constantes compartilhados** — `src/shared/` é importado pelos três processos para que as interfaces permaneçam sincronizadas por construção.
- **Aprimoramento progressivo da UI** — as páginas são divididas com uma `import()` dinâmico, o estado vive em stores Zustand, e tarefas longas transmitem o progresso de volta via eventos IPC.

## Subsistemas em um relance

| Subsistema | Onde fica | Observações |
|------------|-----------|-------------|
| Workflows | `src/shared/workflows/`, `src/main/workflows/`, `src/renderer/components/workflows/` | Editor visual de pipelines (canvas, paleta, inspetor, painel de execução) com uma biblioteca de definições versionada e persistida. Substitui o antigo conceito de "Automations" — o tipo de nó "stage" não existe mais. |
| Logs | `src/main/logs/log-hub.ts`, `src/renderer/logs/detached.ts`, `src/renderer/pages/Logs.tsx` | Anel em memória com tamanho limitado (2000 entradas) compartilhado pelos dois processos, mais uma janela de Logs separada. Nada é gravado em disco. |
| Analytics e flags | `src/main/analytics/`, `src/renderer/analytics/` | O PostHog é o único backend de observabilidade: consentimento (`userData/analytics-consent.json`), captura de exceções, AI Observability, exportação de logs OTLP e as flags `workflows_page` e `analytics_group_gate`. As antigas árvores `monitoring/` e os canais IPC `MONITORING_*` sumiram. |

## Aprofundamentos

A arquitetura completa é dividida em documentos focados:

| Documento | Tópicos |
|----------|--------|
| [Processos, sistema de build & inicialização](/pt/docs/architecture-processes) | Modelo de processos (main/preload/renderer/shared), sistema de build, resolução dos binários, sequência de inicialização, modo CLI, camada de código compartilhado |
| [Abstração de transcoder & conversão](/pt/docs/architecture-transcoders) | Interface `ITranscoder`, FfmpegCore / FFToolCore / BmfCore, construção compartilhada de flags, aceleração por hardware, análise de mídia, fluxo de conversão |
| [Renderer, estado & subsistemas](/pt/docs/architecture-renderer) | Árvore de renderização, páginas, hooks, stores Zustand, fila de lotes, editor de workflows, player de vídeo, timeline de mídia, processamento de imagens, tratamento de erros, logging, i18n, temas, referência de fluxos de dados |

## Documentação adicional

| Documento | Tópicos |
|----------|--------|
| [Referência de funcionalidades](/pt/docs/features-reference) | Funcionalidades, formatos de mídia suportados, tabelas de codecs, utilitários de validação |
| [Uso do CLI](/pt/docs/cli) | Uso do CLI, subcomandos, todas as tabelas de opções |
| [Canais IPC](/pt/docs/ipc) | Canais IPC (requisição/envio único/eventos), ponte electronAPI |
| [Testes](/pt/docs/testing) | Suite de testes (419 arquivos de teste/spec em `src/`, 35 em `e2e/`, 11 suites de desempenho), configuração de testes, specs E2E |
| [Estrutura do projeto](/pt/docs/project-structure) | Árvore completa de diretórios com anotações |
| [Gerenciador de atualizações](/pt/docs/update-manager) | Implementação do gerenciador de atualizações integrado |

## Repositório

A fonte completa da verdade está na [pasta `docs/`](https://github.com/Sandeepv68/EncodeX/tree/main/docs) do repositório. Para uma visão geral do projeto, passos de instalação e guia de contribuição, veja o [README no GitHub](https://github.com/Sandeepv68/EncodeX).
