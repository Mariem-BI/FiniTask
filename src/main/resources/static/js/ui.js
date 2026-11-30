
// Composants partagés de FiniTask

export const $ = selector => document.querySelector(selector);

export const escapeHtml = value =>
  String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));

// Liens du menu
const links = [
  ['index.html', '🏠', 'Tableau de bord'],
  ['projects.html', '📁', 'Projets'],
  ['teams.html', '👥', 'Équipes'],
  ['tasks.html', '✅', 'Tâches'],
  ['users.html', '🛡️', 'Utilisateurs'],
  ['profil.html', '👤', 'Mon profil']
];

// Afficher le menu selon le rôle
export function shell(user, page) {
  const admin = user.role === 'ADMINISTRATEUR';

  const navigation = links
    .filter(([file]) => {
      if (file === 'index.html' || file === 'users.html') {
        return admin;
      }
      return true;
    })
    .map(([file, icon, label]) => `
      <a class="nav-link ${file === page ? 'active' : ''}"
         href="${file}">
        <span>${icon}</span> ${label}
      </a>
    `)
    .join('');

  const accueil = admin ? 'index.html' : 'profil.html';

  $('#app').innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <a class="brand" href="${accueil}">✓ FiniTask</a>

        <nav>${navigation}</nav>

        <div class="sidebar-footer">
          ${escapeHtml(user.prenom)}
          <br>
          <small>${escapeHtml(user.role)}</small>
        </div>
      </aside>

      <div class="workspace">
        <header class="topbar">
          <strong>FiniTask</strong>

          <span>
            Bonjour, ${escapeHtml(user.prenom)} 👋
            <button id="logout" class="btn btn-light">
              Déconnexion
            </button>
          </span>
        </header>

        <main id="content" class="content"></main>
      </div>
    </div>
  `;
}

// Titre des pages
export function title(text, subtitle = '', action = '') {
  return `
    <div class="page-heading">
      <div>
        <h1>${escapeHtml(text)}</h1>
        <p>${escapeHtml(subtitle)}</p>
      </div>
      ${action}
    </div>
  `;
}

// Messages de réussite ou d'erreur
export function alertMessage(message, type = 'success') {
  const box = $('#notice');

  if (!box) return;

  box.textContent = message;
  box.className = `notice ${type}`;
  box.hidden = false;
}

export function errorText(error) {
  return error.message === 'SESSION_EXPIREE'
    ? 'Session expirée. Reconnectez-vous.'
    : error.message;
}

// Fenêtre Ajouter / Modifier
export function showDialog(label, fields, onSave) {
  const modal = document.createElement('dialog');

  modal.className = 'modal';

  modal.innerHTML = `
    <form id="modal-form">
      <h2>${escapeHtml(label)}</h2>

      <div class="form-grid">${fields}</div>

      <div class="actions">
        <button type="button"
                class="btn btn-light"
                id="cancel-modal">
          Annuler
        </button>

        <button type="submit"
                class="btn btn-primary"
                id="confirm-modal">
          Enregistrer
        </button>
      </div>

      <p id="modal-error"
         class="error-message"
         role="alert"></p>
    </form>
  `;

  document.body.append(modal);

  modal.querySelector('#cancel-modal').onclick =
    () => modal.close();

  modal.addEventListener('close', () => modal.remove());

  modal.querySelector('form').onsubmit = async event => {
    event.preventDefault();

    const button = modal.querySelector('#confirm-modal');
    button.disabled = true;

    try {
      const data = Object.fromEntries(new FormData(event.target));
      await onSave(data);
      modal.close();
    } catch (error) {
      modal.querySelector('#modal-error').textContent =
        errorText(error);
    } finally {
      button.disabled = false;
    }
  };

  modal.showModal();
}

// Champ de formulaire
export function input(
  name,
  label,
  type = 'text',
  value = '',
  extra = ''
) {
  return `
    <label class="field-label">
      ${escapeHtml(label)}
      <input
        name="${name}"
        type="${type}"
        value="${escapeHtml(value)}"
        ${extra}
        required>
    </label>
  `;
}
