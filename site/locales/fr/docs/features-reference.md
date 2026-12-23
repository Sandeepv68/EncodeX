# Fonctionnalités

<!-- drift: video-codecs=51 audio-codecs=27 pixel-formats=56 builtin-profiles=115 profile-categories=8 shortcuts=71 shortcut-sections=11 locales=56 locale-subtags=36 error-codes=29 copilot-operations=13 video-filter-presets=8 mcp-tools=36 mcp-registrations=37 mcp-gui-tools=6 -->

EncodeX est un outil multimédia de conversion multiplateforme qui met la puissance de FFmpeg dans une interface bureau moderne et intuitive. Construit avec Electron, React et TypeScript, il permet de convertir des médias entre formats, d'extraire l'audio, de découper des vidéos et de compresser des images — le tout via une UI propre et réactive avec une file par lots, un éditeur visuel de flux de travail, l'accélération matérielle, un mode CLI et une internationalisation complète.

## Nouveautés de 1.0.0-beta.13

- **Flux de travail** — la fonctionnalité Automatisations est renommée et reconstruite sous forme d'éditeur visuel de pipelines : un canevas de nœuds avec huit types de nœuds, des formulaires de propriétés par nœud qui reprennent les pages dédiées, une console d'exécution avec progression par nœud et une bibliothèque de définitions enregistrées avec import/export.
- **Flux de travail partout** — Remux, Demux, Découpe, Transcodage et Extraction audio existent désormais aussi comme nœuds de flux de travail, avec les mêmes valeurs par défaut et les mêmes aides que leurs pages.
- **Observabilité PostHog uniquement** — les backends Sentry et Aptabase sont supprimés. La capture d'erreurs, les feature flags, AI Observability et les journaux de l'application passent tous par PostHog, et la page Journaux a gagné une recherche, un panneau d'audit et une exportation OpenTelemetry.
- **Tableau de bord rafraîchi** — le tableau de bord gagne des bulles *premiers pas* façon carte de crédit et un message de bienvenue rotatif.
- **Aide des raccourcis soignée** — le dialogue de raccourcis de l'application affiche maintenant une icône par section.

## Nouveautés de 1.0.0-beta.12

- **Dossier de sortie global** — choisissez un dossier par défaut commun à toutes les opérations dans Paramètres → Général. Il pointe initialement vers `Videos\EncodeX` sous Windows et Linux, ou `Movies/EncodeX` sous macOS, et est créé automatiquement lors de l'enregistrement du paramètre ou à sa première utilisation. Chaque opération peut toujours utiliser un autre dossier.
- **Suggestions cohérentes** — les chemins de sortie sont renseignés automatiquement dans Conversion, Extraction audio, Compression d'images, Découpe vidéo, Remux, Demux, la file d'attente par lots et les opérations MCP.

## Nouveautés de 1.0.0-beta.10

- **Correctif du gestionnaire de mises à jour** — le répertoire de cache des mises à jour est désormais créé avant le téléchargement, afin que les mises à jour ne échouent plus avec `ENOENT` sous Windows.

## Nouveautés de 1.0.0-beta.9

- **Déploiement de PostHog** — les événements produit, les pages vues, les exceptions et les journaux passent désormais par le pipeline analytics soumis au consentement.
- **Portail production uniquement** — tableaux de bord, insights, cohortes, replays, ciblage des enquêtes et alertes de journaux sont filtrés sur la production et excluent les comptes de test.

## Nouveautés de 1.0.0-beta.8

- **Correctif du gestionnaire de mises à jour** — une mise à jour disponible est désormais transmise au renderer, afin que **Vérifier les mises à jour** ne reste plus bloqué sur « Vérification des mises à jour ».

## Nouveautés de 1.0.0-beta.7

- **Ajustements des fenêtres** — le bouton de fermeture est désormais en fin d'en-tête et les séparateurs d'en-tête et de pied utilisent une couleur plus claire selon le thème.

## Nouveautés de 1.0.0-beta.6

- **Copilot rafraîchi** — interface de conversation repensée, chats enregistrés, fournisseur Ollama local, découverte des modèles et gestion des nouvelles tentatives, ainsi que les opérations de transcription, de résumé, de chapitrage, de traduction et de recherche de contenus similaires.
- **Apps MCP 2.x** — vues React MCP App qui s'affichent dans EncodeX et dans des hôtes tiers, tableaux de bord Copilot intégrés, transport HTTP loopback autonome et procédure de vérification de l'hôte.
- **Remux, démux et filtres vidéo** — flux sans perte dédiés et chaînes de filtres sélectionnées, disponibles dans l'application, la CLI et les surfaces MCP.
- **File d'attente et notifications** — file de mux dédiée, condense par onglet, détails des tâches sous forme de tableau, page Journaux détachable et notifications bureau facultatives pour les résultats des tâches en arrière-plan.
- **Sécurité et documentation** — actions épinglées, portes de contrôle bloquantes pour l'audit, l'IPC et les tests de fuzzing, ainsi qu'une actualisation synchronisée de la documentation, du wiki et du site web avec des URL canoniques.

## Aperçu des fonctionnalités

### Conversion média

Convertissez entre formats vidéo/audio avec un contrôle fin : sélection du codec (51 codecs vidéo couvrant les familles logicielles et matérielles, 27 codecs audio), bitrate, résolution de sortie (avec préservation facultative du ratio), format de pixels (56 formats regroupés par profondeur de bits), échelle de qualité (qscale), inclusion de la piste audio, choix du cœur transcoder et filtres vidéo (8 préréglages : recadrage, fréquence d'images, désentrelacement, débruitage, netteté, couleur, niveaux de gris, flou). Plusieurs fichiers peuvent être mis en file via la file par lots (voir ci-dessous).

### Rotation et miroir des médias

Faites pivoter vidéos et images de 90°, 180° ou 270° dans le sens horaire et retournez-les horizontalement ou verticalement — depuis la page Convertir et la file d'attente par lots (panneaux de transcodage et de compression d'images, plus la boîte de dialogue des options par tâche). La rotation utilise le filtre `transpose` de FFmpeg (`transpose=1` / `transpose=2,transpose=2` / `transpose=2`), combiné à `hflip`/`vflip` dans une seule chaîne de filtres `-vf` aux côtés de `scale` ; le retournement ré-encode toujours. En mode copie de flux, la rotation est enregistrée sans perte comme `-metadata:s:v rotate=N` uniquement pour les sorties MP4/MOV/MKV ; les autres conteneurs et sorties d'images utilisent toujours le chemin par pixels (ré-encodage).

### Profils de conversion

Appliquez des préréglages d'encodage pour remplir instantanément les paramètres de conversion. Les profils encapsulent une configuration d'encodage complète — format de conteneur, codec vidéo, codec audio, débit, CRF/qualité, échelle, format de pixels et arguments FFmpeg avancés — afin que vous n'ayez pas à configurer chaque paramètre manuellement.

- **115 profils intégrés** dans 8 catégories : Web et Réseaux sociaux (YouTube, Instagram, TikTok, Facebook, X), Appareils (Apple, Android, consoles de jeux), Codecs vidéo, Professionnel (ProRes, DNxHD/HR, FFV1), Streaming (HLS, DASH), Audio, Images et Avancé
- **Profils personnalisés** — créez, modifiez et supprimez vos propres profils ; stockés dans le stockage local
- **Dernière utilisation** — accès rapide aux 5 derniers profils appliqués
- **Filtre par catégorie** — parcourez les profils par catégorie avec des badges d'icônes
- **Prise en charge par lots** — appliquez des profils à des travaux individuels ou à toute la file

Les profils sont disponibles sur la page Conversion et dans la file par lots. La sélection d'un profil remplit automatiquement tous les champs d'encodage pertinents, tout en permettant toujours de les remplacer manuellement.

### Copie sans perte

Copie de flux vidéo ou audio sans ré-encodage (`-c copy`). Utile pour changer rapidement de conteneur, faire du remux, ou lorsque la préservation de la qualité est critique.

### Remux & Demux

- **Remux** — changer de conteneur en copie de flux (sans réencodage), avec mapping de flux facultatif, sous-titres et pistes audio ajoutés, jaquette, import ou suppression des chapitres, choix du codec de sous-titres et décalages de synchronisation audio.
- **Demux** — extraire chaque flux vidéo/audio/sous-titres dans son propre fichier, avec conversion facultative par type (conteneur vidéo, codec audio, format de sous-titres) et filtres vidéo pour la vidéo réencodée.

Ces deux pages — et l'**Extraction audio** — ouvrent un panneau d'aperçu `MediaPlayer` côte à côte dès qu'une entrée est sélectionnée. Le panneau dispose de poignées de redimensionnement et de déplacement, d'un bouton masquer/afficher et d'une réinitialisation de la mise en page de l'en-tête.

### Copilot (assistant IA)

La page Copilot planifie un travail à partir d'un objectif en langage naturel portant sur des fichiers et dossiers. Elle prend en charge 13 opérations : six adossées à la file (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) et sept opérations d'intelligence média en lecture seule (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`). Les plans peuvent être produits par le moteur déterministe hors ligne `rules` (par défaut), ou par OpenAI, Anthropic, Gemini ou un runtime local. Valider un plan réutilise la file par lots ; les clés API sont envoyées au processus principal, chiffrées avant stockage, et ne sont jamais renvoyées au renderer ; les réglages n'exposent que la présence d'une clé et un indice masqué.

### Accélération matérielle

Encodage accéléré matériellement avec détection automatique des familles d'encodeurs disponibles. Prend en charge NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox et les encodeurs Microsoft Media Foundation. L'accélération peut être activée/désactivée, avec un sélecteur de mode — `auto` ajoute les flags FFmpeg `-hwaccel` correspondant à la famille d'encodeurs matériels sélectionnée, `encode` s'appuie sur l'accélération propre à l'encodeur — et un filtre de type d'encodeur (`auto` / `hardware` / `software`) qui restreint le sélecteur de codecs vidéo aux encodeurs tous, GPU uniquement ou CPU uniquement. Les encodeurs disponibles sont détectés depuis le binaire FFmpeg embarqué à l'exécution et les sélecteurs de codecs sont filtrés selon ce que le binaire fournit réellement.

### Informations média

Analysez les fichiers média et inspectez les informations détaillées par flux : codec, profil, niveau, résolution, ratio d'affichage, format de pixels, profondeur de bits, color range/space/transfer/primaries, fréquence d'images, bitrate, fréquence d'échantillonnage, format d'échantillon, nombre/disposition de canaux, durée, temps de début, nombre d'images, langue et tags. Fonctionne avec les flux vidéo, audio et sous-titres.

### Compression d'images

Compressez les images (JPEG, PNG, WebP, BMP, GIF, TIFF, PPM, PGM, PBM) avec une échelle de qualité et une mise à l'échelle de résolution configurables via les codecs d'images de FFmpeg. Inclut un aperçu en direct, un affichage de la taille du fichier et — pour les entrées JPEG/PNG/WebP — un panneau complet de métadonnées EXIF avec histogrammes RGB et luma.

### Extraction audio

Extrayez les pistes audio des fichiers vidéo. Sortie en AAC, MP3, AC3, FLAC, WAV, Vorbis, Opus, ALAC ou tout autre des 27 codecs audio pris en charge. Le flux audio source est sélectionnable lorsque plusieurs pistes sont présentes.

### Découpe vidéo

Prévisualisez et découpez des segments vidéo avec une sélection précise à l'image près du temps début/fin ou de la durée. Inclut un lecteur intégré qui décode les images vidéo (via un pipe FFmpeg rawvideo vers un élément Canvas HTML) et l'audio (via un pipe S16LE PCM séparé converti en float et alimenté au Web Audio API) en parallèle, avec une timeline multi-pistes zoomable : montage de miniatures vidéo, forme d'onde audio, ombrage garder/atténuer, poignées de découpe par glisser et tête de lecture scrubbable.

### File d'attente par lots

Traitez plusieurs fichiers avec des opérations configurables (transcodage, extraction audio, compression d'image, remux, demux). Les tâches sont ajoutées via un dialogue de revue où noms de sortie et options peuvent être ajustés avant leur entrée dans la file.

- **Traitement parallèle** — jusqu'à 4 tâches simultanées (`MAX_QUEUE_CONCURRENCY = 4`) ; le plafond de concurrence vaut 1 par défaut, est configurable à l'exécution et persisté.
- **Cycle de vie de la file** — démarrer, mettre en pause et reprendre toute la file ; tout annuler ; purger les tâches terminées/en échec ; supprimer des tâches individuelles.
- **Réordonnancement** — glisser-déposer des tâches en attente (avec zone de dépôt), adossé à un canal `QUEUE_MOVE_TO` qui signale la nouvelle position de la tâche.
- **Édition des tâches** — remplacer les options (et facultativement le chemin de sortie) de toute tâche en attente avant son démarrage (`QUEUE_UPDATE_OPTIONS`).
- **Export / import** — sauvegarder la file dans un fichier JSON et la réimporter plus tard (`QUEUE_EXPORT` / `QUEUE_IMPORT`), validé avec un code d'erreur dédié `INVALID_QUEUE_FILE`.
- **Persistance** — l'instantané de la file (tâches + concurrence) est sauvegardé durablement dans `queue-state.json` dans le répertoire user-data et restauré au démarrage.
- **Filtres de statut** — filtrer la liste des tâches par queued / running / done / failed, plus un champ de recherche focusable.
- **Actions d'alimentation après fin** — éteindre, mettre en veille ou hiberner la machine à la fin de la file (`shutdown`, `pmset` ou `systemctl` selon la plateforme ; Windows honore un flag de fermeture forcée).
- **Retour en direct** — progression par tâche en temps réel (pourcentage, temps, vitesse, ETA) diffusée via IPC, gestion d'erreur par tâche, et badge de compteur de navigation montrant le travail restant.

### Flux de travail

La page **Workflows** (`/workflows`) est un éditeur visuel de pipelines. Construisez un graphe d'opérations médias sur un canevas et exécutez-le comme une seule tâche, avec une progression par nœud. Elle remplace l'ancienne fonctionnalité *Automatisations*, et la notion d'*étape* a disparu : un flux de travail est désormais un simple graphe de nœuds et d'arêtes.

- **Éditeur à trois volets** — une bibliothèque de nœuds (repliable, disposition verticale ou horizontale), un canevas React Flow (mini-carte, contrôles de zoom, arêtes par glisser-déposer, anneaux d'état d'exécution par nœud) et un panneau de détail avec les onglets **Console** et **Inspecteur**. Les accompagnent un tiroir de bibliothèque des définitions enregistrées et une barre d'outils (nouveau, bibliothèque, enregistrer, enregistrer sous, dupliquer, supprimer, importer, exporter, choisir l'entrée, réglages, exécuter, annuler).
- **Huit types de nœuds** — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output`.
- **Formulaires de propriétés par nœud** — chaque nœud d'opération expose des contrôles qui reprennent sa page dédiée (Conversion, Extraction audio, Découpe vidéo, Remux, Demux, Compression d'images), avec un sélecteur de profil de conversion sur le nœud de transcodage et un sélecteur de flux source sur les nœuds remux/demux (un tableau à cases à cocher qui revient à un champ `-map` brut).
- **Validation** — 14 codes de problème couvrent les graphes vides, l'entrée/sortie manquantes, les identifiants dupliqués, les cycles, les nœuds déconnectés, les médias incompatibles, les backends indisponibles, les références invalides et les options manquantes.
- **Exécution** — les étapes s'exécutent séquentiellement, chacune lisant la sortie de la précédente ; la politique de conflit (écrasement / suffixe unique / invite), le mode de répertoire temporaire (données de l'app ou temporaire système), *conserver les fichiers intermédiaires* et l'annulation sont configurables, et les exécutions terminales sont consignées dans l'historique avec la famille `workflow`.
- **Définitions enregistrées** — elles sont stockées dans `workflows/definitions.json` (avec un `.bak` frère) et peuvent être dupliquées, supprimées, importées et exportées en JSON portable. Des limites strictes s'appliquent : 100 flux de travail, 200 nœuds, 500 arêtes et 4 Mio par fichier.
- **Derrière un feature flag** — la page est conditionnée par le flag PostHog `workflows_page` ; la route, l'entrée de navigation et les cartes du tableau de bord le suivent.

### Cœurs transcoder multiples

- **API FFmpeg** — bindings Node.js fluent-ffmpeg avec événements de progression programmatiques
- **CLI FFmpeg** — invocation CLI directe via processus enfant, sans bindings natifs
- **Framework BMF** — outils CLI BMF pour scénarios de pipeline avancés (nécessite une installation séparée)

### Réglages

Page de réglages dédiée pour le thème, l'accélération matérielle (activer/désactiver, mode, type d'encodeur), toujours au premier plan, lancement à la connexion, concurrence de la file par lots, action d'alimentation après fin, le serveur MCP (activer/désactiver, port, jeton d'accès), l'éditeur de fournisseur/modèle/clé IA et la désactivation de la télémétrie (rapports d'erreurs + statistiques d'utilisation, activés par défaut). Les préférences standard persistent dans `localStorage` et sont synchronisées avec le processus principal ; les réglages MCP persistent dans `mcp-settings.json`, et les clés IA sont chiffrées par le processus principal.

### Serveur MCP {#mcp-server}

EncodeX peut agir comme serveur [Model Context Protocol](https://modelcontextprotocol.io) pour que les assistants IA et les clients d'automatisation puissent l'opérer directement. Deux surfaces sont disponibles :

- **Serveur stdio autonome** — lancé avec `encodex --mcp` (ou `node dist/mcp/index.js`), parlant JSON-RPC via stdio avec stdout réservé aux messages du protocole. C'est le mode utilisé par les hôtes MCP qui démarrent un processus serveur.
- **Serveur HTTP intégré** — point de terminaison Streamable HTTP opt-in à `http://127.0.0.1:8765/mcp`, activé depuis **Réglages → Serveur MCP** pendant que l'interface graphique tourne. Il partage le même cœur d'outils et la file de tâches de l'application en cours d'exécution.

La surface stdio expose 36 outils visibles par le modèle (37 enregistrements, dont l'outil réservé à l'app `commit_operation`) ; la surface HTTP intégrée ajoute 6 outils de parité GUI (`get_queue_state`, `cancel_all_jobs`, `get_timeline`, `extract_preview`, `get_system_info`, `check_for_updates`), pour un total de 42 outils visibles par le modèle (43 enregistrements). Les deux surfaces exposent 3 ressources (`encodex://profiles`, `encodex://capabilities`, `encodex://codecs`) et 4 modèles de prompts (`convert-video`, `extract-audio`, `compress-image`, `batch-convert`). Les conversions sont asynchrones : lancez une tâche, puis interrogez `get_job` ou `list_jobs` pour la progression et les résultats.

Le serveur intégré écoute uniquement en loopback, valide l'en-tête `Origin`, prend en charge un jeton bearer facultatif (comparé en temps constant) et n'accepte que `GET`, `POST` et `DELETE` sur `/mcp`. Toutes les sessions sont fermées de force lorsque le serveur s'arrête ou que l'application quitte. Les réglages MCP (activé, port, jeton) persistent dans `mcp-settings.json` dans le répertoire user-data.

### Raccourcis clavier

Un registre central de raccourcis (`src/renderer/constants/shortcuts.ts`) définit 71 raccourcis répartis en onze sections (global, convert, media info, image compress, audio extract, video cut, remux, demux, batch queue, logs, dashboard). Points saillants :

- `Ctrl+/` — ouvrir le dialogue d'aide des raccourcis
- `Alt+0`…`Alt+9` — sauter directement à une page (y compris Remux sur `Alt+0`)
- `Ctrl+O` / `Ctrl+Shift+S` / `Ctrl+Enter` — choisir l'entrée / choisir la sortie / lancer la tâche (cohérent entre pages)
- `Ctrl+Shift+P` / `Ctrl+Shift+C` — mettre en pause / annuler la tâche active
- File par lots : `Ctrl+E` export, `Ctrl+I` import, `1`–`5` filtres de statut, `F` focus recherche
- Journaux : `Ctrl+L` purge, `Ctrl+Shift+D` téléchargement
- Lecteur video cut : `Espace` lecture/pause, `M` muet, flèches pour naviguer

Les combinaisons sont reconnues via `event.code`, donc elles fonctionnent indépendamment de la disposition clavier. Les infobulles tirent leur texte d'aide du même registre, et le dialogue d'aide de l'application regroupe les raccourcis par section avec une icône par section.

### Blips d'activité & popover de tâche

Pendant qu'une conversion, une extraction audio ou une découpe vidéo tourne, un blip clignotant apparaît sur la ligne de navigation correspondante ; la ligne Batch Queue affiche un compteur en direct des tâches restantes. Survoler (ou focus clavier) un blip ouvre un popover ancré dessus avec le titre de la tâche, le statut localisé (y compris état en pause et badge de concurrence parallèle), la miniature du fichier source, le nom du fichier et une barre de progression en direct — plus un empilement de miniatures de tâches en attente pendant qu'un lot avance. Le popover utilise une ombre douce et sa flèche pointe vers le blip.

### Confirmation de fermeture

Fermer la fenêtre alors que des tâches sont actives passe par un flux de confirmation : le processus principal interroge le renderer (`WINDOW_CLOSE_REQUESTED`), qui affiche un dialogue listant le travail en cours avant que la fermeture ne soit confirmée (`WINDOW_CONFIRM_CLOSE`). Un écran splash est affiché au démarrage pendant le chargement de la fenêtre principale.

### Tableau de bord

Une page d'accueil avec tuiles d'actions rapides pour chaque outil (touches numériques `1`–`8` pour y sauter) et un branding saisonnier œuf de Pâque (voir ci-dessous). Le tableau de bord comporte aussi des bulles *premiers pas* façon carte de crédit — un fond plat de bulles avec trois grands cercles aux couleurs d'accent — qui accompagnent un nouvel utilisateur à travers les outils essentiels, ainsi qu'un message de bienvenue rotatif qui parcourt cinq locales aléatoires avec une transition en fondu avant de se stabiliser sur la langue de l'utilisateur (joué une fois par exécution de l'application).

### Œufs de Pâque

Aux dates de fêtes, le tableau de bord remplace le logo par défaut par un visuel festif — Noël, Halloween, Nouvel An, 4 juillet, Pâques, Diwali et Holi. Chaque fête est active sur une fenêtre de 7 jours autour de sa date ; Diwali et Holi suivent le calendrier hindou lunisolaire via des dates curatées (2026–2035) avec un calcul astronomique de repli pour les autres années.

### Logs

La page **Journaux** (`/logs`) agrège la sortie console des processus principal et renderer via IPC. Elle prend en charge le filtrage par niveau (DEBUG/INFO/WARN/ERROR), la recherche plein texte, la purge et le téléchargement des entrées filtrées en `.txt`. La page peut être détachée dans sa propre fenêtre, qui continue de recevoir le flux pendant que la fenêtre principale est occupée, et affiche les entrées d'audit les plus récentes à côté du flux de journaux. Raccourcis : `Ctrl+L` purge, `Ctrl+Shift+D` télécharge le journal filtré et `F` place le focus sur la recherche.

Les entrées sont `{ timestamp, level, text, source, seq }` et sont conservées dans un anneau en mémoire des 2000 entrées les plus récentes — rien n'est écrit sur le disque sauf export par l'utilisateur. L'implémentation se trouve dans `src/main/logs/log-hub.ts`, `src/main/logs/logs-window.ts` et `src/renderer/logs/detached.ts`.

### Supervision des erreurs

Capture d'erreurs adossée à PostHog avec un consentement contrôlable par l'utilisateur dans les Réglages. Les exceptions non interceptées et les rejets de promesses non gérés sont capturés dans les deux processus, les erreurs du renderer remontent via le canal `analytics-capture-exception` et la sortie de `Logger.error()` est raccordée au même flux.

PostHog est le seul backend : les backends Sentry et Aptabase ont disparu, avec les canaux IPC `MONITORING_*`, le fichier `userData/monitoring-consent.json` et les variables d'environnement `SENTRY_*` / `APTABASE_*`. Le rapport d'exceptions (`captureException`), AI Observability, les feature flags et une exportation de journaux OpenTelemetry OTLP passent tous par PostHog.

### Statistiques d'usage

Statistiques d'usage catégorielles et indépendantes du fournisseur (PostHog), pilotées par le même interrupteur de consentement des Réglages que la capture d'erreurs. 138 événements répartis en 15 groupes ; les événements ne contiennent jamais de contenu média, de noms de fichiers, de chemins ni de tailles. Une porte d'émission par groupe (`ANALYTICS_GROUPS`) et le flag distant `analytics_group_gate` peuvent faire taire les groupes bruyants sans nouvelle version. AI Observability reste limitée aux métadonnées sauf si `POSTHOG_AI_CAPTURE_CONTENT=true` est explicitement activé. Deux feature flags existent au total : `workflows_page` et `analytics_group_gate`.

### Notifications

Notifications toast (success/info/warning/error) avec durée configurable pour un retour non bloquant, superposées à la snackbar d'erreurs globale.

### Fenêtre sans cadre personnalisée

Fenêtre d'application sans cadre avec barre de titre personnalisée fournissant contrôles réduire / basculer maximiser / fermer, une zone déplaçable et la prise en charge toujours au premier plan. Un écran splash non interactif est affiché pendant le chargement de la fenêtre principale.

### Thème sombre / clair

Détection du thème consciente du système avec bascule manuelle. La préférence de thème persiste dans `localStorage` (clé `encodex-theme`).

### Prise en charge RTL

Mise en page droite-à-gauche pour les locales arabes et hébraïques (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`). La direction bascule automatiquement lors d'un changement de langue via un plugin de style RTL Emotion.

### Internationalisation

56 locales :

| Langue      | Locales                                    |
| ----------- | ------------------------------------------ |
| Anglais     | `en-US`, `en-GB`, `en-IN`, `en-CA`, `en-AU`, `en-SG`, `en-ZA`, `en-NZ`, `en-IE` |
| Espagnol    | `es-ES`, `es-MX`, `es-AR`, `es-CL`         |
| Français    | `fr-FR`, `fr-CA`, `fr-BE`                  |
| Hindi       | `hi-IN`                                    |
| Allemand    | `de-DE`, `de-BE`                           |
| Italien     | `it-IT`                                    |
| Néerlandais | `nl-NL`, `nl-BE`                           |
| Suédois     | `sv-SE`                                    |
| Norvégien   | `nb-NO`                                    |
| Portugais   | `pt-BR`, `pt-PT`                           |
| Ukrainien   | `uk-UA`                                    |
| Russe       | `ru-RU`                                    |
| Polonais    | `pl-PL`                                    |
| Thaï        | `th-TH`                                    |
| Cingalais   | `si-LK`                                    |
| Mongol      | `mn-MN`                                    |
| Malais      | `ms-MY`, `ms-SG`                           |
| Chinois     | `zh-SG`, `zh-TW`                           |
| Japonais    | `ja-JP`                                    |
| Coréen      | `ko-KR`                                    |
| Indonésien  | `id-ID`                                    |
| Filipino    | `fil-PH`, `tl-PH`                          |
| Afrikaans   | `af-ZA`                                    |
| Hébreu      | `he-IL`                                    |
| Arabe       | `ar-SA`, `ar-AE`, `ar-JO`                  |
| Népalais    | `ne-NP`                                    |
| Khmer       | `km-KH`                                    |
| Vietnamien  | `vi-VN`                                    |
| Lao         | `lo-LA`                                    |
| Maori       | `mi-NZ`                                    |
| Islandais   | `is-IS`                                    |
| Groenlandais| `kl-GL`                                    |
| Irlandais   | `ga-IE`                                    |
| Finnois     | `fi-FI`                                    |
| Danois      | `da-DK`                                    |

### Mises à jour intégrées

Gestionnaire de mises à jour personnalisé qui consulte GitHub Releases pour de nouvelles versions, notifie l'utilisateur de leur disponibilité, télécharge l'installateur spécifique à la plateforme (`.exe` / `.dmg` / `.AppImage`) dans l'app avec report de progression en temps réel, et lance l'installateur lorsque l'utilisateur choisit d'installer (ou programme l'installation au prochain redémarrage). La comparaison de versions suit la précédence semver, y compris les identifiants de pre-release ; les métadonnées de build sont ignorées. Lorsque GitHub publie un condensé `sha256` ou `sha512` pour un asset, le téléchargement est vérifié par rapport à ce condensé. Les mises à jour ne sont jamais installées automatiquement. Le flux de mise à jour est entièrement intégré à la page About avec un bouton « Rechercher des mises à jour » et un dialogue global.

### Gestion des erreurs

Système d'erreurs structuré avec 29 codes typés (`ErrorCode`), messages localisés destinés à l'utilisateur, snackbar d'erreurs globale, bannières d'erreurs inline, notifications toast, React error boundaries imbriquées et historique d'erreurs intégré (plafond 50). Toutes les erreurs sont normalisées via `formatError()` et propagées à travers IPC.

### MCP Apps et modèles locaux

- **Vues interactives (MCP Apps)** : 11 vues `ui://` autonomes (file, tâche, informations média, conversion, confirmation, inspecteur, plan, laboratoire, erreur, lot, flux). Les outils qui modifient l'état renvoient d'abord une proposition ; le travail ne s'exécute qu'après approbation de l'utilisateur.
- **Exécution de modèles locaux** : le fournisseur local (`src/mcp/local-model-client.ts`, `ENCODEX_LOCAL_MODEL_URL`, `ENCODEX_LOCAL_MODEL_MODEL`), la transcription vocale (`src/mcp/stt-engine.ts`, `ENCODEX_WHISPER_BIN`, `ENCODEX_WHISPER_MODEL`) et la traduction (`src/mcp/translate-engine.ts`) s'exécutent sur l'appareil ; sans moteur configuré, ils lèvent des erreurs typées (`TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`).
- **Estimation de la taille de sortie** : `src/shared/estimate.ts` estime la taille de sortie avant la conversion - une borne supérieure expérimentale, toujours présentée comme une estimation.
- **Journal d'audit** : chaque opération modifiante (conversions, modifications de file, validation de plan) écrit des entrées structurées via `src/shared/audit.ts` et le canal IPC `audit-entry`.


## Formats média pris en charge

### Codecs vidéo (51)

| Groupe                     | Codecs                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Logiciels (28)**         | H.264 (libx264, libx264rgb), H.265/HEVC (libx265, Kvazaar), VP8 (libvpx), VP9 (libvpx-vp9), AV1 (libaom-av1, SVT-AV1, rav1e), MPEG-4 (libxvid, mpeg4), MPEG-1, MPEG-2, Theora, JPEG 2000 (libopenjpeg), WebP (libwebp, libwebp_anim), ProRes (prores, prores_ks), Huffyuv, FFV1, Ut Video, MJPEG, PNG, TIFF, VC-2, AVS (libxavs, libxavs2) |
| **NVIDIA NVENC (3)**       | H.264 (h264_nvenc), H.265 (hevc_nvenc), AV1 (av1_nvenc)                                                                                                                                                                                                                                                                                    |
| **Intel QSV (5)**          | H.264, H.265, MPEG-2, VP9, AV1                                                                                                                                                                                                                                                                                                             |
| **AMD AMF (3)**            | H.264, H.265, AV1                                                                                                                                                                                                                                                                                                                          |
| **VAAPI (6)**              | H.264, H.265, MJPEG, VP8, VP9, AV1                                                                                                                                                                                                                                                                                                         |
| **Apple VideoToolbox (4)** | H.264, H.265, ProRes, VP9                                                                                                                                                                                                                                                                                                                  |
| **Media Foundation (2)**   | H.264, H.265                                                                                                                                                                                                                                                                                                                               |

### Codecs audio (27)

| Groupe            | Codecs                                                    |
| ----------------- | --------------------------------------------------------- |
| **AAC / MPEG**    | AAC (natif, FDK), MP3 (LAME, libshine), MP2 (libtwolame)  |
| **Dolby**         | AC-3, E-AC-3, TrueHD, DTS, MLP                            |
| **Sans perte**    | FLAC, ALAC, WavPack                                       |
| **Streaming**     | Vorbis, Opus, Speex, AMR-WB                               |
| **PCM**           | s16le, s24le, f32le, s16be, u8, A-law, Mu-law             |
| **Windows Media** | WMA v1, WMA v2                                            |
| **Autres**        | ADPCM IMA (WAV)                                           |

### Formats de pixels (56)

| Groupe               | Formats                                                                                |
| ------------------- | -------------------------------------------------------------------------------------- |
| **YUV 8 bits**      | yuv420p, yuv422p, yuv444p, yuv410p, yuv411p, yuv440p, yuvj420p, yuvj422p, yuvj444p     |
| **YUV 10 bits**     | yuv420p10le, yuv422p10le, yuv444p10le                                                  |
| **YUV 12 bits**     | yuv420p12le, yuv422p12le, yuv444p12le                                                  |
| **YUV 16 bits**     | yuv420p16le, yuv444p16le                                                               |
| **YUV semi-planaire** | nv12, nv21, nv16, nv20le                                                             |
| **YUV avec alpha**  | yuva420p, yuva422p, yuva444p, yuva420p10le, yuva444p10le, yuva444p16le                 |
| **RGB compact**     | rgb24, bgr24, rgb0, bgr0, rgba, bgra, argb, abgr, rgb48le, bgr48le, rgba64le, bgra64le |
| **RGB planaire**    | gbrp, gbrp10le, gbrp12le, gbrp16le, gbrap, gbrap10le, gbrap16le                        |
| **Monochrome**      | gray, gray10le, gray12le, gray16le, grayf32le, ya8, ya16le                             |
| **HDR**             | p010le, p016le, x2rgb10le                                                              |

### Extensions de fichiers d'entrée

| Catégorie | Extensions                                                                                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vidéo    | `mp4`, `m4v`, `avi`, `mkv`, `mov`, `qt`, `flv`, `f4v`, `wmv`, `asf`, `webm`, `3gp`, `3g2`, `mpg`, `mpeg`, `mts`, `m2ts`, `ts`, `mxf`, `ogv`, `ogg`, `vob`, `divx`, `dv`, `rm`, `rmvb`, `h264`, `h265`, `hevc` |
| Audio    | `mp3`, `aac`, `wav`, `flac`, `ogg`, `opus`, `m4a`, `wma`, `alac`, `aiff`, `aif`, `au`, `caf`, `pcm`, `mid`, `midi`                                                                                            |
| Image    | `jpg`, `jpeg`, `png`, `webp`, `bmp`, `gif`, `tiff`, `tif`, `svg`, `ico`, `heic`, `heif`, `avif`, `ppm`, `pgm`, `pbm`, `xbm`                                                                                   |
| Sous-titres | `srt`, `ass`, `ssa`, `vtt`, `sub`, `idx`, `smi`                                                                                                                                                            |

## Utilitaires de validation

| Fonction                     | Description                | Formats acceptés                                      |
| ---------------------------- | -------------------------- | ----------------------------------------------------- |
| `isValidTime(value)`         | Valide les chaînes de temps | `HH:MM:SS`, `HH:MM:SS.mmm`, secondes sous forme de nombre |
| `isValidScale(value)`        | Valide résolution/échelle  | `WxH`, `W:H`, pourcentage `1%`–`999%`, nombre positif |
| `isValidBitrate(value)`      | Valide les chaînes de bitrate | ex. `128k`, `1M`, `2000K`                           |
| `isInRange(value, min, max)` | Vérifie une plage numérique | Tout nombre fini                                     |

## Constantes transcoder

| Constante                                         | Valeur                                                                                                                                                             |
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
