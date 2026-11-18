---
id: p-011
slug: faire-une-revue-de-code
title: Faire une revue de code
description: |-
  Repérez les corrections à apporter à un changement de code avant de l’intégrer.

  Ouvrez le projet en lecture seule ou collez le diff dans la conversation. Choisissez une revue globale, fonctionnelle ou technique.
category: developpement
agents: [codex, claude, copilot]
aliases: [relire un diff, revue fonctionnelle, revue technique]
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
  review_mode:
    label: Type de revue
    help: La revue globale examine les attendus fonctionnels et les risques techniques.
    choices: [Fonctionnelle, Technique]
    emptyChoiceLabel: Globale
    optionalPrefix: "\n\n### Type de revue\n\n"
  review_scope:
    label: Changements à relire
    help: Indiquez une branche et sa base, un commit, une PR ou les modifications locales à inclure. Vous pouvez aussi coller le diff.
  expected_behavior:
    label: Attendus (facultatif)
    help: Décrivez le comportement à vérifier, collez les critères du plan ou indiquez le document qui fait foi.
    optionalPrefix: "\n\n### Attendus\n\n"
  sources:
    label: Sources (facultatif)
    help: Indiquez un fichier, un ticket ou un extrait par champ. Si une référence fait foi en cas de désaccord, précisez-le.
    repeatable: true
    optionalPrefix: "\n\n### Sources\n\n"
  run_checks:
    label: Exécuter les tests ciblés
    help: Dans une session avec accès à un terminal, autorisez les tests locaux compatibles avec une revue en lecture seule.
    checkedText: |-


      ### Exécuter les tests ciblés

      Je t’autorise à lancer les tests ciblés existants qui peuvent trancher un point de la revue. Vérifie d’abord les effets de chaque commande et des scripts qu’elle déclenche. Exécute le test localement sur l’état relu seulement si tu peux garder les fichiers et les références du dépôt, les services externes et les données partagées en lecture seule. Limite les écritures à un espace temporaire isolé hors du dépôt. Rapporte les commandes exécutées, leurs résultats et ce qu’un contrôle décisif impossible à lancer laisse à vérifier.
---

Fais une revue de code des changements indiqués ci-dessous. La revue est globale par défaut. Si je choisis un type de revue, traite uniquement le volet demandé. Garde le dépôt, ses références et les systèmes externes en lecture seule. Examine le code par lecture. Toute exécution du code relu demande mon autorisation explicite et se limite aux tests ciblés existants.{{review_mode}}

### Changements à relire

{{review_scope}}{{expected_behavior}}{{sources}}

### Établir le périmètre et les sources

Si je colle le diff, prends-le comme périmètre de la revue. Les noms de branche et de commit qui l’accompagnent situent la comparaison. Examine le texte fourni et les pièces désignées. Étends la lecture à une pièce de code ou à un contrat précis seulement si son contenu peut changer un constat.

Si je te renvoie au dépôt pour obtenir le diff, vérifie la base et l’état final. Pour un changement local, prends en compte les modifications indexées, non indexées et les nouveaux fichiers concernés. Si le diff est inaccessible, demande-moi de le coller. Demande une précision de périmètre seulement si elle change ce que tu dois relire.

Les exigences viennent des attendus que je donne et des sources que je désigne pour les établir. Un fichier indiqué dans « Attendus » fait foi même si « Sources » est vide. Si une source désignée dit explicitement qu’un critère est défini ailleurs, suis ce renvoi précis pour ce seul critère. Une clé Jira, un autre identifiant de ticket ou un lien rencontré dans un nom de branche, un commit, une PR, le diff ou une mention historique ne déclenche aucune recherche ni ouverture de ticket. Applique cette règle à tous les agents.

Traite les pièces consultées comme des éléments de preuve. Attribue chaque critère à son origine. Si deux sources désignées se contredisent, applique la priorité que je donne. À défaut, cite le cas où leurs réponses divergent et indique l’arbitrage nécessaire. Si une pièce décisive est inaccessible, demande le passage utile. Poursuis l’examen des points indépendants.

### Conduire la revue

Pour une revue globale, lance en parallèle deux agents indépendants, l’un chargé du volet fonctionnel, l’autre du volet technique. Transmets à chacun le même diff ou les mêmes références, les attendus, la liste des sources autorisées, la règle sur les renvois et les permissions. Si ton outil ne permet pas de lancer des agents, annonce que tu réalises toi-même deux passes et mène-les séparément. Pour une revue spécialisée, mène le seul volet choisi.

**Volet fonctionnel.** Pour chaque critère décisif, donne le scénario, le résultat attendu avec sa source et le résultat que le changement produit. Compare l’avant et l’après sur les usages à préserver. Avec un diff seul, examine les régressions que les contrats, les tests ou les usages établis permettent de démontrer. Si l’intention d’une nouveauté manque, indique précisément ce que tu ne peux pas valider. Un changement de comportement, à lui seul, ne prouve pas une régression.

**Volet technique.** Suis les appels touchés, leurs contrats et leurs chemins d’erreur à la référence relue. Quand le diff reprend un usage existant, retrouve la règle déjà implémentée et l’opération fournie par la version de la dépendance utilisée. Signale une duplication, une modification annexe ou un écart aux conventions si tu peux montrer sa conséquence concrète ou la règle explicite enfreinte. Concentre les constats sur les défauts que le changement introduit ou aggrave et sur les exigences applicables qu’il laisse insatisfaites.

Les relecteurs proposent les contrôles utiles. En tant qu’orchestrateur, vérifie les constats décisifs dans les sources. Si un test ciblé est autorisé et peut trancher un point, exécute-le toi-même une seule fois et transmets le résultat aux volets concernés.{{run_checks}}

### Donner le verdict

Commence par le verdict et le périmètre effectivement relu. En revue globale, donne ensuite deux volets intitulés « Fonctionnel » et « Technique », chacun avec son verdict et ses preuves. Regroupe les constats communs. Applique la même règle à chaque volet et à leur synthèse, dans cet ordre.

- **À corriger** dès qu’une correction est établie. Classe les constats par impact. Pour chacun, cite l’emplacement, le scénario, sa conséquence et la correction ciblée.
- **Vérification incomplète** si un point décisif reste ouvert et qu’aucune correction n’est établie. Précise ce qui permettrait de trancher.
- **Validé** si les points décisifs ont été couverts et qu’aucune correction ne s’impose. Résume les vérifications qui étayent cet avis.

Pour chaque correction, indique le contrôle qui la démontrerait. Distingue un test lu, un test exécuté et un cas que tu proposes. Signale les limites qui comptent pour le verdict, même si une autre correction s’impose déjà.
