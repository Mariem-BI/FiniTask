// Gestion des équipes : liste, formulaire (création / modification) et détails.
// Accès : administrateur (toutes les équipes) et chef de projet (les siennes uniquement).
import { $, escapeHtml as esc, title, alertMessage, errorText, showDialog, input } from './ui.js';
import {
  getEquipes, getEquipe, getProjetsEquipe, getEmployes,
  createEquipe, updateEquipe, deleteEquipe, ajouterMembre, retirerMembre
} from './api.js';

const libellesStatut = { EN_ATTENTE: 'En attente', EN_COURS: 'En cours', TERMINE: 'Terminé' };
const nomComplet = utilisateur => `${utilisateur.prenom} ${utilisateur.nom}`;
// "2026-11-29" -> "29/11/2026"
const dateFr = date => date ? date.split('-').reverse().join('/') : '—';
const peutGererEquipes = user => user.role === 'ADMINISTRATEUR' || user.role === 'CHEF_PROJET';

// Seuls l'administrateur et le chef de projet peuvent gérer les équipes
export async function renderTeams(user) {
  if (!peutGererEquipes(user)) { location.replace('index.html'); return; }
  await afficherListe(user);
}

// ---------- Liste des équipes ----------
async function afficherListe(user) {
  $('#content').innerHTML =
    title('Équipes', 'Gérez les équipes et leurs membres', '<button id="creer-equipe" class="btn btn-primary">+ Créer une équipe</button>')
    + '<div id="notice" class="notice" hidden></div>'
    + '<section class="card"><h2>Liste des équipes</h2><div id="equipe-liste" class="table-scroll"><p>Chargement…</p></div></section>';

  $('#creer-equipe').onclick = () => formulaire(user, null, () => afficherListe(user));

  const charger = async () => {
    let equipes;
    try { equipes = await getEquipes(); }
    catch (error) { $('#equipe-liste').textContent = 'Erreur : ' + errorText(error); return; }

    const lignes = equipes.map(equipe => `
      <tr>
        <td><strong>${esc(equipe.nom)}</strong></td>
        <td class="table-desc" title="${esc(equipe.description || '')}">${esc(equipe.description || '—')}</td>
        <td>${dateFr(equipe.dateCreation)}</td>
        <td>${esc(equipe.responsable)}</td>
        <td>${equipe.membres.length}</td>
        <td class="table-actions">
          <button class="btn btn-light btn-small" data-modifier="${equipe.id}">Modifier</button>
          <button class="btn btn-danger btn-small" data-supprimer="${equipe.id}">Supprimer</button>
          <button class="btn btn-light btn-small" data-details="${equipe.id}">Voir les détails</button>
        </td>
      </tr>`).join('');

    $('#equipe-liste').innerHTML = `<table>
      <thead><tr><th>Nom</th><th>Description</th><th>Date de création</th><th>Responsable</th><th>Membres</th><th>Actions</th></tr></thead>
      <tbody>${lignes || '<tr><td colspan="6" class="muted">Aucune équipe pour le moment.</td></tr>'}</tbody>
    </table>`;

    document.querySelectorAll('[data-modifier]').forEach(bouton => {
      bouton.onclick = () => formulaire(user, equipes.find(e => e.id === Number(bouton.dataset.modifier)), charger);
    });
    document.querySelectorAll('[data-supprimer]').forEach(bouton => {
      bouton.onclick = async () => {
        if (!confirm('Supprimer cette équipe ?')) return;
        bouton.disabled = true;
        try { await deleteEquipe(bouton.dataset.supprimer); await charger(); alertMessage('Équipe supprimée.'); }
        catch (error) { alertMessage(errorText(error), 'error'); bouton.disabled = false; }
      };
    });
    document.querySelectorAll('[data-details]').forEach(bouton => {
      bouton.onclick = () => afficherDetails(user, Number(bouton.dataset.details));
    });
  };

  await charger();
}

// ---------- Formulaire de création / modification ----------
// equipe vaut null pour une création ; recharger est appelée après l'enregistrement
async function formulaire(user, equipe, recharger) {
  let employes;
  try { employes = await getEmployes(); }
  catch (error) { alertMessage(errorText(error), 'error'); return; }

  const estAdmin = user.role === 'ADMINISTRATEUR';
  const chefs = employes.filter(u => u.role === 'CHEF_PROJET');
  const membres = employes.filter(u => u.role === 'MEMBRE');
  const membresActuels = equipe ? equipe.membres.map(m => m.id) : [];

  // Responsable : l'administrateur choisit un chef de projet,
  // un chef de projet est toujours le responsable de son équipe
  const champResponsable = estAdmin
    ? `<label>Responsable de l'équipe<select name="responsableId" required>${chefs.map(c => `<option value="${c.id}" ${c.id === equipe?.responsableId ? 'selected' : ''}>${esc(nomComplet(c))}</option>`).join('') || '<option value="">Aucun chef de projet disponible</option>'}</select></label>`
    : `<label>Responsable de l'équipe<input type="text" value="${esc(nomComplet(user))}" disabled></label>`;

  // Chaque case cochée porte un nom de la forme "membre-<id>"
  const casesMembres = membres.map(m => `
    <label class="checkbox-item">
      <input type="checkbox" name="membre-${m.id}" ${membresActuels.includes(m.id) ? 'checked' : ''}>
      <span>${esc(nomComplet(m))}</span>
    </label>`).join('');

  const champs =
    input('nom', "Nom de l'équipe", 'text', equipe?.nom)
    + `<label class="field-label">Description<input name="description" type="text" value="${esc(equipe?.description || '')}"></label>`
    + champResponsable
    + `<div class="field-full"><span class="checkbox-title">Membres de l'équipe</span><div class="checkbox-list">${casesMembres || '<p class="muted">Aucun membre disponible.</p>'}</div></div>`;

  showDialog(equipe ? "Modifier l'équipe" : 'Créer une équipe', champs, async values => {
    const membresIds = Object.keys(values)
      .filter(nom => nom.startsWith('membre-'))
      .map(nom => Number(nom.slice('membre-'.length)));

    const donnees = {
      nom: values.nom,
      description: values.description,
      responsableId: estAdmin ? Number(values.responsableId) : user.id,
      membresIds
    };

    if (equipe) await updateEquipe(equipe.id, donnees);
    else await createEquipe(donnees);

    await recharger();
    alertMessage(equipe ? 'Équipe modifiée.' : 'Équipe créée.');
  });
}

// ---------- Détails d'une équipe ----------
async function afficherDetails(user, id) {
  let equipe, projets, employes;
  try {
    [equipe, projets, employes] = await Promise.all([getEquipe(id), getProjetsEquipe(id), getEmployes()]);
  } catch (error) {
    // Équipe inaccessible : on revient à la liste
    await afficherListe(user);
    alertMessage(errorText(error), 'error');
    return;
  }

  const idsMembres = equipe.membres.map(m => m.id);
  // Utilisateurs que l'on peut encore ajouter à l'équipe
  const candidats = employes.filter(u => u.role === 'MEMBRE' && !idsMembres.includes(u.id));

  const lignesMembres = equipe.membres.map(m => `
    <li>
      <span>${esc(nomComplet(m))}</span>
      <button class="btn btn-danger btn-small" data-retirer="${m.id}">Retirer</button>
    </li>`).join('');

  const lignesProjets = projets.map(p => `
    <tr>
      <td><strong>${esc(p.nom)}</strong></td>
      <td>${esc(p.description || '—')}</td>
      <td><span class="role">${esc(libellesStatut[p.statut] || p.statut)}</span></td>
      <td>${dateFr(p.dateLimite)}</td>
    </tr>`).join('');

  const nbMembres = equipe.membres.length;

  $('#content').innerHTML = `
    <a class="back-link" href="teams.html">← Retour aux équipes</a>
    ${title(equipe.nom, `Responsable : ${equipe.responsable} · ${nbMembres} membre${nbMembres > 1 ? 's' : ''}`, '<div class="heading-actions"><button id="modifier-equipe" class="btn btn-primary">Modifier</button><button id="supprimer-equipe" class="btn btn-danger">Supprimer</button></div>')}
    <div id="notice" class="notice" hidden></div>
    <div class="detail-grid">
      <section class="card">
        <h2>Informations générales</h2>
        <p><strong>Description</strong><br>${esc(equipe.description || 'Aucune description')}</p>
        <p><strong>Responsable</strong><br>${esc(equipe.responsable)}</p>
        <p><strong>Date de création</strong><br>${dateFr(equipe.dateCreation)}</p>
      </section>
      <section class="card">
        <h2>Membres (${nbMembres})</h2>
        <ul class="member-list">${lignesMembres || '<li class="muted">Aucun membre.</li>'}</ul>
        <div class="add-member">
          <select id="membre-ajout" ${candidats.length ? '' : 'disabled'}>
            ${candidats.map(u => `<option value="${u.id}">${esc(nomComplet(u))}</option>`).join('') || '<option>Aucun utilisateur à ajouter</option>'}
          </select>
          <button id="ajouter-membre" class="btn btn-light" ${candidats.length ? '' : 'disabled'}>Ajouter</button>
        </div>
      </section>
    </div>
    <section class="card">
      <h2>Projets associés</h2>
      ${projets.length ? `<div class="table-scroll"><table>
        <thead><tr><th>Nom</th><th>Description</th><th>Statut</th><th>Date limite</th></tr></thead>
        <tbody>${lignesProjets}</tbody></table></div>` : '<p class="muted">Aucun projet associé à cette équipe.</p>'}
    </section>`;

  const recharger = () => afficherDetails(user, id);

  $('#modifier-equipe').onclick = () => formulaire(user, equipe, recharger);

  $('#supprimer-equipe').onclick = async () => {
    if (!confirm('Supprimer cette équipe ?')) return;
    try { await deleteEquipe(id); await afficherListe(user); alertMessage('Équipe supprimée.'); }
    catch (error) { alertMessage(errorText(error), 'error'); }
  };

  $('#ajouter-membre').onclick = async () => {
    try { await ajouterMembre(id, $('#membre-ajout').value); await recharger(); alertMessage('Membre ajouté.'); }
    catch (error) { alertMessage(errorText(error), 'error'); }
  };

  document.querySelectorAll('[data-retirer]').forEach(bouton => {
    bouton.onclick = async () => {
      try { await retirerMembre(id, bouton.dataset.retirer); await recharger(); alertMessage('Membre retiré.'); }
      catch (error) { alertMessage(errorText(error), 'error'); }
    };
  });
}
