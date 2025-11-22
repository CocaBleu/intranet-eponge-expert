(async function initEmployees() {
    await loadEmployees();
})();

async function loadEmployees() {
    try {
        const response = await apiRequest('/users');
        const data = await response.json();
        
        const container = document.getElementById('employeesList');
        container.innerHTML = '';

        if (!data.users || data.users.length === 0) {
            container.innerHTML = '<p class="text-gray-500">Aucun employé trouvé</p>';
            return;
        }

        const table = document.createElement('table');
        table.className = 'w-full';
        table.innerHTML = `
            <thead class="bg-gray-50 border-b">
                <tr>
                    <th class="px-4 py-3 text-left">Nom</th>
                    <th class="px-4 py-3 text-left">Email</th>
                    <th class="px-4 py-3 text-left">Téléphone</th>
                    <th class="px-4 py-3 text-left">Rôle</th>
                    <th class="px-4 py-3 text-left">Statut</th>
                    <th class="px-4 py-3 text-left">Actions</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector('tbody');
        data.users.forEach(user => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td class="px-4 py-3">${user.first_name} ${user.last_name}</td>
                <td class="px-4 py-3">${user.email}</td>
                <td class="px-4 py-3">${user.phone || '-'}</td>
                <td class="px-4 py-3"><span class="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">${user.role}</span></td>
                <td class="px-4 py-3">${user.is_active ? '<span class="text-green-600">Actif</span>' : '<span class="text-red-600">Inactif</span>'}</td>
                <td class="px-4 py-3">
                    <button onclick="viewUser(${user.id})" class="text-blue-600 hover:underline mr-2">Voir</button>
                    <button onclick="deleteUser(${user.id})" class="text-red-600 hover:underline">Supprimer</button>
                </td>
            `;
        });

        container.appendChild(table);
    } catch (error) {
        console.error('Erreur chargement employés:', error);
        showMessage('Erreur chargement des employés', 'error');
    }
}

function viewUser(userId) {
    window.location.href = `/profile.html?id=${userId}`;
}

async function deleteUser(userId) {
    if (!confirm('Êtes-vous sûr de vouloir désactiver cet utilisateur ?')) {
        return;
    }

    try {
        const response = await apiRequest(`/users/${userId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showMessage('Utilisateur désactivé avec succès', 'success');
            await loadEmployees();
        } else {
            showMessage('Erreur lors de la suppression', 'error');
        }
    } catch (error) {
        showMessage('Erreur lors de la suppression', 'error');
    }
}

if (document.getElementById('addUserBtn')) {
    document.getElementById('addUserBtn').addEventListener('click', () => {
        const html = `
            <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" id="addUserModal">
                <div class="bg-white p-8 rounded-lg max-w-md w-full">
                    <h3 class="text-2xl font-bold mb-4">Ajouter un employé</h3>
                    <form id="addUserForm">
                        <div class="mb-4">
                            <label class="block mb-2">Email</label>
                            <input type="email" name="email" required class="w-full border rounded px-3 py-2">
                        </div>
                        <div class="mb-4">
                            <label class="block mb-2">Mot de passe</label>
                            <input type="password" name="password" required class="w-full border rounded px-3 py-2">
                        </div>
                        <div class="mb-4">
                            <label class="block mb-2">Prénom</label>
                            <input type="text" name="first_name" required class="w-full border rounded px-3 py-2">
                        </div>
                        <div class="mb-4">
                            <label class="block mb-2">Nom</label>
                            <input type="text" name="last_name" required class="w-full border rounded px-3 py-2">
                        </div>
                        <div class="mb-4">
                            <label class="block mb-2">Téléphone</label>
                            <input type="tel" name="phone" class="w-full border rounded px-3 py-2">
                        </div>
                        <div class="mb-4">
                            <label class="block mb-2">Rôle</label>
                            <select name="role_id" required class="w-full border rounded px-3 py-2">
                                <option value="1">Admin</option>
                                <option value="2">Employé</option>
                                <option value="3">Manager</option>
                                <option value="4">Comptabilité</option>
                                <option value="5">SAV</option>
                                <option value="6">Secrétaire</option>
                                <option value="7">SCOM</option>
                            </select>
                        </div>
                        <div class="flex space-x-4">
                            <button type="submit" class="bg-blue-600 text-white px-6 py-2 rounded">Créer</button>
                            <button type="button" onclick="document.getElementById('addUserModal').remove()" class="bg-gray-300 px-6 py-2 rounded">Annuler</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', html);

        document.getElementById('addUserForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData);

            try {
                const response = await apiRequest('/users', {
                    method: 'POST',
                    body: data
                });

                if (response.ok) {
                    showMessage('Employé créé avec succès', 'success');
                    document.getElementById('addUserModal').remove();
                    await loadEmployees();
                } else {
                    const error = await response.json();
                    showMessage(error.error || 'Erreur lors de la création', 'error');
                }
            } catch (error) {
                showMessage('Erreur lors de la création', 'error');
            }
        });
    });
}