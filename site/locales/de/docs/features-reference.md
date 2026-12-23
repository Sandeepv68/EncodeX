# Funktionen

<!-- drift: video-codecs=51 audio-codecs=27 pixel-formats=56 builtin-profiles=115 profile-categories=8 shortcuts=71 shortcut-sections=11 locales=56 locale-subtags=36 error-codes=29 copilot-operations=13 video-filter-presets=8 mcp-tools=36 mcp-registrations=37 mcp-gui-tools=6 -->

EncodeX ist ein plattformübergreifendes Multimedia-Konvertierungstool, das die Leistung von FFmpeg in eine moderne, intuitive Desktop-Oberfläche bringt. Gebaut mit Electron, React und TypeScript ermöglicht es, Medien zwischen Formaten zu konvertieren, Audio zu extrahieren, Videos zu schneiden und Bilder zu komprimieren — alles über eine aufgeräumte, reaktionsschnelle UI mit Batch-Warteschlange, visuellem Workflow-Editor, Hardwarebeschleunigung, CLI-Modus und vollständiger Internationalisierung.

## Neu in 1.0.0-beta.13

- **Workflows** — die Automations-Funktion wurde umbenannt und zu einem visuellen Pipeline-Editor neu gebaut: eine Knotenfläche mit acht Knotentypen, Eigenschaftsformulare je Knoten, die die eigenständigen Seiten nachbilden, eine Run-Konsole mit Fortschritt je Knoten sowie eine Bibliothek gespeicherter Definitionen mit Import/Export.
- **Workflows überall** — Remux, Demux, Schneiden, Transkodieren und Audioextraktion gibt es jetzt ebenfalls als Workflow-Knoten, mit denselben Standardwerten und Hilfen wie ihre Seiten.
- **Observability nur mit PostHog** — die Sentry- und Aptabase-Backends sind entfernt. Fehlererfassung, Feature-Flags, AI Observability und Anwendungslogs laufen alle über PostHog, und die Logs-Seite hat Volltextsuche, ein Audit-Panel und einen OpenTelemetry-Export erhalten.
- **Dashboard-Auffrischung** — das Dashboard erhält Credit-Card-*Erste-Schritte*-Blasen und eine rotierende Begrüßung.
- **Shortcut-Hilfe poliert** — der Shortcut-Hilfsdialog der App zeigt jetzt ein Symbol je Abschnitt.

## Neu in 1.0.0-beta.12

- **Globaler Ausgabeordner** — wählen Sie unter Einstellungen → Allgemein einen gemeinsamen Standardordner für alle Vorgänge. Standardmäßig ist dies `Videos\EncodeX` unter Windows und Linux bzw. `Movies/EncodeX` unter macOS. Der Ordner wird automatisch erstellt, wenn die Einstellung gespeichert wird oder er erstmals benötigt wird. Für jeden Vorgang kann weiterhin ein anderer Ordner festgelegt werden.
- **Einheitliche Vorschläge** — Ausgabepfade werden automatisch beim Konvertieren, Extrahieren von Audio, Komprimieren von Bildern, Schneiden von Videos, bei Remux, Demux, in der Batch-Warteschlange und bei MCP-Vorgängen ausgefüllt.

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

## Funktionsübersicht

### Medienkonvertierung

Konvertieren Sie zwischen Video-/Audioformaten mit granularer Kontrolle über Codecauswahl (51 Video-Codecs aus Software- und Hardware-Encoder-Familien, 27 Audio-Codecs), Bitrate, Ausgabeauflösung (mit optionaler Erhaltung des Seitenverhältnisses), Pixelformat (56 Formate gruppiert nach Bittiefe), Qualitätsstufe (qscale), Einbeziehung der Audiospur, Wahl des Transcoder-Kerns und Videofilter (8 vorkonfigurierte Vorlagen: Zuschneiden, Bildrate, Deinterlacing, Entrauschen, Schärfen, Farbe, Graustufen, Weichzeichnen). Mehrere Dateien können über die Batch-Warteschlange eingereiht werden (siehe unten).

### Medienrotation & Spiegelung

Drehen Sie Videos und Bilder um 90°, 180° oder 270° im Uhrzeigersinn und spiegeln Sie sie horizontal oder vertikal — auf der Konvertieren-Seite und in der Batch-Warteschlange (Transcodieren- und Bildkomprimierung-Panels sowie der Dialog für Job-Optionen). Die Drehung nutzt FFmpegs `transpose`-Filter (`transpose=1` bzw. `transpose=2,transpose=2` bzw. `transpose=2`), kombiniert mit `hflip`/`vflip` in einer einzigen `-vf`-Filterkette neben `scale`; Spiegelungen werden immer neu kodiert. Im Stream-Copy-Modus wird die Drehung verlustfrei als `-metadata:s:v rotate=N` gespeichert — nur für MP4/MOV/MKV-Ausgaben; andere Container und Bildausgaben nutzen immer den Pixel-Weg (Neukodierung). MP4/MOV/MKV-Ausgaben speichern die Drehung im Stream-Copy-Modus als verlustfreie Metadaten.

### Konvertierungsprofile

Wenden Sie vorkonfigurierte Encoding-Voreinstellungen an, um Konvertierungseinstellungen sofort auszufüllen. Profile kapseln eine vollständige Encoding-Konfiguration — Containerformat, Video-Codec, Audio-Codec, Bitrate, CRF/Qualität, Skalierung, Pixelformat und erweiterte FFmpeg-Argumente — sodass Sie nicht jede Einstellung manuell konfigurieren müssen.

- **115 eingebaute Profile** in 8 Kategorien: Web & Social (YouTube, Instagram, TikTok, Facebook, X), Geräte (Apple, Android, Spielkonsolen), Video-Codecs, Professionell (ProRes, DNxHD/HR, FFV1), Streaming (HLS, DASH), Audio, Bilder und Erweitert
- **Benutzerdefinierte Profile** — erstellen, bearbeiten und löschen Sie eigene Profile; im lokalen Speicher gespeichert
- **Zuletzt verwendet** — Schnellzugriff auf die letzten 5 angewendeten Profile
- **Kategoriefilter** — Profile nach Kategorie mit Icon-Badges durchsuchen
- **Batch-Unterstützung** — Profile auf einzelne Batch-Jobs oder die gesamte Warteschlange anwenden

Profile sind auf der Konvertieren-Seite und in der Batch-Warteschlange verfügbar. Das Auswählen eines Profils füllt automatisch alle relevanten Encoding-Felder aus, während manuelle Überschreibungen weiterhin möglich sind.

### Verlustfreies Kopieren

Stream-Kopie von Video- oder Audiospuren ohne Re-Encoding (`-c copy`). Nützlich für schnelle Containerwechsel, Remuxing oder wenn Qualitätserhaltung entscheidend ist.

### Remux & Demux

- **Remux** — ändern Sie den Container, während die Streams per Stream-Kopie übernommen werden (kein Re-Encoding), mit optionalem Stream-Mapping, hinzugefügten Untertiteln/Audio, Cover-Art, Kapitel-Import oder -Entfernung, Auswahl des Untertitel-Codecs und Audio-Sync-Offsets.
- **Demux** — extrahieren Sie jeden Video-, Audio- und Untertitelstream in eine eigene Datei, mit optionaler Konvertierung pro Stream-Art (Video-Container, Audio-Codec, Untertitelformat) und Videofiltern für neu kodierte Videos.

Beide Seiten — und die **Audioextraktion** — öffnen nach Auswahl einer Eingabe ein nebeneinander liegendes `MediaPlayer`-Vorschaupanel. Es hat Ziehen- und Größenänderungs-Griffe, einen Schließen-/Anzeigen-Schalter und einen Zurücksetzen des Kopfzeilen-Layouts.

### Copilot (KI-Assistent)

Die Copilot-Seite plant anhand eines natürlichsprachlichen Ziels die Arbeit an Dateien und Ordnern. Sie unterstützt 13 Operationen: sechs über die Warteschlange (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) und sieben schreibgeschützte Medienanalyse-Operationen (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`). Pläne können von der deterministischen Offline-Engine `rules` (Standard) oder von OpenAI, Anthropic, Gemini oder einer lokalen Laufzeit erzeugt werden. Das Übernehmen eines Plans nutzt die Batch-Warteschlange; API-Schlüssel werden an den Hauptprozess gesendet, vor der Speicherung verschlüsselt und niemals an den Renderer zurückgegeben; die Einstellungen zeigen nur an, ob ein Schlüssel vorhanden ist, sowie einen maskierten Hinweis.

### Hardwarebeschleunigung

Hardwarebeschleunigtes Encoding mit automatischer Erkennung verfügbarer Encoder-Familien. Unterstützt NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox und Microsoft Media Foundation Encoder. Beschleunigung kann ein-/ausgeschaltet werden, mit einem Modus-Wähler — `auto` fügt die passenden FFmpeg-`-hwaccel`-Flags für die gewählte Hardware-Encoder-Familie hinzu, `encode` verlässt sich auf die eigene Beschleunigung des Encoders — und einem Encoder-Typfilter (`auto` / `hardware` / `software`), der die Video-Codec-Auswahl auf alle, nur GPU- oder nur CPU-Encoder einschränkt. Verfügbare Encoder werden zur Laufzeit vom gebündelten FFmpeg-Binary erkannt und die Codec-Auswahllisten auf das gefiltert, was der Binary tatsächlich bietet.

### Medieninformationen

Analysieren Sie Mediendateien und prüfen Sie detaillierte Informationen pro Stream: Codec, Profil, Level, Auflösung, Anzeigeseitenverhältnis, Pixelformat, Bittiefe, Color Range/Space/Transfer/Primaries, Bildrate, Bitrate, Samplerate, Sampleformat, Kanalanzahl/-layout, Dauer, Startzeit, Frame-Anzahl, Sprache und Tags. Funktioniert mit Video-, Audio- und Untertitelstreams.

### Bildkomprimierung

Komprimieren Sie Bilder (JPEG, PNG, WebP, BMP, GIF, TIFF, PPM, PGM, PBM) mit konfigurierbarer Qualitätsstufe und Auflösungsskalierung über die Bildcodecs von FFmpeg. Enthält eine Live-Vorschau, eine Dateigrößenanzeige und — für JPEG/PNG/WebP-Eingaben — ein vollständiges EXIF-Metadaten-Panel mit RGB- und Luma-Histogrammen.

### Audioextraktion

Extrahieren Sie Audiospuren aus Videodateien. Ausgabe als AAC, MP3, AC3, FLAC, WAV, Vorbis, Opus, ALAC oder einen der 27 unterstützten Audio-Codecs. Der Quell-Audiostream ist wählbar, wenn mehrere Spuren vorhanden sind.

### Videoschnitt

Vorschau und Schnitt von Videosegmenten mit bildgenauer Auswahl von Start-/Endzeit oder Dauer. Enthält einen integrierten Player, der Videoframes (über eine FFmpeg-rawvideo-Pipe in ein HTML-Canvas-Element) und Audio (über eine separate S16LE-PCM-Pipe, zu Float konvertiert und in die Web Audio API eingespeist) im Gleichschritt dekodiert, mit einer zoombaren Mehrspur-Timeline: Video-Thumbnail-Montage, Audio-Wellenform, Behalten/Abdimmen-Bereichsschattierung, Drag-to-Trim-Griffe und scrub-barem Abspielkopf.

### Batch-Warteschlange

Verarbeiten Sie mehrere Dateien mit konfigurierbaren Operationen (Transkodierung, Audioextraktion, Bildkomprimierung). Jobs werden über einen Prüfdialog hinzugefügt, in dem Ausgabenamen und Optionen angepasst werden können, bevor sie in die Warteschlange gelangen.

- **Parallele Verarbeitung** — bis zu 4 Jobs gleichzeitig (`MAX_QUEUE_CONCURRENCY = 4`); das Konkurrenzlimit ist zur Laufzeit konfigurierbar und wird persistiert.
- **Warteschlangen-Lebenszyklus** — die gesamte Warteschlange starten, pausieren und fortsetzen; alles abbrechen; fertige/fehlgeschlagene Jobs löschen; einzelne Jobs entfernen.
- **Umsortierung** — Drag-and-Drop-Umsortierung wartender Jobs (mit Drop-Bereich), gestützt durch einen `QUEUE_MOVE_TO`-Kanal, der die neue Position des Jobs meldet.
- **Job-Bearbeitung** — Optionen (und optional den Ausgabepfad) eines jeden wartenden Jobs vor dem Start ersetzen (`QUEUE_UPDATE_OPTIONS`).
- **Export / Import** — Warteschlange in eine JSON-Datei speichern und später wieder importieren (`QUEUE_EXPORT` / `QUEUE_IMPORT`), validiert mit einem eigenen Fehlercode `INVALID_QUEUE_FILE`.
- **Persistenz** — der Warteschlangen-Snapshot (Jobs + Konkurrenz) wird dauerhaft in `queue-state.json` im User-Data-Verzeichnis gespeichert und beim Start wiederhergestellt.
- **Statusfilter** — Jobliste filtern nach queued / running / done / failed, plus fokussierbares Suchfeld.
- **When-done-Power-Aktionen** — optional den Rechner herunterfahren, in Standby versetzen oder in Ruhezustand schicken, wenn die Warteschlange leer ist (`shutdown`, `pmset` oder `systemctl` je Plattform; Windows respektiert ein Force-Close-Flag).
- **Live-Feedback** — Echtzeit-Fortschritt pro Job (Prozent, Zeit, Speed, ETA) via IPC gestreamt, Fehlerbehandlung pro Job und ein Nav-Zähler-Badge für offene Arbeit.

### Workflows

Die **Workflows**-Seite (`/workflows`) ist ein visueller Pipeline-Editor. Bauen Sie einen Graphen von Medienoperationen auf der Fläche und führen Sie ihn als einen einzelnen Job aus, mit Fortschritt je Knoten. Sie ersetzt das frühere Feature *Automations*, und das frühere *Stage*-Konzept ist verschwunden — ein Workflow ist jetzt ein einfacher Graph aus Knoten und Kanten.

- **Editor mit drei Bereichen** — eine Knotenbibliothek (einklappbar, mit vertikaler oder horizontaler Anordnung), eine React-Flow-Fläche (Mini-Karte, Zoom-Steuerung, Kanten per Ziehen, Run-Statusringe je Knoten) und ein Detail-Dock mit den Tabs **Console** und **Inspector**. Dazu kommen eine Schublade mit den gespeicherten Definitionen und eine Werkzeugleiste (neu, Bibliothek, speichern, speichern unter, duplizieren, löschen, importieren, exportieren, Eingabe wählen, Einstellungen, ausführen, abbrechen).
- **Acht Knotentypen** — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output`.
- **Eigenschaftsformulare je Knoten** — jeder Operationsknoten bietet Bedienelemente, die seine eigenständige Seite nachbilden (Konvertieren, Audioextraktion, Videoschnitt, Remux, Demux, Bildkomprimierung), inklusive Profilauswahl beim Transcode-Knoten und einer Quellstream-Auswahl bei Remux-/Demux-Knoten (eine Tabelle mit Kontrollkästchen, die auf ein rohes `-map`-Feld zurückfällt).
- **Validierung** — 14 Problemcodes decken leere Graphen, fehlende Ein-/Ausgabe, doppelte IDs, Zyklen, getrennte Knoten, unpassende Medientypen, nicht verfügbare Backends, ungültige Referenzen und fehlende Optionen ab.
- **Ausführung** — die Schritte laufen nacheinander, jeder liest die Ausgabe des vorherigen; Konfliktstrategie (überschreiben / eindeutiges Suffix / nachfragen), Temp-Verzeichnis-Modus (App-Daten oder System-Temp), *Zwischendateien behalten* und der Abbruch sind konfigurierbar, und beendete Läufe werden in der Historie mit der Familie `workflow` vermerkt.
- **Gespeicherte Definitionen** — sie liegen in `workflows/definitions.json` (mit einer `.bak`-Geschwisterdatei) und lassen sich duplizieren, löschen, importieren und als portables JSON exportieren. Für jede Nutzlast gelten Grenzen: 100 Workflows, 200 Knoten, 500 Kanten und 4 MiB pro Datei.
- **Hinter einem Feature-Flag** — die Seite ist durch das PostHog-Flag `workflows_page` geschaltet; Route, Navigationseintrag und Dashboard-Karten folgen ihm.

### Mehrere Transcoder-Kerne

- **FFmpeg-API** — fluent-ffmpeg Node.js-Bindings mit programmatischen Progress-Events
- **FFmpeg-CLI** — direkter CLI-Aufruf über Kindprozess, keine nativen Bindings nötig
- **BMF-Framework** — BMF-CLI-Tools für fortgeschrittene Pipeline-Szenarien (erfordert separate Installation)

### Einstellungen

Eigene Einstellungsseite für Thema, Hardwarebeschleunigung (an/aus, Modus, Encoder-Typ), Fenster immer im Vordergrund, Autostart, Batch-Konkurrenz und die When-done-Power-Aktion. Präferenzen persistieren im `localStorage` und greifen beim Start.

### MCP Server {#mcp-server}

EncodeX kann als [Model Context Protocol](https://modelcontextprotocol.io)-Server fungieren, sodass KI-Assistenten und Automatisierungs-Clients EncodeX direkt bedienen können. Es stehen zwei Oberflächen zur Verfügung:

- **Eigenständiger stdio-Server** — gestartet mit `encodex --mcp` (oder `node dist/mcp/index.js`); spricht JSON-RPC über stdio, wobei stdout für Protokollnachrichten reserviert ist. Dies ist der Modus, den MCP-Hosts verwenden, die einen Serverprozess starten.
- **Eingebetteter HTTP-Server** — ein optionaler Streamable-HTTP-Endpunkt unter `http://127.0.0.1:8765/mcp`, der bei laufender GUI über **Einstellungen → MCP Server** aktiviert wird. Er teilt sich denselben Tool-Kern und die Aufgabenwarteschlange der laufenden App.

Die stdio-Oberfläche stellt 36 modellseitig sichtbare Tools bereit (37 Registrierungen, einschließlich des nur app-internen `commit_operation`); die eingebettete HTTP-Oberfläche fügt 6 GUI-Paritäts-Tools hinzu (`get_queue_state`, `cancel_all_jobs`, `get_timeline`, `extract_preview`, `get_system_info`, `check_for_updates`), insgesamt 42 modellseitig sichtbare Tools (43 Registrierungen). Beide Oberflächen bieten 3 Ressourcen (`encodex://profiles`, `encodex://capabilities`, `encodex://codecs`) und 4 Prompt-Vorlagen (`convert-video`, `extract-audio`, `compress-image`, `batch-convert`). Konvertierungen laufen asynchron: Job starten und anschließend `get_job` oder `list_jobs` für Fortschritt und Ergebnisse abfragen.

Der eingebettete Server bindet nur an Loopback, validiert den `Origin`-Header, unterstützt ein optionales Bearer-Token (in konstanter Zeit verglichen) und akzeptiert auf `/mcp` ausschließlich `GET`, `POST` und `DELETE`. Alle Sitzungen werden beim Stoppen des Servers oder beim Beenden der App zwangsgeschlossen. MCP-Einstellungen (aktiviert, Port, Token) persistieren in `mcp-settings.json` im Benutzerdatenverzeichnis.

### Tastaturkürzel

Ein zentrales Shortcut-Register (`src/renderer/constants/shortcuts.ts`) definiert 71 Kürzel in elf Bereichen (global, convert, media info, image compress, audio extract, video cut, remux, demux, batch queue, logs, dashboard). Highlights:

- `Ctrl+/` — Shortcut-Hilfsdialog öffnen
- `Alt+0`…`Alt+9` — direkt zu einer Seite springen (inkl. Remux auf `Alt+0`)
- `Ctrl+O` / `Ctrl+Shift+S` / `Ctrl+Enter` — Eingabe wählen / Ausgabe wählen / Job starten (konsistent auf allen Seiten)
- `Ctrl+Shift+P` / `Ctrl+Shift+C` — aktiven Job pausieren / abbrechen
- Batch-Warteschlange: `Ctrl+E` Export, `Ctrl+I` Import, `1`–`5` Statusfilter, `F` Suche fokussieren
- Logs: `Ctrl+L` leeren, `Ctrl+Shift+D` herunterladen
- Remux / Demux: Eingabe wählen und starten, dieselben Chords wie auf den anderen Seiten
- Video-Cut-Player: `Leertaste` Play/Pause, `M` stumm, Pfeiltasten zum Spulen

Chords werden über `event.code` gematcht und funktionieren daher unabhängig vom Tastaturlayout. Tooltips beziehen ihren Hinweistext aus demselben Register, und der Hilfsdialog der App gruppiert die Kürzel nach Bereich mit einem Symbol je Bereich.

### Aktivitäts-Blips & Job-Popover

Während eine Konvertierung, Audioextraktion oder ein Videoschnitt läuft, erscheint ein blinkender Blip auf der entsprechenden Navigationszeile; die Batch-Queue-Zeile zeigt einen Live-Zähler offener Jobs. Beim Hover (oder Tastaturfokus) öffnet sich ein am Blip verankerter Popover mit Jobtitel, lokalisiertem Status (inkl. Pausenzustand und Parallelitäts-Badge), Thumbnail der Quelldatei, Dateiname und Live-Fortschrittsbalken — plus einem Stapel Thumbnails wartender Jobs, während ein Batch voranschreitet. Der Popover nutzt einen weichen Schatten und sein Pfeil zeigt auf den Blip.

### Schließen-Bestätigung

Das Schließen des Fensters bei aktiven Jobs führt durch einen Bestätigungsfluss: Der Hauptprozess fragt beim Renderer nach (`WINDOW_CLOSE_REQUESTED`), der einen Dialog mit laufender Arbeit zeigt, bevor das Schließen bestätigt wird (`WINDOW_CONFIRM_CLOSE`). Beim Boot wird ein Splash gezeigt, während das Hauptfenster lädt.

### Dashboard

Eine Landingpage mit Schnellaktions-Kacheln für jedes Werkzeug (Zifferntasten `1`–`6` springen direkt hin) und saisonalem Easter-Egg-Branding (siehe unten). Das Dashboard trägt außerdem Credit-Card-*Erste-Schritte*-Blasen — ein flacher Blasen-Hintergrund mit drei großen Kreisen in Akzentfarbe —, die neue Nutzer durch die Kernwerkzeuge führen, sowie eine rotierende Begrüßung, die durch fünf zufällige Locales wandert, mit weicher Überblendung endet und sich auf der Sprache des Nutzers einpendelt (einmal pro App-Start).

### Easter Eggs

An Festtagen tauscht das Dashboard das Standard-App-Logo gegen Feiertagsmotive — Weihnachten, Halloween, Neujahr, 4. Juli, Ostern, Diwali und Holi. Jedes Fest ist in einem 7-Tage-Fenster um sein Datum aktiv; Diwali und Holi folgen dem hind lunisolaren Kalender über kuratierte Daten (2026–2035) mit astronomischer Fallback-Berechnung für andere Jahre.

### Logs

Die **Logs**-Seite (`/logs`) aggregiert Konsolenausgaben aus Haupt- und Renderer-Prozess über IPC. Sie unterstützt Levelfilterung (DEBUG/INFO/WARN/ERROR), Volltextsuche, Leeren und den Export der gefilterten Einträge als `.txt`-Datei. Die Seite lässt sich in ein eigenes Fenster abtrennen, das weiter streamt, während das Hauptfenster beschäftigt ist, und zeigt die neuesten Audit-Einträge neben dem Log-Strom. Tastenkürzel: `Ctrl+L` leert, `Ctrl+Shift+D` lädt den gefilterten Log herunter und `F` fokussiert das Suchfeld.

Einträge sind `{ timestamp, level, text, source, seq }` und liegen in einem Ring im Arbeitsspeicher mit den 2000 neuesten Einträgen — auf die Festplatte wird nichts geschrieben, außer der Nutzer exportiert. Die Umsetzung liegt in `src/main/logs/log-hub.ts`, `src/main/logs/logs-window.ts` und `src/renderer/logs/detached.ts`.

### Fehlerüberwachung

PostHog-gestützte Fehlererfassung mit nutzerkontrollierter Zustimmung in den Einstellungen. Unbehandelte Ausnahmen und nicht abgefangte Promise-Ablehnungen werden in beiden Prozessen erfasst, Renderer-Fehler werden über den Kanal `analytics-capture-exception` weitergeleitet, und die Ausgabe von `Logger.error()` fließt in denselben Strom.

PostHog ist die einzige Backend-Implementierung: Die Sentry- und Aptabase-Backends sind verschwunden, ebenso die `MONITORING_*`-IPC-Kanäle, die Datei `userData/monitoring-consent.json` sowie die Umgebungsvariablen `SENTRY_*` / `APTABASE_*`. Ausnahmemeldungen (`captureException`), AI Observability, Feature-Flags und ein OpenTelemetry-OTLP-Logexport laufen sämtlich über PostHog.

### Nutzungsstatistiken

Anbieterunabhängige, rein kategorische Nutzungsstatistiken (PostHog), die vom selben Zustimmungs-Schalter in den Einstellungen gesteuert werden wie die Fehlererfassung. 138 Ereignisse in 15 Gruppen; Ereignisse enthalten niemals Medieninhalte, Dateinamen, Pfade oder Größen. Ein gruppenweiser Emissions-Gate (`ANALYTICS_GROUPS`) und das entfernte Flag `analytics_group_gate` können laute Gruppen ohne Release stumm schalten. AI Observability bleibt Metadaten-only, solange `POSTHOG_AI_CAPTURE_CONTENT=true` nicht ausdrücklich gesetzt ist. Insgesamt gibt es zwei Feature-Flags: `workflows_page` und `analytics_group_gate`.

### Benachrichtigungen

Toast-Benachrichtigungen (success/info/warning/error) mit konfigurierbarer Dauer für nicht-blockierendes Feedback, über der globalen Error-Snackbar geschichtet.

### Eigenes Fensterrahmen-Design

Rahmenloses Anwendungsfenster mit benutzerdefinierter Titelleiste mit Minimieren / Maximieren-Umschalter / Schließen-Steuerelementen, ziehbarer Region und Always-on-top-Unterstützung. Während das Hauptfenster lädt, wird ein nicht-interaktiver Splash gezeigt.

### Dark/Light-Theme

Systembewusste Theme-Erkennung mit manueller Umschaltung. Die Theme-Präferenz persistiert im `localStorage` (Schlüssel `encodex-theme`).

### RTL-Unterstützung

Rechts-nach-links-Layout für arabische und hebräische Locales (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`). Die Richtung wechselt beim Sprachwechsel automatisch über ein Emotion-RTL-Style-Plugin.

### Internationalisierung

56 Locales (36 Sprach-Basissubtags):

| Sprache     | Locales                                    |
| ----------- | ------------------------------------------ |
| Englisch    | `en-US`, `en-GB`, `en-IN`, `en-CA`, `en-AU`, `en-SG`, `en-ZA`, `en-NZ`, `en-IE` |
| Spanisch    | `es-ES`, `es-MX`, `es-AR`, `es-CL`         |
| Französisch | `fr-FR`, `fr-CA`, `fr-BE`                  |
| Hindi       | `hi-IN`                                    |
| Deutsch     | `de-DE`, `de-BE`                           |
| Italienisch | `it-IT`                                    |
| Niederländisch | `nl-NL`, `nl-BE`                        |
| Schwedisch  | `sv-SE`                                    |
| Norwegisch  | `nb-NO`                                    |
| Portugiesisch | `pt-BR`, `pt-PT`                         |
| Ukrainisch  | `uk-UA`                                    |
| Russisch    | `ru-RU`                                    |
| Polnisch    | `pl-PL`                                    |
| Thailändisch | `th-TH`                                   |
| Sinhala     | `si-LK`                                    |
| Mongolisch  | `mn-MN`                                    |
| Malaiisch   | `ms-MY`, `ms-SG`                           |
| Chinesisch  | `zh-SG`, `zh-TW`                           |
| Japanisch   | `ja-JP`                                    |
| Koreanisch  | `ko-KR`                                    |
| Indonesisch | `id-ID`                                    |
| Filipino    | `fil-PH`, `tl-PH`                          |
| Afrikaans   | `af-ZA`                                    |
| Hebräisch   | `he-IL`                                    |
| Arabisch    | `ar-SA`, `ar-AE`, `ar-JO`                  |
| Nepalesisch | `ne-NP`                                    |
| Khmer       | `km-KH`                                    |
| Vietnamesisch | `vi-VN`                                  |
| Laotisch    | `lo-LA`                                    |
| Maori       | `mi-NZ`                                    |
| Isländisch  | `is-IS`                                    |
| Grönländisch | `kl-GL`                                   |
| Irisch      | `ga-IE`                                    |
| Finnisch    | `fi-FI`                                    |
| Dänisch     | `da-DK`                                    |

### Integrierte Updates

Eigenes Update-Management, das GitHub Releases auf neue Versionen prüft, den Nutzer über Verfügbarkeit informiert, den plattformspezifischen Installer (`.exe` / `.dmg` / `.AppImage`) in der App mit Echtzeit-Fortschritt herunterlädt und dem Nutzer erlaubt, sofort zu installieren oder die Installation für den nächsten Neustart zu planen. Der Versionsvergleich folgt der Semver-Priorität einschließlich Pre-Release-Identifiers; Build-Metadaten werden ignoriert. Falls GitHub einen SHA-256- oder SHA-512-Asset-Digest veröffentlicht, wird der Download dagegen verifiziert. Es gibt keine Codesignierung/Notarisierung, und Updates werden niemals automatisch installiert. Der Update-Fluss ist vollständig in die About-Seite integriert, mit „Nach Updates suchen“-Button und einem globalen Dialog.

### Fehlerbehandlung

Strukturiertes Fehlersystem mit 29 typisierten Codes (`ErrorCode`), lokalisierten Benutzermeldungen, globaler Error-Snackbar, Inline-Error-Bannern, Toast-Benachrichtigungen, verschachtelten React-Error-Boundaries und einer App-internen Fehlerhistorie (Limit 50). Alle Fehler werden über `formatError()` normalisiert und über IPC propagiert.

### MCP Apps und lokale Modelle

- **Interaktive Ansichten (MCP Apps)**: 11 eigenständige `ui://`-Ansichten (Warteschlange, Auftrag, Medieninfo, Konvertierung, Bestätigung, Inspektor, Plan, Labor, Fehler, Stapel, Workflow). Ändernde Werkzeuge liefern zuerst einen Vorschlag; die Arbeit läuft erst nach ausdrücklicher Bestätigung.
- **Lokale Modell-Laufzeit**: lokaler Anbieter (`src/mcp/local-model-client.ts`, `ENCODEX_LOCAL_MODEL_URL`, `ENCODEX_LOCAL_MODEL_MODEL`), Sprache-zu-Text (`src/mcp/stt-engine.ts`, `ENCODEX_WHISPER_BIN`, `ENCODEX_WHISPER_MODEL`) und Übersetzung (`src/mcp/translate-engine.ts`) arbeiten auf dem Gerät; ohne konfigurierte Engine melden sie typisierte Fehler (`TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`).
- **Größenschätzung**: `src/shared/estimate.ts` schätzt die Ausgabegröße vor der Konvertierung - eine experimentelle grobe Obergrenze, die stets als Schätzung gekennzeichnet ist.
- **Audit-Protokoll**: Jeder mutierende Vorgang (Konvertierungen, Änderungen an der Warteschlange, Planfreigaben) schreibt strukturierte Einträge über `src/shared/audit.ts` und den IPC-Kanal `audit-entry`.


## Unterstützte Medienformate

### Video-Codecs (51)

| Gruppe                     | Codecs                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Software (28)**          | H.264 (libx264, libx264rgb), H.265/HEVC (libx265, Kvazaar), VP8 (libvpx), VP9 (libvpx-vp9), AV1 (libaom-av1, SVT-AV1, rav1e), MPEG-4 (libxvid, mpeg4), MPEG-1, MPEG-2, Theora, JPEG 2000 (libopenjpeg), WebP (libwebp, libwebp_anim), ProRes (prores, prores_ks), Huffyuv, FFV1, Ut Video, MJPEG, PNG, TIFF, VC-2, AVS (libxavs, libxavs2) |
| **NVIDIA NVENC (3)**       | H.264 (h264_nvenc), H.265 (hevc_nvenc), AV1 (av1_nvenc)                                                                                                                                                                                                                                                                                    |
| **Intel QSV (5)**          | H.264, H.265, MPEG-2, VP9, AV1                                                                                                                                                                                                                                                                                                             |
| **AMD AMF (3)**            | H.264, H.265, AV1                                                                                                                                                                                                                                                                                                                          |
| **VAAPI (6)**              | H.264, H.265, MJPEG, VP8, VP9, AV1                                                                                                                                                                                                                                                                                                         |
| **Apple VideoToolbox (4)** | H.264, H.265, ProRes, VP9                                                                                                                                                                                                                                                                                                                  |
| **Media Foundation (2)**   | H.264, H.265                                                                                                                                                                                                                                                                                                                               |

### Audio-Codecs (27)

| Gruppe            | Codecs                                                    |
| ----------------- | --------------------------------------------------------- |
| **AAC/MPEG**      | AAC (nativ, FDK), MP3 (LAME, libshine), MP2 (libtwolame)  |
| **Dolby**         | AC-3, E-AC-3, TrueHD, DTS, MLP                            |
| **Verlustfrei**   | FLAC, ALAC, WavPack                                       |
| **Streaming**     | Vorbis, Opus, Speex, AMR-WB                               |
| **PCM**           | s16le, s24le, f32le, s16be, u8, A-law, Mu-law             |
| **Windows Media** | WMA v1, WMA v2                                            |
| **Sonstige**      | ADPCM IMA (WAV)                                           |

### Pixelformate (56)

| Gruppe               | Formate                                                                                |
| ------------------- | -------------------------------------------------------------------------------------- |
| **YUV 8-bit**       | yuv420p, yuv422p, yuv444p, yuv410p, yuv411p, yuv440p, yuvj420p, yuvj422p, yuvj444p     |
| **YUV 10-bit**      | yuv420p10le, yuv422p10le, yuv444p10le                                                  |
| **YUV 12-bit**      | yuv420p12le, yuv422p12le, yuv444p12le                                                  |
| **YUV 16-bit**      | yuv420p16le, yuv444p16le                                                               |
| **YUV semi-planar** | nv12, nv21, nv16, nv20le                                                               |
| **YUV mit Alpha**   | yuva420p, yuva422p, yuva444p, yuva420p10le, yuva444p10le, yuva444p16le                 |
| **RGB gepackt**     | rgb24, bgr24, rgb0, bgr0, rgba, bgra, argb, abgr, rgb48le, bgr48le, rgba64le, bgra64le |
| **RGB planar**      | gbrp, gbrp10le, gbrp12le, gbrp16le, gbrap, gbrap10le, gbrap16le                        |
| **Monochrom**       | gray, gray10le, gray12le, gray16le, grayf32le, ya8, ya16le                             |
| **HDR**             | p010le, p016le, x2rgb10le                                                              |

### Eingabedateiendungen

| Kategorie | Endungen                                                                                                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Video    | `mp4`, `m4v`, `avi`, `mkv`, `mov`, `qt`, `flv`, `f4v`, `wmv`, `asf`, `webm`, `3gp`, `3g2`, `mpg`, `mpeg`, `mts`, `m2ts`, `ts`, `mxf`, `ogv`, `ogg`, `vob`, `divx`, `dv`, `rm`, `rmvb`, `h264`, `h265`, `hevc` |
| Audio    | `mp3`, `aac`, `wav`, `flac`, `ogg`, `opus`, `m4a`, `wma`, `alac`, `aiff`, `aif`, `au`, `caf`, `pcm`, `mid`, `midi`                                                                                            |
| Bild     | `jpg`, `jpeg`, `png`, `webp`, `bmp`, `gif`, `tiff`, `tif`, `svg`, `ico`, `heic`, `heif`, `avif`, `ppm`, `pgm`, `pbm`, `xbm`                                                                                   |
| Untertitel | `srt`, `ass`, `ssa`, `vtt`, `sub`, `idx`, `smi`                                                                                                                                                             |

## Validierungs-Utilities

| Funktion                     | Beschreibung                | Akzeptierte Formate                                   |
| ---------------------------- | --------------------------- | ----------------------------------------------------- |
| `isValidTime(value)`         | Validiert Zeitzeichenketten | `HH:MM:SS`, `HH:MM:SS.mmm`, Sekunden als Zahl         |
| `isValidScale(value)`        | Validiert Auflösung/Skalierung | `WxH`, `W:H`, Prozent `1%`–`999%`, positive Zahl   |
| `isValidBitrate(value)`      | Validiert Bitrate-Zeichenketten | z. B. `128k`, `1M`, `2000K`                       |
| `isInRange(value, min, max)` | Prüft numerischen Bereich   | Jede endliche Zahl                                    |

## Transcoder-Konstanten

| Konstante                                         | Wert                                                                                                                                                               |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TRANSCODER_TYPES`                                | `['FFMPEG', 'FFTOOL', 'BMF']`                                                                                                                                     |
| `TRANSCODER_LABELS`                               | `{ FFMPEG: 'FFmpeg (API)', FFTOOL: 'FFmpeg (CLI)', BMF: 'BMF Framework' }`                                                                                        |
| `FFMPEG_FLAGS`                                    | `-c`, `-vcodec`, `-acodec`, `-b:v`, `-b:a`, `-qscale:v`, `-vf`, `-pix_fmt`, `-color_range`, `-ss`, `-to`, `-t`, `-y`, `-i`, `-an`, `-sn`, `-dn`, `-re`, `-copyts` |
| `FFPROBE_FLAGS`                                   | `-v quiet -print_format json -show_format -show_streams`                                                                                                          |
| `TRANSCODER_COMMANDS`                             | `bmf_ffmpeg`, `bmf_ffprobe`, `ffmpeg`, `ffprobe`                                                                                                                  |
| `TRANSCODER_DEFAULTS.PROGRESS_INTERVAL_MS`        | `500`                                                                                                                                                             |
| `TRANSCODER_DEFAULTS.PLAYER_DEFAULT_WIDTH/HEIGHT` | `640` / `360`                                                                                                                                                     |
| `TRANSCODER_DEFAULTS.PLAYER_FPS_CAP`              | `30`                                                                                                                                                              |
| `TRANSCODER_DEFAULTS.FFPROBE_TIMEOUT_MS`          | `30000`                                                                                                                                                           |
| `CONVERSION_DEFAULTS.VIDEO_CODEC`                 | `libx264`                                                                                                                                                         |
| `CONVERSION_DEFAULTS.AUDIO_CODEC`                 | `aac`                                                                                                                                                             |
| `CONVERSION_DEFAULTS.QSCALE`                      | `23`                                                                                                                                                              |
| `CONVERSION_DEFAULTS.PIXEL_FORMAT`                | `yuv420p`                                                                                                                                                         |
| `CONVERSION_DEFAULTS.SCALE`                       | `1920x1080`                                                                                                                                                       |
| `CONVERSION_DEFAULTS.VIDEO_BITRATE`               | `2000k`                                                                                                                                                           |
| `CONVERSION_DEFAULTS.AUDIO_BITRATE`               | `192k`                                                                                                                                                            |
| `QSCALE_RANGE.MIN/MAX`                            | `1` / `31`                                                                                                                                                        |
