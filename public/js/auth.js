async function login(email, password) {
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            localStorage.setItem('sessionId', data.sessionId);
            localStorage.setItem('user', JSON.stringify(data.user));
            return { success: true, user: data.user };
        }

        return { success: false, error: data.error };
    } catch (error) {
        return { success: false, error: 'Erreur de connexion' };
    }
}

async function logout() {
    const sessionId = localStorage.getItem('sessionId');
    if (sessionId) {
        await fetch(`${API_BASE}/auth/logout`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${sessionId}` }
        });
    }
    localStorage.clear();
    window.location.href = '/login.html';
}

async function forgotPassword(email) {
    try {
        const response = await fetch(`${API_BASE}/auth/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });

        const data = await response.json();
        return data;
    } catch (error) {
        return { success: false, error: 'Erreur lors de la demande' };
    }
}

async function resetPassword(token, newPassword) {
    try {
        const response = await fetch(`${API_BASE}/auth/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, newPassword })
        });

        const data = await response.json();
        return data;
    } catch (error) {
        return { success: false, error: 'Erreur lors de la réinitialisation' };
    }
}