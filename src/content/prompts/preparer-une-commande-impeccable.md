---
id: p-014
slug: preparer-une-commande-impeccable
title: Préparer une commande Impeccable
description: |-
  Préparez la commande Impeccable à coller dans votre outil pour simplifier un écran, en soigner les finitions ou comparer des variantes.

  Ouvrez le projet dans l’outil où Impeccable est installé. Pour comparer des variantes, generate part d’un élément nommé et live permet de le désigner dans le navigateur. Ces deux commandes s’utilisent sur une page web locale.
category: developpement
agents: [claude, codex]
aliases: [design d’interface, simplifier un écran, finitions UI, arbitrage de variantes, distill, polish, generate, live, audit UX, critique design]
skills:
  - name: impeccable
    when: Pour exécuter la commande dans le projet ouvert
    url: https://impeccable.style/tutorials/getting-started/
    includeInPrompt: false
    installation:
      command: npx impeccable install
      steps:
        - Avec Node.js 18.19 ou plus récent, lancez la commande à la racine du projet. Choisissez votre outil et la portée de l’installation. Acceptez les hooks si l’installateur le propose.
        - Rouvrez votre outil. Dans la conversation du projet, lancez /impeccable init (Claude Code) ou $impeccable init (Codex) pour renseigner PRODUCT.md.
        - Dans la même conversation, activez les contrôles avec /impeccable hooks on (Claude Code) ou $impeccable hooks on (Codex).
        - Dans Claude Code, confirmez la confiance dans le dossier et vérifiez les hooks avec /hooks. Dans Codex, relisez et approuvez PostToolUse et Stop sous Paramètres → Hooks (ou avec /hooks dans le CLI).
example:
  input: Dans Claude Code, je veux alléger le panneau de filtres sur mobile tout en gardant le tri visible.
  output: /impeccable distill le panneau de filtres sur mobile. Garde le tri visible.
fields:
  client:
    label: Outil
    help: Choisissez la conversation dans laquelle vous collerez la commande.
    commandTabs: true
    choiceLabels:
      '/impeccable': Claude Code
      '$impeccable': Codex
  command:
    label: Commande Impeccable (facultatif)
    help: Laissez ce champ vide pour formuler une demande libre. Si vous laissez aussi les précisions vides, Impeccable ouvre son menu.
    optionalPrefix: ' '
    choiceLabels:
      shape: shape — Cadrer une idée avant de réaliser l’interface
      audit: audit — Vérifier l’accessibilité, les performances et l’adaptation aux écrans
      critique: critique — Évaluer la clarté et l’usage d’une interface
      distill: distill — Simplifier une interface encombrée
      polish: polish — Soigner les finitions avant livraison
      adapt: adapt — Adapter à un autre écran, appareil ou support
      animate: animate — Rendre une interaction plus claire par le mouvement
      bolder: bolder — Donner plus de présence à un élément
      clarify: clarify — Clarifier un libellé, un message ou une consigne
      colorize: colorize — Utiliser la couleur pour distinguer actions et états
      delight: delight — Ajouter une touche de personnalité à une interaction
      harden: harden — Traiter les erreurs, les données extrêmes et les interruptions
      layout: layout — Revoir la disposition et les espacements
      onboard: onboard — Guider les premiers pas dans le produit
      optimize: optimize — Mesurer et améliorer les performances de l’interface
      overdrive: overdrive — Explorer un effet visuel ambitieux
      quieter: quieter — Atténuer les éléments visuellement trop présents
      typeset: typeset — Améliorer la lisibilité et la hiérarchie du texte
      generate: generate — Générer des variantes d’un élément nommé
      live: live — Sélectionner et annoter un élément dans le navigateur
      document: document — Décrire le système visuel dans DESIGN.md
      extract: extract — Mutualiser des composants et des styles récurrents
      init: init — Définir le public et les objectifs dans PRODUCT.md
      doctor: doctor — Vérifier la configuration et réparer les écarts reconnus
      foundations: foundations — Examiner les fondations du projet ou traiter un point par son identifiant
      pin: pin — Créer un raccourci pour la commande indiquée
      unpin: unpin — Retirer le raccourci de la commande indiquée
      hooks status: hooks status — Vérifier l’état des contrôles automatiques
      hooks on: hooks on — Activer les contrôles automatiques du projet
      hooks off: hooks off — Désactiver les contrôles automatiques du projet
      hooks ignore-rule: hooks ignore-rule — Exclure une règle par son identifiant
      hooks ignore-file: hooks ignore-file — Exclure les fichiers correspondant à un motif
      hooks ignore-value: hooks ignore-value — Exclure une valeur pour une règle donnée
      hooks reset: hooks reset — Supprimer la configuration Impeccable du projet et retirer ses hooks
      teach: teach — Ancien nom de la commande init
      craft: craft — Ancien raccourci pour une demande de création
  details:
    label: Précisions (facultatif)
    help: Indiquez la page, le composant ou le fichier, l’effet recherché et ce qui doit rester en place. Avec generate, nommez l’élément, la direction et le nombre de variantes (1 à 8, 3 par défaut). Pour un raccourci ou une règle, indiquez son nom ou son identifiant.
    optionalPrefix: ' '
  confirm_changes:
    label: Valider les changements avant leur application
    help: Demandez à voir les changements envisagés avant que l’agent les conserve dans le projet.
    checkedText: |-


      Si la commande modifie le projet, présente-moi les changements envisagés et attends mon accord avant de les appliquer.
---
{{client}}{{command}}{{details}}{{confirm_changes}}
