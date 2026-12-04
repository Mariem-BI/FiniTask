// Gestion des projets : liste, formulaire (création / modification) et détails.
// Accès : tous les rôles consultent ; seul le chef de projet responsable de l'équipe crée et modifie.
import { $, escapeHtml as esc, title, alertMessage, errorText, showDialog, input } from './ui.js';
import {
  getProjets, getProjet, createProjet, updateProjet, deleteProjet,
  getTachesProjet, ajouterTache, getEquipe, getEquipes
} from './api.js';

const libellesStatut = { EN_ATTENTE: 'En attente', EN_COURS: 'En cours', TERMINE: 'Terminé' };
const libellesStatutTache = { A_FAIRE: 'À faire', EN_COURS: 'En cours', TERMINEE: 'Terminée' };
const libellesPriorite = { BASSE: 'Basse', MOYENNE: 'Moyenne', HAUTE: 'Haute' };
// "2026-11-29" -> "29/11/2026"
const dateFr = date => date ? date.split('-').reverse().join('/') : '—';
const estChef = user => user.role === 'CHEF_PROJET';

export async function renderProjects(user) {
  await afficherListe(user);
}

// ---------- Liste des projets ----------
async function afficherListe(user) {
  const chef = estChef(user);
  $('#content').innerHTML =
    title('Projets', 'Suivez l’avancement de vos projets', chef ? '<button id="creer-projet" class="btn btn-primary">+ Créer un projet</button>' : '')
    + '<div id="notice" class="notice" hidden></div>'
    + '<section class="card"><h2>Liste des projets</h2><div id="projet-liste" class="table-scroll"><p>Chargement…</p></div></section>';

  if (chef) $('#creer-projet').onclick = () => formulaire(user, null, () => afficherListe(user));

  const charger = async () => {
    let projets;
    try { projets = await getProjets(); }
    catch (error) { $('#projet-liste').textContent = 'Erreur : ' + errorText(error); return; }

    const lignes = projets.map(projet => {
      // Consulter est ouvert à tous ; modifier et supprimer sont réservés au chef de projet
      const actions = `<button class="btn btn-light btn-small" data-consulter="${projet.id}">Consulter</button>`
        + (chef ? ` <button class="btn btn-light btn-small" data-modifier="${projet.id}">Modifier</button> <button class="btn btn-danger btn-small" data-supprimer="${projet.id}">Supprimer</button>` : '');
      return `<tr>
        <td><strong>${esc(projet.nom)}</strong></td>
        <td class="table-desc" title="${esc(projet.description || '')}">${esc(projet.description || '—')}</td>
        <td>${esc(projet.equipeNom || '—')}</td>
        <td>${dateFr(projet.dateDebut)}</td>
        <td>${dateFr(projet.dateLimite)}</td>
        <td><span class="role">${esc(libellesStatut[projet.statut] || projet.statut)}</span></td>
        <td class="progress-cell"><progress max="100" value="${projet.progression}"></progress> ${projet.progression} %</td>
        <td class="table-actions">${actions}</td>
      </tr>`;
    }).join('');

    const messageVide = chef ? 'Aucun projet pour le moment.' : 'Aucun projet accessible pour le moment.';
    $('#projet-liste').innerHTML = `<table>
      <thead><tr><th>Nom</th><th>Description</th><th>Équipe</th><th>Date de début</th><th>Date limite</th><th>Statut</th><th>Avancement</th><th>Actions</th></tr></thead>
      <tbody>${lignes || `<tr><td colspan="8" class="muted">${messageVide}</td></tr>`}</tbody>
    </table>`;

    document.querySelectorAll('[data-consulter]').forEach(b => { b.onclick = () => afficherDetails(user, Number(b.dataset.consulter)); });
    document.querySelectorAll('[data-modifier]').forEach(b => { b.onclick = () => formulaire(user, projets.find(p => p.id === Number(b.dataset.modifier)), charger); });
    document.querySelectorAll('[data-supprimer]').forEach(b => {
      b.onclick = async () => {
        if (!confirm('Supprimer ce projet et ses tâches ?')) return;
        b.disabled = true;
        try { await deleteProjet(b.dataset.supprimer); await charger(); alertMessage('Projet supprimé.'); }
        catch (error) { alertMessage(errorText(error), 'error'); b.disabled = false; }
      };
    });
  };

  await charger();
}

// ---------- Formulaire de création / modification ----------
// projet vaut null pour une création ; recharger est appelée après l'enregistrement
async function formulaire(user, projet, recharger) {
  // Le chef rattache ses projets uniquement à ses propres équipes
  let equipes;
  try { equipes = await getEquipes(); }
  catch (error) { alertMessage(errorText(error), 'error'); return; }

  if (!equipes.length) { alertMessage("Créez d'abord une équipe pour y rattacher vos projets.", 'error'); return; }

  const champEquipe = `<label>Équipe associée<select name="equipeId" required>${equipes.map(e => `<option value="${e.id}" ${e.id === projet?.equipeId ? 'selected' : ''}>${esc(e.nom)}</option>`).join('')}</select></label>`;
  const champStatut = `<label>Statut<select name="statut" required>${Object.entries(libellesStatut).map(([valeur, libelle]) => `<option value="${valeur}" ${valeur === projet?.statut ? 'selected' : ''}>${libelle}</option>`).join('')}</select></label>`;

  const champs =
    input('nom', 'Nom du projet', 'text', projet?.nom)
    + `<label class="field-label">Description<input name="description" type="text" value="${esc(projet?.description || '')}"></label>`
    + `<label class="field-label">Date de début<input name="dateDebut" type="date" value="${esc(projet?.dateDebut || '')}"></label>`
    + `<label class="field-label">Date limite<input name="dateLimite" type="date" value="${esc(projet?.dateLimite || '')}"></label>`
    + champEquipe + champStatut;

  showDialog(projet ? 'Modifier le projet' : 'Créer un projet', champs, async values => {
    const donnees = {
      nom: values.nom,
      description: values.description,
      dateDebut: values.dateDebut || null,
      dateLimite: values.dateLimite || null,
      equipeId: Number(values.equipeId),
      statut: values.statut
    };
    if (projet) await updateProjet(projet.id, donnees);
    else await createProjet(donnees);
    await recharger();
    alertMessage(projet ? 'Projet modifié.' : 'Projet créé.');
  });
}

// ---------- Détails d'un projet ----------
async function afficherDetails(user, id) {
  let projet, taches;
  try {
    [projet, taches] = await Promise.all([getProjet(id), getTachesProjet(id)]);
  } catch (error) {
    await afficherListe(user);
    alertMessage(errorText(error), 'error');
    return;
  }

  const chef = estChef(user);

  const lignesTaches = taches.map(t => `
    <tr>
      <td><strong>${esc(t.titre)}</strong></td>
      <td>${esc(t.responsable)}</td>
      <td><span class="role">${esc(libellesPriorite[t.priorite] || t.priorite)}</span></td>
      <td><span class="role">${esc(libellesStatutTache[t.statut] || t.statut)}</span></td>
      <td>${dateFr(t.dateLimite)}</td>
      <td class="table-actions"><button class="btn btn-light btn-small" data-tache="${t.id}">Consulter</button></td>
    </tr>`).join('');

  const actions = '<div class="heading-actions">'
    + (chef ? '<button id="modifier-projet" class="btn btn-primary">Modifier</button>' : '')
    + '<a class="btn btn-light" href="tasks.html">Accéder au Kanban</a>'
    + '</div>';

  $('#content').innerHTML = `
    <a class="back-link" href="projects.html">← Retour aux projets</a>
    ${title(projet.nom, `Équipe : ${projet.equipeNom || '—'} · ${projet.progression} % d'avancement`, actions)}
    <div id="notice" class="notice" hidden></div>
    <div class="detail-grid">
      <section class="card">
        <h2>Informations générales</h2>
        <p><strong>Description</strong><br>${esc(projet.description || 'Aucune description')}</p>
        <p><strong>Équipe responsable</strong><br>${esc(projet.equipeNom || '—')}</p>
        <p><strong>Chef de projet</strong><br>${esc(projet.chefDeProjet)}</p>
        <p><strong>Date de début</strong><br>${dateFr(projet.dateDebut)}</p>
        <p><strong>Date limite</strong><br>${dateFr(projet.dateLimite)}</p>
        <p><strong>Statut</strong><br><span class="role">${esc(libellesStatut[projet.statut] || projet.statut)}</span></p>
        <p><strong>Avancement</strong></p>
        <progress max="100" value="${projet.progression}"></progress>
        <p class="muted">${projet.progression} % des tâches sont terminées</p>
      </section>
      <section class="card">
        <h2>Tâches (${taches.length})</h2>
        ${chef ? '<p><button id="ajouter-tache" class="btn btn-light">+ Ajouter une tâche</button></p>' : ''}
        ${taches.length ? `<div class="table-scroll"><table>
          <thead><tr><th>Titre</th><th>Responsable</th><th>Priorité</th><th>Statut</th><th>Date limite</th><th></th></tr></thead>
          <tbody>${lignesTaches}</tbody></table></div>` : '<p class="muted">Aucune tâche pour ce projet.</p>'}
      </section>
    </div>`;

  if (chef) {
    $('#modifier-projet').onclick = () => formulaire(user, projet, () => afficherDetails(user, id));
    $('#ajouter-tache').onclick = () => formulaireTache(projet, () => afficherDetails(user, id));
  }
  document.querySelectorAll('[data-tache]').forEach(b => {
    b.onclick = () => voirTache(taches.find(t => t.id === Number(b.dataset.tache)));
  });
}

// ---------- Formulaire d'ajout d'une tâche (chef de projet) ----------
async function formulaireTache(projet, recharger) {
  // Le responsable d'une tâche est choisi parmi les membres de l'équipe et son chef
  let equipe;
  try { equipe = await getEquipe(projet.equipeId); }
  catch (error) { alertMessage(errorText(error), 'error'); return; }

  const candidats = [{ id: equipe.responsableId, nom: equipe.responsable }]
    .concat(equipe.membres.map(m => ({ id: m.id, nom: `${m.prenom} ${m.nom}` })));

  const champs =
    input('titre', 'Titre de la tâche', 'text', '')
    + `<label class="field-label">Description<input name="description" type="text"></label>`
    + `<label>Responsable<select name="responsableId" required>${candidats.map(c => `<option value="${c.id}">${esc(c.nom)}</option>`).join('')}</select></label>`
    + `<label>Priorité<select name="priorite">${Object.entries(libellesPriorite).map(([valeur, libelle]) => `<option value="${valeur}" ${valeur === 'MOYENNE' ? 'selected' : ''}>${libelle}</option>`).join('')}</select></label>`
    + `<label>Statut<select name="statut">${Object.entries(libellesStatutTache).map(([valeur, libelle]) => `<option value="${valeur}">${libelle}</option>`).join('')}</select></label>`
    + `<label class="field-label">Date limite<input name="dateLimite" type="date"></label>`;

  showDialog('Ajouter une tâche', champs, async values => {
    await ajouterTache(projet.id, {
      titre: values.titre,
      description: values.description,
      responsableId: Number(values.responsableId),
      priorite: values.priorite,
      statut: values.statut,
      dateLimite: values.dateLimite || null
    });
    await recharger();
    alertMessage('Tâche ajoutée.');
  });
}

// ---------- Consultation d'une tâche (lecture seule) ----------
function voirTache(tache) {
  const modal = document.createElement('dialog');
  modal.className = 'modal';
  modal.innerHTML = `
    <h2>${esc(tache.titre)}</h2>
    <p><strong>Description</strong><br>${esc(tache.description || 'Aucune description')}</p>
    <p><strong>Responsable</strong><br>${esc(tache.responsable)}</p>
    <p><strong>Priorité</strong> : ${esc(libellesPriorite[tache.priorite] || tache.priorite)} ·
       <strong>Statut</strong> : ${esc(libellesStatutTache[tache.statut] || tache.statut)} ·
       <strong>Date limite</strong> : ${dateFr(tache.dateLimite)}</p>
    <div class="actions"><button class="btn btn-light" id="fermer-tache">Fermer</button></div>`;
  document.body.append(modal);
  modal.querySelector('#fermer-tache').onclick = () => modal.close();
  modal.addEventListener('close', () => modal.remove());
  modal.showModal();
}
