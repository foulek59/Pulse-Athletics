# PULSE ATHLETIC — boutique indépendante

Cette version est une base e-commerce full-stack : catalogue, panier persistant, calcul serveur des prix, paiement Stripe Checkout, webhook de confirmation, enregistrement des commandes dans Supabase et page d'administration pour suivre les statuts.

## Important avant toute vente

Le projet n'est pas encore connecté à des comptes réels. Il ne faut pas annoncer la boutique comme ouverte tant que les comptes, clés, mentions légales, politique de confidentialité, CGV, livraison/retours, taxes et tests n'ont pas été vérifiés. Les comptes professionnels, le compte Stripe, l'hébergement et les engagements fournisseurs doivent être ouverts et gérés par la personne légalement responsable de l'activité, conformément aux conditions de chaque service.

Les prix du catalogue sont des prix de démonstration. Les coûts fournisseurs, frais de livraison, taxes et marges doivent être vérifiés avant publication.

## Pré-requis techniques

- Node.js 20 ou plus
- Un compte Stripe géré par l'adulte responsable (commencer en mode test)
- Un projet Supabase géré par l'adulte responsable
- Un hébergement Node.js qui accepte les variables d'environnement et les routes webhook (un simple hébergement statique ne suffit pas). Le dépôt doit être relié à un compte Git pour le déploiement continu.

## Lancer en local

1. Décompresser le dossier.
2. Copier `.env.example` vers `.env`.
3. Renseigner les clés de test Stripe et les identifiants Supabase dans `.env`.
4. Dans Supabase, exécuter `supabase-schema.sql` dans le SQL Editor.
5. Dans un terminal à la racine : `npm install`, puis `npm start`.
6. Ouvrir `http://localhost:4242`.

## Stripe et webhook

Créer un endpoint webhook pointant vers `https://VOTRE-DOMAINE/api/stripe-webhook` et sélectionner `checkout.session.completed`. Copier le secret de signature dans `STRIPE_WEBHOOK_SECRET`. Tester un paiement complet en mode test et vérifier que la commande est ajoutée dans Supabase. Passer en mode live seulement après validation complète par l'adulte responsable.

Les montants et produits sont déterminés côté serveur dans `server/products.js` : le navigateur ne peut pas imposer son propre prix. La clé secrète Stripe et la clé `service_role` Supabase restent exclusivement dans les variables d'environnement du serveur, jamais dans les fichiers `public/`.

## Administration

Ouvrir `/admin.html` et saisir la valeur de `ADMIN_TOKEN`. Générer une longue valeur aléatoire (au moins 32 caractères) et la garder confidentielle. Cette clé donne accès aux données clients et aux changements de statut. Ne jamais la publier ni la mettre dans le code source.

## À compléter avant lancement commercial

- Remplacer les produits/prix de démonstration par des références fournisseurs confirmées et maîtriser les délais/retours.
- Ajouter les pages légales et coordonnées réelles de l'entreprise, les CGV, politique de confidentialité/cookies et informations de livraison/retour. Ne pas utiliser de coordonnées fictives.
- Vérifier le traitement de TVA et les obligations applicables avec un adulte responsable / professionnel compétent.
- Configurer le domaine, HTTPS, sauvegardes, surveillance et procédure de remboursement.
- Ajouter gestion de stock, emails transactionnels, suivi transporteur et rapprochement des paiements si nécessaire.
- Faire des commandes tests de bout en bout avant d'accepter un paiement réel.

## Fonctionnement actuel

- Panier : oui, conservé dans le navigateur.
- Paiement : Stripe Checkout côté serveur, une fois les clés configurées.
- Commandes : enregistrées après webhook Stripe `checkout.session.completed`.
- Administration : liste des commandes et changement de statut.
- Automatisation fournisseur : non incluse. L'envoi de commande au fournisseur et le suivi transporteur restent manuels à ce stade.

## État de mise en service au 29/12/2026

Le code source a passé les contrôles de syntaxe Node.js (`node --check`). L'installation des dépendances n'a pas pu être confirmée dans l'environnement de préparation. Aucun compte d'hébergement, Stripe ou Supabase n'est connecté à ce projet depuis cet espace. Le site n'est donc pas publié et ne peut pas encore accepter de paiements réels.

### Déploiement recommandé

1. Pousser ce dossier dans un dépôt Git privé.
2. Créer un service Web Node.js chez un hébergeur compatible (par exemple Render) et relier le dépôt.
3. Définir `npm install` comme commande de build et `npm start` comme commande de démarrage.
4. Ajouter les variables d'environnement du fichier `.env.example` dans le tableau de bord sécurisé de l'hébergeur. Ne jamais committer `.env` ni exposer les clés dans le navigateur.
5. Créer le projet Supabase, exécuter `supabase-schema.sql`, puis configurer les secrets Supabase côté serveur.
6. Configurer Stripe en mode test, puis le webhook `/api/stripe-webhook`. Vérifier une commande complète avant toute activation du mode live.
7. Remplacer les produits et prix de démonstration par des références fournisseurs vérifiées, fixer les délais et frais réels, puis ajouter les pages légales et les coordonnées exactes de l'entreprise.
8. Tester le parcours complet (panier, paiement test, webhook, enregistrement, administration, remboursement) avant ouverture.

**Blocage actuel :** cette session ne dispose d'aucune connexion ni autorisation technique à un compte d'hébergement, à un dépôt Git, à Stripe ou à Supabase. Une autorisation donnée dans le chat ne crée pas ces connexions. Ne transmettez jamais de mot de passe ou de clé secrète dans le chat.
