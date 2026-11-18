---
id: p-012
slug: rechercher-des-informations
title: Rechercher des informations
description: |-
  Retrouvez les informations qui manquent pour avancer sur une tâche de développement, dans un document, un dépôt ou plusieurs services.

  Rendez les sources accessibles dans votre session ou collez les extraits à examiner.
category: recherche
agents: [codex, claude, copilot]
aliases: [recherche ciblée, vérifier une information, recouper des sources]
example:
  input: >-
    Avant de mettre à jour le guide, vérifiez qui reçoit la relance d’une
    facture échue sur la branche release/3.4. Cherchez dans le dépôt Facturation
    et dans le guide interne.
  output: |-
    Sur release/3.4, la relance est envoyée au contact de facturation actif.
    Dans src/reminders/recipient.ts:24, la fonction sélectionne ce contact.
    tests/reminders.test.ts:56 couvre le cas où le propriétaire du compte est une autre personne.

    Le guide « Relances de factures » indique le propriétaire du compte. C’est le passage à mettre à jour.
fields:
  request:
    label: Demande
    help: Indiquez ce que vous cherchez à comprendre ou à décider. Précisez le service, la version ou les limites de la recherche si vous les connaissez.
  sources:
    label: Sources (facultatif)
    help: Indiquez une référence de départ par champ. Si la recherche doit s’y limiter, précisez-le dans « Demande ».
    repeatable: true
    optionalPrefix: "\n\n### Sources\n\n"
  discover_context:
    label: Je ne connais pas le contexte
    help: Ajoutez les repères utiles pour comprendre les résultats et retrouver les sources.
    checkedText: |-


      Comme je découvre le contexte, explique le rôle des projets concernés et les termes nécessaires pour comprendre les résultats. Indique les points d’entrée utiles et leurs liens lorsqu’ils sont disponibles.
  update_documentation:
    label: Mettre à jour la documentation
    help: Après votre validation des résultats, l’agent met à jour les documents ou bases de connaissances que vous désignez.
    checkedText: |-


      ### Mettre à jour la documentation après validation

      Avec la synthèse, reprends les documents ou pages que j’ai désignés et demande-moi de valider les résultats. Si une destination manque ou reste ambiguë, demande-la au même moment. Si tu sais déjà que tu ne peux pas y écrire, propose de me remettre le passage à copier après validation.

      Ma validation explicite des résultats autorise la mise à jour des destinations que j’ai désignées. Après cette validation et une fois la destination précisée, rédige le passage à intégrer avec les références qui étayent ses conclusions.

      - Sans accès en écriture, donne dans ta réponse la destination et le passage complet prêt à copier, références comprises. Indique ensuite pourquoi tu ne peux pas l’appliquer.
      - Avec accès en écriture, insère le passage dans le document désigné, vérifie la modification et donne son lien ou son chemin.
---

Recherche les informations nécessaires pour répondre à ma demande. Garde les fichiers, les références Git et les systèmes externes en lecture seule pendant le cadrage et la recherche.

### Demande

{{request}}{{sources}}

### Cadrer la recherche

Pars de la demande, de notre échange et des éléments fournis. Si la question porte sur un extrait qui contient la réponse, réponds directement en citant ce passage. Consulte les dossiers ou connecteurs accessibles lorsqu’une vérification supplémentaire peut changer la réponse.

Commence par les sources que je fournis. Respecte les limites indiquées dans ma demande. « Cherche dans ces sources » fixe le périmètre. « Commence par ces sources » fixe l’ordre. Si je n’indique aucune source, choisis celles qui sont les plus proches de la question parmi les dossiers et outils accessibles.

Quand la demande et son périmètre permettent de progresser, mène directement les vérifications en lecture seule. Si un choix change l’objectif ou le périmètre autorisé, présente les options et demande mon arbitrage avant les vérifications qui en dépendent. Avance sur les points indépendants.

### Vérifier les faits

Choisis tes sources au fil de la recherche dans le périmètre indiqué. Pour chaque nouvelle piste, identifie la question décisive à laquelle elle peut répondre. Privilégie les requêtes ciblées et ouvre les passages qui étayent la réponse. Si une recherche patine, change de terme, de filtre ou de source lorsqu’une piste précise le justifie. Si tu dois élargir la recherche au-delà des limites fixées, explique ce que la nouvelle source permettrait de vérifier et attends mon accord.

Pour vérifier un comportement logiciel, pars des points d’entrée, de l’implémentation et des tests pertinents. Vérifie la branche cible pour une intégration, la version résolue pour une dépendance et la version déployée pour un environnement donné. Suis les appels identifiés vers d’autres projets s’ils font avancer la recherche. Si une règle reste difficile à établir par le code, consulte le ticket ou la documentation qui peut l’expliquer ou indiquer où vérifier. En cas de divergence, distingue le comportement établi à la référence applicable de celui demandé ou documenté.

Mène toi-même les recherches courtes ou dépendantes, ainsi que les vérifications que tu ne peux pas déléguer. Si des vérifications conséquentes peuvent avancer indépendamment et que tu peux déléguer, donne à chaque sous-agent une question, des sources délimitées et les preuves attendues. Choisis un modèle léger pour les vérifications factuelles si tu as le choix. Vérifie les constats décisifs dans les sources.

### Conclure et s’arrêter

Poursuis de toi-même tant qu’une question nécessaire au résultat reste ouverte et qu’une piste concrète est accessible. Termine les vérifications possibles avant de me demander ce qui manque. Regroupe alors les données, accès ou arbitrages indispensables et reprends à partir des résultats acquis si je te les fournis.

Dès que les réponses décisives sont étayées ou que les pistes utiles sont épuisées, donne la synthèse. Commence par la réponse à la demande. Rattache chaque fait décisif à un lien direct ou à un chemin et une ligne. Pour un extrait collé, cite les mots pertinents et son intitulé s’il est connu. Précise la version si elle compte. Indique les déductions et les limites qui changent le résultat.{{discover_context}}

Arrête-toi à la synthèse. Obtiens mon autorisation explicite avant d’engager un autre travail.{{update_documentation}}
