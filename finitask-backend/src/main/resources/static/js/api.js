// Requêtes vers le backend Spring Boot. Session JSESSIONID + CSRF.
export async function request(path, options = {}) {
  const response = await fetch(path, { credentials: 'same-origin', redirect: 'manual', ...options });
  if (response.type === 'opaqueredirect' || response.status === 302 || response.status === 303 || response.status === 401) {
    throw new Error('SESSION_EXPIREE');
  }
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    const reason = typeof data === 'object' && data !== null ? data.message || data.error : null;
    throw new Error(reason || `Erreur HTTP ${response.status}`);
  }
  return data;
}
export const getMe = () => request('/api/auth/me');
export const getUsers = () => request('/api/users');
export const getCsrf = () => request('/api/csrf');
export async function write(path, method, payload) {
  const csrf = await getCsrf();
  return request(path, {
    method,
    headers: { [csrf.headerName]: csrf.token, ...(payload === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) })
  });
}
export const register = user => write('/api/auth/register', 'POST', user);
export const updateProfile = user => write('/api/auth/me', 'PUT', user);
export const createUser = user => write('/api/users', 'POST', user);
export const updateUser = (id, user) => write(`/api/users/${id}`, 'PUT', user);
export const deleteUser = id => write(`/api/users/${id}`, 'DELETE');
export const changePassword = data =>
    write('/api/auth/change-password', 'PUT', data);
// Équipes
export const getEquipes = () => request('/api/equipes');
export const getEquipe = id => request(`/api/equipes/${id}`);
export const getProjetsEquipe = id => request(`/api/equipes/${id}/projets`);
export const getEmployes = () => request('/api/equipes/employes');
export const createEquipe = equipe => write('/api/equipes', 'POST', equipe);
export const updateEquipe = (id, equipe) => write(`/api/equipes/${id}`, 'PUT', equipe);
export const deleteEquipe = id => write(`/api/equipes/${id}`, 'DELETE');
export const ajouterMembre = (id, utilisateurId) => write(`/api/equipes/${id}/membres/${utilisateurId}`, 'PUT');
export const retirerMembre = (id, utilisateurId) => write(`/api/equipes/${id}/membres/${utilisateurId}`, 'DELETE');
// Projets et tâches
export const getProjets = () => request('/api/projets');
export const getProjet = id => request(`/api/projets/${id}`);
export const getTachesProjet = id => request(`/api/projets/${id}/taches`);
export const createProjet = projet => write('/api/projets', 'POST', projet);
export const updateProjet = (id, projet) => write(`/api/projets/${id}`, 'PUT', projet);
export const deleteProjet = id => write(`/api/projets/${id}`, 'DELETE');
export const ajouterTache = (projetId, tache) => write(`/api/projets/${projetId}/taches`, 'POST', tache);
export async function logout() {
  const csrf = await getCsrf();
  // Spring Security redirige normalement après POST /logout : suivre cette redirection.
  const response = await fetch('/logout', { method: 'POST', credentials: 'same-origin',
    headers: { [csrf.headerName]: csrf.token } });
  if (!response.ok) throw new Error('La déconnexion a échoué.');
}
