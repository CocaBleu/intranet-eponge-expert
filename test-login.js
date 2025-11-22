import fetch from 'node-fetch';

const API_BASE = 'http://localhost:8788/functions/api';

async function testLogin(email, password) {
  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    console.log('Statut:', response.status);
    console.log('Réponse:', data);
  } catch (err) {
    console.error('Erreur:', err);
  }
}

// Remplace par un utilisateur existant de ta D1
testLogin('admin@eponge-expert.fr', 'password123');