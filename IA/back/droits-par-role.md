# Droits par rôle

> Ce que chaque rôle a le droit de faire dans l'application.
> **Toute route du back doit vérifier le rôle de l'utilisateur selon ce fichier.**
> Les tables citées sont décrites dans [SQL/schema-base-de-donnees.md](SQL/schema-base-de-donnees.md).

## Les rôles

| Rôle | Qui | Rattachement |
|------|-----|--------------|
| `admin` | Le personnel du centre de formation | Aucune classe (`class_id` vide) |
| `teacher` | Un intervenant | Une seule classe |
| `student` | Un apprenant | Une seule classe |

## Tableau des droits

Légende : ✅ autorisé · ❌ interdit · **à décider** : pas encore tranché par l'équipe.

### Utilisateurs (`users`)

| Action | admin | teacher | student |
|--------|-------|---------|---------|
| Se connecter | ✅ | ✅ | ✅ |
| Créer, modifier, supprimer un utilisateur | ✅ | ❌ | ❌ |
| Voir la liste des utilisateurs | ✅ (tous) | ✅ (les étudiants de sa classe, pour savoir qui est absent) | ❌ |
| Supprimer un compte, quel que soit son rôle (admin compris) | ✅ | ❌ | ❌ |
| Créer un autre admin, ou passer un utilisateur en admin | **à décider** (403 en attendant) | ❌ | ❌ |
| Modifier son propre profil ou mot de passe | **à décider** | **à décider** | **à décider** |

### Classes (`classes`)

| Action | admin | teacher | student |
|--------|-------|---------|---------|
| Créer, modifier, supprimer une classe | ✅ | ❌ | ❌ |
| Affecter un étudiant ou un intervenant à une classe | ✅ | ❌ | ❌ |
| Voir sa classe | — | ✅ | ✅ |

### Sessions (`sessions`)

| Action | admin | teacher | student |
|--------|-------|---------|---------|
| Créer une session | ❌ | ✅ (pour sa classe) | ❌ |
| Modifier ou supprimer une session | ❌ | ✅ (ses sessions) | ❌ |
| Voir les sessions | ✅ (toutes) | ✅ (les siennes) | ✅ (celles de sa classe) |
| Voir le détail d'une session | ✅ | ✅ (ses sessions) | ❌ |

### QR code (`qr_codes`)

| Action | admin | teacher | student |
|--------|-------|---------|---------|
| Afficher le QR code d'une session | ❌ | ✅ (ses sessions) | ❌ |
| Scanner le QR code | ❌ | ❌ | ✅ |

### Présences (`attendances`)

| Action | admin | teacher | student |
|--------|-------|---------|---------|
| Signer sa présence | ❌ | ❌ | ✅ (sessions de sa classe uniquement) |
| Consulter les présences | ✅ (toutes) | ✅ (ses sessions) | ✅ (les siennes uniquement, jamais celles des autres étudiants) |
| Voir les signatures arriver en direct (Socket.io) | ✅ (toutes les sessions) | ✅ (ses sessions) | ❌ |
| Corriger une présence (oubli, absence justifiée) | **à décider** | **à décider** | ❌ |
| Exporter les feuilles d'émargement (PDF, CSV) | **à décider** | **à décider** | ❌ |

## Contrôles à faire côté back

Ces vérifications découlent du tableau ci-dessus :

- Un `student` ne peut signer que pour une session dont le `class_id` est égal au sien.
- Un `student` ne peut signer qu'**une seule fois** par session (contrainte unique `(session_id, student_id)`).
- Un `teacher` n'agit que sur les sessions dont il est le `teacher_id`.
- Un `teacher` ne crée de session que pour sa propre classe.

## Questions ouvertes

- [ ] Un admin peut-il créer un autre admin ? (Supprimer : **oui**, n'importe quel compte, décidé le 2026-12-17.)
- [ ] Comment empêcher la suppression du dernier admin ? (Aujourd'hui, rien ne l'empêche.)
- [ ] Un seul niveau d'admin, ou un `super_admin` au-dessus d'un `admin` aux droits limités ?
- [x] L'admin peut-il créer, modifier ou supprimer des sessions ? **Non**, il les consulte seulement (décidé le 2026-12-17).
- [ ] Qui peut corriger une présence : l'admin, l'intervenant, les deux ?
- [ ] Qui peut exporter les feuilles d'émargement, et dans quel format ?
- [x] L'étudiant voit-il le planning des sessions de sa classe ? **Oui** (décidé le 2026-12-17).
- [ ] Chacun peut-il modifier son propre profil et son mot de passe ?
- [ ] Un étudiant peut-il signer en dehors de l'horaire de la session (avant `start_at`, après `end_at`) ?
