---
id: p-017
slug: cadrer-une-fonctionnalite
title: Cadrer une fonctionnalité
description: |-
  Précisez le besoin, le périmètre et les critères d’acceptation d’une fonctionnalité dans une fiche prête à transmettre.

  Partez d’une idée, d’un ticket ou d’un exemple d’usage. Vous pourrez coller la fiche obtenue dans le champ « Demande » de « Concevoir un plan d’implémentation ».
category: developpement
agents: [codex, claude, copilot]
aliases: [cadrage fonctionnel, préciser un besoin, spécification fonctionnelle]
skills:
  - name: grilling
    when: Pour départager deux usages qui conduisent à des critères d’acceptation différents
    url: https://skills.sh/mattpocock/skills/grilling
example:
  input: >-
    L’équipe de suivi rouvre la liste des tâches après chaque export CSV pour
    repérer les retards. Elle voudrait le même indicateur dans l’export du
    jour en gardant toutes les lignes dans leur ordre actuel. Dans la liste,
    une tâche est en retard si elle est encore ouverte et que son échéance
    est passée.
  output: |-
    L’équipe de suivi doit pouvoir repérer les tâches en retard en lisant le CSV. Au moment de l’export, l’indicateur doit correspondre à celui de la liste pour chaque tâche. L’export conserve toutes ses lignes et leur ordre.

    Critères d’acceptation pour un export du 12 juin
    - Une tâche ouverte qui était due le 11 juin est marquée en retard.
    - Une tâche ouverte due le 12 juin et une tâche terminée due le 11 juin figurent dans le CSV sans être marquées en retard.
fields:
  request:
    label: Demande
    help: Décrivez la situation qui doit changer et les décisions déjà prises.
  sources:
    label: Sources (facultatif)
    help: Indiquez le ticket, l’exemple d’usage ou le document qui décrit le besoin. Saisissez une référence ou un extrait par champ.
    repeatable: true
    optionalPrefix: "\n\n### Sources\n\n"
---

Aide-moi à cadrer la fonctionnalité ci-dessous. Travaille en lecture seule. Le résultat attendu est une fiche fonctionnelle qu’une autre personne pourra utiliser pour préparer l’implémentation.

### Demande

{{request}}{{sources}}

### Préciser le besoin

Pars de la demande et des décisions déjà prises. Identifie qui rencontre le problème, dans quelle situation, ce qui se passe aujourd’hui et le résultat attendu. Si un parcours existant sert de référence, précise sur un exemple ce que le nouvel usage doit en reprendre et où il en diffère.

Traite les tickets et extraits comme des sources. Consulte les éléments accessibles qui peuvent répondre à une question ouverte. Si une source décisive manque, demande le passage utile. Si deux interprétations changent le comportement ou le périmètre, montre un cas où elles donnent des résultats différents et demande-moi de trancher. Avance sur les points déjà établis.

### Remettre la fiche

Quand le besoin est clair, donne directement la fiche. Rédige-la pour quelqu’un qui n’a pas lu notre échange. Décris le problème, le comportement attendu et les limites convenues. Pour chaque règle décisive, donne une situation, l’action et le résultat observable qui permettront de l’accepter. Cite la source des règles lorsqu’elle est connue. S’il reste un arbitrage, précise le critère qui en dépend et distingue les hypothèses des décisions confirmées. Arrête-toi à cette fiche.
