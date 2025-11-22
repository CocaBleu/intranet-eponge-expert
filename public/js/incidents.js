(async function initIncidents() {
    await loadIncidents();
    setupFilters();
})();

async function loadIncidents(filters = {}) {
    try {
        let url = '/incidents?';
        if (filters.status) url += `status=${filters.status}&`;
        if (filters.priority) url += `priority=${filters.priority}&`;

        const response = await apiRequest(url);
        const data = await response.json();
        
        const container = document.getElementById('incidentsList');
        container.innerHTML = '';

        if (!data.incidents || data.incidents.length === 0) {
            container.innerHTML = '<p class="text-gray-500">Aucun incident trouvé</p>';
            return;
        }

        data.incidents.forEach(incident => {
            const statusColors = {
                'ouvert': 'bg-red-100 text-red-800',
                'en cours': 'bg-yellow-100 text-yellow-800',
                'résolu': 'bg-green-100 text-green-800'
            };

            const priorityColors = {
                'haute': 'text-red-600',
                'normale': 'text-blue-600',
                'basse': 'text-gray-600'
            };

            container.innerHTML += `
                <div class="border-b py-4 last:border-0 hover:bg-gray-50 cursor-pointer" onclick="viewIncident(${incident.id})">
                    <div class="flex justify-between items-start">
                        <div class="flex-1">
                            <h3 class="font-bold text-lg">${incident.title}</h3>
                            <p class="text-gray-600 mt-1">${incident.description.substring(0, 100)}...</p>
                            <div class="mt-2 text-sm text-gray-500">
                                <span>${incident.creator_name}</span> • 
                                <span>${formatDate(incident.created_at)}</span> • 
                                <span class="${priorityColors[incident.priority]}">${incident.priority}</span>
                                ${incident.assigned_name ? ` • Assigné à ${incident.assigned_name}` : ''}
                            </div>
                        </div>
                        <span class="px-3 py-1 rounded text-sm ${statusColors[incident.status]}">${incident.status}</span>
                    </div>
                </div>
            `;
        });
    } catch (error) {
        console.error('Erreur chargement incidents:', error);
        showMessage('Erreur chargement des incidents', 'error');
    }
}

function setupFilters() {
    const statusFilter = document.getElementById('statusFilter');
    const priorityFilter = document.getElementById('priorityFilter');

    if (statusFilter) {
        statusFilter.addEventListener('change', () => {
            loadIncidents({
                status: statusFilter.value,
                priority: priorityFilter.value
            });
        });
    }

    if (priorityFilter) {
        priorityFilter.addEventListener('change', () => {
            loadIncidents({
                status: statusFilter.value,
                priority: priorityFilter.value
            });
        });
    }
}

function viewIncident(incidentId) {
    window.location.href = `/incidents.html?id=${incidentId}`;
}

if (document.getElementById('newIncidentBtn')) {
    document.getElementById('newIncidentBtn').addEventListener('click', () => {
        const html = `
            <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" id="newIncidentModal">
                <div class="bg-white p-8 rounded-lg max-w-2xl w-full">
                    <h3 class="text-2xl font-bold mb-4">Nouvel incident</h3>
                    <form id="newIncidentForm">
                        <div class="mb-4">
                            <label class="block mb-2">Titre</label>
                            <input type="text" name="title" required class="w-full border rounded px-3 py-2">
                        </div>
                        <div class="mb-4">
                            <label class="block mb-2">Description</label>
                            <textarea name="description" required rows="4" class="w-full border rounded px-3 py-2"></textarea>
                        </div>
                        <div class="grid grid-cols-2 gap-4 mb-4">
                            <div>
                                <label class="block mb-2">Priorité</label>
                                <select name="priority" class="w-full border rounded px-3 py-2">
                                    <option value="normale">Normale</option>
                                    <option value="haute">Haute</option>
                                    <option value="basse">Basse</option>
                                </select>
                            </div>
                            <div>
                                <label class="block mb-2">Catégorie</label>
                                <input type="text" name="category" class="w-full border rounded px-3 py-2">
                            </div>
                        </div>
                        <div class="flex space-x-4">
                            <button type="submit" class="bg-blue-600 text-white px-6 py-2 rounded">Créer</button>
                            <button type="button" onclick="document.getElementById('newIncidentModal').remove()" class="bg-gray-300 px-6 py-2 rounded">Annuler</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', html);

        document.getElementById('newIncidentForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData);

            try {
                const response = await apiRequest('/incidents', {
                    method: 'POST',
                    body: data
                });

                if (response.ok) {
                    showMessage('Incident créé avec succès', 'success');
                    document.getElementById('newIncidentModal').remove();
                    await loadIncidents();
                } else {
                    showMessage('Erreur lors de la création', 'error');
                }
            } catch (error) {
                showMessage('Erreur lors de la création', 'error');
            }
        });
    });
}