# Dalon, l'appli mobile

Revente de vêtements, baskets et bijoux entre Réunionnais. Projet Expo (iPhone, Android et web avec le même code).

## Lancer l'appli

```
npm install
npx expo start
```

Scanne le code avec l'appli Expo Go sur ton téléphone. Sans fichier `.env`, l'appli tourne en **mode démonstration** avec des annonces d'exemple.

## Brancher la vraie base (Supabase)

1. Crée un projet Supabase (ou mets-en un en pause pour libérer une place gratuite).
2. Ouvre l'éditeur SQL et exécute tout le fichier `supabase/schema.sql`.
3. Copie `.env.example` en `.env` et colle l'adresse du projet et sa clé publique.
4. Relance `npx expo start`. Les comptes, annonces, photos, messages et commandes sont maintenant réels.

## Brancher le paiement de test (Stripe)

1. Déploie la fonction : `npx supabase functions deploy payment`.
2. Dans Supabase, Edge Functions > Secrets, ajoute `STRIPE_SECRET_KEY` avec ta clé de **test** (`sk_test_…`). Ne la mets jamais dans l'appli ni dans une conversation.
3. Le bouton Payer ouvre alors la page Stripe. Carte de test : 4242 4242 4242 4242.

Tant que Stripe n'est pas branché, le bouton Payer crée une commande de test sans paiement.

## Envoyer aux stores

```
npx eas-cli@latest build --platform all
npx eas-cli@latest submit
```

Avant l'envoi, il reste à faire : comptes Apple (99 $/an) et Google (25 $), identifiants `re.dalon.app` à confirmer dans `app.json`, connexion Apple et Google, conditions d'utilisation et politique de confidentialité en ligne, compte de démonstration pour les équipes de revue, et un test fermé Google de 14 jours avec 12 testeurs.

## Où est quoi

- `src/app/` : les écrans (accueil, favoris, vendre, messages, profil, fiche, paiement, conversation, commandes, connexion).
- `src/lib/data.ts` : tout ce qui parle à la base, avec le mode démonstration.
- `src/lib/theme.ts` : couleurs, catégories, communes, frais.
- `src/components/ui.tsx` : boutons, cartes, photos.
- `supabase/schema.sql` : tables, règles d'accès, création de commande et validation du code.
- `supabase/functions/payment/` : paiement Stripe en mode test.
