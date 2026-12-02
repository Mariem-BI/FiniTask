// Composants partagés et échappement HTML.
export const $ = selector => document.querySelector(selector);
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
// Qui a le droit d'ouvrir quelle page (d'après interfaces.docx)
export const ACCES = {
  'index.html':    ['ADMINISTRATEUR'], 
  'projects.html': ['ADMINISTRATEUR', 'CHEF_PROJET', 'MEMBRE'],
  'teams.html':    ['ADMINISTRATEUR', 'CHEF_PROJET'],
  'tasks.html':    ['CHEF_PROJET', 'MEMBRE'],
  'users.html':    ['ADMINISTRATEUR'],
  'profil.html':   ['ADMINISTRATEUR', 'CHEF_PROJET', 'MEMBRE']
};
const links = [
  ['index.html', '🏠', 'Tableau de bord'],
  ['projects.html', '📁', 'Projets'],
  ['teams.html', '👥', 'Équipes'],
  ['tasks.html', '✅', 'Tâches'],
  ['users.html', '🛡️', 'Utilisateurs'],
  ['profil.html', '👤', 'Mon profil']
];
/*export function shell(user, page) {
  const navigation = links.filter(([file]) => file !== 'users.html' || user.role === 'ADMINISTRATEUR')
    .map(([file, icon, title]) => `<a class="nav-link ${file === page ? 'active' : ''}" href="${file}"><span>${icon}</span> ${title}</a>`).join('');
  $('#app').innerHTML = `<div class="layout"><aside class="sidebar"><a class="brand" href="index.html">✓ FiniTask</a><nav>${navigation}</nav><div class="sidebar-footer">${escapeHtml(user.prenom)}<br><small>${escapeHtml(user.role)}</small></div></aside><div class="workspace"><header class="topbar"><strong>FiniTask</strong><span>Bonjour, ${escapeHtml(user.prenom)} 👋 <button id="logout" class="btn btn-light">Déconnexion</button></span></header><main id="content" class="content"></main></div></div>`;
}*/
export function shell(user, page) {
  const navigation = links.filter(([file]) => ACCES[file].includes(user.role))
    .map(([file, icon, title]) => `<a class="nav-link ${file === page ? 'active' : ''}" href="${file}"><span>${icon}</span> ${title}</a>`).join('');
  $('#app').innerHTML = `<div class="layout"><aside class="sidebar"><a class="brand" href="index.html">✓ FiniTask</a><nav>${navigation}</nav><div class="sidebar-footer">${escapeHtml(user.prenom)}<br><small>${escapeHtml(user.role)}</small></div></aside><div class="workspace"><header class="topbar"><strong>FiniTask</strong><span>Bonjour, ${escapeHtml(user.prenom)} 👋 <button id="logout" class="btn btn-light">Déconnexion</button></span></header><main id="content" class="content"></main></div></div>`;
}
export function title(text, subtitle = '', action = '') {
  return `<div class="page-heading"><div><h1>${escapeHtml(text)}</h1><p>${escapeHtml(subtitle)}</p></div>${action}</div>`;
}
export function alertMessage(message, type = 'success') {
  const box = $('#notice');
  if (!box) return;
  box.textContent = message;
  box.className = `notice ${type}`;
  box.hidden = false;
}
export function errorText(error) {
  return error.message === 'SESSION_EXPIREE' ? 'Session expirée. Reconnectez-vous.' : error.message;
}
export function showDialog(label, fields, onSave) {
  const modal = document.createElement('dialog');
  modal.className = 'modal';
  modal.innerHTML = `<form id="modal-form"><h2>${escapeHtml(label)}</h2><div class="form-grid">${fields}</div><div class="actions"><button type="button" class="btn btn-light" id="cancel-modal">Annuler</button><button type="submit" class="btn btn-primary" id="confirm-modal">Enregistrer</button></div><p id="modal-error" class="error-message" role="alert"></p></form>`;
  document.body.append(modal);
  modal.querySelector('#cancel-modal').onclick = () => modal.close();
  modal.addEventListener('close', () => modal.remove());
  modal.querySelector('form').onsubmit = async event => {
    event.preventDefault();
    const button = modal.querySelector('#confirm-modal');
    button.disabled = true;
    try {
      await onSave(Object.fromEntries(new FormData(event.target)));
      modal.close();
    } catch (error) {
      modal.querySelector('#modal-error').textContent = errorText(error);
    } finally { button.disabled = false; }
  };
  modal.showModal();
}
export function input(name, label, type = 'text', value = '', extra = '') {
  return `<label class="field-label">${escapeHtml(label)}<input name="${name}" type="${type}" value="${escapeHtml(value)}" ${extra} required></label>`;
}











