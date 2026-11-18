---
id: p-015
slug: couvrir-un-comportement-par-des-tests
title: Couvrir un comportement par des tests
description: |-
  Repérez ce que les tests vérifient déjà et préparez les cas manquants, avec les données à utiliser et le résultat attendu.

  Ouvrez le projet ou joignez le ticket et les extraits utiles. Pour ajouter les tests et les exécuter, utilisez une session qui peut modifier les fichiers du projet et lancer sa suite de tests.
category: developpement
agents: [codex, claude, copilot]
aliases: [écrire des tests, cas de test, couverture de tests, test de non-régression]
example:
  input: >-
    Les frais de port sont de 4 € sous 50 € d’achats et offerts dès 50 €.
    La fonction prend et renvoie des centimes. Le seul test de tests/shipping.test.ts
    vérifie que shippingFee(6000) renvoie 0.
  output: |-
    Le test à 60 € couvre déjà un panier au-dessus du seuil. Ajoutez deux cas dans tests/shipping.test.ts.

    Pour un panier de 49,99 €, shippingFee(4999) doit renvoyer 400.
    Pour un panier de 50 €, shippingFee(5000) doit renvoyer 0. Ce cas échouerait si la gratuité commençait strictement au-dessus de 50 €.

    Ces deux cas sont proposés et restent à exécuter.
fields:
  test_target:
    label: Comportement à tester
    help: Décrivez une action à vérifier ou indiquez simplement un ticket, un écran ou une zone du projet.
  known_context:
    label: Repères connus (facultatif)
    help: Indiquez les résultats attendus, la suite de tests à compléter et les limites de la demande.
    optionalPrefix: "\n\n### Repères fournis\n\n"
  sources:
    label: Sources (facultatif)
    help: Indiquez un critère d’acceptation, un test existant ou un exemple de référence par champ.
    repeatable: true
    optionalPrefix: "\n\n### Sources\n\n"
  discover_context:
    label: Je découvre le projet
    help: L’agent retrouve où la règle s’applique et vous montre comment reconnaître le résultat sur un exemple.
    checkedText: |-


      Je découvre le projet. Retrouve où l’action se déclenche, où la règle est décrite et quel test voisin aide à la comprendre. Donne-moi les chemins ou extraits utiles. Si plusieurs parcours restent plausibles, illustre le choix par un exemple et demande-moi lequel tester en priorité.
  test_level:
    label: Niveau de test souhaité (facultatif)
    help: Laissez ce champ vide pour que l’agent choisisse où vérifier la règle.
    optionalPrefix: ' '
    choiceLabels:
      Je souhaite des tests unitaires.: Une règle isolée (test unitaire)
      Je souhaite des tests d’intégration.: Plusieurs composants ensemble (test d’intégration)
      Je souhaite des tests de bout en bout.: Un parcours complet (test de bout en bout)
  implement_tests:
    label: Ajouter et exécuter les tests
    help: Autorisez l’agent à écrire les tests dans le projet et à les lancer avec des données d’essai locales.
    checkedText: |-


      ### Ajouter et exécuter les tests

      Ajoute ou complète les tests en suivant les conventions du projet. Lance sa commande de test ciblée dans l’environnement de test local avec des données d’essai isolées. Limite les modifications aux tests et à leurs données. Si un test échoue, vérifie sa préparation et son assertion. Si le produit contredit un attendu confirmé, conserve le test qui révèle l’écart et rapporte le résultat obtenu. Indique les fichiers modifiés, les commandes lancées et leurs résultats. Avec un accès en lecture seule, fournis le test prêt à intégrer si tu connais les conventions de la suite. Si le terminal manque, précise comment le lancer.
---

Prépare des cas de test pour le comportement ci-dessous. Par défaut, travaille en lecture seule et propose les cas sans lancer la suite.

### Comportement à tester

{{test_target}}{{known_context}}{{sources}}

### Établir le résultat attendu

Lis les références citées et traite les extraits fournis comme des sources. Si tu as accès au projet, retrouve le point d’entrée et lis les assertions des tests voisins. Cite la règle ou l’exemple qui fixe chaque résultat attendu. Si je veux préserver le comportement actuel, précise sur quelle observation tu t’appuies.

Si deux sources divergent, montre sur quelle entrée leurs résultats diffèrent. Un écart entre un attendu confirmé et le code donne un cas à tester. Si l’attendu reste incertain, demande seulement l’extrait ou la décision qui lèverait le doute et avance sur les autres cas.{{discover_context}}

### Choisir les cas

Pars d’un usage courant. Pour un cas déjà couvert, cite le test et l’assertion qui le vérifie. Ajoute une valeur limite, un refus ou un effet à contrôler quand ce cas peut révéler un défaut distinct. Utilise le niveau de test demandé ou choisis le plus simple qui permette d’observer le résultat. Signale tout effet qui demanderait un autre niveau.{{test_level}}

Pour chaque cas à ajouter ou à renforcer, donne les données de départ, l’action et la valeur, l’état ou le message attendu. Indique quel défaut il détecterait et, si tu as pu consulter la suite, où il s’insère. Présente le risque principal en premier. Précise quels cas restent à exécuter et ce que tu n’as pas pu vérifier faute d’accès.{{implement_tests}}
