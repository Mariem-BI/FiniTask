
/* FiniTask - Communication avec Spring Boot */

// Récupérer le jeton CSRF
export async function getCsrf() {
  const response = await fetch('/api/csrf', {
    credentials: 'same-origin'
  });

  if (!response.ok) {
    throw new Error('Erreur de sécurité.');
  }

  return response.json();
}

// Fonction commune pour appeler le backend
export async function request(url, method = 'GET', data = null) {
  const options = {
    method,
    credentials: 'same-origin',
    redirect: 'manual',
    headers: {}
  };

  // Ajouter les données JSON
  if (data !== null) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }

  // Protection CSRF
  if (method !== 'GET') {
    const csrf = await getCsrf();
    options.headers[csrf.headerName] = csrf.token;
  }

  const response = await fetch(url, options);

  // Vérifier si la session a expiré
  if (
    response.type === 'opaqueredirect' ||
    response.status === 302 ||
    response.status === 401
  ) {
    throw new Error('SESSION_EXPIREE');
  }

  // Vérifier les erreurs
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));

    throw new Error(
      result.message || `Erreur HTTP ${response.status}`
    );
  }

  // Réponse sans contenu
  if (response.status === 204) {
    return null;
  }

  // Réponse JSON
  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    return response.json();
  }

  return null;
}

// ===============================
// AUTHENTIFICATION
// ===============================

// Inscription
export function register(data) {
  return request('/api/auth/register', 'POST', data);
}

// Déconnexion corrigée
export async function logout() {
  const csrf = await getCsrf();

  const response = await fetch('/logout', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      [csrf.headerName]: csrf.token
    }
  });

  if (!response.ok) {
    throw new Error('Erreur lors de la déconnexion.');
  }

  window.location.replace('/login.html');
}

// ===============================
// PROFIL
// ===============================

// Consulter le profil
export function getMe() {
  return request('/api/auth/me');
}

// Modifier le profil
export function updateProfile(data) {
  return request('/api/auth/me', 'PUT', data);
}

// Changer le mot de passe
export function changePassword(data) {
  return request('/api/auth/change-password', 'PUT', data);
}

// ===============================
// UTILISATEURS (ADMIN)
// ===============================

// Liste des utilisateurs
export function getUsers() {
  return request('/api/users');
}

// Ajouter un utilisateur
export function createUser(data) {
  return request('/api/users', 'POST', data);
}

// Modifier un utilisateur
export function updateUser(id, data) {
  return request(`/api/users/${id}`, 'PUT', data);
}

// Supprimer un utilisateur
export function deleteUser(id) {
  return request(`/api/users/${id}`, 'DELETE');
}
