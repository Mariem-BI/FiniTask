// Authentification : formulaire Spring Security standard et inscription REST.
import { $, alertMessage, escapeHtml, errorText } from './ui.js';
import { getCsrf, register } from './api.js';
export async function renderAuth(page) {
  const isRegister = page === 'register';
  $('#app').innerHTML = `<div class="auth-page"><section class="auth-intro"><div class="auth-brand">✓ FiniTask</div><h1>Organisez votre travail, simplement.</h1><p>Projets, équipes et tâches réunis dans un seul espace.</p></section><section class="auth-card"><h2>${isRegister ? 'Créer un compte' : 'Bienvenue sur FiniTask'}</h2><p class="muted">${isRegister ? 'Rejoignez votre espace de travail.' : 'Connectez-vous pour continuer.'}</p><div id="notice" class="notice" hidden></div><form id="auth-form">${isRegister ? `<div class="form-grid"><label>Nom<input name="nom" autocomplete="family-name" required></label><label>Prénom<input name="prenom" autocomplete="given-name" required></label></div>` : ''}<label>Adresse e-mail<input type="email" name="${isRegister ? 'email' : 'username'}" autocomplete="username" required></label><label>Mot de passe<input type="password" name="${isRegister ? 'motDePasse' : 'password'}" minlength="6" autocomplete="${isRegister ? 'new-password' : 'current-password'}" required></label>${isRegister ? '<label>Confirmer le mot de passe<input type="password" name="confirmation" minlength="6" autocomplete="new-password" required></label>' : ''}<button id="auth-submit" class="btn btn-primary wide" disabled>${isRegister ? "S'inscrire" : 'Se connecter'}</button></form><p class="auth-links">${isRegister ? 'Déjà un compte ? <a href="login.html">Connexion</a>' : 'Pas encore de compte ? <a href="register.html">Inscription</a>'}</p></section></div>`;
  const params = new URLSearchParams(location.search);
  if (params.has('error')) alertMessage('Identifiants incorrects.', 'error');
  if (params.has('logout')) alertMessage('Vous êtes déconnecté(e).');
  if (params.has('registered')) alertMessage('Compte créé. Vous pouvez vous connecter.');
  try {
    const csrf = await getCsrf();
    const form = $('#auth-form');
    const button = $('#auth-submit');
    button.disabled = false;
    if (!isRegister) {
      form.method = 'POST';
      form.action = '/login';
      const hidden = document.createElement('input');
      hidden.type = 'hidden'; hidden.name = csrf.parameterName || '_csrf'; hidden.value = csrf.token;
      form.append(hidden);
    } else {
      form.onsubmit = async event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(form));
        if (values.motDePasse !== values.confirmation) {
          alertMessage('Les mots de passe ne correspondent pas.', 'error'); return;
        }
        button.disabled = true;
        try {
          await register({nom: values.nom, prenom: values.prenom, email: values.email, motDePasse: values.motDePasse});
          location.assign('login.html?registered=1');
        } catch (error) { alertMessage(errorText(error), 'error'); button.disabled = false; }
      };
    }
  } catch (error) { alertMessage('Impossible de joindre le backend ou de charger la protection CSRF.', 'error'); }
}
