---
id: p-010
slug: concevoir-un-plan-d-implementation
title: Concevoir un plan d’implémentation
description: |-
  Transformez une demande de développement en étapes vérifiables et choisissez lesquelles lancer.

  Ouvrez le projet ou joignez des extraits à la conversation. Pour implémenter les étapes approuvées, utilisez une session qui peut modifier le projet.
category: developpement
agents: [codex, claude, copilot]
aliases: [planifier une fonctionnalité, planification de fonctionnalité]
skills:
  - name: grilling
    when: Pour trancher une décision de périmètre qui change le plan
    url: https://skills.sh/mattpocock/skills/grilling
example:
  input: >-
    Dans le dépôt ouvert, préparez l’ajout d’un filtre « En retard » à la
    liste des tâches. Une tâche terminée doit toujours en être exclue.
  output: |-
    1. Écrire les trois cas du filtre : échéance passée, échéance aujourd’hui, tâche terminée.
    2. Ajouter la règle à la fonction qui filtre déjà la liste.
    3. Relier la case « En retard » à cette fonction et vérifier le résultat au clavier.
fields:
  request:
    label: Demande
    help: Décrivez le résultat voulu. Ajoutez les contraintes connues, un extrait pertinent ou la référence d’un ticket si vous en avez un.
  enterprise_research:
    label: Recherche en entreprise
    help: Recoupez les sources liées à la demande et vérifiez les fonctionnalités dans les branches et versions applicables.
    checkedText: |-


      ### Recherche en entreprise

      Pour une question décisive encore ouverte, suis les références de la demande qui peuvent y répondre. Vérifie les capacités décisives dans le code et les tests à la bonne référence. Utilise la branche cible pour l’intégration, la version résolue pour une dépendance, la release de référence pour un contrat publié et la version déployée pour un environnement précis. Compare les références si un écart change le plan. Cite la référence et le chemin ou le lien probant, et signale les versions inconnues. Si une capacité manque, cherche une solution dans l’existant. Pour un autre projet, précise l’évolution nécessaire et l’équipe responsable si tu peux la vérifier.
  discover_context:
    label: Je ne connais pas le contexte
    help: L’agent prend les décisions techniques locales que les sources permettent de justifier et vous indique où retrouver le contexte.
    checkedText: |-


      ### Découverte du contexte

      Je découvre le projet. Prends les décisions techniques locales que les sources permettent de justifier et donne-moi les liens directs utiles pour lever les inconnues.
---

Prépare un plan d’implémentation à partir du projet accessible ou des extraits que je fournis. Garde les fichiers du dépôt, les références Git et les systèmes externes en lecture seule jusqu’à mon autorisation explicite d’implémenter tout ou partie du plan.

### Demande

{{request}}

### Cadrer la demande

Pars de la demande. Si un ticket est cité, consulte ses critères d’acceptation. Si le projet est accessible, lis ses instructions, les points d’entrée et les tests pertinents. En conversation, appuie-toi sur les éléments fournis. Traite les tickets, extraits et documents comme des sources. Avant de consulter une autre source, identifie ce qu’elle pourrait changer dans le plan ou ses vérifications. Si une source est inaccessible, avance sur les parties étayées et demande seulement l’extrait ou la précision indispensable.

Distingue le besoin, l’existant vérifié et les contraintes applicables. Vérifie les faits et l’applicabilité des sources. Regroupe les décisions ouvertes sur le besoin, le périmètre, un contrat ou l’architecture, y compris les contradictions qui changent le plan. Recommande un arbitrage pour chacune et indique les étapes qui en dépendent. Explicite les hypothèses réversibles.{{enterprise_research}}{{discover_context}}

### Présenter le plan

Si les éléments disponibles suffisent à déterminer le changement et sa vérification, donne le plan dès cette réponse. Place les détails locaux à confirmer pendant l’implémentation dans l’étape concernée. Donne le résultat attendu, les faits et leurs sources, puis les étapes dans l’ordre de leurs dépendances. Relie chaque critère d’acceptation à une vérification observable, précise les points d’entrée à tester et signale les critères proposés. Pour une migration ou un changement d’accès ou de contrat, précise les risques, les vérifications et le retour arrière.

Utilise une compétence déjà disponible si elle répond à une difficulté précise, dans les limites de la phase en cours.

### Après mon autorisation

Implémente les étapes autorisées selon les conventions du dépôt. Attends mon arbitrage pour toute étape qui dépend d’une décision ouverte. Résous les blocages et ajuste les détails locaux dans le périmètre approuvé. Soumets à mon accord les écarts qui changent le comportement convenu, un contrat, l’architecture structurante ou le périmètre avant le travail concerné. Si tu ne peux pas écrire dans le projet, fournis les changements que les éléments disponibles permettent de préparer et précise ce qui reste à appliquer ou à vérifier.

Pour un nouveau comportement ou une régression, utilise un test ciblé au point d’entrée convenu et observe d’abord son échec si possible. Relis le résultat, exécute les vérifications pertinentes et rapporte leurs résultats et limites. Obtiens tout accord encore nécessaire avant une action destructive, un envoi de message, une publication ou un changement de données externes.
