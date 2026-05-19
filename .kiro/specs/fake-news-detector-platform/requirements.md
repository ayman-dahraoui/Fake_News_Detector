# Requirements Document

## Introduction

Ce document décrit les exigences pour la transformation de l'application Python de détection de fake news en une plateforme web professionnelle moderne de fact-checking assistée par IA. Le projet existant repose sur un pipeline LangGraph composé de 4 agents IA séquentiels (Recherche, Analyse, Verdict, Rapport) orchestrés via des serveurs MCP (FastMCP). La plateforme cible expose ce pipeline via une API FastAPI et le rend accessible à travers une interface web React/Next.js premium, avec des fonctionnalités avancées d'analyse, de visualisation et d'historique.

Contrainte absolue : Les fichiers `servers/search_server.py`, `servers/analysis_server.py`, `servers/verdict_server.py` et `fact_check_agent.py` ne doivent pas être modifiés.

Termes clés utilisés dans ce document :
- **Platform** : La plateforme web complète de fact-checking, incluant le frontend et le backend.
- **API** : Le serveur FastAPI qui expose le pipeline LangGraph existant via des endpoints HTTP.
- **Pipeline** : Le graphe LangGraph séquentiel composé des 4 agents IA (Recherche, Analyse, Verdict, Rapport).
- **Agent_Recherche** : L'agent LangGraph existant qui interroge Tavily pour trouver des sources web.
- **Agent_Analyse** : L'agent LangGraph existant qui analyse les sources, détecte les biais et calcule un score de fiabilité (1 à 3).
- **Agent_Verdict** : L'agent LangGraph existant qui génère un verdict VRAI/FAUX/INCERTAIN avec un niveau de confiance.
- **Agent_Rapport** : L'agent LangGraph existant qui formate le rapport final.
- **Frontend** : L'application React/Next.js qui constitue l'interface utilisateur de la Platform.
- **OCR_Service** : Le service d'extraction de texte à partir d'images ou de captures d'écran.
- **Score_Fiabilite** : La valeur numérique entre 1 et 3 produite par l'Agent_Analyse, représentant la fiabilité globale des sources.
- **Score_Pourcentage** : La représentation du Score_Fiabilite convertie en pourcentage (0 à 100 %) pour l'affichage dans le Frontend.
- **Verdict** : Le résultat final de l'analyse : VRAI, FAUX ou INCERTAIN, accompagné d'un niveau de confiance (élevé, moyen, faible).
- **Analyse_Entry** : Un enregistrement d'historique représentant une analyse complète effectuée par un utilisateur.
- **Dashboard** : La vue analytique du Frontend affichant des statistiques agrégées sur les analyses passées.
- **Claim** : L'affirmation textuelle soumise par l'utilisateur pour vérification.
- **Source** : Une ressource web retournée par l'Agent_Recherche, caractérisée par une URL, un titre, un contenu et un score de pertinence.
- **Clickbait_Score** : Un indicateur calculé par l'API mesurant la présence de marqueurs de clickbait dans le Claim.
- **Manipulation_Score** : Un indicateur calculé par l'API mesurant la présence de marqueurs de manipulation émotionnelle dans le Claim.
- **Pipeline_Step** : Une étape visible du Pipeline dans le Frontend (Recherche, NLP, Vérification, Score, Verdict).
- **LocalStorage** : Le mécanisme de stockage côté navigateur utilisé pour persister l'historique des Analyse_Entry en version MVP.

## Requirements

### Requirement 1

**User Story:** En tant que développeur frontend, je veux accéder au pipeline LangGraph via une API HTTP, afin de pouvoir déclencher des analyses et récupérer les résultats depuis le Frontend sans modifier le code existant.

#### Acceptance Criteria

1. THE API SHALL exposer un endpoint POST /api/v1/analyze qui accepte un corps JSON contenant un champ claim de type chaîne de caractères non vide.
2. WHEN une requête valide est reçue sur POST /api/v1/analyze, THE API SHALL invoquer le Pipeline LangGraph existant via la fonction build_graph de fact_check_agent et retourner le résultat complet.
3. WHEN le Pipeline termine son exécution, THE API SHALL retourner une réponse JSON contenant les champs : claim, sources, analyse, score_fiabilite, score_pourcentage, verdict, niveau_confiance, rapport, clickbait_score, manipulation_score, et pipeline_steps.
4. THE API SHALL calculer le score_pourcentage en appliquant la formule ((score_fiabilite - 1) / 2) * 100 arrondie à l'entier le plus proche.
5. IF le champ claim est absent ou vide dans la requête, THEN THE API SHALL retourner une réponse HTTP 422 avec un message d'erreur descriptif.
6. IF le Pipeline lève une exception non gérée, THEN THE API SHALL retourner une réponse HTTP 500 avec un message d'erreur structuré sans exposer les détails internes.
7. THE API SHALL exposer un endpoint GET /api/v1/health qui retourne un objet JSON avec le champ status égal à ok et un code HTTP 200.
8. THE API SHALL configurer les en-têtes CORS pour autoriser les requêtes provenant du Frontend en développement (http://localhost:3000) et en production.
9. WHEN une requête est reçue sur POST /api/v1/analyze, THE API SHALL inclure dans la réponse un champ duration_ms indiquant la durée totale d'exécution du Pipeline en millisecondes.

### Requirement 2

**User Story:** En tant qu'utilisateur, je veux savoir si une affirmation contient des marqueurs de clickbait ou de manipulation émotionnelle, afin de mieux évaluer la nature de l'information.

#### Acceptance Criteria

1. WHEN une requête est reçue sur POST /api/v1/analyze, THE API SHALL analyser le Claim pour détecter la présence de marqueurs de clickbait et retourner un Clickbait_Score entre 0 et 100.
2. WHEN une requête est reçue sur POST /api/v1/analyze, THE API SHALL analyser le Claim pour détecter la présence de marqueurs de manipulation émotionnelle et retourner un Manipulation_Score entre 0 et 100.
3. THE API SHALL détecter les marqueurs de clickbait incluant au minimum : les points d'exclamation multiples, les majuscules excessives (plus de 30 % des caractères alphabétiques), les formulations interrogatives sensationnalistes, et les mots-clés CHOC, INCROYABLE, URGENT, EXCLUSIF.
4. THE API SHALL détecter les marqueurs de manipulation émotionnelle incluant au minimum : les termes de peur (danger, menace, catastrophe), les termes de colère (scandale, honte, trahison), et les appels à l'urgence (maintenant, immédiatement, avant qu'il soit trop tard).
5. IF le Clickbait_Score est supérieur à 60, THEN THE API SHALL inclure dans la réponse un champ clickbait_detected avec la valeur true.
6. IF le Manipulation_Score est supérieur à 60, THEN THE API SHALL inclure dans la réponse un champ manipulation_detected avec la valeur true.

### Requirement 3

**User Story:** En tant qu'utilisateur, je veux voir la progression du pipeline IA en temps réel, afin de comprendre comment l'analyse est effectuée et de suivre son avancement.

#### Acceptance Criteria

1. WHEN une analyse est en cours, THE Frontend SHALL afficher une représentation visuelle des Pipeline_Steps dans l'ordre : Recherche, NLP, Vérification, Score, Verdict.
2. WHILE une Pipeline_Step est en cours d'exécution, THE Frontend SHALL afficher un indicateur d'état animé (spinner ou pulsation) sur cette étape.
3. WHEN une Pipeline_Step est terminée avec succès, THE Frontend SHALL afficher un indicateur visuel de complétion sur cette étape.
4. THE API SHALL inclure dans la réponse un champ pipeline_steps contenant un tableau d'objets, chacun ayant les champs name, status (completed ou failed), et duration_ms.
5. THE Frontend SHALL afficher la durée d'exécution de chaque Pipeline_Step terminée.
6. IF une Pipeline_Step échoue, THEN THE Frontend SHALL afficher un indicateur d'erreur sur cette étape et arrêter la progression visuelle.

### Requirement 4

**User Story:** En tant qu'utilisateur, je veux une interface web visuellement soignée et professionnelle, afin d'avoir une expérience utilisateur de qualité SaaS lors de mes analyses.

#### Acceptance Criteria

1. THE Frontend SHALL implémenter un design glassmorphism avec des effets de flou d'arrière-plan sur les cartes et panneaux principaux.
2. THE Frontend SHALL proposer un mode sombre activé par défaut, avec une palette de couleurs cohérente basée sur des tons sombres et des accents en dégradé violet-bleu.
3. WHEN l'utilisateur clique sur le bouton de basculement de thème, THE Frontend SHALL basculer entre le mode sombre et le mode clair en moins de 300 ms avec une transition CSS fluide.
4. THE Frontend SHALL utiliser Framer Motion pour animer l'apparition des composants de résultats avec des transitions d'entrée d'une durée maximale de 500 ms.
5. THE Frontend SHALL être entièrement responsive, avec une mise en page adaptée aux écrans de largeur minimale 320 px (mobile) et maximale 1920 px (desktop).
6. THE Frontend SHALL afficher le Score_Pourcentage sous forme de jauge circulaire animée avec un code couleur : rouge pour 0 à 33 %, orange pour 34 à 66 %, vert pour 67 à 100 %.
7. THE Frontend SHALL utiliser Tailwind CSS comme framework de styles principal.
8. THE Frontend SHALL respecter les critères d'accessibilité WCAG 2.1 niveau AA pour les contrastes de couleurs et la navigation au clavier.

### Requirement 5

**User Story:** En tant qu'utilisateur, je veux voir une explication détaillée du verdict et des sources utilisées, afin de comprendre pourquoi l'IA a conclu à VRAI, FAUX ou INCERTAIN.

#### Acceptance Criteria

1. WHEN une analyse est terminée, THE Frontend SHALL afficher le Verdict avec une icône et une couleur distincte : vert pour VRAI, rouge pour FAUX, orange pour INCERTAIN.
2. WHEN une analyse est terminée, THE Frontend SHALL afficher l'explication textuelle du Verdict générée par l'Agent_Verdict.
3. WHEN une analyse est terminée, THE Frontend SHALL afficher le niveau de confiance (élevé, moyen ou faible) avec un indicateur visuel correspondant.
4. WHEN une analyse est terminée, THE Frontend SHALL afficher la liste des Sources utilisées, chacune avec son URL cliquable, son titre, son score de pertinence, et son niveau de fiabilité indiqué par un badge coloré.
5. WHEN une analyse est terminée, THE Frontend SHALL afficher les indicateurs Clickbait_Score et Manipulation_Score sous forme de barres de progression avec leur valeur numérique.
6. IF clickbait_detected est true, THEN THE Frontend SHALL afficher un badge d'avertissement "Clickbait détecté" visible sur la carte de résultats.
7. IF manipulation_detected est true, THEN THE Frontend SHALL afficher un badge d'avertissement "Manipulation émotionnelle détectée" visible sur la carte de résultats.
8. WHEN une analyse est terminée, THE Frontend SHALL afficher le rapport textuel complet généré par l'Agent_Rapport dans une section dépliable.

### Requirement 6

**User Story:** En tant qu'utilisateur, je veux pouvoir uploader une capture d'écran ou une image contenant du texte, afin que la plateforme en extraie automatiquement le texte et l'analyse comme un Claim.

#### Acceptance Criteria

1. THE Frontend SHALL proposer une zone de dépôt de fichiers acceptant les formats d'image PNG, JPEG et WEBP d'une taille maximale de 10 Mo.
2. WHEN un fichier image valide est déposé ou sélectionné, THE Frontend SHALL afficher un aperçu de l'image avant de lancer l'extraction OCR.
3. THE API SHALL exposer un endpoint POST /api/v1/ocr qui accepte un fichier image en multipart/form-data et retourne le texte extrait dans un champ extracted_text.
4. WHEN l'extraction OCR est terminée, THE Frontend SHALL pré-remplir le champ de saisie du Claim avec le texte extrait et permettre à l'utilisateur de le modifier avant de lancer l'analyse.
5. IF le fichier uploadé dépasse 10 Mo, THEN THE Frontend SHALL afficher un message d'erreur "Fichier trop volumineux (max 10 Mo)" sans envoyer la requête.
6. IF le fichier uploadé n'est pas d'un format accepté, THEN THE Frontend SHALL afficher un message d'erreur "Format non supporté. Utilisez PNG, JPEG ou WEBP".
7. IF l'OCR_Service ne parvient pas à extraire de texte de l'image, THEN THE API SHALL retourner une réponse HTTP 422 avec le message "Aucun texte détectable dans l'image".
8. THE API SHALL utiliser Tesseract via pytesseract comme moteur OCR principal, avec support des langues français et anglais.

### Requirement 7

**User Story:** En tant qu'utilisateur, je veux consulter l'historique de mes analyses passées, afin de retrouver facilement les résultats d'une vérification précédente.

#### Acceptance Criteria

1. WHEN une analyse est terminée avec succès, THE Frontend SHALL sauvegarder une Analyse_Entry dans le LocalStorage contenant les champs id, claim, verdict, score_pourcentage, niveau_confiance, timestamp, et sources_count.
2. THE Frontend SHALL afficher une liste des Analyse_Entry sauvegardées, triées par timestamp décroissant (la plus récente en premier).
3. WHEN l'utilisateur clique sur une Analyse_Entry dans l'historique, THE Frontend SHALL afficher les détails complets de cette analyse sans relancer le Pipeline.
4. THE Frontend SHALL permettre à l'utilisateur de supprimer une Analyse_Entry individuelle de l'historique.
5. THE Frontend SHALL permettre à l'utilisateur de vider l'intégralité de l'historique via un bouton "Effacer l'historique" avec une confirmation explicite.
6. THE Frontend SHALL persister l'historique dans le LocalStorage sous la clé fnd_analysis_history avec un maximum de 100 Analyse_Entry, les plus anciennes étant supprimées en cas de dépassement.
7. WHEN le LocalStorage est vide ou inaccessible, THE Frontend SHALL afficher un message "Aucune analyse dans l'historique" dans la section dédiée.
8. THE Frontend SHALL permettre de filtrer les Analyse_Entry par Verdict (VRAI, FAUX ou INCERTAIN) via des boutons de filtre.

### Requirement 8

**User Story:** En tant qu'utilisateur, je veux consulter un tableau de bord avec des statistiques sur mes analyses passées, afin d'avoir une vue d'ensemble de mes activités de fact-checking.

#### Acceptance Criteria

1. THE Frontend SHALL afficher un Dashboard accessible depuis la navigation principale, présentant des statistiques calculées à partir des Analyse_Entry stockées dans le LocalStorage.
2. THE Frontend SHALL afficher sur le Dashboard le nombre total d'analyses effectuées, le nombre de verdicts VRAI, le nombre de verdicts FAUX, et le nombre de verdicts INCERTAIN.
3. THE Frontend SHALL afficher sur le Dashboard un graphique en camembert représentant la répartition des verdicts en utilisant Recharts.
4. THE Frontend SHALL afficher sur le Dashboard un graphique en barres représentant le nombre d'analyses par jour sur les 7 derniers jours en utilisant Recharts.
5. THE Frontend SHALL afficher sur le Dashboard le Score_Pourcentage moyen de toutes les analyses effectuées.
6. WHEN le LocalStorage contient moins de 2 Analyse_Entry, THE Frontend SHALL afficher un message "Effectuez au moins 2 analyses pour voir les statistiques" à la place des graphiques.
7. THE Frontend SHALL mettre à jour les statistiques du Dashboard après chaque nouvelle analyse terminée, sans nécessiter de rechargement de page.

### Requirement 9

**User Story:** En tant qu'utilisateur, je veux saisir une affirmation à vérifier et lancer l'analyse facilement, afin d'obtenir rapidement un verdict sur une information.

#### Acceptance Criteria

1. THE Frontend SHALL afficher un champ de saisie textuel permettant d'entrer un Claim d'une longueur maximale de 1000 caractères.
2. THE Frontend SHALL afficher un compteur de caractères en temps réel indiquant le nombre de caractères saisis sur le maximum autorisé.
3. WHEN l'utilisateur soumet un Claim vide, THE Frontend SHALL afficher un message de validation "Veuillez saisir une affirmation à vérifier" et ne pas envoyer la requête.
4. WHEN l'utilisateur soumet un Claim de moins de 10 caractères, THE Frontend SHALL afficher un message de validation "L'affirmation doit contenir au moins 10 caractères" et ne pas envoyer la requête.
5. WHILE une analyse est en cours, THE Frontend SHALL désactiver le bouton de soumission et le champ de saisie pour éviter les soumissions multiples.
6. WHEN une analyse est en cours, THE Frontend SHALL afficher un indicateur de chargement global avec le message "Analyse en cours..." sur le bouton de soumission.
7. THE Frontend SHALL proposer 3 exemples de Claims pré-remplis cliquables pour guider les nouveaux utilisateurs.

### Requirement 10

**User Story:** En tant qu'utilisateur, je veux naviguer facilement entre les différentes sections de la plateforme, afin d'accéder rapidement à l'analyse, à l'historique et au dashboard.

#### Acceptance Criteria

1. THE Frontend SHALL implémenter une barre de navigation principale persistante affichant le logo de la Platform et les liens vers les sections Analyser, Historique et Dashboard.
2. THE Frontend SHALL utiliser le routeur Next.js pour gérer la navigation entre les pages sans rechargement complet.
3. WHEN l'utilisateur navigue vers une section, THE Frontend SHALL mettre en évidence le lien actif dans la barre de navigation.
4. THE Frontend SHALL afficher un pied de page contenant un avertissement "Ce rapport est généré par IA. Vérifiez toujours les sources directement."
5. WHILE l'application est en cours de chargement initial, THE Frontend SHALL afficher un écran de chargement avec le logo animé de la Platform.
6. THE Frontend SHALL implémenter une page d'erreur 404 personnalisée avec un lien de retour vers la page d'accueil.

### Requirement 11

**User Story:** En tant qu'utilisateur, je veux que la plateforme soit réactive et performante, afin de ne pas être freiné dans mon utilisation quotidienne.

#### Acceptance Criteria

1. THE Frontend SHALL afficher le résultat d'une analyse dans un délai maximal de 30 secondes après la soumission du Claim, en tenant compte du temps d'exécution du Pipeline.
2. THE Frontend SHALL afficher un message d'erreur explicite si l'API ne répond pas dans un délai de 60 secondes, avec un bouton "Réessayer".
3. THE Frontend SHALL obtenir un score Lighthouse Performance supérieur ou égal à 80 sur la page principale en mode production.
4. THE API SHALL traiter les requêtes GET /api/v1/health en moins de 100 ms.
5. WHEN le Frontend charge les données de l'historique depuis le LocalStorage, THE Frontend SHALL afficher la liste en moins de 200 ms.
6. THE Frontend SHALL implémenter le lazy loading pour les composants de graphiques du Dashboard afin de ne pas bloquer le chargement initial de la page.

### Requirement 12

**User Story:** En tant que développeur, je veux que les données échangées entre le Pipeline LangGraph et l'API soient correctement parsées et sérialisées, afin d'éviter les erreurs de format lors de l'intégration.

#### Acceptance Criteria

1. THE API SHALL parser le résultat brut retourné par le Pipeline LangGraph (qui peut être un dict, une liste de TextContent MCP, ou une chaîne JSON) en un objet Python structuré avant de le sérialiser en JSON.
2. THE API SHALL utiliser la fonction parse_mcp_result existante de fact_check_agent pour normaliser les résultats des outils MCP.
3. WHEN le champ sources du résultat du Pipeline est une liste vide, THE API SHALL retourner un tableau JSON vide pour ce champ, sans erreur de sérialisation.
4. THE API SHALL sérialiser tous les champs numériques flottants (notamment score_fiabilite) en nombres JSON valides, sans valeurs NaN ou Infinity.
5. FOR ALL Claims valides soumis à POST /api/v1/analyze, le parsing du résultat du Pipeline puis sa sérialisation JSON puis son parsing côté Frontend SHALL produire un objet équivalent à l'objet original (propriété de round-trip).
6. THE API SHALL valider la structure de la réponse du Pipeline avant de la retourner au Frontend, et retourner HTTP 500 avec un message descriptif si la structure est invalide.
