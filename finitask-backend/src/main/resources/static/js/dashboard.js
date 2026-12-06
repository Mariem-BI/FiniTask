import { $ } from './ui.js';
import { getDashboard, getDashboardChef, getDashboardMembre } from './api.js';

const ROLES = { ADMINISTRATEUR: 'Administrateurs', CHEF_PROJET: 'Chefs de projet', MEMBRE: 'Membres' };
const STATUTS_PROJET = { EN_ATTENTE: 'En attente', EN_COURS: 'En cours', TERMINE: 'Terminé' };
const STATUTS_TACHE = { A_FAIRE: 'À faire', EN_COURS: 'En cours', EN_REVISION: 'En révision', TERMINEE: 'Terminée' };
const PRIORITES = { FAIBLE: 'Faible', MOYENNE: 'Moyenne', ELEVEE: 'Élevée' };

const BADGE_STATUT_PROJET = { EN_ATTENTE: 'badge-neutral', EN_COURS: 'badge-progress', TERMINE: 'badge-done' };

export async function dashboardPage(user) {
  try {
    if (user.role === 'ADMINISTRATEUR') await pageAdmin(user);
    else if (user.role === 'CHEF_PROJET') await pageChef(user);
    else await pageMembre(user);
  } catch (e) {
    $('#content').textContent = 'Erreur : ' + e.message;
  }
}


async function pageAdmin(user) {
  const d = await getDashboard();
  afficherTemplate('#page-dashboard', user);

  $('#a-users').textContent = d.totalUtilisateurs;
  $('#a-users-sub').textContent =
    d.utilisateursParRole.CHEF_PROJET + ' chefs · ' + d.utilisateursParRole.MEMBRE + ' membres';
  $('#a-equipes').textContent = d.totalEquipes;
  $('#a-actifs').textContent = d.projetsParStatut.EN_ATTENTE + d.projetsParStatut.EN_COURS;
  $('#a-actifs-sub').textContent = 'sur ' + d.totalProjets + ' projet(s)';
  $('#a-taches').textContent = d.totalTaches;
  $('#a-taches-sub').textContent = d.tachesParStatut.TERMINEE + ' terminée(s) · ' + d.tachesEnRetard + ' en retard';

  afficherRepartition($('#a-statuts'), d.projetsParStatut, STATUTS_PROJET);
  afficherRepartition($('#a-roles'), d.utilisateursParRole, ROLES);
  afficherRepartition($('#a-taches-statuts'), d.tachesParStatut, STATUTS_TACHE);
  afficherRepartition($('#a-priorites'), d.tachesParPriorite, PRIORITES);
}


async function pageChef(user) {
  const d = await getDashboardChef();
  afficherTemplate('#page-dashboard-chef', user);

  $('#c-equipes').textContent = d.totalEquipes;
  $('#c-projets').textContent = d.totalProjets;
  $('#c-taches').textContent = d.totalTaches;
  $('#c-taches-sub').textContent = d.tachesParStatut.TERMINEE + ' terminée(s) · ' + d.tachesEnRetard + ' en retard';

  afficherRepartition($('#c-statuts'), d.projetsParStatut, STATUTS_PROJET);
  afficherRepartition($('#c-taches-statuts'), d.tachesParStatut, STATUTS_TACHE);
  afficherRepartition($('#c-priorites'), d.tachesParPriorite, PRIORITES);

  let lignes = '';
  for (const p of d.projets) {
    lignes += `<tr>
      <td><strong>${p.nom}</strong><br><small class="muted">${p.equipe || 'Aucune équipe'}</small></td>
      <td><span class="badge ${BADGE_STATUT_PROJET[p.statut]}">${STATUTS_PROJET[p.statut]}</span></td>
      <td>${p.totalTaches}</td>
      <td>${p.tachesTerminees}</td>
      <td>${p.tachesEnRetard}</td>
      <td><a class="btn btn-light btn-small" href="projects.html?id=${p.id}">Consulter</a></td>
    </tr>`;
  }
  $('#c-liste-projets').innerHTML = lignes || '<tr><td colspan="6" class="muted">Aucun projet.</td></tr>';
}


async function pageMembre(user) {
  const d = await getDashboardMembre();
  afficherTemplate('#page-dashboard-membre', user);

  $('#m-taches').textContent = d.totalTaches;
  $('#m-taches-sub').textContent = d.tachesParStatut.TERMINEE + ' terminée(s) · ' + d.tachesEnRetard + ' en retard';
  $('#m-projets').textContent = d.projets.length;

  afficherRepartition($('#m-taches-statuts'), d.tachesParStatut, STATUTS_TACHE);

  let lignes = '';
  for (const p of d.projets) {
    const s = p.tachesParStatut;
    lignes += `<tr>
      <td><strong>${p.nom}</strong></td>
      <td>${s.A_FAIRE}</td>
      <td>${s.EN_COURS}</td>
      <td>${s.EN_REVISION}</td>
      <td>${s.TERMINEE}</td>
      <td><strong>${p.totalTaches}</strong></td>
      <td><a class="btn btn-light btn-small" href="projects.html?id=${p.id}">Consulter</a></td>
    </tr>`;
  }
  $('#m-liste-projets').innerHTML = lignes || '<tr><td colspan="7" class="muted">Aucun projet.</td></tr>';
}


// Copie le <template> dans la page et affiche le titre
function afficherTemplate(id, user) {
  $('#content').innerHTML = $(id).innerHTML;
  $('#titre').textContent = 'Bonjour, ' + user.prenom;
}

// Barre colorée + légende. Les couleurs viennent du CSS (classe = nom de l'enum, ex. "seg-EN_COURS")
function afficherRepartition(conteneur, valeurs, libelles) {
  let barre = '';
  let legende = '';
  for (const k in libelles) {
    if (valeurs[k] > 0) barre += `<span class="seg-${k}" style="flex:${valeurs[k]}"></span>`;
    legende += `<li><i class="seg-${k}"></i>${libelles[k]} <strong>${valeurs[k]}</strong></li>`;
  }
  conteneur.innerHTML = `<div class="split-bar">${barre}</div><ul class="legend">${legende}</ul>`;
}