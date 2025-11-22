import bcrypt from 'bcryptjs';
import { checkAuth } from './auth-utils.js';

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const method = request.method;

  try {
    // Vérification authentification
    const session = await checkAuth(request, env);
    if (!session) {
      return new Response(JSON.stringify({ error: 'Non authentifié' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (method === 'GET') {
      return await handleGet(request, env, session, url);
    } else if (method === 'POST') {
      return await handlePost(request, env, session);
    } else if (method === 'PUT') {
      return await handlePut(request, env, session, url);
    } else if (method === 'DELETE') {
      return await handleDelete(request, env, session, url);
    }

    return new Response(JSON.stringify({ error: 'Méthode non autorisée' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Erreur API users:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function handleGet(request, env, session, url) {
  const pathParts = url.pathname.split('/');
  const userId = pathParts[pathParts.length - 1];

  // Si ID spécifique demandé
  if (userId && userId !== 'users' && !isNaN(userId)) {
    const user = await env.DB.prepare(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.avatar, 
              u.is_active, u.created_at, u.updated_at, r.name as role, r.permissions
       FROM users u 
       JOIN roles r ON u.role_id = r.id 
       WHERE u.id = ?`
    ).bind(userId).first();

    if (!user) {
      return new Response(JSON.stringify({ error: 'Utilisateur non trouvé' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ user }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Liste de tous les utilisateurs
  const { results: users } = await env.DB.prepare(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.avatar, 
            u.is_active, u.created_at, r.name as role, r.id as role_id
     FROM users u 
     JOIN roles r ON u.role_id = r.id 
     ORDER BY u.created_at DESC`
  ).all();

  // Également retourner la liste des rôles disponibles pour les formulaires
  const { results: roles } = await env.DB.prepare(
    'SELECT id, name FROM roles ORDER BY id'
  ).all();

  return new Response(JSON.stringify({ users, roles }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handlePost(request, env, session) {
  // Vérifier permissions Admin
  if (!session.permissions || !session.permissions.includes('all')) {
    return new Response(JSON.stringify({ error: 'Permission refusée. Seuls les administrateurs peuvent créer des utilisateurs.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const data = await request.json();
  const { email, password, first_name, last_name, role_id, phone } = data;

  // Validation des données
  if (!email || !password || !first_name || !last_name || !role_id) {
    return new Response(JSON.stringify({ 
      error: 'Données manquantes. Email, mot de passe, prénom, nom et rôle sont obligatoires.' 
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Validation format email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return new Response(JSON.stringify({ error: 'Format d\'email invalide' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Validation longueur mot de passe
  if (password.length < 6) {
    return new Response(JSON.stringify({ error: 'Le mot de passe doit contenir au moins 6 caractères' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Vérifier si l'email existe déjà
  const existing = await env.DB.prepare(
    'SELECT id FROM users WHERE email = ?'
  ).bind(email.toLowerCase()).first();

  if (existing) {
    return new Response(JSON.stringify({ error: 'Cet email est déjà utilisé par un autre compte' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Vérifier que le rôle existe
  const roleExists = await env.DB.prepare(
    'SELECT id FROM roles WHERE id = ?'
  ).bind(role_id).first();

  if (!roleExists) {
    return new Response(JSON.stringify({ error: 'Rôle invalide' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Hash du mot de passe avec bcrypt
  const hashedPassword = await bcrypt.hash(password, 10);

  // Création de l'utilisateur
  const result = await env.DB.prepare(
    `INSERT INTO users (email, password, first_name, last_name, role_id, phone, is_active) 
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  ).bind(
    email.toLowerCase(), 
    hashedPassword, 
    first_name, 
    last_name, 
    role_id, 
    phone || null
  ).run();

  const newUserId = result.meta.last_row_id;

  // Log de l'action
  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(
    session.userId, 
    'CREATE', 
    'user', 
    newUserId, 
    `Création utilisateur: ${first_name} ${last_name} (${email})`,
    request.headers.get('CF-Connecting-IP')
  ).run();

  // Récupérer l'utilisateur créé avec toutes ses infos
  const newUser = await env.DB.prepare(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.avatar, 
            u.is_active, u.created_at, r.name as role, r.id as role_id
     FROM users u 
     JOIN roles r ON u.role_id = r.id 
     WHERE u.id = ?`
  ).bind(newUserId).first();

  return new Response(JSON.stringify({ 
    success: true, 
    message: 'Utilisateur créé avec succès',
    user: newUser 
  }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handlePut(request, env, session, url) {
  const pathParts = url.pathname.split('/');
  const userId = parseInt(pathParts[pathParts.length - 1]);

  if (isNaN(userId)) {
    return new Response(JSON.stringify({ error: 'ID utilisateur invalide' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Vérifier que l'utilisateur modifie son propre profil OU est admin
  const isAdmin = session.permissions && session.permissions.includes('all');
  const isOwnProfile = session.userId === userId;

  if (!isOwnProfile && !isAdmin) {
    return new Response(JSON.stringify({ 
      error: 'Permission refusée. Vous ne pouvez modifier que votre propre profil.' 
    }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const data = await request.json();
  const { first_name, last_name, phone, email, role_id, password } = data;

  // Seul un admin peut changer le rôle
  if (role_id && !isAdmin) {
    return new Response(JSON.stringify({ 
      error: 'Seul un administrateur peut modifier le rôle d\'un utilisateur' 
    }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Vérifier que l'utilisateur existe
  const userExists = await env.DB.prepare(
    'SELECT id FROM users WHERE id = ?'
  ).bind(userId).first();

  if (!userExists) {
    return new Response(JSON.stringify({ error: 'Utilisateur non trouvé' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Construction de la requête de mise à jour dynamique
  let query = 'UPDATE users SET updated_at = CURRENT_TIMESTAMP';
  const params = [];

  if (first_name) {
    query += ', first_name = ?';
    params.push(first_name);
  }
  if (last_name) {
    query += ', last_name = ?';
    params.push(last_name);
  }
  if (phone !== undefined) {
    query += ', phone = ?';
    params.push(phone);
  }
  if (email) {
    // Vérifier que le nouvel email n'est pas déjà utilisé
    const emailExists = await env.DB.prepare(
      'SELECT id FROM users WHERE email = ? AND id != ?'
    ).bind(email.toLowerCase(), userId).first();

    if (emailExists) {
      return new Response(JSON.stringify({ error: 'Cet email est déjà utilisé' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    query += ', email = ?';
    params.push(email.toLowerCase());
  }
  if (role_id && isAdmin) {
    query += ', role_id = ?';
    params.push(role_id);
  }
  if (password) {
    // Hash du nouveau mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);
    query += ', password = ?';
    params.push(hashedPassword);
  }

  query += ' WHERE id = ?';
  params.push(userId);

  // Exécuter la mise à jour
  await env.DB.prepare(query).bind(...params).run();

  // Log de l'action
  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(
    session.userId, 
    'UPDATE', 
    'user', 
    userId, 
    `Mise à jour profil utilisateur ${isOwnProfile ? '(propre profil)' : ''}`,
    request.headers.get('CF-Connecting-IP')
  ).run();

  // Récupérer l'utilisateur mis à jour
  const updatedUser = await env.DB.prepare(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.avatar, 
            u.is_active, r.name as role, r.permissions
     FROM users u 
     JOIN roles r ON u.role_id = r.id 
     WHERE u.id = ?`
  ).bind(userId).first();

  return new Response(JSON.stringify({ 
    success: true, 
    message: 'Profil mis à jour avec succès',
    user: updatedUser 
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handleDelete(request, env, session, url) {
  // Seul un admin peut supprimer des utilisateurs
  if (!session.permissions || !session.permissions.includes('all')) {
    return new Response(JSON.stringify({ 
      error: 'Permission refusée. Seuls les administrateurs peuvent désactiver des utilisateurs.' 
    }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const pathParts = url.pathname.split('/');
  const userId = parseInt(pathParts[pathParts.length - 1]);

  if (isNaN(userId)) {
    return new Response(JSON.stringify({ error: 'ID utilisateur invalide' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Empêcher l'auto-suppression
  if (session.userId === userId) {
    return new Response(JSON.stringify({ 
      error: 'Vous ne pouvez pas désactiver votre propre compte' 
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Vérifier que l'utilisateur existe
  const user = await env.DB.prepare(
    'SELECT id, first_name, last_name, email FROM users WHERE id = ?'
  ).bind(userId).first();

  if (!user) {
    return new Response(JSON.stringify({ error: 'Utilisateur non trouvé' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Désactivation (soft delete) plutôt que suppression définitive
  await env.DB.prepare(
    'UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
  ).bind(userId).run();

  // Log de l'action
  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(
    session.userId, 
    'DELETE', 
    'user', 
    userId, 
    `Désactivation utilisateur: ${user.first_name} ${user.last_name} (${user.email})`,
    request.headers.get('CF-Connecting-IP')
  ).run();

  return new Response(JSON.stringify({ 
    success: true,
    message: 'Utilisateur désactivé avec succès' 
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}