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
    const messages = await env.DB.prepare(
      `SELECT m.*, 
              sender.first_name || ' ' || sender.last_name as sender_name,
              recipient.first_name || ' ' || recipient.last_name as recipient_name
       FROM messages m
       JOIN users sender ON m.sender_id = sender.id
       JOIN users recipient ON m.recipient_id = recipient.id
       WHERE m.recipient_id = ? OR m.sender_id = ?
       ORDER BY m.created_at DESC`
    ).bind(session.userId, session.userId).all();

    return new Response(JSON.stringify({ messages: messages.results }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  } else if (method === 'POST') {
    const { subject, body, recipient_id } = await request.json();
    const result = await env.DB.prepare(
      'INSERT INTO messages (subject, body, sender_id, recipient_id) VALUES (?, ?, ?, ?)'
    ).bind(subject, body, session.userId, recipient_id).run();

    return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
      status: 201, headers: { 'Content-Type': 'application/json' }
    });
  } else if (method === 'PUT') {
    const pathParts = url.pathname.split('/');
    const msgId = parseInt(pathParts[pathParts.length - 1]);
    await env.DB.prepare(
      'UPDATE messages SET is_read = 1, read_at = CURRENT_TIMESTAMP WHERE id = ? AND recipient_id = ?'
    ).bind(msgId, session.userId).run();

    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ error: 'Méthode non autorisée' }), {
    status: 405, headers: { 'Content-Type': 'application/json' }
  });
}