---
id: test-lesson
slug: construire-une-seance
title: Construire une séance
description: Préparer une activité à partir de productions contrastées.
category: enseignement
agents: [claude]
skills:
  - name: plan-seance-test
    when: Pour décliner une activité selon les acquis du groupe.
    url: https://skills.sh/example/education/plan-seance-test
  - name: varier-activites-test
    when: Pour proposer des variantes à partir des mêmes productions.
  - name: relire-les-consignes-test
    when: Pour repérer les consignes que les élèves pourraient interpréter de plusieurs façons.
    url: https://github.com/example/education/blob/main/skills/relire-les-consignes-test/SKILL.md
  - name: construire-un-bareme-test
    when: Pour relier chaque critère à un objectif de la séance.
    url: https://example.com/skills/bareme
  - name: adapter-les-supports-a-des-temps-et-des-niveaux-tres-differents-test
    when: Pour prévoir une version de l’activité quand les groupes avancent à des rythmes différents.
  - name: anticiper-le-bilan-test
    when: Pour préparer une question de bilan qui aide à choisir la prochaine activité.
    url: https://skills.sh/example/education/anticiper-le-bilan-test
recommendedModels:
  gpt:
    model: GPT Test
    effort: Medium
  claude:
    model: Claude Test
    effort: High
fields:
  duree:
    label: Durée de la séance
    choices: [30 minutes, 45 minutes]
  public:
    label: Public et acquis
---

Pour {{public}}, prépare une activité de {{duree}} à partir de productions contrastées.
