# EncodeX herunterladen — Kostenlos & quelloffen

EncodeX ist **kostenlos und quelloffen** und läuft unter Windows, Mac und Linux. Eine quelloffene FFmpeg-Oberfläche — ohne Konto, ohne Wasserzeichen und ohne Dateigrößen-Limits: alles läuft auf Ihrem Computer.

::: tip Zum ersten Mal hier? So geht es weiter
Installieren Sie die App, ziehen Sie ein Video oder ein Bild in das Fenster, wählen Sie ein Profil (z. B. MP4 oder „kleinere Datei") und klicken Sie **Konvertieren** — fertig. Alles läuft lokal auf Ihrem Computer.

- **Neu bei EncodeX?** Sehen Sie sich [Beispiele an, was Sie damit machen können](/de/use-cases), oder [entdecken Sie die Werkzeuge](/de/features).
- **Fragen?** Die meisten Umwandlungen brauchen nur einen Datei-Drop + einen Klick auf ein Profil. Die Karte „Erste Schritte" auf Ihrem Dashboard führt Sie durch die Zielwahl.
:::

## <OsIcon name="windows" /> Windows

### Installation aus dem Microsoft Store

EncodeX ist für **Windows 10 und 11** im [Microsoft Store](https://apps.microsoft.com/detail/9NWL11S50L1F) verfügbar. Store-Installationen werden von Microsoft signiert und bereitgestellt; Updates kommen automatisch über den Microsoft Store. Die SmartScreen-Warnung weiter unten gilt nur für direkte Downloads.

<div class="download-store-badge-row">
  <MicrosoftStoreBadge />
</div>

Für die neueste Version, eine portable Variante oder **Windows ARM64** nutzen Sie den direkten Download. Auch als Mirror auf [SourceForge](https://sourceforge.net/projects/encodex-media-converter/) verfügbar.

### Direkter Download

**Windows 10/11 · 64-Bit** — passt für fast alle.

<LatestDownloads platform="windows" />

**Unsicher? Download x64 — empfohlen für die meisten Windows-PCs.**

**Installation:** Öffnen Sie die heruntergeladene Datei und folgen Sie den Schritten auf dem Bildschirm.

::: warning Erster Start unter Windows — ein zusätzlicher Klick
EncodeX-Releases sind nicht code-signiert, daher kann Windows SmartScreen eine Warnung „Windows protected your PC" mit der Meldung „Unbekannter Herausgeber" anzeigen. Das ist erwartet und bedeutet nicht, dass der Download beschädigt ist. So geht es weiter:

1. Klicken Sie in der Warnung auf **Weitere Infos**
2. Klicken Sie auf **Trotzdem ausführen**

Das müssen Sie nur einmal tun — danach läuft die Installation normal.
:::

Unsicher, welche Sie nehmen sollen? Nehmen Sie die empfohlene — passt sie nicht, sagt es Windows schon. Unter **Andere Downloads** finden Sie außerdem einen **Windows-ARM64**-Build (Snapdragon-Laptops).

### Andere Plattformen

[macOS](#mac) · [Linux](#linux)

## <OsIcon name="apple" /> Mac

<LatestDownloads platform="macos" />

**Installation:** Öffnen Sie die heruntergeladene `.dmg`-Datei und ziehen Sie EncodeX in Ihren Programme-Ordner.

**Sie wissen nicht, welchen Mac Sie haben?** Klicken Sie oben links auf das Apple-Logo (<OsIcon name="apple" label="Apple Logo" />), wählen Sie „Über diesen Mac" und schauen Sie auf die Chip-Zeile. Steht dort „Apple M1" (oder M2/M3/M4), nehmen Sie Apple Silicon. Steht dort „Intel", nehmen Sie Intel.

::: warning Erster Start auf dem Mac — ein Extra-Schritt
Weil EncodeX kostenlos und quelloffen ist, nicht über den Mac App Store verkauft wird und seine macOS-Builds nicht von Apple code-signiert oder notarisiert sind, zeigt macOS beim ersten Start eventuell eine Meldung an, dass sich die App „nicht öffnen lässt". So öffnen Sie sie:

1. Suchen Sie EncodeX im Programme-Ordner
2. Halten Sie die **Control**-Taste gedrückt, klicken Sie auf die App und wählen **Öffnen**
3. Klicken Sie im erscheinenden Fenster erneut auf **Öffnen**

Bei neueren macOS-Versionen wird dieser Control-Klick-Schritt eventuell nicht angeboten. Öffnen Sie dann **Systemeinstellungen → Datenschutz & Sicherheit** und wählen Sie **Dennoch öffnen** für EncodeX.

Das müssen Sie nur einmal tun — danach öffnet sie sich normal.
:::

## <OsIcon name="linux" /> Linux

<LatestDownloads platform="linux" />

**Starten:** Eine AppImage ist eine einzige Datei — keine Installation nötig. Ausführbar machen und doppelklicken:

```bash
chmod +x EncodeX-*.AppImage
./EncodeX-*.AppImage
```

(Viele Desktop-Umgebungen erlauben auch den Weg ohne Terminal: Rechtsklick auf die Datei → Eigenschaften → Ausführen erlauben, dann Doppelklick.)

## Was Ihr Computer braucht

Nichts Besonderes — wenn Ihr Rechner einige Jahre jung ist, sind Sie fein:

- **Betriebssystem:** Windows 10+, macOS 11+ oder ein aktuelles Linux
- **Festplatte:** genug Platz für die App und Ihre konvertierten Dateien
- **Arbeitsspeicher:** jede normale Menge reicht

EncodeX bündelt die FFmpeg-Engine, sodass Sie FFmpeg oder Codecs nicht separat installieren müssen. Jede Konvertierung findet [lokal auf Ihrem Computer](/de/features#privat-von-grund-auf) statt.

## Speicherort Ihrer Dateien

EncodeX schlägt einen gemeinsamen Ausgabeordner für konvertierte und extrahierte Dateien vor: `C:\Users\<username>\Videos\EncodeX\` unter Windows, `/home/<username>/Videos/EncodeX/` unter Linux und `/Users/<username>/Movies/EncodeX/` unter macOS. Ändern Sie ihn unter **Einstellungen → Allgemein → Ausgabeordner** oder wählen Sie für einen einzelnen Auftrag oder Stapel einen anderen Ort. Der Ordner wird erstellt, wenn Sie die Einstellung speichern oder erstmals einen Auftrag ausführen, der ihn benötigt.

## Immer auf dem neuesten Stand

Wie Sie Updates erhalten, hängt von der Installation ab:

- **Microsoft Store:** Updates werden vom Microsoft Store bereitgestellt und installiert.
- **Direkter Download:** Wenn eine neue Version erscheint, prüft EncodeX die GitHub Releases und meldet sich in der App. Sie entscheiden, ob Sie sie herunterladen und installieren oder beim nächsten Neustart installieren. Diese Updates werden nicht automatisch installiert.

So oder so müssen Sie nicht wieder hierher kommen.

## Frühere Versionen

Sie brauchen ein älteres Release? Klappen Sie unten die gewünschte Version auf — jede Datei zeigt Größe und SHA-256-Prüfsumme.

<LatestDownloads older />

## Hilfe benötigt?

Wenn etwas nicht klappt oder Sie eine Frage haben, schreiben Sie an **[developer@encodex.in](mailto:developer@encodex.in)** — ein echter Mensch antwortet.

## Datenschutz

Vertrauen ist uns wichtig. Jede Konvertierung läuft auf Ihrem Computer, und Ihre Dateien werden niemals hochgeladen oder auf einem Server gespeichert. Fehlerberichte und Nutzungsanalysen sind standardmäßig aktiv und lassen sich in den Einstellungen abschalten. Lesen Sie die vollständige [Datenschutzerklärung](/de/privacy).

## Sicherheit

Jede Version veröffentlicht [SHA-256-Checksummen](/de/security) zusammen mit den Installationsprogrammen, und wenn Sie ein Problem finden, können Sie es vertraulich melden. Über GitHub verteilte Release-Builds sind nicht code-signiert und nicht notarisiert; der Microsoft-Store-Build wird von Microsoft signiert und bereitgestellt. Details auf der [Sicherheitsseite](/de/security).

## Für Entwickler: Selbst bauen

Lieber aus dem Quellcode bauen? Repository klonen und ausführen:

```bash
git clone https://github.com/Sandeepv68/EncodeX.git
cd EncodeX
npm install
npm run dist
```

Das Installationsprogramm entsteht im Ordner `release/`.
