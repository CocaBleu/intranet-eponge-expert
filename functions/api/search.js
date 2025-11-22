import { checkAuth } from './auth.js';

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const query = url.searchParams.get('q');

  const session = await checkAuth(request, env);
  if (!session) {
    return new Response(JSON.stringify({ error: 'Non authentifié' }), {
      status: 401, headers: { 'Content-Type': 'application/json' }
    });
  }

  if (!query) {
    return new Response(JSON.stringify({ results: [] }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  }

  const searchTerm = `%${query}%`;
  const results = { users: [], incidents: [], documents: [], notes: [] };

  // Recherche utilisateurs
  const users = await env.DB.prepare(
    'SELECT id, first_name, last_name, email FROM users WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ? LIMIT 5'
  ).bind(searchTerm, searchTerm, searchTerm).all();
  results.users = users.results;

  // Recherche incidents
  const incidents = await env.DB.prepare(
    'SELECT id, title, description, status FROM incidents WHERE title LIKE ? OR description LIKE ? LIMIT 5'
  ).bind(searchTerm, searchTerm).all();
  results.incidents = incidents.results;

  // Recherche documents
  const documents = await env.DB.prepare(
    'SELECT id, title, filename, category FROM documents WHERE title LIKE ? OR filename LIKE ? LIMIT 5'
  ).bind(searchTerm, searchTerm).all();
  results.documents = documents.results;

  // Recherche notes
  const notes = await env.DB.prepare(
    'SELECT id, title, content FROM notes WHERE title LIKE ? OR content LIKE ? LIMIT 5'
  ).bind(searchTerm, searchTerm).all();
  results.notes = notes.results;

  return new Response(JSON.stringify({ results }), {
    status: 200, headers: { 'Content-Type': 'application/json' }
  });
}