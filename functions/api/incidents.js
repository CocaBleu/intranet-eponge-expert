import { checkAuth } from './auth.js';

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const method = request.method;

  try {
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
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function handleGet(request, env, session, url) {
  const pathParts = url.pathname.split('/');
  const incidentId = pathParts[pathParts.length - 1];

  // Incident spécifique avec commentaires
  if (incidentId && incidentId !== 'incidents') {
    const incident = await env.DB.prepare(
      `SELECT i.*, 
              creator.first_name || ' ' || creator.last_name as creator_name,
              assigned.first_name || ' ' || assigned.last_name as assigned_name
       FROM incidents i
       LEFT JOIN users creator ON i.created_by = creator.id
       LEFT JOIN users assigned ON i.assigned_to = assigned.id
       WHERE i.id = ?`
    ).bind(incidentId).first();

    if (!incident) {
      return new Response(JSON.stringify({ error: 'Incident non trouvé' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Récupération commentaires
    const comments = await env.DB.prepare(
      `SELECT c.*, u.first_name || ' ' || u.last_name as author_name
       FROM incident_comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.incident_id = ?
       ORDER BY c.created_at ASC`
    ).bind(incidentId).all();

    return new Response(JSON.stringify({ 
      incident, 
      comments: comments.results 
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Liste incidents
  const searchParams = url.searchParams;
  const status = searchParams.get('status');
  const priority = searchParams.get('priority');
  const assignedTo = searchParams.get('assigned_to');

  let query = `SELECT i.*, 
                      creator.first_name || ' ' || creator.last_name as creator_name,
                      assigned.first_name || ' ' || assigned.last_name as assigned_name
               FROM incidents i
               LEFT JOIN users creator ON i.created_by = creator.id
               LEFT JOIN users assigned ON i.assigned_to = assigned.id
               WHERE 1=1`;
  const params = [];

  if (status) {
    query += ' AND i.status = ?';
    params.push(status);
  }
  if (priority) {
    query += ' AND i.priority = ?';
    params.push(priority);
  }
  if (assignedTo) {
    query += ' AND i.assigned_to = ?';
    params.push(assignedTo);
  }

  query += ' ORDER BY i.created_at DESC';

  const incidents = await env.DB.prepare(query).bind(...params).all();

  return new Response(JSON.stringify({ incidents: incidents.results }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handlePost(request, env, session) {
  const data = await request.json();
  
  // Création incident ou commentaire
  if (data.comment && data.incident_id) {
    const result = await env.DB.prepare(
      'INSERT INTO incident_comments (incident_id, user_id, comment) VALUES (?, ?, ?)'
    ).bind(data.incident_id, session.userId, data.comment).run();

    await env.DB.prepare(
      'UPDATE incidents SET updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).bind(data.incident_id).run();

    await env.DB.prepare(
      'INSERT INTO logs (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)'
    ).bind(session.userId, 'CREATE', 'incident_comment', data.incident_id, 'Ajout commentaire').run();

    return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Création incident
  const { title, description, priority, category, assigned_to } = data;

  if (!title || !description) {
    return new Response(JSON.stringify({ error: 'Titre et description requis' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const result = await env.DB.prepare(
    `INSERT INTO incidents (title, description, priority, category, created_by, assigned_to, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    title, 
    description, 
    priority || 'normale', 
    category || null, 
    session.userId, 
    assigned_to || null,
    'ouvert'
  ).run();

  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)'
  ).bind(session.userId, 'CREATE', 'incident', result.meta.last_row_id, `Création incident: ${title}`).run();

  return new Response(JSON.stringify({ 
    success: true, 
    id: result.meta.last_row_id 
  }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handlePut(request, env, session, url) {
  const pathParts = url.pathname.split('/');
  const incidentId = parseInt(pathParts[pathParts.length - 1]);

  const data = await request.json();
  const { title, description, status, priority, category, assigned_to } = data;

  let query = 'UPDATE incidents SET updated_at = CURRENT_TIMESTAMP';
  const params = [];

  if (title) {
    query += ', title = ?';
    params.push(title);
  }
  if (description) {
    query += ', description = ?';
    params.push(description);
  }
  if (status) {
    query += ', status = ?';
    params.push(status);
    if (status === 'résolu') {
      query += ', resolved_at = CURRENT_TIMESTAMP';
    }
  }
  if (priority) {
    query += ', priority = ?';
    params.push(priority);
  }
  if (category) {
    query += ', category = ?';
    params.push(category);
  }
  if (assigned_to !== undefined) {
    query += ', assigned_to = ?';
    params.push(assigned_to);
  }

  query += ' WHERE id = ?';
  params.push(incidentId);

  await env.DB.prepare(query).bind(...params).run();

  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)'
  ).bind(session.userId, 'UPDATE', 'incident', incidentId, 'Mise à jour incident').run();

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handleDelete(request, env, session, url) {
  if (!session.permissions.includes('all') && !session.permissions.includes('delete_incidents')) {
    return new Response(JSON.stringify({ error: 'Permission refusée' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const pathParts = url.pathname.split('/');
  const incidentId = parseInt(pathParts[pathParts.length - 1]);

  // Suppression commentaires
  await env.DB.prepare('DELETE FROM incident_comments WHERE incident_id = ?').bind(incidentId).run();
  
  // Suppression incident
  await env.DB.prepare('DELETE FROM incidents WHERE id = ?').bind(incidentId).run();

  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)'
  ).bind(session.userId, 'DELETE', 'incident', incidentId, 'Suppression incident').run();

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}