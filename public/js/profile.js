(async function() {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user) {
        document.getElementById('first_name').value = user.first_name || '';
        document.getElementById('last_name').value = user.last_name || '';
        document.getElementById('email').value = user.email || '';
        document.getElementById('phone').value = user.phone || '';
    }

    document.getElementById('profileForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);
        
        const response = await apiRequest(`/users/${user.id}`, {
            method: 'PUT',
            body: data
        });

        if (response.ok) {
            showMessage('Profil mis à jour', 'success');
            const updated = await response.json();
            localStorage.setItem('user', JSON.stringify(updated.user));
        }
    });
})();