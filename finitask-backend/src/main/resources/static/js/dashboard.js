// Page Tableau de bord : la logique (le HTML est dans index.html)
import { $, escapeHtml as esc } from './ui.js';
import { getDashboard } from './api.js';
import { STATUTS } from './tasks.js';

export async function dashboardPage(user) {
  try {
    // 1. Demander les statistiques à Spring Boot
    const d = await getDashboard();

    // 2. Copier le HTML du <template> dans la page
    $('#content').innerHTML = $('#page-dashboard').innerHTML;

    // 3. Remplir le titre et les 4 chiffres
    $('#titre').textContent = 'Bonjour, ' + user.prenom;
    $('#d-projets').textContent = d.totalProjets;
    $('#d-taches').textContent = d.totalTaches;
    $('#d-retard').textContent = d.tachesEnRetard;
    $('#d-avancement').textContent = d.tauxAvancement;

    // 4. Tâches par statut : une ligne par statut
    let statuts = '';
    for (const cle in d.parStatut) {
      statuts += `<p>${STATUTS[cle]} : ${d.parStatut[cle]}</p>`;
    }
    $('#d-statuts').innerHTML = statuts;

    // 5. Progression des projets : un texte + une barre par projet
    let progression = '';
    for (const p of d.projets) {
      progression += `
        <p>${esc(p.nom)} — ${p.terminees}/${p.total} (${p.taux}%)</p>
        <progress max="100" value="${p.taux}" style="width:100%"></progress>`;
    }
    $('#d-progression').innerHTML = progression || '<p>Aucune tâche pour le moment.</p>';

  } catch (e) {
    $('#content').textContent = 'Erreur : ' + e.message;
  }
}