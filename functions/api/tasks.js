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
    const tasks = await env.DB.prepare(
      `SELECT t.*, 
              assigned.first_name || ' ' || assigned.last_name as assigned_to_name,
              creator.first_name || ' ' || creator.last_name as created_by_name
       FROM tasks t
       JOIN users assigned ON t.assigned_to = assigned.id
       JOIN users creator ON t.created_by = creator.id
       WHERE t.assigned_to = ? OR t.created_by = ?
       ORDER BY t.due_date ASC`
    ).bind(session.userId, session.userId).all();

    return new Response(JSON.stringify({ tasks: tasks.results }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  } else if (method === 'POST') {
    const { title, description, priority, due_date, assigned_to } = await request.json();
    const result = await env.DB.prepare(
      'INSERT INTO tasks (title, description, priority, due_date, assigned_to, created_by) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(title, description, priority || 'normale', due_date, assigned_to, session.userId).run();

    return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), {
      status: 201, headers: { 'Content-Type': 'application/json' }
    });
  } else if (method === 'PUT') {
    const pathParts = url.pathname.split('/');
    const taskId = parseInt(pathParts[pathParts.length - 1]);
    const { status } = await request.json();

    let query = 'UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP';
    const params = [status];
    
    if (status === 'complétée') {
      query += ', completed_at = CURRENT_TIMESTAMP';
    }
    query += ' WHERE id = ?';
    params.push(taskId);

    await env.DB.prepare(query).bind(...params).run();

    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ error: 'Méthode non autorisée' }), {
    status: 405, headers: { 'Content-Type': 'application/json' }
  });
}