// Page Gestion des utilisateurs (administrateur) : la logique (le HTML est dans utilisateur.html)
import { $, alertMessage, showDialog, input } from './ui.js';
import { getUsers, createUser, updateUser, deleteUser } from './api.js';

const ROLES = ['MEMBRE', 'CHEF_PROJET', 'ADMINISTRATEUR'];

// Tous les utilisateurs reçus du serveur (avant filtrage)
let tous = [];

// Crée un élément : el('td', null, 'Texte')
function el(tag, classe, texte) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

export async function usersPage(user) {
  // Page réservée à l'administrateur
  if (user.role !== 'ADMINISTRATEUR') {
    location.replace('index.html');
    return;
  }

  // Copier le HTML du <template> dans la page
  $('#content').innerHTML = $('#page-users').innerHTML;

  $('#add-user').onclick = () => formulaire(user, null);
  $('#search-user').oninput = () => filtrer(user);
  $('#filter-role').onchange = () => filtrer(user);

  try {
    await afficher(user);
  } catch (error) {
    alertMessage(error.message, 'error');
  }
}

// Recharge la liste depuis le serveur puis l'affiche
async function afficher(user) {
  tous = await getUsers();
  filtrer(user);
}

// Affiche seulement les utilisateurs qui correspondent à la recherche et au rôle choisi
function filtrer(user) {
  const recherche = $('#search-user').value.trim().toLowerCase();
  const role = $('#filter-role').value;

  const liste = tous.filter(u => {
    const nom = (u.prenom + ' ' + u.nom).toLowerCase();
    const correspondRecherche = nom.includes(recherche) || u.email.toLowerCase().includes(recherche);
    const correspondRole = role === '' || u.role === role;
    return correspondRecherche && correspondRole;
  });

  const tbody = $('#users-list');
  tbody.innerHTML = '';
  for (const u of liste) tbody.append(ligne(u, user));

  $('#no-users').hidden = liste.length !== 0;
}

// Une ligne du tableau : nom, e-mail, rôle, boutons
function ligne(u, user) {
  const tr = el('tr');
  tr.append(
    el('td', null, u.prenom + ' ' + u.nom),
    el('td', null, u.email),
    el('td', null, u.role));

  const modifier = el('button', 'btn btn-light btn-small', 'Modifier');
  modifier.onclick = () => formulaire(user, u);

  const supprimer = el('button', 'btn btn-danger btn-small', 'Supprimer');
  supprimer.disabled = u.id === user.id; // on ne peut pas se supprimer soi-même
  supprimer.onclick = () => supprimerUtilisateur(user, u);

  const actions = el('td', 'table-actions');
  actions.append(modifier, ' ', supprimer);
  tr.append(actions);

  return tr;
}

// Formulaire d'ajout (old = null) ou de modification (old = l'utilisateur)
function formulaire(user, old) {
  const fields =
    input('nom', 'Nom', 'text', old?.nom) +
    input('prenom', 'Prénom', 'text', old?.prenom) +
    input('email', 'E-mail', 'email', old?.email) +
    `<label>Rôle
      <select name="role">
        ${ROLES.map(r => `<option value="${r}" ${old?.role === r ? 'selected' : ''}>${r}</option>`).join('')}
      </select>
    </label>` +
    (old ? '' : input('motDePasse', 'Mot de passe', 'password', ''));

  showDialog(old ? 'Modifier' : 'Ajouter', fields, async values => {
    if (old) await updateUser(old.id, values);
    else await createUser(values);

    await afficher(user);
    alertMessage('Utilisateur enregistré.');
  });
}

// Suppression après confirmation
async function supprimerUtilisateur(user, u) {
  if (!confirm('Supprimer cet utilisateur ?')) return;

  try {
    await deleteUser(u.id);
    await afficher(user);
    alertMessage('Utilisateur supprimé.');
  } catch (error) {
    alertMessage(error.message, 'error');
  }
}