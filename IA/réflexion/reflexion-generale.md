# Réflexion générale

Stack : Front react avec tu TS ( moins permissif )	
Back node JS (coté simplicité ) + express, simple facile et express pour la relecture de code des appelle API, crée un MVC maison
CSS simple facile et rapide a charger 
Bdd PostgreSQL  pour l’héberger sur supabase et avec (WebSockets) donc Socket.io pour une communication directe entre front et server
Test unitaire ( obligatoire) et  pentest pour limité les fails de sécurité avec Vitest + supertest
Hébergement front : vercel , back render et supabase bdd pour le moment c’est un POC voir si le projet marche après on verra pour la partie coup car on sera ‘ libre ‘

Admin qui crée le compte ( professeur et étudiant ) et peut suivre les signatures des étudiants et voir si le professeur a une classe ou non, pourra crée supprimé modifie voir le compte des user et professeur si besoin, il pourra crée un compte car il n’y aura pas de registrer uniquement un login, si le super admin supprime un compte il y aura une suppression en cascade 

Professeur : affiche le QR code pendant le cours et peut suivre en direct qui a signé, et voir la liste des étudiants de sa classe pour savoir qui est absent, il pourra voir sont centre de formation

User ( étudiant ) : peut se connecter a sont compte peut voir le QR code et le scanner ou signer sa présence et sauvegarder sa signature pour évité de devoir la refaire ( expérience utilisateur de flémard )
Un user ne peut signer que pour lui-même et pas un autre grâce a un connexion et sont ID
Mdp crypter avec 8 caractère mini
 login avec token JWT durée de 8h ajouté un truc qui dit que si le mdp ou id est mauvait cela devra dire identifiant ou mdp incorrecte pour ne pas dire le quel des 2 est faut

Qr code/ signature : s’affiche toutes les 5mins ( renouvelable ) pour évité de partager le QR code même si la jeunesse est vif
Une signature peut être en en cours de signature, signature non valide, signature valide

Une signature sera enregistré sur le profile du user grâce a sont id de connection


Fair un CRON pour que quand le professeur a fini sont contrat sont profil est supprimé, idem pour les user

Admin : nom,prenom,email,mdp, roles (crud complet )
Professeur : nom, prenom, email, mdp, roles, classeChoix, formationCenter, cour, la date du cour, la fin du cours,
User : nom, prenom, email, mdp, roles, classeRoom, startAT, endAT, savoir si il a signé, sa signature
Table QRcode : classeName, student(id),statusSign, date, heure, intervenant, le cour,


Un dossier claude commun avec des rules commune
ajouté un agent QA ( a voir si on a le temps )

afficher les logs du projet en internet dans el backend 400,201,200…

mail trap pour la boite email pour pouvoir recevoir des email comme changer de MDP ou prévenir d’une possible absences ( a voir si on a le temps)

