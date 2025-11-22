import { checkAuth } from './auth.js';

export async function onRequest(context) {
  const { request, env } = context;

  const session = await checkAuth(request, env);
  if (!session || !session.permissions.includes('all')) {
    return new Response(JSON.stringify({ error: 'Permission refusée' }), {
      status: 403, headers: { 'Content-Type': 'application/json' }
    });
  }

  const logs = await env.DB.prepare(
    `SELECT l.*, u.first_name || ' ' || u.last_name as user_name
     FROM logs l
     LEFT JOIN users u ON l.user_id = u.id
     ORDER BY l.created_at DESC
     LIMIT 100`
  ).all();

  return new Response(JSON.stringify({ logs: logs.results }), {
    status: 200, headers: { 'Content-Type': 'application/json' }
  });
}