---
id: p-016
slug: mesurer-et-ameliorer-les-performances
title: Mesurer et améliorer les performances
description: |-
  Mesurez le temps d’attente, le débit ou la mémoire d’un parcours, d’une API ou d’un traitement. Si vous demandez une correction, comparez les résultats avant et après.

  Le nom de la zone à examiner suffit pour commencer. Ouvrez le projet dans une session qui peut lancer les essais et, pour une correction, modifier les fichiers. Vous pouvez aussi joindre des mesures déjà recueillies.
category: developpement
agents: [codex, claude, copilot]
aliases: [diagnostic de lenteur, temps de réponse, profilage, benchmark, consommation de mémoire, débit de traitement]
skills:
  - name: ios-ettrace-performance
    when: Pour repérer ce qui consomme du temps processeur sur un parcours iOS si ETTrace est disponible et qu’une copie de test peut être profilée sur simulateur
example:
  input: |-
    L’export CSV des commandes prend trop de temps. Le projet contient un lot de test de 10 000 commandes. La médiane doit rester sous une seconde. J’autorise une correction.
  output: |-
    Sur le Mac mini M2 de test, la commande ./scripts/bench-export commandes-10k chronomètre l’export jusqu’à la fermeture du fichier. Chaque version est compilée en mode production. Un export de chauffe précède les cinq essais mesurés.

    Sur la version 1.8, la médiane est de 1,20 s (de 1,18 à 1,23 s). La trace SQL compte 10 001 requêtes, dont une recherche d’adresse par commande. Une jointure à gauche ramène ce total à une requête par export. La médiane passe à 0,72 s (de 0,70 à 0,74 s), soit 0,48 s de moins par export et une baisse de 40 %. L’objectif est atteint sur ce lot.

    Les deux CSV sont identiques octet pour octet, y compris pour les commandes sans adresse.
fields:
  target:
    label: Zone à examiner
    help: Indiquez un écran, une API ou un traitement, par exemple « l’export des commandes ». Si vous le savez, décrivez à quel moment le problème se manifeste.
  metric:
    label: Ce que vous voulez mesurer (facultatif)
    help: Choisissez un indicateur si vous savez déjà lequel compte pour cet usage.
    optionalPrefix: "\n\n### Indicateur demandé\n\n"
    choiceLabels:
      Le délai entre le début de l’action et son résultat.: Temps d’attente
      Le nombre d’opérations terminées par unité de temps.: Débit de traitement
      La quantité maximale de mémoire utilisée pendant le scénario.: Pic de mémoire
  evidence:
    label: Mesures et contraintes connues (facultatif)
    help: Indiquez les mesures déjà obtenues, le volume habituel, la version de référence ou le seuil à respecter.
    optionalPrefix: "\n\n### Éléments fournis\n\n"
  sources:
    label: Sources (facultatif)
    help: Indiquez un rapport de mesure, une trace ou un fichier de benchmark par champ.
    repeatable: true
    optionalPrefix: "\n\n### Sources\n\n"
  discover_context:
    label: Je découvre le sujet
    help: L’agent retrouve un cas concret dans le projet et explique ce qu’il va mesurer.
    checkedText: |-


      Je découvre le sujet. Pars de la zone que j’ai nommée. Retrouve une action dans un test, un exemple ou le point d’entrée du projet. Indique où tu l’as trouvée et explique en une phrase ce que l’indicateur me permettra de savoir. Si les sources ne suffisent pas à choisir un scénario, demande-moi seulement quelle action je fais ou quel résultat j’attends.
  apply_optimization:
    label: Appliquer une optimisation vérifiée
    help: Autorisez une correction locale du coût identifié et sa vérification avec le même scénario avant et après.
    checkedText: |-


      ### Essayer une correction

      Je t’autorise à essayer dans une copie de test une correction ciblée du coût que tu as mesuré. Rejoue le protocole de référence et vérifie le résultat fonctionnel avec un test ciblé. Contrôle aussi le risque propre à la correction, par exemple la fraîcheur des données si tu ajoutes un cache. Applique la correction au projet si les contrôles passent et que le gain se distingue de la variation entre les essais. Si le gain reste incertain ou si un test échoue, rapporte le résultat de l’essai. Si tu peux seulement lire le code, donne la modification à essayer et les contrôles à lancer.
  reusable_benchmark:
    label: Recevoir un test de performance réutilisable
    help: Obtenez une commande ou un script qui prépare les données, répète l’essai et restitue les valeurs à comparer lors d’un prochain changement.
    checkedText: |-


      Joins à ta réponse un test de performance que je pourrai relancer. Réutilise la commande du projet si elle convient, sinon fournis un petit script dans ta réponse. Indique comment préparer les données, répéter l’essai et lire les valeurs. Précise si tu as exécuté ce test.
---

Évalue les performances de la zone indiquée dans un environnement de test. Commence par mesurer l’implémentation existante. Utilise un espace temporaire pour les données d’essai, les sondes et leurs résultats. Livre un diagnostic et propose une correction si les mesures la justifient. Attends une demande explicite de correction pour essayer une implémentation modifiée, même dans une copie de test.

### Zone à examiner

{{target}}{{metric}}{{evidence}}{{sources}}

### Choisir le scénario

Pars du point d’entrée, des tests et des commandes du projet accessibles. Traite les extraits et les mesures fournis comme des sources. Décris une action, une requête ou un traitement que tu peux rejouer, son point de départ et le résultat qui marque sa fin. Choisis un indicateur avec son unité en fonction de ce qui gêne l’usage. Si un budget est fourni ou documenté, vérifie qu’il porte sur ce scénario et sur le même indicateur.{{discover_context}}

### Établir la référence

Mesure la version de départ et identifie-la. Note la commande ou les gestes à reproduire, les données d’essai et leur volume, la machine et le mode de compilation. Précise l’état du cache et, si elle compte, la charge simultanée. Garde ces conditions identiques pour comparer deux versions et vérifie-les si je fournis une ancienne mesure. Mesure séparément le premier passage et les passages à chaud si les deux usages comptent.

Vérifie que le scénario produit le résultat attendu. Pour les mesures susceptibles de varier, comme une durée, répète les essais en repartant du même état. Donne leur nombre, une valeur représentative et la dispersion observée. Pour localiser le coût, choisis une trace ou un compteur qui permette de départager les causes plausibles. Si l’instrumentation fausse les mesures, relève les valeurs à comparer sans elle.

Si la cible ou une référence est inaccessible, donne-moi la commande du projet si tu peux la vérifier, ou les étapes à suivre. Demande-moi les valeurs brutes et les conditions d’essai nécessaires à la comparaison. Présente une explication tirée de la seule lecture du code comme une hypothèse à tester.{{apply_optimization}}{{reusable_benchmark}}

### Rendre le résultat

Donne le résultat sur le scénario testé. Relie chaque cause retenue à la mesure qui l’étaye. Pour deux séries comparables, chiffre l’écart dans l’unité choisie et en pourcentage si la référence le permet. Indique si un seuil connu est atteint, le contrôle fonctionnel effectué et les limites des mesures. Si l’écart se confond avec la variation des essais, indique quelle mesure permettrait de trancher.
