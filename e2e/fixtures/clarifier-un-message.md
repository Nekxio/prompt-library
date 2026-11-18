---
id: test-clarify-message
slug: clarifier-un-message
title: Clarifier un message
description: Faites ressortir la demande et son échéance en gardant le ton de votre message.
category: redaction
agents: [claude, copilot]
aliases: [reformuler un mail, réécrire un courriel]
example:
  input: >-
    À l’équipe : « Bonjour, je prépare la commande vendredi. Pour les tailles,
    il me les faudrait jeudi midi si possible. Merci ! »
  output: >-
    Bonjour, pouvez-vous m’envoyer vos tailles d’ici jeudi midi ?
    Je pourrai ainsi préparer la commande vendredi. Merci !
fields:
  destinataire:
    label: Destinataire
    help: Indiquez qui lira le message et ce que cette personne sait déjà.
  message:
    label: Message à retravailler
---

Réécris le message ci-dessous pour {{destinataire}}. Place l’action attendue et son échéance au premier endroit où elles sont compréhensibles. Conserve le degré de formalité, les engagements pris et les informations nécessaires pour répondre.

{{message}}

Rends une version prête à envoyer. Si le texte laisse un doute sur la personne qui doit agir ou la date, formule une question à l’auteur après la proposition.
