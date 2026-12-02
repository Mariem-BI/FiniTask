// Point d'entrée pour toutes les pages.
import { renderAuth } from './auth.js';
import { getMe, logout } from './api.js';
import { $, shell, alertMessage, ACCES } from './ui.js';
import { renderPage } from './pages.js';

async function start() {
  const page = document.body.dataset.page;
  if (page === 'login' || page === 'register') { await renderAuth(page); return; }

  // 1. Récupérer l'utilisateur connecté
  let user;
  try { user = await getMe(); }
  catch { location.replace('login.html'); return; }

  // 2. Vérifier que son rôle a le droit d'ouvrir cette page
  /*const fichier = location.pathname.split('/').pop() || 'index.html';
  if (ACCES[fichier] && !ACCES[fichier].includes(user.role)) {
    // sinon, on le renvoie vers la première page autorisée pour son rôle
    location.replace(Object.keys(ACCES).find(f => ACCES[f].includes(user.role)));
    return;
  }*/
  const fichier = location.pathname.split('/').pop() || 'index.html';
  if (ACCES[fichier] && !ACCES[fichier].includes(user.role)) {
    //location.replace('index.html');   // le tableau de bord est ouvert à tous
    // admin → tableau de bord, chef de projet et membre → leurs tâches
    location.replace(user.role === 'ADMINISTRATEUR' ? 'index.html' : 'tasks.html');
    return;
  }
  // 3. Dessiner le menu et le bouton de déconnexion
  shell(user, fichier);
  $('#logout').onclick = async () => {
    const button = $('#logout'); button.disabled = true;
    try { await logout(); location.replace('login.html?logout=1'); }
    catch (error) { alertMessage(error.message, 'error'); button.disabled = false; }
  };

  // 4. Afficher le contenu de la page
  await renderPage(page, user);
}

start().catch(error => { document.getElementById('app').textContent = 'Erreur d’initialisation : ' + error.message; });