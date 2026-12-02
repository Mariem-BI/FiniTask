import { $, escapeHtml as esc, title, alertMessage, showDialog, input } from './ui.js';
import {
  getUsers, createUser, updateUser, deleteUser,
  updateProfile, changePassword
} from './api.js';
import { dashboardPage } from './dashboard.js';
import { tasksPage } from './tasks.js';

// Données de démonstration pour Mariem (projets et équipes)
const demo = {
  projects: [{ id: 1, nom: 'Application FiniTask' }],
  teams: [{ id: 1, nom: 'Équipe développement' }]
};

function load(page) {
  const data = localStorage.getItem('finitask_' + page);
  return data ? JSON.parse(data) : demo[page];
}

function save(page, data) {
  localStorage.setItem('finitask_' + page, JSON.stringify(data));
}

// Projets et équipes (démonstration)
function demoPage(page) {
  const names = {
    projects: 'Mes projets',
    teams: 'Mes équipes'
  };

  function afficher() {
    const list = load(page);

    $('#content').innerHTML =
      title(names[page], 'Mode démonstration') +
      `<div id="notice" class="notice" hidden></div>
       <button id="add" class="btn btn-primary">+ Ajouter</button>
       <div class="cards">
         ${list.map(item => `
           <div class="card">
             <h3>${esc(item.nom)}</h3>
           </div>
         `).join('')}
       </div>`;

    $('#add').onclick = () => {
      const nom = prompt('Nom :');
      if (!nom || !nom.trim()) return;

      save(page, [...list, { id: Date.now(), nom: nom.trim() }]);
      afficher();
    };
  }

  afficher();
}

// Profil utilisateur
function profile(user) {
  $('#content').innerHTML =
    title('Mon profil', 'Mes informations personnelles') +
    `<div id="notice" class="notice" hidden></div>

     <section class="card profile">
       <h2>${esc(user.prenom)} ${esc(user.nom)}</h2>
       <p>${esc(user.email)}</p>
       <span class="role">${esc(user.role)}</span>
     </section>

     <section class="card">
       <h2>Modifier mon profil</h2>
       <form id="profile-form">
         ${input('nom', 'Nom', 'text', user.nom)}
         ${input('prenom', 'Prénom', 'text', user.prenom)}
         ${input('email', 'E-mail', 'email', user.email)}
         <button class="btn btn-primary">Enregistrer</button>
       </form>
     </section>

     <section class="card">
       <h2>Changer mon mot de passe</h2>
       <form id="password-form">
         <label>Ancien mot de passe
           <input type="password" name="ancienMotDePasse" required>
         </label>
         <label>Nouveau mot de passe
           <input type="password" name="nouveauMotDePasse"
                  minlength="8" required>
         </label>
         <label>Confirmer le mot de passe
           <input type="password" name="confirmation"
                  minlength="8" required>
         </label>
         <button class="btn btn-primary">Changer le mot de passe</button>
       </form>
     </section>`;

  // Modifier les informations personnelles
  $('#profile-form').onsubmit = async e => {
    e.preventDefault();

    try {
      const data = Object.fromEntries(new FormData(e.target));
      const updated = await updateProfile(data);

      if (updated.email.toLowerCase() !== user.email.toLowerCase()) {
        alert('Adresse e-mail modifiée. Reconnectez-vous.');
        location.replace('login.html');
        return;
      }

      profile(updated);
      alertMessage('Profil modifié avec succès.');
    } catch (error) {
      alertMessage(error.message, 'error');
    }
  };

  // Changer le mot de passe
  $('#password-form').onsubmit = async e => {
    e.preventDefault();

    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    const button = form.querySelector('button');

    if (data.nouveauMotDePasse !== data.confirmation) {
      alertMessage('Les mots de passe ne correspondent pas.', 'error');
      return;
    }

    button.disabled = true;

    try {
      await changePassword({
        ancienMotDePasse: data.ancienMotDePasse,
        nouveauMotDePasse: data.nouveauMotDePasse
      });

      form.reset();
      alert('Mot de passe modifié ! Veuillez vous reconnecter.');
      location.replace('login.html');
    } catch (error) {
      alertMessage(error.message, 'error');
      button.disabled = false;
    }
  };
}

// Gestion des utilisateurs (administrateur)
async function users(user) {
  if (user.role !== 'ADMINISTRATEUR') {
    location.replace('index.html');
    return;
  }

  async function afficher() {
    const list = await getUsers();

    $('#content').innerHTML =
      title('Gestion des utilisateurs', 'Réservé aux administrateurs') +
      `<div id="notice" class="notice" hidden></div>
       <section class="card">
         <h2>Liste des utilisateurs</h2>
         <button id="add-user" class="btn btn-primary">+ Ajouter</button>
         <div class="table-scroll">
           <table>
             <thead>
               <tr>
                 <th>Nom</th><th>E-mail</th><th>Rôle</th><th>Actions</th>
               </tr>
             </thead>
             <tbody>
               ${list.map(u => `
                 <tr>
                   <td>${esc(u.prenom)} ${esc(u.nom)}</td>
                   <td>${esc(u.email)}</td>
                   <td>${esc(u.role)}</td>
                   <td>
                     <button data-edit="${u.id}">Modifier</button>
                     <button data-delete="${u.id}"
                       ${u.id === user.id ? 'disabled' : ''}>
                       Supprimer
                     </button>
                   </td>
                 </tr>
               `).join('')}
             </tbody>
           </table>
         </div>
       </section>`;

    function formulaire(old = null) {
      const roles = ['MEMBRE', 'CHEF_PROJET', 'ADMINISTRATEUR'];

      const fields =
        input('nom', 'Nom', 'text', old?.nom) +
        input('prenom', 'Prénom', 'text', old?.prenom) +
        input('email', 'E-mail', 'email', old?.email) +
        `<label>Rôle
          <select name="role">
            ${roles.map(r => `
              <option value="${r}" ${old?.role === r ? 'selected' : ''}>
                ${r}
              </option>
            `).join('')}
          </select>
        </label>` +
        (old ? '' : input('motDePasse', 'Mot de passe', 'password', ''));

      showDialog(old ? 'Modifier' : 'Ajouter', fields, async values => {
        if (old) await updateUser(old.id, values);
        else await createUser(values);

        await afficher();
        alertMessage('Utilisateur enregistré.');
      });
    }

    $('#add-user').onclick = () => formulaire();

    document.querySelectorAll('[data-edit]').forEach(b => {
      b.onclick = () =>
        formulaire(list.find(u => u.id === Number(b.dataset.edit)));
    });

    document.querySelectorAll('[data-delete]').forEach(b => {
      b.onclick = async () => {
        if (!confirm('Supprimer cet utilisateur ?')) return;

        try {
          await deleteUser(b.dataset.delete);
          await afficher();
          alertMessage('Utilisateur supprimé.');
        } catch (error) {
          alertMessage(error.message, 'error');
        }
      };
    });
  }

  try {
    await afficher();
  } catch (error) {
    $('#content').innerHTML =
      title('Gestion des utilisateurs', 'Erreur') +
      `<p>${esc(error.message)}</p>`;
  }
}

// Point d'entrée utilisé par main.js
export async function renderPage(page, user) {
  switch (page) {
    case 'dashboard':
      await dashboardPage(user);
      break;
    case 'profil':
      profile(user);
      break;
    case 'users':
      await users(user);
      break;
    case 'tasks':
      await tasksPage(user);
      break;
    case 'projects':
    case 'teams':
      demoPage(page);
      break;
    default:
      location.replace('index.html');
  }
}