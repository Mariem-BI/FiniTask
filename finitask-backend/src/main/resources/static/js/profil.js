// Page Mon profil (tous les utilisateurs) : la logique (le HTML est dans profil.html)
import { $, alertMessage } from './ui.js';
import { updateProfile, changePassword } from './api.js';

const ROLES = { ADMINISTRATEUR: 'Administrateur', CHEF_PROJET: 'Chef de projet', MEMBRE: 'Membre' };

export function profilPage(user) {
  // 1. Copier le HTML du <template> dans la page
  $('#content').innerHTML = $('#page-profil').innerHTML;

  // 2. Remplir la carte et le formulaire avec les infos de l'utilisateur
  remplir(user);

  // 3. Modifier les informations personnelles
  $('#profile-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(e.target));
      const updated = await updateProfile(data);

      // L'e-mail sert à se connecter : s'il change, il faut se reconnecter
      if (updated.email.toLowerCase() !== user.email.toLowerCase()) {
        alert('Adresse e-mail modifiée. Reconnectez-vous.');
        location.replace('login.html');
        return;
      }

      user = updated;
      remplir(user);
      alertMessage('Profil modifié avec succès.');
    } catch (error) {
      alertMessage(error.message, 'error');
    }
  };

  // 4. Changer le mot de passe
  $('#password-form').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    const button = form.querySelector('button');

    if (data.nouveauMotDePasse !== data.confirmation) {
      alertMessage('Les mots de passe ne correspondent pas.', 'error');
      return;
    }

    button.disabled = true; // évite un double envoi
    try {
      await changePassword({
        ancienMotDePasse: data.ancienMotDePasse,
        nouveauMotDePasse: data.nouveauMotDePasse
      });
      alert('Mot de passe modifié ! Veuillez vous reconnecter.');
      location.replace('login.html');
    } catch (error) {
      alertMessage(error.message, 'error');
      button.disabled = false;
    }
  };
}

// Remplit la carte du haut et les champs du formulaire
function remplir(user) {
  $('#p-nom').textContent = user.prenom + ' ' + user.nom;
  $('#p-email').textContent = user.email;
  $('#p-role').textContent = ROLES[user.role];

  const form = $('#profile-form');
  form.nom.value = user.nom;
  form.prenom.value = user.prenom;
  form.email.value = user.email;
}