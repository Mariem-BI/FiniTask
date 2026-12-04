// Page Tableau de bord (administrateur) : la logique (le HTML est dans index.html)
import { $ } from './ui.js';
import { getDashboard } from './api.js';

const LIEN_PROJET = (id) => `projet.html?id=${id}`;

const ROLES = { ADMINISTRATEUR: 'Administrateurs', CHEF_PROJET: 'Chefs de projet', MEMBRE: 'Membres' };
const STATUTS_PROJET = { EN_ATTENTE: 'En attente', EN_COURS: 'En cours', TERMINE: 'Terminé' };

// Crée un élément : el('span', 'badge', 'Texte')
function el(tag, classe, texte) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

// Crée une cellule <td> contenant les éléments ou textes donnés
function cellule(...contenu) {
  const td = el('td');
  td.append(...contenu);
  return td;
}

export async function dashboardPage(user) {
  // Le tableau de bord est réservé à l'administrateur
  if (user.role !== 'ADMINISTRATEUR') {
    location.replace('profil.html');
    return;
  }

  try {
    const d = await getDashboard();
    $('#content').innerHTML = $('#page-dashboard').innerHTML;

    $('#titre').textContent = 'Bonjour, ' + user.prenom;

    // Compteurs calculés à partir de la liste des projets
    let projetsEnRetard = 0;
    let projetsARisque = 0;
    let tachesEnRetard = 0;
    for (const p of d.projets) {
      if (p.enRetard) projetsEnRetard++;
      else if (p.statut !== 'TERMINE' && p.tachesEnRetard > 0) projetsARisque++;
      tachesEnRetard += p.tachesEnRetard;
    }

    // 1. Chiffres clés
    $('#a-users').textContent = d.totalUtilisateurs;
    $('#a-users-sub').textContent =
      d.utilisateursParRole.CHEF_PROJET + ' chefs · ' + d.utilisateursParRole.MEMBRE + ' membres';
    $('#a-equipes').textContent = d.totalEquipes;
    $('#a-actifs').textContent = d.projetsParStatut.EN_ATTENTE + d.projetsParStatut.EN_COURS;
    $('#a-actifs-sub').textContent = 'sur ' + d.totalProjets + ' projet(s)';
    $('#a-retard').textContent = projetsEnRetard;
    $('#a-retard-sub').textContent =
      projetsARisque + ' à risque · ' + tachesEnRetard + ' tâche(s) en retard';
    if (projetsEnRetard > 0) $('#a-retard').closest('.stat').classList.add('stat-alert');

    // 2. Répartitions
    afficherRepartition($('#a-statuts'), d.projetsParStatut, STATUTS_PROJET,
      ['seg-wait', 'seg-progress', 'seg-done']);
    afficherRepartition($('#a-roles'), d.utilisateursParRole, ROLES,
      ['seg-admin', 'seg-chef', 'seg-membre']);

    // 3. Projets à surveiller
    const tbody = $('#a-projets');
    if (d.projets.length === 0) {
      const td = el('td', 'muted', 'Aucun projet pour le moment.');
      td.colSpan = 6;
      const tr = el('tr');
      tr.append(td);
      tbody.append(tr);
    }
    for (const p of d.projets) tbody.append(ligneProjet(p));

  } catch (e) {
    $('#content').textContent = 'Erreur : ' + e.message;
  }
}

// Badge affiché selon le statut du projet et ses retards
function etat(p) {
  if (p.statut === 'TERMINE') return { label: 'Terminé', cls: 'badge-done' };
  if (p.enRetard) return { label: 'En retard', cls: 'badge-danger' };
  if (p.tachesEnRetard > 0) return { label: 'À risque', cls: 'badge-warning' };
  return { label: STATUTS_PROJET[p.statut], cls: 'badge-neutral' };
}

// Une ligne du tableau "Projets à surveiller"
function ligneProjet(p) {
  const tr = el('tr');

  // Nom + équipe
  tr.append(cellule(el('strong', null, p.nom), el('br'),
    el('small', 'muted', p.equipe || 'Aucune équipe')));

  // Échéance
  tr.append(cellule(...echeance(p)));

  // Avancement
  const barre = el('progress');
  barre.max = 100;
  barre.value = p.taux;
  const td = cellule(barre, el('small', null, ' ' + p.taux + '% (' + p.tachesTerminees + '/' + p.totalTaches + ')'));
  td.className = 'progress-cell';
  tr.append(td);

  // Tâches en retard
  tr.append(cellule(el('span', p.tachesEnRetard > 0 ? 'text-danger' : '', p.tachesEnRetard)));

  // État
  const s = etat(p);
  tr.append(cellule(el('span', 'badge ' + s.cls, s.label)));

  // Bouton Consulter
  const lien = el('a', 'btn btn-light btn-small', 'Consulter');
  lien.href = LIEN_PROJET(p.id);
  tr.append(cellule(lien));

  return tr;
}

// Contenu de la cellule "Échéance" : la date + "dans X j" / "X j de retard"
function echeance(p) {
  if (!p.dateLimite) return [el('span', 'muted', '—')];

  const date = new Date(p.dateLimite + 'T00:00').toLocaleDateString('fr-FR');
  if (p.statut === 'TERMINE') return [date];

  const j = p.joursRestants;
  let detail;
  if (j < 0) detail = el('small', 'text-danger', -j + ' j de retard');
  else if (j === 0) detail = el('small', 'text-warning', "aujourd'hui");
  else if (j <= 7) detail = el('small', 'text-warning', 'dans ' + j + ' j');
  else detail = el('small', 'muted', 'dans ' + j + ' j');

  return [date, el('br'), detail];
}

// Barre colorée + légende, ex. { EN_ATTENTE: 1, EN_COURS: 2, TERMINE: 0 }
function afficherRepartition(conteneur, valeurs, libelles, classes) {
  const cles = Object.keys(libelles);
  const total = cles.reduce((somme, k) => somme + valeurs[k], 0);
  if (total === 0) {
    conteneur.append(el('p', 'muted', 'Aucune donnée.'));
    return;
  }

  const barre = el('div', 'split-bar');
  const legende = el('ul', 'legend');

  cles.forEach((k, i) => {
    if (valeurs[k] > 0) {
      const segment = el('span', classes[i]);
      segment.style.flex = valeurs[k];
      segment.title = libelles[k] + ' : ' + valeurs[k];
      barre.append(segment);
    }
    const li = el('li');
    li.append(el('i', classes[i]), libelles[k] + ' ', el('strong', null, valeurs[k]));
    legende.append(li);
  });

  conteneur.append(barre, legende);
}