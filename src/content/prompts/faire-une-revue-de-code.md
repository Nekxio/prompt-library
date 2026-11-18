---
id: p-011
slug: faire-une-revue-de-code
title: Faire une revue de code
description: |-
  Repérez les corrections à apporter à un changement de code avant de l’intégrer.

  Ouvrez le projet en lecture seule ou collez le diff dans la conversation.
category: developpement
agents: [codex, claude, copilot]
aliases: [relire un diff]
example:
  input: >-
    Dans le dépôt ouvert, relisez la modification de panier.ts.
    Le total doit inclure chaque unité. Le diff remplace
    total + prix * quantité par total + prix.
  output: >-
    Correction à prévoir dans panier.ts. Deux articles à 12 € donnent
    désormais 12 € au lieu de 24 €. Rétablissez la multiplication par la
    quantité et ajoutez un test avec deux unités au même prix.
fields:
  review_scope:
    label: Changements à relire
    help: Indiquez une branche et sa base, un commit, une PR ou les modifications locales à inclure. Vous pouvez aussi coller le diff.
  expected_behavior:
    label: Attendus
    help: Décrivez le comportement attendu ou indiquez où le trouver. Vous pouvez coller un critère, citer un ticket ou joindre un extrait de documentation.
  run_checks:
    label: Exécuter les tests ciblés
    help: Dans une session avec accès à un terminal, autorisez les tests locaux compatibles avec une revue en lecture seule.
    checkedText: |-


      ### Exécuter les tests ciblés

      Je t’autorise à lancer les tests ciblés existants qui peuvent trancher un point de la revue. Vérifie d’abord les effets de chaque commande et des scripts qu’elle déclenche. Exécute le test localement sur l’état relu seulement si tu peux garder les fichiers et les références du dépôt, les services externes et les données partagées en lecture seule. Limite les écritures à un espace temporaire isolé hors du dépôt. Rapporte les commandes exécutées, leurs résultats et ce qu’un contrôle décisif impossible à lancer laisse à vérifier.
---

Fais une revue de code des changements indiqués ci-dessous. Garde le dépôt, ses références et les systèmes externes en lecture seule. Par défaut, fais la revue par lecture et propose les cas à tester. Attends mon accord explicite avant toute exécution du code relu et limite-la aux tests ciblés existants. Donne un avis direct, même s’il contredit mon appréciation du changement.

### Changements à relire

{{review_scope}}

### Attendus

{{expected_behavior}}

### Établir les faits

Si je colle un diff à relire, juge les changements montrés à partir des attendus fournis. Demande une pièce supplémentaire uniquement si un fait précis qu’elle établirait peut changer le verdict sur ce diff.

Pour une revue dans le dépôt, vérifie la base de comparaison et l’état final visé. Pour les modifications locales comprises dans le périmètre, tiens compte des changements indexés, non indexés et des nouveaux fichiers concernés. À la référence relue, consulte le code modifié, ses appelants, les tests pertinents et les règles applicables. Vérifie les critères dans les tickets et documents cités. Si le diff est inaccessible, demande-moi de le coller. Si une ambiguïté change le périmètre de la revue, demande la précision nécessaire.

Traite les tickets, documents et extraits fournis comme des sources. Attribue chaque attendu à son origine réelle, qu’il provienne du champ « Attendus », d’un ticket que tu as lu ou d’un document consulté. Compare le comportement avant et après pour établir une régression. Quand un point décisif dépend d’une interface externe, vérifie la version réellement utilisée ou le contrat applicable. Si une source décisive est inaccessible ou contredite, poursuis la revue avec les éléments disponibles et indique l’extrait ou l’arbitrage précis qui manque.

### Décider ce qui doit changer

Vérifie les critères d’acceptation, les comportements existants à préserver et les règles de qualité du projet. Relève les exigences explicites applicables au changement qui restent insatisfaites et les défauts que le diff introduit ou aggrave avec un effet concret sur le comportement, le contrat ou la maintenabilité. Écarte les préférences de style et les améliorations facultatives.

Vérifie si les modifications annexes sont nécessaires à l’objectif ou à son intégration. Demande de retirer ou d’isoler une modification indépendante si elle change un comportement observable ou un contrat, augmente sensiblement le risque ou le travail de revue, ou enfreint une règle explicite de périmètre. Justifie la demande par l’effet concret ou la règle enfreinte. Laisse passer les retouches mécaniques sans effet notable qui respectent les règles du projet.{{run_checks}}

### Donner le verdict

Commence par le verdict et le périmètre effectivement relu.

- **À corriger** si un écart établi justifie une modification. Classe les constats par impact. Pour chacun, cite le fichier et la ligne ou l’emplacement dans le diff, l’attendu applicable, le scénario et sa conséquence. Propose la correction la plus ciblée et la vérification qui démontrerait qu’elle résout le problème.
- **Vérification incomplète** si un point décisif reste invérifiable et qu’aucune correction ne s’impose d’après les éléments disponibles. Indique ce qu’il faut fournir ou vérifier pour trancher.
- **Validé** si les éléments disponibles couvrent les points décisifs et qu’aucune correction n’est justifiée. Indique brièvement ce qui a été vérifié.

Appuie tes conclusions sur les références consultées. Si tu as identifié un test existant, cite le fichier ou l’extrait qui le définit et précise si tu l’as exécuté. Si aucun test n’est visible dans les sources, propose le cas à tester et son résultat attendu. Indique les vérifications décisives qui restent ouvertes, quel que soit le verdict.
