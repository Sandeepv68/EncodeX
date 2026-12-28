# Baixar o EncodeX — Grátis e de código aberto

O EncodeX é **grátis e de código aberto** e funciona no Windows, Mac e Linux. Uma interface gráfica de código aberto para FFmpeg — sem conta, sem marca d'água e sem limite de tamanho: tudo roda no seu computador.

::: tip É a primeira vez aqui? Veja o que vem a seguir
Instale o aplicativo, arraste um vídeo ou uma imagem para a janela, escolha um perfil (como MP4 ou "arquivo menor") e clique em **Converter** — pronto. Tudo roda localmente no seu computador.

- **Novo no EncodeX?** Veja [exemplos do que você pode fazer](/pt/use-cases) ou [explore as ferramentas](/pt/features).
- **Travou?** A maioria das conversões exige apenas soltar um arquivo + um clique no perfil. O cartão "Primeiros passos" do seu painel orienta você na escolha de um objetivo.
:::

## <OsIcon name="windows" /> Windows

### Instalar pela Microsoft Store

O EncodeX está disponível na **[Microsoft Store](https://apps.microsoft.com/detail/9NWL11S50L1F)** para Windows 10 e 11. As instalações pela Store são assinadas e distribuídas pela Microsoft, e as atualizações chegam automaticamente. O aviso do SmartScreen abaixo vale apenas para downloads diretos.

<div class="download-store-badge-row">
  <MicrosoftStoreBadge />
</div>

Prefere a versão mais recente, uma instalação portátil ou **Windows ARM64**? Use o download direto. Também disponível como espelho no [SourceForge](https://sourceforge.net/projects/encodex-media-converter/).

### Download direto

**Windows 10/11 · 64 bits** — serve para quase todo mundo.

<LatestDownloads platform="windows" />

**Não sabe qual? Baixe a versão x64 — recomendada para a maioria dos PCs com Windows.**

**Para instalar:** abra o arquivo baixado e siga os passos na tela.

::: warning Primeira execução no Windows — um clique a mais
As releases do EncodeX não têm assinatura de código, então o Windows SmartScreen pode mostrar um aviso de "Windows protected your PC" com a mensagem "Editor desconhecido". Isso é esperado e não significa que o download está corrompido. Para continuar:

1. Clique em **Mais informações** no aviso
2. Clique em **Executar mesmo assim**

Você só precisa fazer isso uma vez — depois a instalação acontece normalmente.
:::

Não sabe qual escolher? Vá no recomendado — se não for compatível, o Windows avisa.

### Outras plataformas

[macOS](#mac) · [Linux](#linux) · [Windows ARM64](#windows) · [Windows 64 bits](#windows)

## <OsIcon name="apple" /> Mac

<LatestDownloads platform="macos" />

**Para instalar:** abra o arquivo `.dmg` baixado e arraste o EncodeX para a pasta Aplicativos.

**Não sabe qual é o seu Mac?** Clique no logo da Apple (<OsIcon name="apple" label="Logo da Apple" />) no canto superior esquerdo, escolha "Sobre este Mac" e veja a linha "Chip". Se aparecer "Apple M1" (ou M2/M3/M4), escolha Apple Silicon. Se aparecer "Intel", escolha Intel.

::: warning Primeira abertura no Mac — um passo extra
Como o EncodeX é gratuito e de código aberto (e não é vendido na Mac App Store) e seus builds para macOS não são assinados por código nem notarizados, o macOS pode mostrar uma mensagem dizendo que o app "não pode ser aberto" na primeira vez. É normal e seguro de resolver:

1. Encontre o EncodeX na pasta Aplicativos
2. Segure a tecla **Control**, clique no app e escolha **Abrir**
3. Na janela que aparecer, clique em **Abrir** de novo

Só precisa fazer isso uma vez — depois abre normalmente.
:::

## <OsIcon name="linux" /> Linux

<LatestDownloads platform="linux" />

**Para rodar:** um AppImage é um arquivo único — sem instalação. Deixe executável e dê dois cliques:

```bash
chmod +x EncodeX-*.AppImage
./EncodeX-*.AppImage
```

(Muitos ambientes gráficos também permitem pular o terminal: clique com o botão direito no arquivo → Propriedades → permitir executar, e dê dois cliques.)

## O que seu computador precisa

Nada de especial — se o computador tiver alguns anos no máximo, está tudo bem:

- **Sistema:** Windows 10+, macOS 11+ ou um Linux moderno
- **Disco:** espaço suficiente para o app e seus arquivos convertidos
- **Memória:** qualquer quantidade normal serve

> **Por que o EncodeX é tão grande?**
> O EncodeX já vem com o motor FFmpeg e todos os componentes compatíveis, então você nunca instala FFmpeg, codecs ou qualquer outra coisa separadamente — e também nunca baixa extras depois. Nada é enviado e nada roda na nuvem: cada conversão acontece [localmente no seu computador](/pt/features).

## Para onde vão seus arquivos

O EncodeX sugere uma pasta de saída compartilhada para arquivos convertidos e extraídos: `C:\Users\<username>\Videos\EncodeX\` no Windows, `/home/<username>/Videos/EncodeX/` no Linux e `/Users/<username>/Movies/EncodeX/` no macOS. Altere-a em **Configurações → Geral → Pasta de saída** ou escolha outro local para uma tarefa ou lote específico. A pasta é criada quando você salva a configuração ou executa pela primeira vez uma tarefa que precise dela.

## Mantendo tudo atualizado

Como você recebe atualizações depende de como instalou o EncodeX:

- **Microsoft Store:** as atualizações são entregues e instaladas pela Microsoft Store.
- **Download direto:** quando sai uma versão nova, o EncodeX avisa dentro do app e pode baixar e iniciar a atualização por você. Essas atualizações não são instaladas automaticamente.

De qualquer forma, não precisa voltar a esta página.

## Versões anteriores

Precisa de uma versão mais antiga? Abra a versão desejada abaixo — cada arquivo mostra o tamanho e o checksum SHA-256.

<LatestDownloads older />

## Precisa de ajuda?

Se algo não funcionar ou surgir alguma dúvida, mande um e-mail para **[developer@encodex.in](mailto:developer@encodex.in)** — uma pessoa de verdade responde.

## Privacidade

Sabemos que a confiança importa. Cada conversão acontece no seu computador — seus arquivos nunca são enviados, rastreados ou armazenados em um servidor. Leia a [política de privacidade completa](/pt/privacy).

## Segurança

Cada versão inclui [checksums SHA-256 verificáveis](/pt/security) — as builds distribuídas pelo GitHub não são assinadas por código nem notarizadas; a build da Microsoft Store é assinada e distribuída pela Microsoft, e se você encontrar um problema, pode reportá-lo de forma privada. Veja a [página de segurança](/pt/security) para detalhes.

## Para desenvolvedores: compile você mesmo

Prefere compilar do código-fonte? Clone o repositório e rode:

```bash
git clone https://github.com/Sandeepv68/EncodeX.git
cd EncodeX
npm install
npm run dist
```

O instalador será criado na pasta `release/`.
