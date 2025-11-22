// Dashboard functionality - Éponge Expert Intranet

(async function initDashboard() {
    await loadStatistics();
    await loadRecentIncidents();
    await loadMyTasks();
    await loadNotifications();
    
    // Rafraîchir les données toutes les 60 secondes
    setInterval(async () => {
        await loadStatistics();
        await loadNotifications();
    }, 60000);
})();

async function loadStatistics() {
    try {
        // Charger les incidents ouverts
        const incidentsRes = await apiRequest('/incidents?status=ouvert');
        const incidentsData = await incidentsRes.json();
        const openCount = incidentsData.incidents?.length || 0;
        document.getElementById('openIncidents').textContent = openCount;

        // Charger les messages non lus
        const messagesRes = await apiRequest('/messages');
        const messagesData = await messagesRes.json();
        const currentUser = getCurrentUser();
        const unread = messagesData.messages?.filter(m => 
            !m.is_read && m.recipient_id === currentUser.id
        ).length || 0;
        document.getElementById('unreadMessages').textContent = unread;
        
        // Mettre à jour le badge dans la sidebar
        const unreadBadge = document.getElementById('unreadCount');
        if (unreadBadge) {
            if (unread > 0) {
                unreadBadge.textContent = unread;
                unreadBadge.style.display = 'inline-block';
            } else {
                unreadBadge.style.display = 'none';
            }
        }

        // Charger les tâches en cours
        const tasksRes = await apiRequest('/tasks');
        const tasksData = await tasksRes.json();
        const pending = tasksData.tasks?.filter(t => t.status !== 'complétée').length || 0;
        document.getElementById('pendingTasks').textContent = pending;

        // Charger le nombre de documents
        const docsRes = await apiRequest('/documents');
        const docsData = await docsRes.json();
        document.getElementById('totalDocuments').textContent = docsData.documents?.length || 0;

    } catch (error) {
        console.error('Erreur chargement statistiques:', error);
    }
}

async function loadRecentIncidents() {
    try {
        const response = await apiRequest('/incidents');
        const data = await response.json();
        
        const container = document.getElementById('recentIncidents');
        container.innerHTML = '';

        if (!data.incidents || data.incidents.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-sm">Aucun incident récent</p>';
            return;
        }

        const recent = data.incidents.slice(0, 5);
        
        const statusColors = {
            'ouvert': 'bg-red-100 text-red-800',
            'en cours': 'bg-yellow-100 text-yellow-800',
            'résolu': 'bg-green-100 text-green-800'
        };

        const priorityIcons = {
            'haute': '🔴',
            'normale': '🔵',
            'basse': '⚪'
        };

        recent.forEach(incident => {
            const div = document.createElement('div');
            div.className = 'border-b py-3 last:border-0 hover:bg-gray-50 transition cursor-pointer';
            div.onclick = () => viewIncident(incident.id);
            
            div.innerHTML = `
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <h4 class="font-medium hover:text-blue-600 transition">
                            ${priorityIcons[incident.priority]} ${incident.title}
                        </h4>
                        <p class="text-sm text-gray-600 mt-1">
                            ${incident.description.substring(0, 80)}${incident.description.length > 80 ? '...' : ''}
                        </p>
                        <p class="text-xs text-gray-500 mt-2">
                            Par ${incident.creator_name} • ${formatDate(incident.created_at)}
                            ${incident.assigned_name ? ` • Assigné à ${incident.assigned_name}` : ''}
                        </p>
                    </div>
                    <span class="px-2 py-1 rounded text-xs font-medium whitespace-nowrap ml-2 ${statusColors[incident.status] || 'bg-gray-100 text-gray-800'}">
                        ${incident.status}
                    </span>
                </div>
            `;
            
            container.appendChild(div);
        });
    } catch (error) {
        console.error('Erreur chargement incidents:', error);
        document.getElementById('recentIncidents').innerHTML = 
            '<p class="text-red-500 text-sm">Erreur de chargement</p>';
    }
}

async function loadMyTasks() {
    try {
        const response = await apiRequest('/tasks');
        const data = await response.json();
        
        const container = document.getElementById('myTasks');
        container.innerHTML = '';

        if (!data.tasks || data.tasks.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-sm">Aucune tâche assignée</p>';
            return;
        }

        const currentUser = getCurrentUser();
        const myTasks = data.tasks.filter(t => 
            t.assigned_to === currentUser.id && t.status !== 'complétée'
        ).slice(0, 5);
        
        if (myTasks.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-sm">Toutes vos tâches sont complétées ! 🎉</p>';
            return;
        }

        const priorityColors = {
            'haute': 'text-red-600 font-bold',
            'normale': 'text-blue-600',
            'basse': 'text-gray-600'
        };

        myTasks.forEach(task => {
            const dueDate = new Date(task.due_date);
            const now = new Date();
            const isOverdue = dueDate < now;
            const daysUntilDue = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
            
            const div = document.createElement('div');
            div.className = 'border-b py-3 last:border-0 hover:bg-gray-50 transition';
            
            div.innerHTML = `
                <div class="flex items-start">
                    <input type="checkbox" 
                           class="mt-1 mr-3 w-4 h-4 cursor-pointer" 
                           onchange="completeTask(${task.id})"
                           ${task.status === 'complétée' ? 'checked' : ''}>
                    <div class="flex-1">
                        <div class="font-medium ${task.status === 'complétée' ? 'line-through text-gray-500' : ''}">
                            ${task.title}
                        </div>
                        ${task.description ? `<p class="text-sm text-gray-600 mt-1">${task.description}</p>` : ''}
                        <div class="text-xs mt-2 space-x-2">
                            <span class="${priorityColors[task.priority]}">
                                Priorité: ${task.priority}
                            </span>
                            ${task.due_date ? `
                                <span class="${isOverdue ? 'text-red-600 font-bold' : 'text-gray-600'}">
                                    • Échéance: ${formatDate(task.due_date)}
                                    ${isOverdue ? ' ⚠️ EN RETARD' : (daysUntilDue <= 2 ? ' ⏰ URGENT' : '')}
                                </span>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
            
            container.appendChild(div);
        });
    } catch (error) {
        console.error('Erreur chargement tâches:', error);
        document.getElementById('myTasks').innerHTML = 
            '<p class="text-red-500 text-sm">Erreur de chargement</p>';
    }
}

async function completeTask(taskId) {
    try {
        const response = await apiRequest(`/tasks/${taskId}`, {
            method: 'PUT',
            body: { status: 'complétée' }
        });

        if (response.ok) {
            showMessage('Tâche marquée comme complétée !', 'success');
            await loadMyTasks();
            await loadStatistics();
        } else {
            showMessage('Erreur lors de la mise à jour', 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showMessage('Erreur lors de la mise à jour', 'error');
    }
}

async function loadNotifications() {
    try {
        const notificationsDiv = document.getElementById('notifications');
        if (!notificationsDiv) return;
        
        const currentUser = getCurrentUser();
        const notifications = [];
        
        // Vérifier messages non lus
        const messagesRes = await apiRequest('/messages');
        const messagesData = await messagesRes.json();
        const unreadMessages = messagesData.messages?.filter(m => 
            !m.is_read && m.recipient_id === currentUser.id
        ) || [];

        if (unreadMessages.length > 0) {
            notifications.push({
                icon: '📩',
                text: `Vous avez ${unreadMessages.length} nouveau${unreadMessages.length > 1 ? 'x' : ''} message${unreadMessages.length > 1 ? 's' : ''}`,
                link: '/messages.html',
                type: 'info'
            });
        }

        // Vérifier incidents assignés ouverts
        const incidentsRes = await apiRequest(`/incidents?assigned_to=${currentUser.id}&status=ouvert`);
        const incidentsData = await incidentsRes.json();
        const openIncidents = incidentsData.incidents || [];

        if (openIncidents.length > 0) {
            notifications.push({
                icon: '🎫',
                text: `${openIncidents.length} incident${openIncidents.length > 1 ? 's' : ''} ouvert${openIncidents.length > 1 ? 's' : ''} vous ${openIncidents.length > 1 ? 'sont' : 'est'} assigné${openIncidents.length > 1 ? 's' : ''}`,
                link: '/incidents.html',
                type: 'warning'
            });
        }

        // Vérifier tâches en retard
        const tasksRes = await apiRequest('/tasks');
        const tasksData = await tasksRes.json();
        const now = new Date();
        const overdueTasks = tasksData.tasks?.filter(t => 
            t.assigned_to === currentUser.id &&
            t.status !== 'complétée' && 
            new Date(t.due_date) < now
        ) || [];

        if (overdueTasks.length > 0) {
            notifications.push({
                icon: '⚠️',
                text: `${overdueTasks.length} tâche${overdueTasks.length > 1 ? 's' : ''} en retard`,
                link: '/calendar.html',
                type: 'error'
            });
        }

        // Vérifier tâches urgentes (échéance < 48h)
        const urgentTasks = tasksData.tasks?.filter(t => {
            if (t.assigned_to !== currentUser.id || t.status === 'complétée') return false;
            const dueDate = new Date(t.due_date);
            const hoursUntilDue = (dueDate - now) / (1000 * 60 * 60);
            return hoursUntilDue > 0 && hoursUntilDue < 48;
        }) || [];

        if (urgentTasks.length > 0) {
            notifications.push({
                icon: '⏰',
                text: `${urgentTasks.length} tâche${urgentTasks.length > 1 ? 's' : ''} urgente${urgentTasks.length > 1 ? 's' : ''} (échéance < 48h)`,
                link: '/calendar.html',
                type: 'warning'
            });
        }

        // Affichage des notifications
        if (notifications.length === 0) {
            notificationsDiv.innerHTML = '<p class="text-sm text-gray-600">✅ Aucune notification - Tout va bien !</p>';
        } else {
            notificationsDiv.innerHTML = notifications.map(notif => `
                <div class="mb-2 last:mb-0">
                    <a href="${notif.link}" class="text-sm hover:underline flex items-start">
                        <span class="mr-2">${notif.icon}</span>
                        <span>${notif.text}</span>
                    </a>
                </div>
            `).join('');
        }

        // Cacher le panneau si pas de notifications
        const notifPanel = document.getElementById('notificationsPanel');
        if (notifPanel) {
            notifPanel.style.display = notifications.length > 0 ? 'block' : 'none';
        }

    } catch (error) {
        console.error('Erreur chargement notifications:', error);
    }
}

function viewIncident(incidentId) {
    window.location.href = `/incidents.html?id=${incidentId}`;
}

function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

function getCurrentUserId() {
    const user = getCurrentUser();
    return user ? user.id : null;
}