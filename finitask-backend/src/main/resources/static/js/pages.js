// Contenu des pages. Tâches : démonstration locale (API de Yosr à connecter).
import { $, escapeHtml as esc, title, alertMessage, showDialog, input } from './ui.js';
import { getUsers, createUser, updateUser, deleteUser, updateProfile } from './api.js';
import { renderTeams } from './teams.js';
import { renderProjects } from './projects.js';
const demo = {
  projects: [{ id: 1, nom: 'Application FiniTask', description: 'Plateforme de gestion collaborative', progression: 75 }],
  teams: [{ id: 1, nom: 'Équipe développement', description: 'Développement du projet', membres: 'Équipe FiniTask' }],
  tasks: [{ id: 1, titre: 'Tester les rôles', description: 'Vérifier les autorisations', statut: 'À faire' }, { id: 2, titre: 'Créer les interfaces', description: 'Préparer le frontend', statut: 'En cours' }]
};
function load(key) {
  try { const list = JSON.parse(localStorage.getItem('finitask_demo_' + key)); return Array.isArray(list) ? list : demo[key]; }
  catch { return demo[key]; }
}
function save(key, list) { localStorage.setItem('finitask_demo_' + key, JSON.stringify(list)); }
function note() { return '<p class="demo-note">Mode démonstration : ces données sont stockées uniquement dans ce navigateur. Mariem et Yosr devront connecter leurs API.</p>'; }
function card(item, text, fields) {
  return `<article class="card"><h3>${esc(item.nom || item.titre)}</h3><p class="muted">${esc(item.description || '')}</p>${text}<button class="btn btn-light" data-edit="${item.id}">Modifier</button></article>`;
}
function demoForm(key, old, render) {
  const configs = {
    projects: [input('nom', 'Nom du projet', 'text', old?.nom), input('description', 'Description', 'text', old?.description), input('progression', 'Progression (%)', 'number', old?.progression ?? 0, 'min="0" max="100"')],
    teams: [input('nom', "Nom de l'équipe", 'text', old?.nom), input('description', 'Description', 'text', old?.description), input('membres', 'Membres (texte libre)', 'text', old?.membres)],
    tasks: [input('titre', 'Titre', 'text', old?.titre), input('description', 'Description', 'text', old?.description), `<label>Statut<select name="statut"><option ${old?.statut === 'À faire' ? 'selected' : ''}>À faire</option><option ${old?.statut === 'En cours' ? 'selected' : ''}>En cours</option><option ${old?.statut === 'Terminée' ? 'selected' : ''}>Terminée</option></select></label>`]
  };
  showDialog(old ? 'Modifier' : 'Ajouter', configs[key].join(''), async values => {
    const list = [...load(key)];
    if (key === 'projects') values.progression = Math.max(0, Math.min(100, Number(values.progression)));
    if (old) { const i = list.findIndex(item => item.id === old.id); if (i >= 0) list[i] = { ...old, ...values }; }
    else list.unshift({ id: Date.now(), ...values });
    save(key, list); render(); alertMessage('Enregistrement effectué (démonstration).');
  });
}
function renderDemo(key) {
  const labels = { projects: ['Mes projets', 'Organisez vos projets', 'Nouveau projet'], teams: ['Mes équipes', 'Collaborez efficacement', 'Nouvelle équipe'], tasks: ['Mes tâches', 'Suivez vos tâches', 'Nouvelle tâche'] };
  const [heading, subtitle, action] = labels[key];
  const list = load(key);
  let body = '';
  if (key === 'tasks') {
    body = `<div class="kanban">${['À faire','En cours','Terminée'].map(status => `<section class="kanban-column"><h3>${status} <span class="count">${list.filter(t => t.statut === status).length}</span></h3>${list.filter(t => t.statut === status).map(item => card(item,'')).join('') || '<p class="muted">Aucune tâche</p>'}</section>`).join('')}</div>`;
  } else {
    body = `<div class="cards">${list.map(item => card(item, key === 'projects' ? `<p class="muted">Progression : ${esc(item.progression)} %</p><progress max="100" value="${esc(item.progression)}"></progress>` : `<p class="muted">Membres : ${esc(item.membres)}</p>`)).join('')}</div>`;
  }
  $('#content').innerHTML = title(heading, subtitle, `<button id="add" class="btn btn-primary">+ ${action}</button>`) + '<div id="notice" class="notice" hidden></div>' + note() + body;
  $('#add').onclick = () => demoForm(key, null, () => renderDemo(key));
  document.querySelectorAll('[data-edit]').forEach(button => { button.onclick = () => demoForm(key, list.find(item => item.id === Number(button.dataset.edit)), () => renderDemo(key)); });
}
function dashboard(user) {
  const projects = load('projects'), teams = load('teams'), tasks = load('tasks');
  $('#content').innerHTML = title(`Bonjour, ${user.prenom} 👋`, 'Bienvenue dans votre espace FiniTask') + note() + `<div class="stats"><a class="card stat" href="projects.html"><strong>${projects.length}</strong><span>Projets</span></a><a class="card stat" href="teams.html"><strong>${teams.length}</strong><span>Équipes</span></a><a class="card stat" href="tasks.html"><strong>${tasks.length}</strong><span>Tâches</span></a><div class="card stat"><strong>${tasks.filter(t=>t.statut==='Terminée').length}</strong><span>Terminées</span></div></div><div class="card"><h2>Projets récents</h2><p>${projects.slice(0,4).map(p => esc(p.nom)).join(' · ') || 'Aucun projet'}</p></div>`;
}
function profile(user) {
  $('#content').innerHTML = title('Mon profil', 'Consultez et modifiez vos informations personnelles') + `<div id="notice" class="notice" hidden></div><section class="card profile"><div class="avatar">${esc((user.prenom?.[0] || '') + (user.nom?.[0] || ''))}</div><h2>${esc(user.prenom)} ${esc(user.nom)}</h2><p class="muted">${esc(user.email)}</p><span class="role">${esc(user.role)}</span><p class="muted">Identifiant : #${esc(user.id)}</p></section><section class="card"><h2>Informations personnelles</h2><form id="profile-form"><div class="form-grid">${input('nom', 'Nom', 'text', user.nom)}${input('prenom', 'Prénom', 'text', user.prenom)}</div>${input('email','Adresse e-mail','email',user.email)}<button class="btn btn-primary" type="submit">Enregistrer les modifications</button></form><p class="muted small">Changer l'adresse e-mail vous déconnecte pour votre sécurité.</p></section>`;
  $('#profile-form').onsubmit = async event => {
    event.preventDefault();
    const button = event.target.querySelector('button'); button.disabled = true;
    try {
      const payload = Object.fromEntries(new FormData(event.target));
      const updated = await updateProfile(payload);
      if (updated.email.toLowerCase() !== user.email.toLowerCase()) {
        alert('Adresse e-mail modifiée. Veuillez vous reconnecter.'); location.replace('login.html'); return;
      }
      user = updated; profile(updated); alertMessage('Votre profil a bien été mis à jour.');
    } catch (error) { alertMessage(error.message, 'error'); button.disabled = false; }
  };
}
const roles = ['MEMBRE','CHEF_PROJET','ADMINISTRATEUR'];
function roleSelect(value) { return `<label>Rôle<select name="role" required>${roles.map(role => `<option value="${role}" ${role === value ? 'selected' : ''}>${role}</option>`).join('')}</select></label>`; }
async function users(user) {
  if (user.role !== 'ADMINISTRATEUR') { location.replace('index.html'); return; }
  $('#content').innerHTML = title('Gestion des utilisateurs', 'Réservé aux administrateurs', '<button id="add-user" class="btn btn-primary">+ Ajouter un utilisateur</button>') + '<div id="notice" class="notice" hidden></div><section class="card"><h2>Liste des utilisateurs</h2><div id="user-list" class="table-scroll"><p>Chargement…</p></div></section>';
  const draw = async () => {
    try {
      const list = await getUsers();
      $('#user-list').innerHTML = `<table><thead><tr><th>Nom complet</th><th>E-mail</th><th>Rôle</th><th>Actions</th></tr></thead><tbody>${list.map(item => `<tr><td>${esc(item.prenom)} ${esc(item.nom)}</td><td>${esc(item.email)}</td><td><span class="role">${esc(item.role)}</span></td><td><button class="btn btn-light btn-small" data-edit="${item.id}">Modifier</button> <button class="btn btn-danger btn-small" data-delete="${item.id}" ${item.id === user.id ? 'disabled title="Compte connecté"' : ''}>Supprimer</button></td></tr>`).join('')}</tbody></table>`;
      document.querySelectorAll('[data-edit]').forEach(b => { b.onclick = () => editUser(list.find(item => item.id === Number(b.dataset.edit)), draw); });
      document.querySelectorAll('[data-delete]').forEach(b => { b.onclick = async () => {
        if (!confirm('Supprimer cet utilisateur ?')) return;
        try { await deleteUser(b.dataset.delete); await draw(); alertMessage('Utilisateur supprimé.'); }
        catch (error) { alertMessage(error.message,'error'); }
      }; });
    } catch (error) { $('#user-list').textContent = 'Erreur : ' + error.message; }
  };
  $('#add-user').onclick = () => editUser(null, draw);
  await draw();
}
function editUser(old, reload) {
  const fields = input('nom','Nom','text',old?.nom) + input('prenom','Prénom','text',old?.prenom) + input('email','Adresse e-mail','email',old?.email) + roleSelect(old?.role || 'MEMBRE') + (old ? '' : input('motDePasse','Mot de passe','password','','minlength="6"'));
  showDialog(old ? 'Modifier un utilisateur' : 'Ajouter un utilisateur', fields, async values => {
    if (old) await updateUser(old.id, values);
    else await createUser(values);
    await reload(); alertMessage('Utilisateur enregistré.');
  });
}
export async function renderPage(page, user) {
  switch (page) {
    case 'dashboard': dashboard(user); break;
    case 'profil': profile(user); break;
    case 'users': await users(user); break;
    case 'teams': await renderTeams(user); break;
    case 'projects': await renderProjects(user); break;
    case 'tasks': renderDemo(page); break;
    default: location.replace('index.html');
  }
}
