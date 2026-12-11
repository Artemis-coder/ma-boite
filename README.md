# Ma Bouate

Application web de gestion commerciale pour PME et indépendants en Côte
d'Ivoire / UEMOA : devis, factures, clients, projets, contrats, prestataires,
trésorerie, rapports et notifications temps réel — avec rôles d'équipe (dont un
espace prestataire dédié) et sécurité au niveau des données (Row Level Security
PostgreSQL sur Neon).

> Projet anciennement nommé **Facturo**. Le déploiement Vercel conserve le nom
> `facturo` et le domaine `facturo-one.vercel.app`.

## Fonctionnalités

- **Devis & factures** : éditeur split-screen avec aperçu en temps réel, lignes
  avec description libre et remises, historique de traçabilité complet, export
  PDF téléchargeable directement (design de marque), modèles de relance
- **Contrats** : modèles de contrats, génération assistée par IA (fonction serveur
  `api/suggest-contract-template`), brouillons modifiables avant envoi, statuts
  Brouillon / Envoyé / Signé / Résilié, lien avec client, facture, devis, projet
  et prestataire, export PDF, historique de vie du contrat, KPI (envoyés,
  signés, résiliés…)
- **Projets** : regroupement de devis/factures liés à un même client ou une même
  mission, suivi de statut (En cours / Terminé / Annulé), avancement des tâches,
  affectation de prestataires avec mission
- **Prestataires** : fiches prestataires (expertise, type de contrat, contact),
  affectation aux projets, invitation par e-mail (lien magique) avec définition
  du mot de passe à la première connexion, tâches et sous-tâches attribuées,
  timeline « Suivi des tâches » dans la fiche avec statuts et échéances
- **Portail prestataire** : espace connecté dédié (hors espace d'administration)
  - Vue projets, contrats (consultation + téléchargement PDF) et tâches avec KPI
  - Kanban des tâches : À faire / En cours / Terminée / Bloquée
  - Sous-tâches avec statut propre et historique des modifications
  - Alerte des administrateurs quand une tâche est bloquée ou terminée
  - Alertes d'échéance, indicateur en ligne / hors ligne, notifications
- **Notifications temps réel** : cloche de notifications (admin et portail
  prestataire), mise à jour automatique (interrogation toutes les 4 s), son +
  notification navigateur à la réception, marquage lu/non lu. Événements :
  mission ou tâche attribuée (admin → prestataire), tâche/sous-tâche bloquée ou
  terminée (prestataire → admins), contrat signé ou résilié (admins +
  prestataire concerné)
- **Finance** : journal de trésorerie (entrées de paiements + dépenses),
  rapports exportables en PDF/Excel/CSV
- **Équipe & rôles** : Administrateur, Comptable, Commercial, Employé et
  Prestataire — chacun avec un tableau de bord et des permissions dédiés ;
  invitation par e-mail (lien magique, sans mot de passe)
- **Confidentialité à l'écran** : bouton pour masquer tous les montants
  affichés d'un coup (utile en réunion ou en public)
- **PWA installable** sur mobile et desktop, avec fonctionnement hors ligne

## Stack

- **React 18 + Vite**
- **Neon** : PostgreSQL + Row Level Security, Neon Auth (Better Auth managé),
  Data API (PostgREST), Object Storage (S3) — SDK `@neon/neon-js`
- **Fonctions serveur Vercel** (`api/`) : stockage de fichiers, téléchargement
  des contrats, mot de passe initial, assistant IA (Vercel AI Gateway)
- Recharts, Lucide, jsPDF, SheetJS

## 1. Installation

```bash
npm install
vercel link --project facturo      # une seule fois
vercel env pull .env.local         # récupère les variables Neon
vercel dev                         # front + fonctions /api sur http://localhost:3000
```

(`npm run dev` lance seulement le front : les fonctions `/api` — fichiers,
contrats, IA — ne répondent alors pas.)

- `VITE_NEON_AUTH_URL`, `VITE_NEON_DATA_API_URL` et
  `VITE_NEON_STORAGE_PUBLIC_URL` sont publiques : la sécurité réelle vient des
  policies RLS en base. **Les secrets (`DATABASE_URL`, `AWS_SECRET_ACCESS_KEY`…)
  ne doivent jamais porter le préfixe `VITE_`** : ils ne servent qu'aux
  fonctions `api/`.
- `VITE_SITE_URL` est l'URL publique de l'application, utilisée pour les liens
  d'invitation et les redirections d'authentification (votre domaine en
  production).

## 2. Base de données (Neon)

Projet Neon `ma-boite-db` (Francfort), créé via l'intégration Neon de Vercel.

| Fichier | Rôle |
|---|---|
| `neon/00_compat_supabase.sql` | Rôles `anon`/`service_role`, table `app_auth.users` (miroir des comptes), schéma `storage` (métadonnées des fichiers + policies) |
| `neon/migrations/*.sql` | Migrations historiques (ère Supabase), rejouées avec `auth.users` → `app_auth.users` |
| `neon/01_neon_bridge.sql` | `ensure_profile()` (création du profil à la 1re connexion), suppression du compte Neon Auth, droits `storage`, `messages.updated_at` |
| `neon/02_auth_uid_fix.sql` | `public.auth_uid()` : le rôle `authenticated` n'a pas accès au schéma `auth` sur Neon |

Pour reconstruire une base **vide** (nouvelle branche Neon) :

```bash
DATABASE_URL_UNPOOLED=... scripts/apply-neon-schema.sh
```

Points clés :

- Les comptes vivent dans `neon_auth."user"` (Neon Auth). À la première
  session, le front appelle `ensure_profile()`, qui insère `app_auth.users` et
  déclenche le trigger historique `handle_new_user` (invitations, entreprise,
  profil).
- Les fichiers sont dans Neon Object Storage (buckets `logos` public,
  `contract-sources`, `fichiers-projets`, `contract-documents`,
  `chat-attachments` privés). `api/storage` n'autorise un dépôt, un lien signé
  ou une suppression que si les policies RLS de `storage.objects` l'acceptent
  pour l'utilisateur connecté.
- Le « temps réel » (messages, notifications) est émulé par interrogation
  périodique de la Data API (`db.channel()` dans `src/lib/db.js`).

Migrations notables :

| Migration | Contenu |
|---|---|
| `0001` | Schéma initial, rôles (`user_role`), profils et politiques RLS multi-tenant |
| `0007` | Projets |
| `0008` | Finance (dépenses, paiements) |
| `0013` | Contrats (modèles, contrats, historique) |
| `0014` → `0017` | Prestataires, rôle `prestataire`, espace prestataire (projets liés, tâches, contrats), invitations en cascade |
| `0019` → `0021` | Tâches & sous-tâches, historique des modifications, RLS des sous-tâches |
| `0022` | Statuts `Bloquée` (tâches) et `Résilié` (contrats), table `notifications` + RLS, fonctions `notify_evenement` et `get_admin_user_ids`, publication realtime |

Notes sur la migration `0022` :

- Les statuts sont appliqués via des contraintes `CHECK` recréées proprement
  (`drop constraint if exists` + `add constraint`).
- La table `notifications` n'expose **aucune politique d'insert côté client** :
  les notifications sont insérées uniquement par la fonction
  `notify_evenement` (`security definer`), appelée depuis les hooks métier.
  Lecture et mise à jour (marquer lu) sont restreintes au destinataire.

## 3. Rôles

| Rôle | Devis | Factures & paiements | Clients / Produits | Utilisateurs |
|---|---|---|---|---|
| Administrateur | Créer / modifier / supprimer | Créer / modifier / supprimer | Créer / modifier / supprimer | Gérer + inviter |
| Comptable | Voir | Créer / modifier | Voir / modifier | — |
| Commercial | Créer / modifier | — | Créer / modifier | — |
| Employé | Voir ses propres devis/factures | Voir les siennes | Voir | — |

L'Administrateur gère en plus : projets, contrats, prestataires, tâches et
notifications.

| Rôle | Accès |
|---|---|
| Prestataire | Portail dédié uniquement : ses projets, contrats, tâches et sous-tâches. Aucun accès à l'espace d'administration. Peut marquer une tâche « Bloquée » pour alerter les administrateurs. |

Le premier compte créé sur une entreprise devient automatiquement
**Administrateur**. Pour ajouter un collègue : **Utilisateurs → Inviter** — un
e-mail avec un lien de connexion (sans mot de passe) est envoyé automatiquement
par Neon Auth. En cliquant dessus, la personne rejoint
l'entreprise avec le rôle choisi. Les prestataires, eux, sont invités depuis
leur fiche (**Prestataires → Inviter (connexion)**) : à la première connexion,
ils définissent un mot de passe.

### Configuration requise pour l'envoi d'e-mails
1. **Domaines autorisés** : le domaine de production doit figurer dans les
   domaines de confiance Neon Auth
   (`neonctl neon-auth domain add https://votre-domaine`), sinon les liens
   magiques et de réinitialisation sont refusés
2. **Expéditeur** : par défaut Neon envoie depuis son adresse partagée (débit
   limité). Pour envoyer depuis votre propre adresse (SMTP Gmail, Resend…) :
   `neonctl neon-auth config email-provider update --type standard --host ... --port 587 --username ... --password ... --sender-email ... --sender-name "Ma Bouate"`
3. Les modèles HTML de `neon/email-templates/` (identité Ma Bouate) pourront
   être réutilisés via un webhook Neon Auth (`send.magic_link`)
4. Si l'envoi automatique échoue, l'invitation reste créée — un bouton
   "Renvoyer l'e-mail" est disponible, ou le message peut être partagé
   manuellement (copié ou via WhatsApp)

## 4. Build & déploiement

```bash
npm run build
```

Déployé sur Vercel (projet `facturo`) : chaque push sur `main` déclenche un
déploiement. Les variables Neon sont fournies par l'intégration Neon du projet
Vercel ; `VITE_*` sont injectées au build, les autres servent aux fonctions
`api/`.

## 5. Pousser sur GitHub

```bash
git init
git add .
git commit -m "Initial commit — Ma Bouate"
git branch -M main
git remote add origin <URL_DE_VOTRE_DEPOT_GITHUB>
git push -u origin main
```

`.env` est exclu du dépôt via `.gitignore` — utilisez `.env.example` comme
modèle sur chaque nouvelle machine ou dans les secrets CI/CD de votre hébergeur.
Ne committez jamais de clé réelle, même l'anon key : gardez-la dans `.env` local
ou dans les variables d'environnement de votre plateforme de déploiement.

## Structure du projet

```
src/
  lib/            # thème, helpers métier, client Neon (db.js), hooks de données
                  # (useDevis, useFactures, useClients, useProjets, useContracts,
                  #  usePrestataires, usePrestatairePortal, useNotifications…)
  components/
    ui/           # primitives (Btn, Card, Modal, Select, Badge, TableShell,
                  #   KpiBar, Timeline, EmptyState, Toast…)
    Dashboard*.jsx        # tableaux de bord par rôle
    Devis.jsx, Factures.jsx, Clients.jsx, Produits.jsx, Contracts.jsx…
    Projets.jsx, Finance.jsx, Rapports.jsx, Entreprise.jsx, Users.jsx
    Prestataires.jsx      # gestion admin des prestataires + fiche enrichie
    PortalPrestataire.jsx # portail prestataire connecté (kanban, contrats…)
    NotifsBell.jsx        # cloche de notifications temps réel
  App.jsx         # assemblage : auth, navigation, permissions par rôle,
                  # branchement du portail prestataire
  main.jsx        # point d'entrée React
api/                  # fonctions serveur Vercel (storage, contrats, IA, mot de passe)
neon/                 # schéma SQL Neon (compat, migrations, pont) + modèles d'e-mails
scripts/              # reconstruction du schéma, copie des fichiers
```

## 🛡️ Contrôle de Sécurité & Pré-Déploiement

Avant chaque `git push`, vous devez impérativement exécuter la **Grille d'Audit
Pré-Déploiement (§6)** décrite dans [CONTROLE_DE_SECURITE.md](CONTROLE_DE_SECURITE.md)
pour garantir l'isolation multi-tenant, la minimisation des données transmises
au front-end et l'étanchéité des politiques RLS (Neon).

Points de vigilance (rappel) :

- `npm audit` doit renvoyer 0 vulnérabilité et `npm run build` passer sans erreur
- Aucun secret dans le code ni dans le diff (`DATABASE_URL`,
  `AWS_SECRET_ACCESS_KEY`, `NEON_AI_GATEWAY_TOKEN`, tokens JWT), aucun `.env`
  stagé ; aucun secret dans une variable `VITE_*`
- Les restrictions d'accès par rôle sont conservées côté front **et** bloquées
  au niveau RLS (zero-trust) ; la table `notifications` est lisible/modifiable
  uniquement par son destinataire
