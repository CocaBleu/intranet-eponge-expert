(async function() {
    await loadMessages();
})();

async function loadMessages() {
    const response = await apiRequest('/messages');
    const data = await response.json();
    const container = document.getElementById('messagesList');
    
    if (!data.messages || data.messages.length === 0) {
        container.innerHTML = '<p class="text-gray-500">Aucun message</p>';
        return;
    }

    const user = JSON.parse(localStorage.getItem('user'));
    container.innerHTML = data.messages.map(msg => {
        const isReceived = msg.recipient_id === user.id;
        return `
            <div class="border-b py-3 ${!msg.is_read && isReceived ? 'bg-blue-50' : ''}">
                <div class="flex justify-between">
                    <div class="flex-1">
                        <h4 class="font-bold">${msg.subject}</h4>
                        <p class="text-sm text-gray-600">
                            ${isReceived ? 'De' : 'À'}: ${isReceived ? msg.sender_name : msg.recipient_name}
                        </p>
                        <p class="text-sm mt-1">${msg.body.substring(0, 100)}...</p>
                    </div>
                    ${!msg.is_read && isReceived ? `<button onclick="markRead(${msg.id})" class="text-blue-600 text-sm">Marquer lu</button>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

async function markRead(id) {
    await apiRequest(`/messages/${id}`, { method: 'PUT' });
    await loadMessages();
}