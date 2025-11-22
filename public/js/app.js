const API_BASE = '/api';

// Vérification authentification
async function checkAuth() {
    const sessionId = localStorage.getItem('sessionId');
    if (!sessionId) {
        window.location.href = '/login.html';
        return null;
    }

    try {
        const response = await fetch(`${API_BASE}/auth/check`, {
            headers: { 'Authorization': `Bearer ${sessionId}` }
        });

        if (!response.ok) {
            localStorage.clear();
            window.location.href = '/login.html';
            return null;
        }

        const data = await response.json();
        if (data.valid) {
            return data.user;
        }
    } catch (error) {
        console.error('Erreur auth:', error);
        localStorage.clear();
        window.location.href = '/login.html';
    }
    return null;
}

// Requête API avec auth
async function apiRequest(endpoint, options = {}) {
    const sessionId = localStorage.getItem('sessionId');
    
    const defaultOptions = {
        headers: {
            'Authorization': `Bearer ${sessionId}`,
            ...options.headers
        }
    };

    if (options.body && !(options.body instanceof FormData)) {
        defaultOptions.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(options.body);
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        ...defaultOptions
    });

    if (response.status === 401) {
        localStorage.clear();
        window.location.href = '/login.html';
        return null;
    }

    return response;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Afficher message
function showMessage(message, type = 'success') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `fixed top-4 right-4 px-6 py-4 rounded-lg shadow-lg z-50 ${
        type === 'success' ? 'bg-green-500' : 'bg-red-500'
    } text-white`;
    alertDiv.textContent = message;
    document.body.appendChild(alertDiv);

    setTimeout(() => alertDiv.remove(), 3000);
}

// Déconnexion
if (document.getElementById('logoutBtn')) {
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        await apiRequest('/auth/logout', { method: 'POST' });
        localStorage.clear();
        window.location.href = '/login.html';
    });
}

// Dark mode
if (document.getElementById('darkModeToggle')) {
    const darkMode = localStorage.getItem('darkMode') === 'true';
    if (darkMode) {
        document.body.classList.add('dark');
    }

    document.getElementById('darkModeToggle').addEventListener('click', () => {
        document.body.classList.toggle('dark');
        localStorage.setItem('darkMode', document.body.classList.contains('dark'));
    });
}

// Initialisation utilisateur
(async function initUser() {
    const user = await checkAuth();
    if (user && document.getElementById('userName')) {
        document.getElementById('userName').textContent = `${user.first_name} ${user.last_name} (${user.role})`;
    }
})();
