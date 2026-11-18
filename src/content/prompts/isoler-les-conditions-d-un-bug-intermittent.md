---
id: p-013
slug: isoler-les-conditions-d-un-bug-intermittent
title: Isoler les conditions d’un bug intermittent
description: |-
  Retrouvez les manipulations qui font apparaître un défaut intermittent et comparez leur résultat à celui d’un essai témoin.

  Décrivez le symptôme ou indiquez un ticket accessible. Pour que l’agent réalise les essais, ouvrez une version de test de l’application.
category: developpement
agents: [codex, claude, copilot]
aliases: [reproduire un bug, bug aléatoire, scénario de reproduction]
skills:
  - name: ios-debugger-agent
    when: Pour rejouer le parcours sur un simulateur iOS local lorsqu’une compilation de test est autorisée
example:
  input: Parfois, quand je reviens à la liste des tâches, le filtre « En retard » a disparu.
  output: |-
    Sur la version 3.4, activez « En retard », ouvrez une tâche, puis revenez à la liste avec le bouton Précédent du navigateur. Le filtre a disparu lors de 4 essais sur 10.

    Pour le témoin, repartez de la même liste filtrée, ouvrez la même tâche et revenez par le menu de l’application. Le filtre est resté actif lors des 10 essais. Le mode de retour est une piste. La cause dans le code reste à établir.
fields:
  report:
    label: Signalement
    help: Décrivez ce qui se passe ou indiquez un ticket. Si vous les connaissez, ajoutez le résultat attendu, la version et les essais déjà réalisés.
  sources:
    label: Sources (facultatif)
    help: Indiquez un ticket, un extrait de journal ou un compte rendu d’essai par champ.
    repeatable: true
    optionalPrefix: "\n\n### Sources\n\n"
  guided_trials:
    label: Faire réaliser les essais par un collègue
    help: Recevez un message à transmettre à la personne qui observe le défaut sur son poste.
    checkedText: |-


      Mon collègue réalisera les essais. Remets-moi un message prêt à lui transmettre avec le point de départ, les deux manipulations à comparer et ce qu’il doit noter. Attends ses observations, puis choisis la suite à partir de son retour.
  installed_build:
    label: Tester l’application telle qu’elle est installée
    help: Utilisez les actions habituelles et les journaux déjà disponibles, sans ajouter de traces ni recompiler l’application.
    checkedText: |-


      Fais les essais uniquement sur les versions déjà installées, avec leur configuration actuelle. Pour observer le défaut, utilise les actions ordinaires de l’application et ses journaux existants. Cette contrainte vaut aussi pour le témoin et pour toute version de référence.
  compare_versions:
    label: Comparer avec une version de référence
    help: Indiquez la référence dans le signalement si vous la connaissez. Le même parcours sera essayé sur les deux versions.
    checkedText: |-


      Utilise la même séquence sur la version signalée et sur la version de référence, dans des conditions comparables. Note le résultat de chaque version. Si la référence manque ou reste inaccessible, avance sur la version disponible et indique ce qu’il faut pour terminer la comparaison.
---

Isole les conditions dans lesquelles apparaît le bug fonctionnel décrit ci-dessous. Cherche la séquence la plus courte que tu peux vérifier et un essai témoin avec lequel la comparer.

### Signalement

{{report}}{{sources}}

### Organiser les essais

Traite le signalement comme un témoignage. Si je fournis un ticket, lis-le. Identifie le symptôme observable, le résultat attendu et le point de départ. Tiens compte des essais déjà faits. Demande une précision ou un extrait inaccessible seulement si cette information change le prochain essai. Pour un signalement de sécurité, limite le compte rendu aux observations déjà fournies.

Par défaut, mène les essais toi-même dans l’environnement de test accessible, avec des données d’essai et les actions habituelles de l’application. Si le défaut se manifeste sur un poste auquel tu n’as pas accès, donne-moi les manipulations et l’observation à te rapporter. Reprends à partir des résultats reçus.{{guided_trials}}{{installed_build}}{{compare_versions}}

### Rejouer et réduire le scénario

Pars du parcours signalé. Choisis un témoin qui change un seul facteur susceptible d’expliquer le symptôme. Repars du même état initial pour chaque essai. Note, pour chaque variante, le nombre d’apparitions du défaut et le nombre d’essais effectués. Adapte les répétitions à la fréquence observée, au temps disponible et à ce qu’un essai supplémentaire permettrait de départager.

Quand le défaut réapparaît, retire une étape ou simplifie une donnée à la fois, puis rejoue la séquence raccourcie. Si les modalités choisies le permettent, tu peux créer un petit script local pour répéter le parcours ou ajouter une trace temporaire dans une copie de test pour départager deux explications. Si cette trace peut changer le comportement observé, rejoue le cas sur la version d’origine.

### Restituer le résultat

Donne la version et les conditions utiles, les étapes de la séquence la plus courte vérifiée, puis le témoin et les comptages obtenus. Précise qui a observé chaque résultat. Joins le script s’il permet de rejouer le cas. Indique ce que la comparaison établit et ce qui reste à expliquer.

Si le défaut n’a pas été reproduit ou si les essais ne permettent pas d’isoler un facteur, rapporte les observations disponibles et ce qui manque pour conclure. Propose un autre essai si son résultat peut départager les explications restantes. Termine au compte rendu de reproduction.
