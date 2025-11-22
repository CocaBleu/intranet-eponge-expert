-- Données de test pour Éponge Expert Intranet
-- Mot de passe pour tous les comptes : password123

-- Insertion des rôles avec permissions
INSERT INTO roles (name, permissions) VALUES 
('Admin', 'all'),
('Employé', 'read,create_incident,send_message,view_documents'),
('Manager', 'read,create,update,delete_incidents,manage_team,view_reports'),
('Comptabilité', 'read,manage_finances,view_reports,manage_documents'),
('SAV', 'read,manage_incidents,send_messages,view_customers'),
('Secrétaire', 'read,manage_calendar,manage_documents,send_messages'),
('SCOM', 'read,manage_communications,manage_documents,send_messages');

-- Insertion des utilisateurs
-- Mot de passe hashé avec bcrypt pour "password123": $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
INSERT INTO users (email, password, first_name, last_name, role_id, phone) VALUES 
('admin@eponge-expert.fr', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Jean', 'Dupont', 1, '0601020304'),
('employe@eponge-expert.fr', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Marie', 'Martin', 2, '0602030405'),
('manager@eponge-expert.fr', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Pierre', 'Durand', 3, '0603040506'),
('compta@eponge-expert.fr', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Sophie', 'Lefevre', 4, '0604050607'),
('sav@eponge-expert.fr', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Luc', 'Bernard', 5, '0605060708'),
('secretaire@eponge-expert.fr', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Claire', 'Petit', 6, '0606070809'),
('scom@eponge-expert.fr', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Thomas', 'Robert', 7, '0607080910');

-- Insertion d'incidents de test
INSERT INTO incidents (title, description, status, priority, category, created_by, assigned_to) VALUES 
('Problème serveur email', 'Les emails ne sont pas envoyés depuis ce matin. Plusieurs clients se plaignent de ne pas recevoir leurs confirmations de commande.', 'ouvert', 'haute', 'IT', 2, 1),
('Demande de congés', 'Demande de congés pour la semaine du 15 au 19 janvier. Merci de valider rapidement.', 'en cours', 'normale', 'RH', 3, 1),
('Facture client manquante', 'Impossible de retrouver la facture du client XYZ pour le mois de novembre. Besoin urgent pour la comptabilité.', 'résolu', 'haute', 'Comptabilité', 4, 4),
('Bug application mobile', 'L''application mobile crash au démarrage depuis la dernière mise à jour. Affecte tous les utilisateurs Android.', 'ouvert', 'haute', 'IT', 5, 1),
('Commande éponges urgente', 'Stock très faible en éponges multi-usages. Commande urgente nécessaire auprès du fournisseur principal.', 'en cours', 'normale', 'Achat', 2, 3),
('Mise à jour site web', 'Besoin de mettre à jour les tarifs sur le site web avant la fin du mois.', 'ouvert', 'normale', 'Web', 7, 1),
('Formation nouveau logiciel', 'Organisation d''une formation sur le nouveau logiciel de gestion pour toute l''équipe.', 'ouvert', 'basse', 'Formation', 6, 3);

-- Insertion de commentaires d'incidents
INSERT INTO incident_comments (incident_id, user_id, comment) VALUES 
(1, 1, 'Investigation en cours. Problème identifié au niveau du serveur SMTP. Réparation estimée dans 2 heures.'),
(1, 2, 'Merci pour le retour rapide. Nos clients commencent à s''inquiéter, c''est très urgent.'),
(1, 1, 'Problème résolu ! Le serveur email fonctionne à nouveau normalement. Tous les emails en attente ont été envoyés.'),
(3, 4, 'Facture retrouvée dans les archives numériques. Elle avait été classée sous le mauvais nom de client. Incident résolu.'),
(4, 1, 'Veuillez réinstaller l''application depuis le Play Store. Nous avons déployé un correctif ce matin.'),
(5, 3, 'Commande passée auprès de notre fournisseur habituel. Livraison prévue dans 3 jours.'),
(2, 1, 'Demande approuvée. Bon repos !');

-- Insertion de messages internes
INSERT INTO messages (subject, body, sender_id, recipient_id, is_read) VALUES 
('Réunion hebdomadaire', 'Bonjour Marie, la réunion hebdomadaire est prévue demain mardi à 10h en salle de conférence 1. Merci de préparer le compte-rendu de tes activités.', 1, 2, 1),
('Bienvenue dans l''équipe', 'Bienvenue dans l''équipe Éponge Expert ! N''hésite pas à me contacter si tu as des questions. Bonne intégration !', 1, 2, 1),
('Rapport mensuel', 'Bonjour Sophie, merci de me transmettre le rapport financier mensuel avant vendredi 17h. C''est pour la réunion du conseil d''administration.', 3, 4, 0),
('Nouveau client important', 'Excellente nouvelle ! Un nouveau client important (Groupe Carrefour) vient de signer un contrat. Préparons une livraison test pour la semaine prochaine.', 5, 2, 0),
('Mise à jour procédures', 'Les nouvelles procédures de sécurité sont disponibles dans l''onglet Documents. Merci de les consulter avant lundi.', 1, 3, 1),
('Question sur commande', 'Bonjour Pierre, peux-tu me confirmer la quantité exacte à commander pour le stock de février ? Merci.', 2, 3, 0),
('Félicitations équipe SAV', 'Bravo à toute l''équipe SAV pour les excellents retours clients ce mois-ci ! Taux de satisfaction à 98%.', 1, 5, 1);

-- Insertion de tâches
INSERT INTO tasks (title, description, status, priority, due_date, assigned_to, created_by) VALUES 
('Préparer présentation client', 'Créer les slides PowerPoint pour la réunion client du 15 décembre. Inclure les nouveaux produits et les tarifs 2024.', 'à faire', 'haute', '2024-12-15 14:00:00', 7, 3),
('Révision des contrats annuels', 'Vérifier et renouveler tous les contrats fournisseurs de l''année. Négocier de meilleurs tarifs si possible.', 'en cours', 'normale', '2024-12-20 17:00:00', 4, 1),
('Formation nouveaux employés', 'Organiser la session de formation d''intégration pour les 3 nouveaux employés qui arrivent début janvier.', 'à faire', 'normale', '2024-12-18 10:00:00', 6, 1),
('Mise à jour inventaire', 'Faire le comptage complet du stock d''éponges et produits de nettoyage pour le rapport de fin d''année.', 'complétée', 'normale', '2024-11-20 16:00:00', 2, 3),
('Campagne réseaux sociaux', 'Lancer la campagne de Noël sur Facebook et Instagram. Budget : 2000€. Objectif : +20% de visibilité.', 'en cours', 'haute', '2024-12-10 12:00:00', 7, 1),
('Maintenance serveurs', 'Planifier et effectuer la maintenance préventive de tous les serveurs. Prévoir une interruption de service de 2h.', 'à faire', 'haute', '2024-12-12 22:00:00', 1, 1),
('Rapport satisfaction client', 'Compiler tous les retours clients du trimestre et créer un rapport d''analyse avec recommandations.', 'en cours', 'normale', '2024-12-18 17:00:00', 5, 3);

-- Insertion de notes/annonces
INSERT INTO notes (title, content, category, is_pinned, created_by) VALUES 
('Fermeture exceptionnelle', 'L''entreprise sera fermée le 25 décembre pour les fêtes de fin d''année. Les bureaux rouvriront le 2 janvier 2024. Joyeuses fêtes à tous !', 'Annonce', 1, 1),
('Nouveau protocole sécurité', 'Un nouveau protocole de sécurité a été mis en place suite aux recommandations de l''audit. Merci de consulter le document complet dans l''onglet Documents et de signer la feuille d''émargement avant le 30 novembre.', 'Sécurité', 1, 1),
('Lancement nouvelle gamme', 'Nous sommes fiers d''annoncer le lancement de notre nouvelle gamme d''éponges écologiques 100% biodégradables le mois prochain ! Formation produit prévue le 5 janvier.', 'Produit', 0, 7),
('Horaires d''hiver', 'Rappel : les horaires d''hiver sont en vigueur dès le 1er décembre. Nouveaux horaires : 8h-17h du lundi au vendredi. Pause déjeuner : 12h-13h.', 'Info', 0, 6),
('Nouveau parking', 'De nouvelles places de parking ont été aménagées à l''arrière du bâtiment. Merci de vous enregistrer auprès de Claire pour obtenir votre badge d''accès.', 'Info', 0, 1),
('Prime de fin d''année', 'Excellente nouvelle ! Grâce aux résultats exceptionnels de cette année, une prime de fin d''année sera versée à tous les employés avec le salaire de décembre. Félicitations à toute l''équipe !', 'Annonce', 1, 1);

-- Insertion de documents fictifs (métadonnées uniquement)
INSERT INTO documents (title, description, filename, file_key, file_size, mime_type, category, uploaded_by, is_public) VALUES 
('Règlement intérieur 2024', 'Règlement intérieur de l''entreprise mis à jour pour l''année 2024. Version approuvée par le comité d''entreprise.', 'reglement-interieur-2024.pdf', 'docs/reglement-interieur-2024.pdf', 245678, 'application/pdf', 'RH', 1, 1),
('Catalogue produits 2024', 'Catalogue complet de nos éponges et produits de nettoyage. Inclut les nouveautés et les tarifs actualisés.', 'catalogue-produits-2024.pdf', 'docs/catalogue-produits-2024.pdf', 1234567, 'application/pdf', 'Commercial', 7, 1),
('Protocole sécurité incendie', 'Protocole de sécurité incendie mis à jour avec les nouvelles sorties de secours et points de rassemblement.', 'protocole-securite-incendie.pdf', 'docs/protocole-securite-incendie.pdf', 345678, 'application/pdf', 'Sécurité', 1, 1),
('Rapport financier Q3 2024', 'Rapport financier détaillé du troisième trimestre 2024. Confidentiel - Réservé à la direction et comptabilité.', 'rapport-financier-q3-2024.xlsx', 'docs/rapport-financier-q3-2024.xlsx', 89012, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Comptabilité', 4, 0),
('Guide utilisation ERP', 'Guide d''utilisation du nouveau logiciel ERP. Tutoriel complet avec captures d''écran.', 'guide-erp.pdf', 'docs/guide-erp.pdf', 567890, 'application/pdf', 'Formation', 1, 1),
('Contrat fournisseur Alpha', 'Contrat cadre avec le fournisseur Alpha pour l''approvisionnement en matières premières. Valable jusqu''au 31/12/2024.', 'contrat-fournisseur-alpha.pdf', 'docs/contrat-fournisseur-alpha.pdf', 123456, 'application/pdf', 'Juridique', 4, 0);

-- Insertion de logs d'activité
INSERT INTO logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES 
(1, 'LOGIN', NULL, NULL, 'Connexion réussie depuis l''interface web', '192.168.1.100'),
(2, 'CREATE', 'incident', 1, 'Création incident: Problème serveur email', '192.168.1.105'),
(1, 'UPDATE', 'incident', 1, 'Changement statut incident vers: en cours', '192.168.1.100'),
(1, 'CREATE', 'incident_comment', 1, 'Ajout commentaire sur incident #1', '192.168.1.100'),
(4, 'UPLOAD', 'document', 4, 'Upload document: rapport-financier-q3-2024.xlsx', '192.168.1.110'),
(3, 'CREATE', 'task', 1, 'Création tâche: Préparer présentation client', '192.168.1.108'),
(1, 'CREATE', 'user', 2, 'Création compte utilisateur: Marie Martin (Employé)', '192.168.1.100'),
(1, 'CREATE', 'note', 1, 'Publication annonce: Fermeture exceptionnelle', '192.168.1.100'),
(5, 'UPDATE', 'incident', 3, 'Résolution de l''incident #3', '192.168.1.112'),
(7, 'CREATE', 'task', 5, 'Création tâche: Campagne réseaux sociaux', '192.168.1.115'),
(2, 'LOGOUT', NULL, NULL, 'Déconnexion utilisateur', '192.168.1.105'),
(3, 'LOGIN', NULL, NULL, 'Connexion réussie', '192.168.1.108');