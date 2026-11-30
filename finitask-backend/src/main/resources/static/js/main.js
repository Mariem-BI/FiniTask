// Point d'entrée pour toutes les pages.
import {renderAuth} from './auth.js';
import {getMe, logout} from './api.js';
import {$, shell, alertMessage} from './ui.js';
import {renderPage} from './pages.js';

async function start() {
    const page = document.body.dataset.page;
    if (page === 'login' || page === 'register') {
        await renderAuth(page);
        return;
    }
    let user;
    try {
        user = await getMe();
    } catch {
        location.replace('login.html');
        return;
    }
    if (page === 'users' && user.role !== 'ADMINISTRATEUR') {
        location.replace('index.html');
        return;
    }
    shell(user, location.pathname.split('/').pop());
    $('#logout').onclick = async () => {
        const button = $('#logout');
        button.disabled = true;
        try {
            await logout();
            location.replace('login.html?logout=1');
        } catch (error) {
            alertMessage(error.message, 'error');
            button.disabled = false;
        }
    };
    await renderPage(page, user);
}

start().catch(error => {
    document.getElementById('app').textContent = 'Erreur d’initialisation : ' + error.message;
});
