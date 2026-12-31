---
title: "Recursos do EncodeX — Conversor de vídeo gratuito com FFmpeg"
description: "Explore todos os recursos do EncodeX: converta formatos de vídeo e áudio, extraia MP3 de vídeos, corte clipes, comprima imagens, processe arquivos em lote, codifique com aceleração por hardware e use o servidor MCP integrado para assistentes de IA."
---

# O que o EncodeX pode fazer?

O EncodeX é um aplicativo gratuito para o seu computador que resolve problemas comuns de arquivos em poucos cliques:

- **Mudar o formato de um vídeo** para rodar em qualquer aparelho
- **Extrair o áudio de um vídeo** e salvar como MP3
- **Cortar um vídeo** deixando só a parte que interessa
- **Diminuir o tamanho das fotos** para enviar e subir com facilidade

Funciona no Windows, Mac e Linux, é totalmente grátis e fala mais de 56 idiomas.

---

## Novo em 1.0.0-beta.13

- **Fluxos de trabalho visuais** — o recurso Automações agora é um editor de pipelines: arraste nós para o canvas, conecte-os e execute o grafo inteiro como um único job, com progresso por nó. Remux, Demux, Corte, Transcodificação e Extração de áudio também viraram nós.
- **Um único backend de analytics** — as integrações com Sentry e Aptabase saíram. Relatórios de erro, feature flags, observabilidade de IA e logs do aplicativo agora passam todos pelo PostHog, e a página de Logs ganhou busca de texto completo, painel de auditoria e exportação OpenTelemetry.
- **Um dashboard mais amigável** — bolhas de *primeiros passos* em estilo de cartão de crédito guiam novos usuários pelas ferramentas principais, e uma saudação giratória te recebe em um de cinco idiomas aleatórios antes de se fixar no seu.
- **Um retoque** — o diálogo de atalhos do app (`Ctrl+/`) agora mostra um ícone por seção.

## Novo em 1.0.0-beta.12

- **Uma pasta de saída para tudo** — escolha onde o EncodeX salva vídeos convertidos, áudios extraídos, imagens comprimidas, arquivos remuxados e resultados em lote em Configurações → Geral. Os padrões são `Videos\EncodeX` no Windows e no Linux, ou `Movies/EncodeX` no macOS.
- **Nenhuma configuração extra** — o EncodeX sugere o caminho e cria a pasta quando você salva a configuração ou executa uma tarefa. Você ainda pode escolher um local diferente para qualquer tarefa.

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

## Mudar formatos de vídeo e áudio

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Conversão de mídia" />

**O problema:** alguém mandou um vídeo, mas seu celular, TV ou editor não abre.

**A solução:** arraste o arquivo para o EncodeX, escolha onde quer assistir (ou simplesmente escolha MP4, a opção segura) e clique em Converter. Só isso.

Você converte entre praticamente todos os formatos que vai encontrar: MP4, MKV, AVI, MOV, WebM, MP3, WAV, FLAC e dezenas mais. Se não souber o que escolher, as opções padrão já são um ótimo começo.

## Escolha um perfil e pronto

Não quer mexer nas configurações? O EncodeX vem com mais de 140 perfis de conversão prontos para uso, cada um cuidadosamente ajustado para um caso específico. Exportar um vídeo para o YouTube em 1080p? Tem perfil para isso. Um Reel do Instagram no formato certo? A um clique. ProRes para um editor de vídeo? Resolvido.

Os perfis estão organizados em 8 categorias: Web e Redes sociais (YouTube, Instagram, TikTok, Facebook, X), Dispositivos (Apple, Android, consoles de games), Codecs de vídeo, Profissional (ProRes, DNxHD/HR), Streaming (HLS, DASH), Áudio, Imagens e Avançado. Escolha um e todas as configurações certas são preenchidas automaticamente — codec, bitrate, qualidade, resolução e mais. Depois de aplicar um perfil, você pode ajustar qualquer coisa.

Se você usa as mesmas configurações sempre, salve-as como seu próprio perfil. Você pode criar, editar e excluir perfis personalizados, e o EncodeX lembra dos 5 mais usados recentemente para acesso rápido.

## Extrair só o áudio de um vídeo

<ThemeImage light="/images/extract_audio.webp" dark="/images/extract_audio_dark.webp" alt="Extração de áudio" />

Achou uma aula, podcast, entrevista ou show em vídeo e quer só o som? Arraste o vídeo, escolha MP3 (ou outro formato de áudio) e receba um arquivo de música para ouvir onde quiser.

Se o vídeo tiver várias faixas de áudio (como idiomas diferentes), você escolhe qual manter. Escolhida a entrada, uma prévia `MediaPlayer` abre ao lado do formulário para você conferir o trecho enquanto decide.

## Cortar vídeos

<ThemeImage light="/images/cut_video.webp" dark="/images/cut_video_dark.webp" alt="Corte de vídeo" />

Corte as partes chatas. O EncodeX mostra o vídeo com uma linha do tempo embaixo: arraste os controles marcando onde começa e termina o trecho bom, confira na prévia e salve.

Dá para dar zoom na linha do tempo para ser preciso até frações de segundo, com miniaturas e ondas de som para achar o momento exato.

## Diminuir o tamanho das fotos

<ThemeImage light="/images/image_compress.webp" dark="/images/image_compress_dark.webp" alt="Compressão de imagens" />

Fotos grandes são ótimas... até precisar enviar. O EncodeX reduz o tamanho para pesar menos e subir mais rápido, com prévia ao vivo antes de salvar.

Formatos comuns suportados: JPG, PNG, WebP, GIF, BMP, TIFF e mais. Também dá para ver as informações escondidas de cada foto (ajustes da câmera, data etc.).

## Girar vídeos e corrigir clipes tortos

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Rotação e espelhamento" />

Gravou um vídeo com o celular na posição errada? O EncodeX gira qualquer vídeo ou foto em 90°, 180° ou 270° no sentido horário e espelha horizontal ou verticalmente — clipes tortos, selfies invertidas ou vídeo vertical que você quer em paisagem são corrigidos com um clique.

Se mantiver o mesmo formato MP4, MOV ou MKV, a rotação é salva como metadados sem perda — sem recodificar e sem perder qualidade. Qualquer outro formato (ou um espelhamento) é recodificado, e tudo também funciona na fila em lote.

## Converter muitos arquivos de uma vez

<ThemeImage light="/images/batch_process.webp" dark="/images/batch_process_dark.webp" alt="Fila em lote" />

Tem 50 vídeos? Não converta um por um. Arraste todos para a fila — o EncodeX processa automaticamente mostrando o progresso de cada arquivo.

- Adicione arquivos enquanto ele funciona
- Pause, retome ou cancele quando quiser
- Reordene a lista arrastando
- Avisa quando terminar — ou desliga o computador sozinho ao final da fila

## Monte pipelines visualmente

Alguns trabalhos têm mais de uma etapa: extrair o áudio, cortar um trecho e depois recodificar para a web. A página **Workflows** permite montar isso como um grafo — arraste um nó de entrada, as operações que precisar e um nó de saída para o canvas, conecte-os e configure cada etapa com os mesmos controles que você já conhece das páginas individuais.

- **Oito tipos de nó** — entrada, transcodificação, extração de áudio, corte, remux, demux, compressão de imagem, saída
- **Ajustes por etapa** — cada nó expõe as opções da sua própria página, inclusive perfis de conversão para transcodificar e um seletor de streams para remux e demux
- **Console de execução ao vivo** — problemas de validação, progresso por nó, histórico de execuções e a opção de cancelar ou repetir a qualquer momento
- **Definições salvas** — guarde seus pipelines em uma biblioteca que você pode duplicar, excluir, importar e exportar como JSON portátil

## Deixe um assistente de IA conduzir

O EncodeX inclui um **servidor MCP** integrado — o padrão aberto [Model Context Protocol](https://modelcontextprotocol.io) que permite aos assistentes de IA usar seus apps. Conecte Claude Desktop, Claude Code, Cursor, VS Code ou qualquer cliente compatível com MCP e é só pedir em linguagem simples: converter um arquivo, extrair áudio, comprimir uma pasta de fotos ou verificar uma tarefa em lote.

Há duas formas de conectar:

- **Servidor stdio autônomo** — execute `encodex --mcp` (ou `node dist/mcp/index.js`). Ideal para apps de IA de desktop que iniciam um servidor sob demanda.
- **Servidor localhost integrado** — ative-o em **Configurações → MCP Server** com a GUI em execução e aponte os clientes para `http://127.0.0.1:8765/mcp`. Esse modo adiciona ferramentas de fila ao vivo, prévia, linha do tempo, sistema e atualizações sobre o mesmo núcleo.

Em ambos os modos, o servidor expõe **36 ferramentas**, **3 recursos** (perfis, capacidades, codecs) e **4 modelos de prompt** (converter vídeo, extrair áudio, comprimir imagem, converter em lote). As conversões rodam de forma assíncrona, então um assistente pode iniciar uma tarefa longa e voltar depois para ver o resultado.

### Privado e seguro por design

- O servidor integrado conecta-se apenas em `127.0.0.1` — nunca é acessível a partir de outros computadores.
- Solicitações de origem cruzada são rejeitadas, a menos que venham do app local.
- Um token de acesso opcional pode exigir autenticação em todas as solicitações.
- Sua mídia nunca é enviada a lugar nenhum; tudo continua rodando na sua própria máquina.

[Leia a documentação do servidor MCP →](/pt/docs/cli#mcp-server-mode)

## Espiar dentro de qualquer arquivo

<ThemeImage light="/images/media_info.webp" dark="/images/media_info_dark.webp" alt="Informações de mídia" />

Curioso sobre um arquivo? O EncodeX conta tudo em termos claros: duração, resolução (como 1080p), tamanho, quadros por segundo, canais de áudio e mais. Útil quando um arquivo não abre e você quer saber por quê.

## Velocidade sem esforço

Na maioria dos computadores modernos, o EncodeX usa automaticamente o chip gráfico (o dos jogos) para converter muito mais rápido. Você não configura nada: ele detecta o que seu computador tem e aproveita.

## Do jeito que você gosta

- **Modo claro ou escuro** — segue o sistema ou muda manualmente
- **Mais de 56 idiomas** — português, espanhol, hindi, chinês, japonês, árabe e hebraico (com interface da direita para a esquerda)
- **Atalhos de teclado** — para quem prefere não usar o mouse, com uma folha de referência por seção em `Ctrl+/`
- **Sempre atualizado** — o EncodeX avisa sobre versões novas e instala por você

## Privado desde a concepção

Tudo acontece no seu próprio computador: seus arquivos nunca saem dele. Sem cadastro, sem upload, sem rastreamento.

Por trás disso há apenas o PostHog — as antigas integrações com Sentry e Aptabase foram removidas. São medidos 138 eventos de produto em 15 grupos, e eles nunca contêm conteúdo de mídia, nomes de arquivos, caminhos ou tamanhos.

---

## Para os curiosos: nos bastidores

O EncodeX funciona com o [FFmpeg](https://ffmpeg.org), o motor consagrado por trás de vários apps conhecidos, vestido com uma interface amigável. Para quem curte detalhes técnicos:

- Aceleração por hardware com NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox e Media Foundation
- Interface de linha de comando para automação
- Cópia de fluxo sem perdas para trocar o contêiner sem recodificar

Desenvolvedores podem ver a [documentação técnica](/pt/docs/architecture) e o código-fonte no [GitHub](https://github.com/Sandeepv68/EncodeX).

<RelatedConversions slug="features" />
