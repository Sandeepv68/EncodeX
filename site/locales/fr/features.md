---
title: "Fonctionnalités d'EncodeX — Convertisseur vidéo gratuit avec FFmpeg"
description: "Découvrez toutes les fonctionnalités d'EncodeX : convertir des formats vidéo et audio, extraire un MP3 d'une vidéo, couper des clips, compresser des images, traiter des fichiers par lots, encoder avec accélération matérielle, et un serveur MCP intégré pour les assistants IA."
---

# Que peut faire EncodeX ?

EncodeX est une application gratuite pour votre ordinateur qui résout les problèmes de fichiers courants en quelques clics :

- **Changer le format d'une vidéo** pour qu'elle se lise sur n'importe quel appareil
- **Extraire le son d'une vidéo** et l'enregistrer en MP3
- **Couper une vidéo** pour ne garder que l'essentiel
- **Alléger vos photos** pour les envoyer et les téléverser facilement

Il fonctionne sur Windows, Mac et Linux, est entièrement gratuit, et son interface est disponible en 56 locales.

---

## Nouveautés de 1.0.0-beta.13

- **Flux de travail visuels** — la fonctionnalité Automatisations devient un éditeur de pipelines : glissez des nœuds sur le canevas, reliez-les et exécutez tout le graphe comme une seule tâche, avec la progression par nœud. Remux, Démux, Découpe, Transcodage et Extraction audio sont aussi disponibles comme nœuds.
- **Un seul backend analytique** — les intégrations Sentry et Aptabase ont disparu. La remontée d'erreurs, les feature flags, l'observabilité IA et les journaux de l'application passent désormais tous par PostHog, et la page Journaux a gagné une recherche plein texte, un panneau d'audit et une exportation OpenTelemetry.
- **Un tableau de bord plus accueillant** — des bulles *premiers pas* façon carte de crédit guident les nouveaux utilisateurs à travers les outils essentiels, et un message de bienvenue rotatif vous parle dans l'une de cinq locales aléatoires avant de se stabiliser sur votre langue.
- **Une petite touche** — le dialogue de raccourcis de l'application (`Ctrl+/`) affiche maintenant une icône par section.

## Nouveautés de 1.0.0-beta.12

- **Un dossier de sortie pour tout** — choisissez où EncodeX enregistre les vidéos converties, l'audio extrait, les images compressées, les fichiers remuxés et les résultats des traitements par lots dans Paramètres → Général. Les valeurs par défaut sont `Videos\EncodeX` sous Windows et Linux, ou `Movies/EncodeX` sous macOS.
- **Aucune configuration supplémentaire** — EncodeX suggère le chemin et crée le dossier lorsque vous enregistrez le paramètre ou lancez une tâche. Vous pouvez toujours choisir un autre emplacement pour chaque tâche.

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

## Changer le format des vidéos et des audios

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Conversion multimédia" />

**Le problème :** on vous a envoyé une vidéo, mais votre téléphone, TV ou logiciel de montage refuse de l'ouvrir.

**La solution :** glissez le fichier dans EncodeX, choisissez où vous voulez le lire (ou choisissez simplement MP4, la valeur sûre) et cliquez sur Convertir. C'est tout.

Vous pouvez convertir entre pratiquement tous les formats vidéo et audio existants : MP4, MKV, AVI, MOV, WebM, MP3, WAV, FLAC et des dizaines d'autres. Si vous ne savez pas quoi choisir, les réglages par défaut sont un excellent point de départ.

## Choisissez un profil et c'est parti

Pas envie de bricoler les paramètres ? EncodeX propose 115 profils de conversion prêts à l'emploi, chacun un préréglage pour un usage précis. Exporter une vidéo pour YouTube en 1080p ? Il y a un profil pour ça. Un Reel Instagram au bon format ? À un clic. Du ProRes pour un montage vidéo ? C'est fait.

Les profils sont organisés en 8 catégories : Web et Réseaux sociaux (YouTube, Instagram, TikTok, Facebook, X), Appareils (iPhone, iPad, Apple TV, Android, consoles de jeux), Vidéo, Professionnel (ProRes, DNxHR, CineForm et plus), Streaming (HLS, DASH), Audio, Images et Avancé. Sélectionnez-en un et tous les bons paramètres se remplissent automatiquement — codec, débit, qualité, résolution et plus. Après application, vous pouvez toujours modifier ce que vous souhaitez.

Si vous utilisez les mêmes paramètres en boucle, enregistrez-les comme profil personnalisé. Vous pouvez créer, modifier et supprimer des profils, et EncodeX se souvient des 5 derniers utilisés pour un accès rapide.

## Extraire uniquement le son d'une vidéo

<ThemeImage light="/images/extract_audio.webp" dark="/images/extract_audio_dark.webp" alt="Extraction audio" />

Un cours, un podcast, une interview ou un concert filmé — et vous ne voulez que le son ? Glissez la vidéo, choisissez MP3 (ou un autre format audio) et récupérez un fichier musical à écouter partout.

Si une vidéo contient plusieurs pistes audio (plusieurs langues, par exemple), vous pouvez choisir laquelle garder. Dès l'entrée sélectionnée, un aperçu `MediaPlayer` s'ouvre à côté du formulaire pour vérifier le clip pendant votre choix.

## Couper des vidéos

<ThemeImage light="/images/cut_video.webp" dark="/images/cut_video_dark.webp" alt="Découpe vidéo" />

Supprimez les passages ennuyeux. EncodeX affiche la vidéo avec une timeline dessous : déplacez deux curseurs pour marquer début et fin du passage voulu, vérifiez l'aperçu et enregistrez.

Vous pouvez zoomer sur la timeline pour être précis à la fraction de seconde près, avec miniatures et ondes sonores pour trouver le moment exact.

## Alléger vos photos

<ThemeImage light="/images/image_compress.webp" dark="/images/image_compress_dark.webp" alt="Compression d'images" />

Les photos en haute qualité sont formidables... jusqu'à ce qu'il faille les envoyer. EncodeX les réduit pour qu'elles pèsent moins et se téléversent plus vite, avec un aperçu en direct avant d'enregistrer.

Formats courants pris en charge : JPG, PNG, WebP, GIF, BMP, TIFF et plus. Vous pouvez aussi consulter les informations cachées de chaque photo (réglages appareil, date, etc.).

## Faire pivoter les vidéos et corriger les clips de travers

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Rotation et miroir" />

Vous avez filmé une vidéo avec le téléphone tenu de travers ? EncodeX fait pivoter n'importe quelle vidéo ou photo de 90°, 180° ou 270° dans le sens horaire et la retourne horizontalement ou verticalement — clips de travers, selfies inversés ou vidéo verticale à passer en paysage se règlent en un clic.

En mode copie de flux, pour les fichiers MP4, MOV ou MKV, la rotation est enregistrée comme métadonnées sans perte — pas de ré-encodage, pas de perte de qualité. Dans tous les autres cas (autre format, miroir ou conversion normale), les images sont ré-encodées. La rotation fonctionne aussi dans la file d'attente.

## Filtres vidéo

Au-delà de la rotation, EncodeX propose 8 préréglages de filtres : recadrage, fréquence d'images, désentrelacement, réduction du bruit, netteté, couleur, niveaux de gris et flou. Vous pouvez aussi écrire une chaîne de filtres personnalisée pour un contrôle plus fin.

## Convertir plusieurs fichiers à la fois

<ThemeImage light="/images/batch_process.webp" dark="/images/batch_process_dark.webp" alt="File d'attente par lots" />

Cinquante vidéos ? Ne les convertissez pas une par une. Glissez-les toutes dans la file et EncodeX s'en occupe automatiquement, avec la progression de chaque fichier visible.

- Ajoutez des fichiers pendant qu'il travaille
- Mettez en pause, reprenez ou annulez quand vous voulez
- Réorganisez la liste en glissant
- Il prévient quand c'est fini — ou éteint, met en veille ou met en hibernation l'ordinateur à la fin de la file

## Remux et démux

Besoin d'un autre conteneur, sans changer l'encodage ? **Remux** copie les flux existants dans un nouveau conteneur (par exemple MP4 vers MKV) et peut ajouter des sous-titres, des pistes audio supplémentaires, une jaquette ou des chapitres. **Démux** fait l'inverse : il extrait les flux vidéo, audio ou de sous-titres d'un fichier, avec une conversion facultative pour chacun.

Dès qu'une entrée est sélectionnée, ces deux pages ouvrent un aperçu `MediaPlayer` côte à côte — à redimensionner et déplacer, avec un bouton masquer/afficher et une réinitialisation de la mise en page de l'en-tête.

## Construire des pipelines visuellement

Certains travaux comportent plusieurs étapes : extraire l'audio, couper un passage, puis réencoder pour le web. La page **Workflows** permet de construire cela comme un graphe — glissez un nœud d'entrée, les opérations nécessaires et un nœud de sortie sur le canevas, reliez-les et configurez chaque étape avec les mêmes contrôles que vous connaissez sur les pages dédiées.

- **Huit types de nœuds** — entrée, transcodage, extraction audio, découpe, remux, démux, compression d'image, sortie
- **Réglages par étape** — chaque nœud expose les options de sa propre page, y compris les profils de conversion pour le transcodage et un sélecteur de flux pour le remux et le démux
- **Une console d'exécution en direct** — problèmes de validation, progression par nœud, historique des exécutions, et annulation ou relance à tout moment
- **Définitions enregistrées** — conservez vos pipelines dans une bibliothèque que vous pouvez dupliquer, supprimer, importer et exporter en JSON portable

## Demander à Copilot

La page **Copilot** intégrée transforme une demande en langage courant en tâches EncodeX. Elle peut lancer des conversions, remuxer, démuxer, extraire l'audio, compresser des images et couper des vidéos, et elle peut analyser, résumer ou traduire des médias. Elle fonctionne hors ligne par défaut grâce à un moteur de règles intégré. Vous pouvez aussi connecter OpenAI, Anthropic, Gemini ou un modèle local.

## Laissez un assistant IA piloter

EncodeX inclut un **serveur MCP** intégré — la norme ouverte [Model Context Protocol](https://modelcontextprotocol.io) qui permet aux assistants IA d'utiliser vos applications. Connectez Claude Desktop, Claude Code, Cursor, VS Code ou n'importe quel client compatible MCP, puis demandez simplement en langage courant : convertir un fichier, extraire un son, compresser un dossier de photos ou vérifier une tâche de lot.

Il existe deux façons de se connecter :

- **Serveur stdio autonome** — lancez `encodex --mcp` (ou `node dist/mcp/index.js`). Idéal pour les applications IA de bureau qui démarrent un serveur à la demande.
- **Serveur localhost intégré** — activez-le dans **Réglages → Serveur MCP** pendant que l'interface graphique tourne, puis pointez vos clients vers `http://127.0.0.1:8765/mcp`. Ce mode ajoute des outils de file d'attente en direct, d'aperçu, de timeline, de système et de mises à jour, en plus du même cœur.

Le serveur autonome expose **36 outils**, le serveur intégré **42** (les mêmes 36 plus 6 outils de l'interface graphique). Les deux proposent aussi **3 ressources** (profils, capacités, codecs) et **4 modèles de prompts** (convertir une vidéo, extraire un son, compresser une image, convertir par lots). Les conversions s'exécutent de façon asynchrone, de sorte qu'un assistant peut lancer une tâche longue et en revérifier l'avancement plus tard.

### Privé et sûr par conception

- Le serveur intégré écoute uniquement sur `127.0.0.1` — il n'est jamais accessible depuis d'autres ordinateurs.
- Les requêtes cross-origin sont rejetées sauf si elles proviennent de l'application locale.
- Un jeton d'accès facultatif peut exiger que chaque requête soit authentifiée.
- Vos médias ne sont jamais téléversés nulle part ; tout s'exécute toujours sur votre propre machine.

[Lire la documentation du serveur MCP →](/fr/docs/cli#mcp-server-mode)

## Espionner l'intérieur d'un fichier

<ThemeImage light="/images/media_info.webp" dark="/images/media_info_dark.webp" alt="Infos média" />

Curieux de savoir ce que contient un fichier ? EncodeX vous le dit en termes clairs : durée, résolution (1080p, par exemple), taille, images par seconde, canaux audio et plus. Pratique quand un fichier refuse de se lire et que vous cherchez pourquoi.

## De la vitesse sans effort

Sur les ordinateurs dotés d'un GPU compatible, EncodeX détecte les encodeurs matériels disponibles (NVIDIA NVENC, Intel Quick Sync, AMD AMF, VAAPI sous Linux ou Apple VideoToolbox) et les utilise pour la vidéo. Aucun réglage nécessaire. L'accélération matérielle ne concerne que la vidéo ; les conversions audio seules se font par logiciel.

## À votre image

- **Mode clair ou sombre** — il suit votre système ou se change manuellement
- **56 locales** — français, espagnol, hindi, chinois, japonais, arabe et hébreu (avec interface de droite à gauche)
- **Raccourcis clavier** — pour ceux qui préfèrent éviter la souris, avec un aide-mémoire par section via `Ctrl+/`
- **Restez à jour** — EncodeX consulte GitHub Releases et vous signale les nouvelles versions. Vous choisissez de les télécharger et de les installer, ou de les installer au prochain redémarrage. Les mises à jour ne sont jamais installées automatiquement.

## Privé dès la conception

Tout se passe sur votre propre ordinateur, et vos fichiers n'en sortent jamais. Pas de compte, pas de téléversement. La remontée d'erreurs et les statistiques d'usage anonymes, de type catégoriel, sont activées par défaut et peuvent être désactivées dans les Réglages.

Derrière, il ne reste que PostHog : les anciennes intégrations Sentry et Aptabase ont été supprimées. 138 événements produit répartis en 15 groupes sont mesurés, et ils ne contiennent jamais de contenu média, de noms de fichiers, de chemins ni de tailles.

---

## Pour les curieux : sous le capot

EncodeX fonctionne grâce à [FFmpeg](https://ffmpeg.org), le moteur éprouvé derrière de nombreuses applis connues, habillé d'une interface conviviale. Pour les détails techniques :

- Accélération matérielle via NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox et Media Foundation
- Interface en ligne de commande pour l'automatisation
- Copie de flux sans perte pour changer de conteneur sans réencoder

Les développeurs trouveront la [documentation technique](/fr/docs/architecture) et le code source sur [GitHub](https://github.com/Sandeepv68/EncodeX).

<RelatedConversions slug="features" />
