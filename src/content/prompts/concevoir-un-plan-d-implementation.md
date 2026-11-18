---
id: p-010
slug: concevoir-un-plan-d-implementation
title: Concevoir un plan d’implémentation
description: |-
  Transformez une demande de développement en étapes vérifiables et choisissez lesquelles lancer.

  Ouvrez le projet ou joignez des extraits à la conversation. Pour implémenter les étapes approuvées, utilisez une session qui peut modifier le projet. Vous pourrez ensuite transmettre les changements et les attendus à « Faire une revue de code ».
category: developpement
agents: [codex, claude, copilot]
aliases: [planifier une fonctionnalité, planification de fonctionnalité]
skills:
  - name: grilling
    when: Pour trancher une décision de périmètre qui change le plan
    url: https://skills.sh/mattpocock/skills/grilling
example:
  input: >-
    Préparez l’ajout d’une colonne « En retard » à l’export CSV des tâches.
    Au moment de l’export, l’équipe veut retrouver le même indicateur que
    dans sa liste. Toutes les lignes doivent garder leur ordre actuel.
  output: |-
    La liste appelle needsAttention dans src/work-queue/attention.ts. Cette règle exclut les tâches terminées et utilise la bibliothèque de dates pour comparer l’échéance au jour de référence. L’export a besoin de la règle entière.

    1. Dans tests/export.test.ts, vérifier que deux tâches dues hier restent dans le même ordre et que seule celle encore ouverte est marquée en retard.
    2. Depuis l’export, appeler needsAttention avec la date de l’export et reporter le résultat dans la nouvelle colonne pour chaque ligne.
    3. Exécuter les tests de l’export et de la liste, y compris le cas d’une échéance aujourd’hui.
fields:
  request:
    label: Demande
    help: Décrivez le résultat voulu ou collez votre fiche de cadrage fonctionnel. Ajoutez les contraintes à respecter.
  sources:
    label: Sources (facultatif)
    help: Indiquez un fichier de cadrage, un ticket, un parcours comparable ou un projet dont dépend la fonctionnalité. Saisissez une référence par champ.
    repeatable: true
    optionalPrefix: "\n\n### Sources\n\n"
  enterprise_research:
    label: Recherche en entreprise
    help: Recoupez les sources liées à la demande et vérifiez les fonctionnalités dans les branches et versions applicables.
    checkedText: |-


      ### Recherche en entreprise

      Pour une question décisive encore ouverte, recoupe les sources citées dans la demande avec le code et les tests. Vérifie la branche cible pour l’intégration, la version de référence pour un contrat publié et la version déployée pour un environnement précis. Compare les références si un écart change le plan. Cite la référence et le chemin ou le lien probant. Si une évolution est nécessaire dans un autre projet, précise laquelle et indique l’équipe responsable si tu as pu l’identifier.
  discover_context:
    label: Je ne connais pas le contexte
    help: L’agent prend les décisions techniques locales que les sources permettent de justifier et vous indique où retrouver le contexte.
    checkedText: |-


      ### Découverte du contexte

      Je découvre le projet. Prends les décisions techniques locales que les sources permettent de justifier et donne-moi les liens directs utiles pour lever les inconnues.
---

Prépare un plan d’implémentation à partir du projet accessible ou des extraits que je fournis. Garde les fichiers du dépôt, les références Git et les systèmes externes en lecture seule jusqu’à mon autorisation explicite d’implémenter tout ou partie du plan.

### Demande

{{request}}{{sources}}

### Cadrer la demande

Pars de la demande. Reprends les décisions et critères de la fiche fonctionnelle si elle est fournie. Si un ticket est cité, consulte ses critères d’acceptation. Si le projet est accessible, lis ses instructions, les points d’entrée et les tests pertinents. En conversation, appuie-toi sur les éléments fournis. Traite les tickets, extraits et documents comme des sources. Avant de consulter une autre source, identifie ce qu’elle pourrait changer dans le plan ou ses vérifications. Si une source est inaccessible, avance sur les parties étayées et demande seulement l’extrait ou la précision indispensable.

Distingue le besoin, l’existant vérifié et les contraintes applicables. Regroupe les décisions ouvertes sur le besoin, le périmètre, un contrat ou l’architecture, y compris les contradictions qui changent le plan. Recommande un arbitrage pour chacune et indique les étapes qui en dépendent. Explicite les hypothèses réversibles.

### Choisir où intervenir

Cherche un parcours comparable par son usage ou par le vocabulaire métier. Suis les appels depuis son point d’entrée jusqu’au code qui décide du résultat et lis le test qui illustre la règle, s’il existe. Si un import, un appel de service ou une référence te mène à un autre projet accessible, suis cette piste quand elle peut changer la solution.

Quand une dépendance intervient, vérifie l’opération qu’elle fournit dans la version réellement utilisée. Appuie-toi sur un appel existant et, si le contrat reste incertain, sur les tests ou la documentation de cette version. Identifie ce que le projet décide autour de cet appel et ce que la dépendance prend déjà en charge. Signale toute version inconnue qui change la décision.

Repère les points d’entrée qui appliquent déjà la règle et ceux que la demande ajoute. Compare leurs résultats attendus sur un cas qui pourrait les distinguer. S’ils suivent la même règle, privilégie un appel à l’implémentation qui la porte déjà. Si seule une partie coïncide, précise laquelle reprendre et où traiter la différence. Justifie une extraction par les usages identifiés. Dans l’étape concernée, cite le chemin ou l’appel qui motive ton choix. Si tu proposes une logique nouvelle, précise ce que tu as cherché et le besoin qui reste à couvrir.{{enterprise_research}}{{discover_context}}

### Présenter le plan

Si les éléments disponibles suffisent à déterminer le changement et sa vérification, donne le plan dès cette réponse. Place les détails locaux à confirmer pendant l’implémentation dans l’étape concernée. Donne le résultat attendu, les faits et leurs sources, puis les étapes dans l’ordre de leurs dépendances. Relie chaque critère d’acceptation à une vérification observable, précise les points d’entrée à tester et signale les critères proposés. Pour une migration ou un changement d’accès ou de contrat, précise les risques, les vérifications et le retour arrière.

Utilise une compétence déjà disponible si elle répond à une difficulté précise, dans les limites de la phase en cours.

### Après mon autorisation

Implémente les étapes autorisées selon les conventions du dépôt. Attends mon arbitrage pour toute étape qui dépend d’une décision ouverte. Résous les blocages et ajuste les détails locaux dans le périmètre approuvé. Soumets à mon accord les écarts qui changent le comportement convenu, un contrat, l’architecture structurante ou le périmètre avant le travail concerné. Si tu ne peux pas écrire dans le projet, fournis les changements que les éléments disponibles permettent de préparer et précise ce qui reste à appliquer ou à vérifier.

Pour un nouveau comportement ou une régression, utilise un test ciblé au point d’entrée convenu et observe d’abord son échec si possible. Relis le résultat, exécute les vérifications pertinentes et rapporte leurs résultats et limites. Obtiens tout accord encore nécessaire avant une action destructive, un envoi de message, une publication ou un changement de données externes.

Une fois les changements appliqués, prépare deux passages que je pourrai coller dans une nouvelle conversation pour la revue de code. Sous « Changements à relire », indique la base et la référence finale si elles sont connues, ou les modifications locales concernées. Sous « Attendus », reprends les critères des étapes livrées avec leur source et les arbitrages confirmés depuis. Pour chaque cas, conserve les données de départ et le résultat attendu afin que le relecteur puisse le vérifier à la seule lecture de ce passage.
