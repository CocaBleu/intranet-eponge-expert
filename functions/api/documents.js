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
  const action = pathParts[pathParts.length - 1];

  // Téléchargement fichier
  if (action === 'download') {
    const docId = url.searchParams.get('id');
    if (!docId) {
      return new Response(JSON.stringify({ error: 'ID document requis' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const doc = await env.DB.prepare('SELECT * FROM documents WHERE id = ?').bind(docId).first();
    if (!doc) {
      return new Response(JSON.stringify({ error: 'Document non trouvé' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Récupération depuis R2
    const object = await env.R2_BUCKET.get(doc.file_key);
    if (!object) {
      return new Response(JSON.stringify({ error: 'Fichier non trouvé dans le stockage' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(object.body, {
      headers: {
        'Content-Type': doc.mime_type,
        'Content-Disposition': `attachment; filename="${doc.filename}"`
      }
    });
  }

  // Liste documents
  const category = url.searchParams.get('category');
  let query = `SELECT d.*, u.first_name || ' ' || u.last_name as uploaded_by_name
               FROM documents d
               JOIN users u ON d.uploaded_by = u.id
               WHERE 1=1`;
  const params = [];

  if (category) {
    query += ' AND d.category = ?';
    params.push(category);
  }

  query += ' ORDER BY d.created_at DESC';

  const documents = await env.DB.prepare(query).bind(...params).all();

  return new Response(JSON.stringify({ documents: documents.results }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handlePost(request, env, session) {
  const formData = await request.formData();
  const file = formData.get('file');
  const title = formData.get('title');
  const description = formData.get('description');
  const category = formData.get('category');
  const isPublic = formData.get('is_public') === 'true' ? 1 : 0;

  if (!file || !title) {
    return new Response(JSON.stringify({ error: 'Fichier et titre requis' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Génération clé unique
  const fileKey = `docs/${Date.now()}-${file.name}`;

  // Upload vers R2
  await env.R2_BUCKET.put(fileKey, file.stream(), {
    httpMetadata: {
      contentType: file.type
    }
  });

  // Enregistrement en DB
  const result = await env.DB.prepare(
    `INSERT INTO documents (title, description, filename, file_key, file_size, mime_type, category, uploaded_by, is_public)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    title,
    description || null,
    file.name,
    fileKey,
    file.size,
    file.type,
    category || null,
    session.userId,
    isPublic
  ).run();

  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)'
  ).bind(session.userId, 'UPLOAD', 'document', result.meta.last_row_id, `Upload: ${file.name}`).run();

  return new Response(JSON.stringify({ 
    success: true, 
    id: result.meta.last_row_id 
  }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handleDelete(request, env, session, url) {
  const pathParts = url.pathname.split('/');
  const docId = parseInt(pathParts[pathParts.length - 1]);

  const doc = await env.DB.prepare('SELECT * FROM documents WHERE id = ?').bind(docId).first();
  
  if (!doc) {
    return new Response(JSON.stringify({ error: 'Document non trouvé' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Vérifier permissions
  if (doc.uploaded_by !== session.userId && !session.permissions.includes('all')) {
    return new Response(JSON.stringify({ error: 'Permission refusée' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Suppression R2
  await env.R2_BUCKET.delete(doc.file_key);

  // Suppression DB
  await env.DB.prepare('DELETE FROM documents WHERE id = ?').bind(docId).run();

  await env.DB.prepare(
    'INSERT INTO logs (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)'
  ).bind(session.userId, 'DELETE', 'document', docId, `Suppression: ${doc.filename}`).run();

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}