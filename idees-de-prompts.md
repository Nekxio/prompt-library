# Idées de prompts

Trois pistes pour compléter la recherche d’informations, le plan d’implémentation et la revue de code. À essayer dans cet ordre.

## 1. Diagnostiquer une régression

- **Entrées :** symptôme observé, comportement attendu, version et environnement, changements récents et extraits de logs sans secrets ni données personnelles.
- **Résultat attendu :** séparer les faits des hypothèses, classer les causes plausibles et proposer la vérification qui les départage, avec le résultat attendu pour chaque hypothèse. Ne pas modifier le code tant que la cause n’est pas étayée.

## 2. Décider si une version est prête à sortir

- **Entrées :** version à livrer, environnement cible, parcours critiques et résultats des contrôles déjà effectués.
- **Résultat attendu :** un feu vert ou rouge motivé. Distinguer les contrôles réussis des contrôles manquants, préciser ce qui bloque la sortie, le seuil à partir duquel il faut interrompre le lancement et les conditions du retour arrière. Ne rien déployer.

## 3. Reprendre un chantier en cours

- **Entrées :** branche, ticket ou dernière note de suivi.
- **Résultat attendu :** une fiche de reprise fondée sur l’état réel du projet : ce qui est fait, les décisions prises, les vérifications déjà effectuées, le blocage s’il y en a un et la prochaine action utile. La fiche doit suffire à un collègue ou à un autre agent pour reprendre sans refaire les mêmes vérifications.

## Variante du prompt « Faire une revue de code »

**Vérifier un correctif critère par critère.** À partir du ticket et du diff, donner pour chaque critère d’acceptation un statut (satisfait, non satisfait ou non vérifié), la preuve disponible et, s’il manque une preuve, le test qui permettrait de trancher. C’est un mode ciblé de la revue existante, pas un prompt séparé.
