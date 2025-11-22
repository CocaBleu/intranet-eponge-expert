(async function() {
    const darkMode = localStorage.getItem('darkMode') === 'true';
    document.getElementById('darkModeSwitch').checked = darkMode;

    document.getElementById('darkModeSwitch')?.addEventListener('change', (e) => {
        const enabled = e.target.checked;
        localStorage.setItem('darkMode', enabled);
        document.body.classList.toggle('dark', enabled);
        showMessage(`Mode sombre ${enabled ? 'activé' : 'désactivé'}`, 'success');
    });
})();