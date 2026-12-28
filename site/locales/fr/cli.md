---
title: "EncodeX CLI – Ligne de commande FFmpeg simplifiée | EncodeX"
description: "La CLI d'EncodeX vous donne le pouvoir de la ligne de commande FFmpeg avec des commandes simples et lisibles. Convertissez, compressez, extrayez l'audio et traitiez par lots depuis le terminal sur Windows, Mac et Linux."
ogImage: "https://encodex.in/images/home_dashboard.webp"
---

# EncodeX CLI

Assez simple pour les utilisateurs quotidiens. Assez puissant pour les développeurs. **EncodeX** n'est pas seulement une interface graphique — le même moteur FFmpeg est disponible en ligne de commande via la **CLI EncodeX**.

## Ligne de commande FFmpeg, sans la syntaxe FFmpeg

La ligne de commande native de FFmpeg est puissante mais notoirement impitoyable. La **CLI EncodeX** l'enveloppe dans des commandes simples et lisibles :

```bash
encodex convert input.mp4 output.avi --video-codec libx265 --audio-codec aac
encodex info input.mp4 --json
encodex compress photo.png -f jpg -q 30
encodex extract-audio input.mp4
encodex batch 'videos/**/*.mov' --concurrency 2 --output-dir converted
```

Pas de chaînes cryptiques `-c:v libx264 -crf 23 -preset medium` — juste des drapeaux d'options clairs, les mêmes paramètres que l'interface graphique, et une sortie propre.

## Les mêmes quatre étapes

Que vous passiez par la CLI ou l'interface, le flux est identique — vous choisissez un objectif, EncodeX fait l'encodage :

<div class="workflow-steps">
  <div class="wf-step">
    <span class="wf-num">1</span>
    <p class="card-head">Déposer</p>
    <p><code>vacation.mkv</code></p>
  </div>
  <div class="wf-step">
    <span class="wf-num">2</span>
    <p class="card-head">Choisir</p>
    <p>📱 iPhone</p>
  </div>
  <div class="wf-step">
    <span class="wf-num">3</span>
    <p class="card-head">Convertir</p>
    <p>✓ MP4 1080p</p>
  </div>
  <div class="wf-step">
    <span class="wf-num">4</span>
    <p class="card-head">Terminé</p>
    <p><code>vacation.mp4</code></p>
  </div>
</div>

Depuis le terminal, le même objectif tient en une commande :

```bash
encodex convert vacation.mkv vacation.mp4 --video-codec libx264 --audio-codec aac -s 1920x1080
```

## Pourquoi utiliser la CLI EncodeX ?

- **Automatisez** — automatisez les conversions dans des scripts et les pipelines CI
- **Cohérente** — le même moteur FFmpeg que l'interface graphique
- **Compatible lots** — motifs glob et `--concurrency` pour le travail parallèle
- **Lisible** — des commandes que vous pouvez taper sans manuel
- **Multiplateforme** — fonctionne sur Windows, macOS et Linux

## Commandes de la CLI

La CLI propose **8 sous-commandes** : <!-- drift: cli-subcommands=8 -->

| Commande          | Ce qu'elle fait                                          |
| ----------------- | -------------------------------------------------------- |
| `encodex convert`  | Convertit un seul fichier entre deux formats            |
| `encodex batch`    | Convertit de nombreux fichiers avec des motifs glob, en parallèle |
| `encodex compress`  | Compresse un fichier image                              |
| `encodex extract-audio` | Extrait la piste audio d'une vidéo                |
| `encodex remux`    | Copie les flux dans un autre conteneur sans ré-encoder |
| `encodex demux`    | Extrait chaque flux dans un fichier séparé              |
| `encodex info`     | Analyse un fichier et affiche ses détails techniques     |
| `encodex capabilities` | Liste les encodeurs disponibles et les méthodes d'accélération matérielle |

## Obtenez la CLI

La CLI est incluse avec **chaque installation d'EncodeX** — téléchargez l'application et vous pourrez appeler `encodex` depuis votre terminal. Aucune installation séparée nécessaire.

[Téléchargez EncodeX gratuitement](/fr/download)

## FAQ

**Ai-je besoin de l'interface graphique pour utiliser la CLI ?** Non — la CLI s'exécute depuis votre terminal et n'a pas besoin de la fenêtre de l'interface. Elle est incluse avec chaque installation d'EncodeX.

**Puis-je utiliser la CLI EncodeX dans des scripts ?** Oui — elle prend en charge la sortie `--json` et des codes de sortie standard pour l'automatisation.

**La CLI EncodeX est-elle vraiment gratuite ?** Oui — EncodeX est gratuit pour toujours et open source (MIT).

## Commencez

- [Téléchargez EncodeX gratuitement](/fr/download)
- [Découvrez pourquoi EncodeX est la meilleure interface FFmpeg](/fr/ffmpeg-gui)
- [Apprenez ce qu'est réellement FFmpeg](/fr/learn/what-is-ffmpeg)
- [Voir toutes les conversions et fonctionnalités](/fr/features)
