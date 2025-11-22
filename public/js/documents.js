(async function() {
    await loadDocuments();
    if (document.getElementById('uploadBtn')) {
        document.getElementById('uploadBtn').addEventListener('click', showUploadModal);
    }
})();

async function loadDocuments() {
    const response = await apiRequest('/documents');
    const data = await response.json();
    const container = document.getElementById('documentsList');
    
    if (!data.documents || data.documents.length === 0) {
        container.innerHTML = '<p class="text-gray-500">Aucun document</p>';
        return;
    }

    container.innerHTML = data.documents.map(doc => `
        <div class="border-b py-3">
            <div class="flex justify-between items-center">
                <div>
                    <h4 class="font-bold">${doc.title}</h4>
                    <p class="text-sm text-gray-600">${doc.filename} • ${(doc.file_size/1024).toFixed(2)} KB • ${doc.uploaded_by_name}</p>
                </div>
                <button onclick="downloadDoc(${doc.id}, '${doc.filename}')" class="bg-blue-600 text-white px-4 py-2 rounded">Télécharger</button>
            </div>
        </div>
    `).join('');
}

async function downloadDoc(id, filename) {
    const response = await apiRequest(`/documents/download?id=${id}`);
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
}

function showUploadModal() {
    const html = `
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" id="uploadModal">
            <div class="bg-white p-8 rounded-lg max-w-md w-full">
                <h3 class="text-2xl font-bold mb-4">Uploader un document</h3>
                <form id="uploadForm">
                    <div class="mb-4">
                        <label class="block mb-2">Titre</label>
                        <input type="text" name="title" required class="w-full border rounded px-3 py-2">
                    </div>
                    <div class="mb-4">
                        <label class="block mb-2">Description</label>
                        <textarea name="description" class="w-full border rounded px-3 py-2"></textarea>
                    </div>
                    <div class="mb-4">
                        <label class="block mb-2">Fichier</label>
                        <input type="file" name="file" required class="w-full border rounded px-3 py-2">
                    </div>
                    <div class="flex space-x-4">
                        <button type="submit" class="bg-blue-600 text-white px-6 py-2 rounded">Upload</button>
                        <button type="button" onclick="document.getElementById('uploadModal').remove()" class="bg-gray-300 px-6 py-2 rounded">Annuler</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    document.getElementById('uploadForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const response = await apiRequest('/documents', { method: 'POST', body: formData });
        if (response.ok) {
            showMessage('Document uploadé', 'success');
            document.getElementById('uploadModal').remove();
            await loadDocuments();
        }
    });
}

