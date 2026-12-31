# Was kann EncodeX?

EncodeX ist eine kostenlose Anwendung für Ihren Computer, die alltägliche Dateiprobleme mit wenigen Klicks löst:

- **Das Format eines Videos ändern**, damit es auf jedem Gerät abgespielt wird
- **Die Tonspur eines Videos extrahieren** und als MP3 speichern
- **Ein Video zuschneiden**, sodass nur der wichtige Teil übrig bleibt
- **Fotos verkleinern**, damit sie sich leicht senden und hochladen lassen

Es läuft auf Windows, Mac und Linux, ist vollständig kostenlos und seine Oberfläche ist in 56 Locales verfügbar.

---

## Neu in 1.0.0-beta.13

- **Visuelle Workflows** — die Automations-Funktion ist jetzt ein Pipeline-Editor: Knoten auf die Arbeitsfläche ziehen, sie verbinden und den ganzen Graphen als einen Job ausführen — mit Fortschritt pro Knoten. Remux, Demux, Schneiden, Transcodieren und Audioextrahieren sind jetzt ebenfalls Knoten.
- **Ein einziges Analytics-Backend** — die Sentry- und Aptabase-Anbindungen sind entfernt. Fehlerberichte, Feature-Flags, AI-Observability und Anwendungslogs laufen nun alle über PostHog, und die Logs-Seite hat Volltextsuche, ein Audit-Panel und einen OpenTelemetry-Export erhalten.
- **Ein freundlicheres Dashboard** — Credit-Card-*Erste-Schritte*-Blasen führen neue Nutzer durch die wichtigsten Werkzeuge, und eine rotierende Begrüßung spricht dich in einer von fünf zufälligen Sprachen an, bevor sie in deiner Sprache landet.
- **Kleine Politur** — der Shortcut-Dialog (`Ctrl+/`) zeigt jetzt für jeden Bereich ein Symbol.

## Neu in 1.0.0-beta.12

- **Ein Ausgabeordner für alles** — legen Sie unter Einstellungen → Allgemein fest, wo EncodeX konvertierte Videos, extrahierte Audiodateien, komprimierte Bilder, remuxte Dateien und Batch-Ergebnisse speichert. Standardmäßig sind dies `Videos\EncodeX` unter Windows und Linux bzw. `Movies/EncodeX` unter macOS.
- **Keine zusätzliche Einrichtung** — EncodeX schlägt den Pfad vor und erstellt den Ordner, wenn Sie die Einstellung speichern oder einen Job ausführen. Für jeden Job können Sie weiterhin einen anderen Speicherort wählen.

## Neu in 1.0.0-beta.10

- **Updater-Fix** — das Update-Cache-Verzeichnis wird jetzt vor dem Download erstellt, sodass Updates unter Windows nicht mehr mit `ENOENT` fehlschlagen.

## Neu in 1.0.0-beta.9

- **PostHog-Rollout** — Datenschutzfreundliche Produkt-Ereignisse, Pageviews, Ausnahmen und Logs laufen jetzt über die zustimmungspflichtige Analytics-Pipeline.
- **Nur-Produktions-Portal** — Dashboards, Insights, Kohorten, Replays, Survey-Zielgruppen und Log-Alarme sind auf Produktion gefiltert und schließen Testkonten aus.

## Neu in 1.0.0-beta.8

- **Updater-Fix** — ein verfügbares Update wird jetzt an den Renderer weitergeleitet, sodass **Nach Updates suchen** nicht mehr auf „Updates werden geprüft" hängen bleibt.

## Neu in 1.0.0-beta.7

- **Dialog-Verfeinerung** — der Schließen-Button sitzt jetzt am rechten Ende der Kopfzeile, und die Trennlinien von Kopf- und Fußzeile verwenden eine hellere, theme-abhängige Farbe.

## Neu in 1.0.0-beta.6

- **Copilot-Refresh** — überarbeitete Konversationsoberfläche, gespeicherte Chats, lokaler Ollama-Anbieter, Modell-Erkennung und Wiederholungsbehandlung sowie Transkription, Zusammenfassung, Kapitel, Übersetzung und Find-Similar-Operationen.
- **MCP 2.x Apps** — React-MCP-App-Ansichten, die in EncodeX und in Hosts von Drittanbietern gerendert werden, eingebettete Copilot-Dashboards, ein eigenständiger Loopback-HTTP-Transport und ein Verfahren zur Host-Verifizierung.
- **Remux, Demux & Videofilter** — dedizierte verlustfreie Workflows und kuratierte Filterketten in der App, der CLI und über MCP.
- **Warteschlange & Benachrichtigungen** — eine eigene Mux-Warteschlange, Kondensieren pro Tab, tabellarische Job-Details, eine abtrennbare Logs-Seite und opt-in Desktop-Benachrichtigungen für Ergebnisse von Hintergrundjobs.
- **Sicherheit & Dokumentation** — gepinnte Actions, blockierende Audit-/IPC-/Fuzz-Gates sowie eine synchronisierte Aktualisierung von Dokumentation, Wiki und Website mit kanonischen URLs.

## Video- und Audioformate ändern

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Medienkonvertierung" />

**Das Problem:** Jemand schickt Ihnen ein Video, aber Ihr Handy, Fernseher oder Bearbeitungsprogramm öffnet es nicht.

**Die Lösung:** Ziehen Sie die Datei in EncodeX, wählen Sie, wo Sie sie abspielen wollen (oder einfach MP4 — die sichere Wahl), und klicken Sie auf Konvertieren. Das war's.

Sie können zwischen praktisch allen gängigen Video- und Audioformaten umwandeln: MP4, MKV, AVI, MOV, WebM, MP3, WAV, FLAC und Dutzende mehr. Wenn Sie nicht wissen, was Sie wählen sollen, sind die Voreinstellungen ein guter Startpunkt.

## Ein Profil auswählen und loslegen

Keine Lust, mit Einstellungen zu hantieren? EncodeX bietet 115 fertige Konvertierungsprofile — jedes eine Voreinstellung für einen bestimmten Anwendungsfall. Ein Video für YouTube in 1080p exportieren? Dafür gibt es ein Profil. Ein Instagram Reel im richtigen Format? Ein Klick entfernt. ProRes für einen Videoschnitt? Erledigt.

Profile sind in 8 Kategorien organisiert: Web & Social (YouTube, Instagram, TikTok, Facebook, X), Geräte (iPhone, iPad, Apple TV, Android, Spielkonsole), Video, Professionell (ProRes, DNxHR, CineForm und mehr), Streaming (HLS, DASH), Audio, Bilder und Erweitert. Wählen Sie eines aus, und alle passenden Einstellungen werden automatisch ausgefüllt — Codec, Bitrate, Qualität, Auflösung und mehr. Nach dem Anwenden können Sie alles weiter anpassen.

Wenn Sie immer wieder dieselben benutzerdefinierten Einstellungen nutzen, speichern Sie sie als eigenes Profil. Sie können eigene Profile erstellen, bearbeiten und löschen, und EncodeX merkt sich die zuletzt verwendeten fünf für den schnellen Zugriff.

## Nur den Ton aus einem Video holen

<ThemeImage light="/images/extract_audio.webp" dark="/images/extract_audio_dark.webp" alt="Audioextraktion" />

Eine Vorlesung, ein Podcast, ein Interview oder ein Konzert als Video gefunden — aber Sie wollen nur den Sound? Ziehen Sie das Video hinein, wählen Sie MP3 (oder ein anderes Audioformat) und erhalten eine Musikdatei zum Anhören überall.

Hat ein Video mehrere Tonspuren (z. B. verschiedene Sprachen), können Sie auswählen, welche behalten wird.

## Videos zuschneiden

<ThemeImage light="/images/cut_video.webp" dark="/images/cut_video_dark.webp" alt="Videoschnitt" />

Entfernen Sie die langweiligen Stellen. EncodeX zeigt das Video mit einer Zeitleiste darunter: Schieben Sie zwei Regler auf Anfang und Ende des gewünschten Teils, prüfen Sie die Vorschau und speichern.

Die Zeitleiste lässt sich vergrößern, um auf Sekundenbruchteile genau zu arbeiten — mit Vorschaubildern und Wellenformen für die exakte Stelle.

## Fotos verkleinern

<ThemeImage light="/images/image_compress.webp" dark="/images/image_compress_dark.webp" alt="Bildkomprimierung" />

Große Fotos sind wunderbar ... bis man sie verschicken muss. EncodeX verkleinert sie, sodass sie weniger wiegen und schneller hochladen — mit Live-Vorschau des Ergebnisses vor dem Speichern.

Unterstützte Formate: JPG, PNG, WebP, GIF, BMP, TIFF und mehr. Außerdem können Sie die versteckten Infos jedes Fotos ansehen (Kameraeinstellungen, Datum usw.).

## Videos drehen und seitliche Aufnahmen korrigieren

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Drehung und Spiegelung" />

Ein Video mit dem Handy falsch herum aufgenommen? EncodeX dreht Videos und Fotos um 90°, 180° oder 270° im Uhrzeigersinn und spiegelt sie horizontal oder vertikal — seitliche Clips, gespiegelte Selfies oder Hochformat-Videos fürs Querformat sind mit einem Klick korrigiert.

Im Stream-Copy-Modus wird die Drehung bei MP4-, MOV- oder MKV-Dateien als verlustfreie Metadaten gespeichert, ohne Neukodierung. In allen anderen Fällen (andere Formate, Spiegeln oder eine normale Konvertierung) werden die Frames neu kodiert. Die Drehung funktioniert auch in der Stapelverarbeitung.

## Videofilter

Über die Drehung hinaus enthält EncodeX 8 Videofilter-Voreinstellungen: Zuschneiden, Bildrate, Deinterlacing, Denoise, Schärfen, Farbe, Graustufen und Weichzeichnen. Für mehr Kontrolle können Sie auch eine eigene Filterkette schreiben.

## Viele Dateien gleichzeitig konvertieren

<ThemeImage light="/images/batch_process.webp" dark="/images/batch_process_dark.webp" alt="Stapelverarbeitung" />

50 Videos? Nicht einzeln konvertieren. Ziehen Sie alle in die Warteschlange — EncodeX arbeitet sie automatisch ab und zeigt den Fortschritt jeder Datei.

- Dateien während des Betriebs hinzufügen
- Pausieren, Fortsetzen oder Abbrechen jederzeit
- Liste per Ziehen neu sortieren
- Benachrichtigung am Ende — oder der Computer fährt herunter, schläft oder geht in den Ruhezustand, wenn die Warteschlange fertig ist

## Remux und Demux

Sie brauchen einen anderen Container, nicht eine andere Kodierung? **Remux** kopiert die vorhandenen Streams in einen neuen Container (zum Beispiel MP4 zu MKV) und kann Untertitel, zusätzliche Audiospuren, Coverbilder oder Kapitel hinzufügen. **Demux** geht den umgekehrten Weg: Es zieht einzelne Video-, Audio- oder Untertitel-Streams aus einer Datei heraus, mit optionaler Konvertierung für jeden einzelnen.

Sobald eine Eingabe gewählt ist, öffnen beide Seiten eine nebeneinander liegende `MediaPlayer`-Vorschau — zum Ziehen und Skalieren, mit einer Schließen-/Anzeigen-Umschaltung und einem Zurücksetzen des Kopfbereichs.

## Pipelines visuell bauen

Manche Aufgaben brauchen mehr als einen Schritt: Audio extrahieren, eine Passage schneiden, dann für das Web neu kodieren. Die **Workflows**-Seite bildet das als Graph ab — Eingabeknoten, die benötigten Operationen und einen Ausgabeknoten auf die Arbeitsfläche ziehen, verbinden und jeden Schritt mit denselben Einstellungen konfigurieren wie auf der jeweiligen Seite.

- **Acht Knotentypen** — Eingabe, Transcodieren, Audio extrahieren, Schneiden, Remux, Demux, Bild komprimieren, Ausgabe
- **Einstellungen pro Schritt** — jeder Knoten bietet die Optionen seiner eigenen Seite, inklusive Konvertierungsprofilen beim Transcodieren und einer Stream-Auswahl bei Remux und Demux
- **Eine Live-Run-Konsole** — Validierungshinweise, Fortschritt pro Knoten, Laufhistorie sowie Abbruch und erneutes Ausführen jederzeit
- **Gespeicherte Definitionen** — Pipelines in einer Bibliothek ablegen, die du duplizieren, löschen, importieren und als portables JSON exportieren kannst

## Copilot fragen

Die integrierte **Copilot**-Seite nimmt eine Anfrage in einfacher Sprache und macht daraus EncodeX-Aufgaben. Sie kann Konvertierungen, Remux, Demux, Audioextraktion, Bildkomprimierung und Videoschnitt einreihen und Medien analysieren, zusammenfassen oder übersetzen. Standardmäßig arbeitet sie offline mit einem eingebauten Regel-Router. Optional können Sie OpenAI, Anthropic, Gemini oder ein lokales Modell verbinden.

## Lassen Sie einen KI-Assistenten das Steuer übernehmen

EncodeX enthält einen integrierten **MCP-Server** — den offenen [Model Context Protocol](https://modelcontextprotocol.io)-Standard, der KI-Assistenten die Nutzung Ihrer Apps ermöglicht. Verbinden Sie Claude Desktop, Claude Code, Cursor, VS Code oder einen beliebigen MCP-kompatiblen Client und fragen Sie einfach in normaler Sprache: eine Datei konvertieren, Audio extrahieren, einen Ordner mit Fotos komprimieren oder einen Stapeljob prüfen.

Es gibt zwei Verbindungsmöglichkeiten:

- **Eigenständiger stdio-Server** — führen Sie `encodex --mcp` (oder `node dist/mcp/index.js`) aus. Ideal für Desktop-KI-Apps, die bei Bedarf einen Server starten.
- **Eingebetteter localhost-Server** — aktivieren Sie ihn in **Einstellungen → MCP-Server**, während die GUI läuft, und richten Sie Clients auf `http://127.0.0.1:8765/mcp`. Dieser Modus fügt Live-Warteschlange, Vorschau, Timeline, System- und Update-Tools auf Basis desselben Kerns hinzu.

Der eigenständige Server stellt **36 Werkzeuge** bereit; der eingebettete Server **42** (dieselben 36 plus 6 GUI-Werkzeuge). Beide bieten außerdem **3 Ressourcen** (Profile, Fähigkeiten, Codecs) und **4 Prompt-Vorlagen** (Video konvertieren, Audio extrahieren, Bild komprimieren, Stapelkonvertierung). Konvertierungen laufen asynchron, sodass ein Assistent einen langen Job starten und später wieder nachsehen kann.

### Privat und von Grund auf sicher

- Der eingebettete Server bindet nur an `127.0.0.1` — von anderen Computern ist er nie erreichbar.
- Cross-Origin-Anfragen werden abgelehnt, sofern sie nicht von der lokalen App stammen.
- Ein optionales Zugriffstoken kann festlegen, dass jede Anfrage authentifiziert werden muss.
- Ihre Medien werden niemals irgendwohin hochgeladen; alles läuft weiterhin auf Ihrem eigenen Rechner.

[Zur MCP-Server-Dokumentation →](/de/docs/cli#mcp-server-mode)

## In jede Datei hineinschauen

<ThemeImage light="/images/media_info.webp" dark="/images/media_info_dark.webp" alt="Medieninfos" />

Neugierig, was in einer Datei steckt? EncodeX erzählt es Ihnen in klaren Worten: Länge, Auflösung (z. B. 1080p), Größe, Bilder pro Sekunde, Audiokanäle und mehr. Praktisch, wenn eine Datei nicht abgespielt wird und Sie herausfinden wollen, warum.

## Tempo ohne Aufwand

Auf Computern mit einer unterstützten GPU erkennt EncodeX die verfügbaren Hardware-Encoder (NVIDIA NVENC, Intel Quick Sync, AMD AMF, Linux VAAPI oder Apple VideoToolbox) und nutzt sie für Video. Sie müssen nichts konfigurieren. Hardware-Encoding gilt nur für Video; reine Audiokonvertierungen laufen in Software.

## Passt sich Ihnen an

- **Heller oder dunkler Modus** — folgt Ihrem System oder wird manuell umgeschaltet
- **56 Locales** — Deutsch, Spanisch, Hindi, Chinesisch, Japanisch, Arabisch und Hebräisch (mit Rechts-nach-links-Oberfläche)
- **Tastenkürzel** — für alle, die lieber ohne Maus arbeiten
- **Bleibt aktuell** — EncodeX prüft GitHub Releases und meldet, wenn eine neue Version bereitsteht. Sie entscheiden, ob Sie sie herunterladen und installieren oder beim nächsten Neustart installieren. Updates werden nicht automatisch installiert.

## Privat von Grund auf

Alles läuft auf Ihrem eigenen Computer, und Ihre Dateien verlassen ihn nie. Es gibt keine Konten und keine Uploads. Fehlerberichte und Nutzungsanalysen sind standardmäßig aktiv, verwenden anonyme, kategoriale Ereignisse und lassen sich in den Einstellungen abschalten.

Dahinter steht nur noch PostHog — die alten Sentry- und Aptabase-Anbindungen wurden entfernt. Erfasst werden 138 Produktereignisse in 15 Gruppen, und sie enthalten niemals Medieninhalte, Dateinamen, Pfade oder Größen.

---

## Für Neugierige: unter der Haube

EncodeX arbeitet mit [FFmpeg](https://ffmpeg.org), dem erprobten Motor hinter vielen bekannten Apps — verpackt in eine freundliche Oberfläche. Technische Details:

- Hardware-Beschleunigung über NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox und Media Foundation
- Kommandozeilen-Oberfläche zur Automatisierung
- Verlustfreies Stream-Copy zum Wechseln des Containers ohne Neukodierung

Entwickler finden die [technische Dokumentation](/de/docs/architecture) und den Quellcode auf [GitHub](https://github.com/Sandeepv68/EncodeX).

<RelatedConversions slug="features" />
