import { checkAuth } from './auth.js';

export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method;
  const url = new URL(request.url);

  const session = await checkAuth(request, env);
  if (!session) {
    return new Response(JSON.stringify({ error: 'Non authentifié' }), {
      status: 401, headers: { 'Content-Type': 'application/json' }
    });
  }

  if (method === 'GET') {
    const notes = await env.DB.prepare(
      `SELECT n.*, u.first_name || ' ' || u.last_name as author_name
       FROM notes n
       JOIN users u ON n.created_by = u.id
       ORDER BY n.is_pinned DESC, n.created_at DESC`
    ).all();

    return new Response(JSON.stringify({ notes: notes.results }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  } else if (method === 'POST') {
    const { title, content, category, is_pinned } = await request.json();
    const result = await env.DB.prepare(
      'INSERT INTO notes (title, content, category, is_pinned, created_by) VALUES (?, ?, ?, ?, ?)'
    ).bind(title, content, category || null, is_pinned ? 1 : 0, session.userId).run();

    return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
      status: 201, headers: { 'Content-Type': 'application/json' }
    });
  } else if (method === 'DELETE') {
    const pathParts = url.pathname.split('/');
    const noteId = parseInt(pathParts[pathParts.length - 1]);
    await env.DB.prepare('DELETE FROM notes WHERE id = ?').bind(noteId).run();

    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ error: 'Méthode non autorisée' }), {
    status: 405, headers: { 'Content-Type': 'application/json' }
  });
}
