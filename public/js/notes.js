(async function() {
    await loadNotes();
})();

async function loadNotes() {
    const response = await apiRequest('/notes');
    const data = await response.json();
    const container = document.getElementById('notesList');
    
    if (!data.notes || data.notes.length === 0) {
        container.innerHTML = '<p class="text-gray-500">Aucune note</p>';
        return;
    }

    container.innerHTML = data.notes.map(note => `
        <div class="border-b py-4 ${note.is_pinned ? 'bg-yellow-50' : ''}">
            <div class="flex justify-between">
                <div class="flex-1">
                    ${note.is_pinned ? '<span class="text-yellow-600 mr-2">📌</span>' : ''}
                    <h4 class="font-bold inline">${note.title}</h4>
                    <p class="text-sm text-gray-600 mt-1">${note.author_name} • ${formatDate(note.created_at)}</p>
                    <p class="mt-2">${note.content}</p>
                </div>
            </div>
        </div>
    `).join('');
}
