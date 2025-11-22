(async function() {
    await loadTasks();
})();

async function loadTasks() {
    const response = await apiRequest('/tasks');
    const data = await response.json();
    const container = document.getElementById('tasksList');
    
    if (!data.tasks || data.tasks.length === 0) {
        container.innerHTML = '<p class="text-gray-500">Aucune tâche</p>';
        return;
    }

    container.innerHTML = data.tasks.map(task => {
        const isOverdue = new Date(task.due_date) < new Date() && task.status !== 'complétée';
        return `
            <div class="border-b py-3">
                <div class="flex items-start">
                    <input type="checkbox" ${task.status === 'complétée' ? 'checked' : ''} 
                           onchange="toggleTask(${task.id})" class="mt-1 mr-3">
                    <div class="flex-1">
                        <h4 class="font-bold ${task.status === 'complétée' ? 'line-through text-gray-500' : ''}">${task.title}</h4>
                        <p class="text-sm text-gray-600">Échéance: ${formatDate(task.due_date)} ${isOverdue ? '⚠️' : ''}</p>
                        <p class="text-sm">${task.description || ''}</p>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function toggleTask(id) {
    await apiRequest(`/tasks/${id}`, { method: 'PUT', body: { status: 'complétée' } });
    await loadTasks();
}