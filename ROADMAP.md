# Faire grandir la bibliothèque à partir des prompts qui servent vraiment

**La fonctionnalité que je mettrais en tête est « En faire un modèle ».** Vous venez d’obtenir un bon résultat dans un outil d’IA, parfois après deux ou trois reformulations. Vous récupérez la consigne qui a fonctionné, vous sélectionnez les passages qui changeront la prochaine fois, puis vous voyez exactement ce qu’un ami devra remplir pour s’en servir. C’est l’évolution qui réunit le mieux vos trois objectifs.

Le catalogue compte **quatre prompts** répartis entre le développement (deux), la rédaction et la recherche. La bibliothèque prévoit six catégories. La recherche, les formulaires, l’aperçu, la copie et les liens directs existent déjà. Je classe donc les idées pour votre usage personnel d’abord, avec vos amis comme futurs lecteurs. L’effort indiqué est relatif au site actuel.

## Les six évolutions les plus pertinentes

Les six premières évolutions sont disponibles dans le code. L’atelier crée un fichier Markdown dans le navigateur. La recherche, les favoris, le dernier prompt copié et la retouche fonctionnent dès l’ouverture du site. Les fiches affichent leurs exemples lorsqu’ils sont renseignés et proposent un lien pour ouvrir un brouillon de suggestion dans `Nekxio/prompt-library`. [Configuration des suggestions](README.md#github-suggestions)

| Rang  | Évolution                                                            | Ce que cela apporterait                                                                                                                                                                                                                                                             | Effort estimé  |
| ----- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| **1** | **Transformer une bonne consigne en modèle**                         | Dans un atelier d’auteur local, coller une consigne, sélectionner « équipe produit » et en faire un champ _Destinataire_. Essayer le formulaire, puis exporter le modèle Markdown après avoir retiré les détails propres au cas réel.                                               | Moyen          |
| **2** | **Montrer le résultat avant de demander de remplir le formulaire**   | Sur « Clarifier un message », afficher un brouillon fictif et sa reformulation. Un ami comprend en dix secondes ce qu’il obtiendra. Sur une revue de code, préciser aussi ce qu’il lui faut pour commencer, par exemple un dépôt ouvert ou un diff à coller.                        | Faible à moyen |
| **3** | **Retrouver un prompt avec ses propres mots**                        | « revue code » retrouve « Faire une revue de code » et « reformuler un mail » retrouve « Clarifier un message ». Les mots peuvent figurer dans un ordre différent. Les titres et les synonymes choisis par l’auteur passent en premier.                                             | Faible         |
| **4** | **Suggérer une modification sur GitHub**                             | Le lien « Suggérer une modification » ouvre un brouillon de ticket GitHub. Seuls le titre du modèle et le lien de sa fiche sont préremplis. Le lecteur écrit sa suggestion et l’envoie. Vous la retrouvez dans les Issues du dépôt et décidez si vous modifiez le fichier Markdown. | Faible         |
| **5** | **Épingler ses indispensables et retrouver le dernier prompt copié** | Chacun retrouve ses habitudes sur son navigateur. Vos trois favoris peuvent être différents de ceux d’un ami. Seuls les identifiants des modèles sont conservés, les réponses saisies restent dans l’onglet.                                                                        | Faible         |
| **6** | **Retoucher juste cette copie**                                      | Après avoir rempli les champs, le bouton « Modifier le texte » permet de reprendre une phrase avant de copier. Au rechargement, la fiche recompose le prompt à partir du modèle et des réponses compatibles conservées dans l’onglet.                                               | Moyen          |

## Les deux évolutions retenues

### 12. Retrouver les prompts et les skills depuis un outil d’IA

La fiche « Concevoir un plan d’implémentation » recommande `grilling` pour trancher une décision de périmètre. Les auteurs peuvent ajouter un lien vers une source partageable. Le connecteur MCP donne accès au catalogue, au texte des prompts et à ces conseils depuis une conversation avec Codex ou Claude Code. [Configuration des clients](README.md#connect-codex-or-claude-code)

### 15. Indiquer les modèles et l’effort conseillés

Le bloc « Modèles conseillés » accepte une recommandation GPT, une recommandation Claude, ou les deux. Chaque entrée indique le modèle et le niveau d’effort tels qu’ils apparaissent dans l’outil. L’auteur renseigne ces conseils au fil des essais. [Guide d’auteur](README.md#recommend-a-skill-or-a-model)

## Les autres décisions

- Les raccourcis vers une fiche ou une recherche (rang 8) et la comparaison des réponses entre versions à partir de cas fictifs (rang 13) sont reportés.
- Le parcours guidé du rang 9 est écarté. Les lecteurs peuvent combiner les prompts qui leur conviennent.
- Le rang 11 est couvert par la suggestion sur GitHub au rang 4.
- Le rang 16 sur les espaces privés et la synchronisation est clos. La retouche temporaire et la restauration des réponses dans l’onglet sont décrites au rang 6.
- Les rangs 7, 10, 14, 17 et 18 sont écartés.

## Le premier essai que je ferais

**Je commencerais par cinq consignes que vous avez déjà utilisées au moins deux fois.** Pour chacune, je garderais la formulation qui a donné le meilleur résultat, un exemple fictif et un critère simple pour juger la réponse. Les tâches réellement répétées guideraient le contenu, qu’il s’agisse de comparer deux sources, de préparer une séance ou de transformer des notes en décisions.

Je prendrais ensuite **« Clarifier un message » comme fiche pilote**. Elle est assez familière pour qu’un ami puisse l’essayer seul. Trois observations permettraient de décider quoi construire ensuite : les mots qu’il tape pour la retrouver, sa capacité à prévoir le résultat avant de remplir les champs, et les retouches qu’il fait après la réponse de l’IA. Pour votre propre usage, le signal le plus parlant serait de rouvrir spontanément cette fiche la prochaine fois que la tâche se présente.

Les essais avec vos amis permettront de réévaluer ce classement. Les tests navigateur couvrent les fiches du catalogue ainsi que deux modèles réservés aux tests. Le guide d’auteur précise comment déclarer les champs facultatifs. [Tests navigateur](e2e/library.spec.ts) · [Guide d’auteur en texte](src/content/prompts/AUTHORING.txt#L68)
