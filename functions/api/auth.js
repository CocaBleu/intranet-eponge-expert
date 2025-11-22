import bcrypt from 'bcryptjs';

// Génération de token simple (JWT-like sans librairie)
function generateToken(userId, email) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ 
    userId, 
    email, 
    exp: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 jours
  }));
  return `${header}.${payload}`;
}

function generateSessionId() {
  return crypto.randomUUID();
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  try {
    if (path.endsWith('/login')) {
      return await handleLogin(request, env);
    } else if (path.endsWith('/logout')) {
      return await handleLogout(request, env);
    } else if (path.endsWith('/check')) {
      return await handleCheckSession(request, env);
    } else if (path.endsWith('/forgot-password')) {
      return await handleForgotPassword(request, env);
    } else if (path.endsWith('/reset-password')) {
      return await handleResetPassword(request, env);
    }

    return new Response(JSON.stringify({ error: 'Route non trouvée' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function handleLogin(request, env) {
  const { email, password } = await request.json();

  if (!email || !password) {
    return new Response(JSON.stringify({ error: 'Email et mot de passe requis' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Récupération utilisateur
  const user = await env.DB.prepare(
    'SELECT u.*, r.name as role_name, r.permissions FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = ? AND u.is_active = 1'
  ).bind(email).first();

  if (!user) {
    return new Response(JSON.stringify({ error: 'Identifiants incorrects' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Vérification mot de passe
  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    return new Response(JSON.stringify({ error: 'Identifiants incorrects' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Création session
  const sessionId = generateSessionId();
  const token = generateToken(user.id, user.email);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  // Stockage session en KV
  await env.SESSIONS.put(sessionId, JSON.stringify({
    userId: user.id,
    email: user.email,
    role: user.role_name,
    permissions: user.permissions,
    createdAt: new Date().toISOString()
  }), { expirationTtl: 7 * 24 * 60 * 60 });

  // Log activité
  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)'
  ).bind(user.id, 'LOGIN', 'Connexion réussie', request.headers.get('CF-Connecting-IP')).run();

  // Retour utilisateur sans mot de passe
  delete user.password;

  return new Response(JSON.stringify({
    success: true,
    sessionId,
    token,
    user: {
      ...user,
      role: user.role_name
    }
  }), {
    status: 200,
    headers: { 
      'Content-Type': 'application/json',
      'Set-Cookie': `session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${7 * 24 * 60 * 60}`
    }
  });
}

async function handleLogout(request, env) {
  const sessionId = request.headers.get('Authorization')?.replace('Bearer ', '') || 
                    getCookie(request, 'session');

  if (sessionId) {
    await env.SESSIONS.delete(sessionId);
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 
      'Content-Type': 'application/json',
      'Set-Cookie': 'session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'
    }
  });
}

async function handleCheckSession(request, env) {
  const sessionId = request.headers.get('Authorization')?.replace('Bearer ', '') || 
                    getCookie(request, 'session');

  if (!sessionId) {
    return new Response(JSON.stringify({ valid: false }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const session = await env.SESSIONS.get(sessionId, 'json');

  if (!session) {
    return new Response(JSON.stringify({ valid: false }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Récupération données utilisateur actualisées
  const user = await env.DB.prepare(
    'SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.avatar, r.name as role, r.permissions FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ? AND u.is_active = 1'
  ).bind(session.userId).first();

  if (!user) {
    return new Response(JSON.stringify({ valid: false }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ 
    valid: true, 
    user,
    session
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handleForgotPassword(request, env) {
  const { email } = await request.json();

  const user = await env.DB.prepare(
    'SELECT id, email FROM users WHERE email = ? AND is_active = 1'
  ).bind(email).first();

  if (!user) {
    // Par sécurité, on renvoie toujours success même si email inexistant
    return new Response(JSON.stringify({ 
      success: true, 
      message: 'Si cet email existe, un lien de réinitialisation a été envoyé' 
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Génération token
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1h

  await env.DB.prepare(
    'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)'
  ).bind(user.id, token, expiresAt).run();

  // Stockage token en KV (pour accès rapide)
  await env.TOKENS.put(token, JSON.stringify({
    userId: user.id,
    email: user.email
  }), { expirationTtl: 3600 });

  // TODO: Envoyer email (à intégrer avec service email)
  console.log(`Reset token pour ${email}: ${token}`);

  return new Response(JSON.stringify({ 
    success: true, 
    message: 'Si cet email existe, un lien de réinitialisation a été envoyé',
    token // Pour tests - à retirer en production
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handleResetPassword(request, env) {
  const { token, newPassword } = await request.json();

  if (!token || !newPassword) {
    return new Response(JSON.stringify({ error: 'Token et nouveau mot de passe requis' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Vérification token
  const tokenData = await env.TOKENS.get(token, 'json');

  if (!tokenData) {
    return new Response(JSON.stringify({ error: 'Token invalide ou expiré' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Hash nouveau mot de passe
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // Mise à jour mot de passe
  await env.DB.prepare(
    'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
  ).bind(hashedPassword, tokenData.userId).run();

  // Suppression token
  await env.TOKENS.delete(token);
  await env.DB.prepare(
    'UPDATE password_reset_tokens SET used = 1 WHERE token = ?'
  ).bind(token).run();

  // Log
  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, details) VALUES (?, ?, ?)'
  ).bind(tokenData.userId, 'PASSWORD_RESET', 'Mot de passe réinitialisé').run();

  return new Response(JSON.stringify({ 
    success: true, 
    message: 'Mot de passe réinitialisé avec succès' 
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

function getCookie(request, name) {
  const cookies = request.headers.get('Cookie') || '';
  const match = cookies.match(new RegExp(`${name}=([^;]+)`));
  return match ? match[1] : null;
}

// Middleware pour vérifier l'authentification
export async function checkAuth(request, env) {
  const sessionId = request.headers.get('Authorization')?.replace('Bearer ', '') || 
                    getCookie(request, 'session');

  if (!sessionId) {
    return null;
  }

  const session = await env.SESSIONS.get(sessionId, 'json');
  return session;
}