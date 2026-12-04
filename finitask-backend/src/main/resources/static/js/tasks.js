// Page Tâches : la logique (le HTML est dans tasks.html)
import { $, escapeHtml as esc, alertMessage, showDialog } from './ui.js';
import {
  getTasks, getTaskOptions, createTask,
  updateTask, updateTaskStatus, deleteTask
} from './api.js';

// Textes affichés (aussi utilisés par dashboard.js)
export const STATUTS = {
  A_FAIRE: 'À faire', EN_COURS: 'En cours',
  EN_REVISION: 'En révision', TERMINEE: 'Terminée'
};
export const PRIORITES = { FAIBLE: 'Faible', MOYENNE: 'Moyenne', ELEVEE: 'Élevée' };

// Fabrique les <option> d'une liste déroulante (obj = STATUTS ou PRIORITES)
function options(obj, selected) {
  return Object.entries(obj)
    .map(([cle, texte]) =>
      `<option value="${cle}" ${cle === selected ? 'selected' : ''}>${texte}</option>`)
    .join('');
}


export async function tasksPage(user) {
  // CORRIGÉ 1 : seul le chef de projet gère les tâches (créer, modifier, supprimer)
  const gestionnaire = user.role === 'CHEF_PROJET';
  let taches = [];                               // tâches affichées
  let choix = { projets: [], utilisateurs: [] }; // pour le formulaire

  // ----- ÉTAPE 1 : afficher la page (copie du HTML de tasks.html) -----
  async function afficherPage() {   // CORRIGÉ 2 : async, pour charger les projets du filtre
    $('#content').innerHTML = $('#page-tasks').innerHTML;

    $('#sous-titre').textContent = gestionnaire
      ? 'Créer, attribuer et suivre les tâches'
      : 'Mettre à jour le statut de vos tâches';

    // Un MEMBRE ne voit ni "+ Ajouter" ni la colonne "Actions"
    if (!gestionnaire) {
      $('#add-task').remove();
      $('#th-actions').remove();
    } else {
      $('#add-task').onclick = () => ouvrirFormulaire();
    }

    $('#f-apply').onclick = chargerTaches;   // bouton Filtrer

    // CORRIGÉ 2 : remplir la liste "Projet" du filtre
    // (avec les projets des tâches de l'utilisateur)
    const projets = new Map();
    const toutes = await getTasks({});
    console.log(taches[0]);
    toutes.forEach(t => projets.set(t.projetId, t.projetNom));
    projets.forEach((nom, id) => {
      $('#f-projet').innerHTML += `<option value="${id}">${esc(nom)}</option>`;
    });
  }

  // ----- ÉTAPE 2 : charger les tâches et remplir le tableau -----
  async function chargerTaches() {
    try {
      // On lit ce que l'utilisateur a saisi dans les filtres
      // CORRIGÉ 3 : ajout du filtre projet et du filtre date limite
      const filtres = {
        q: $('#f-q').value,
        projetId: $('#f-projet').value,
        statut: $('#f-statut').value,
        priorite: $('#f-priorite').value,
        dateLimite: $('#f-date').value
      };
      taches = await getTasks(filtres);   // appel à Spring Boot

      // Une ligne <tr> par tâche
      let lignes = '';
      for (const t of taches) {
        lignes += `
          <tr>
            <td>${esc(t.titre)}</td>
            <td>${esc(t.projetNom)}</td>
            <td>${esc(t.responsableNom || '—')}</td>
            <td>${PRIORITES[t.priorite]}</td>
            <td><select data-status="${t.id}">${options(STATUTS, t.statut)}</select></td>
            <td>${esc(t.dateLimite || '—')} ${t.enRetard ? '⚠️ En retard' : ''}</td>
            ${gestionnaire ? `<td>
              <button class="btn btn-light" data-edit="${t.id}">Modifier</button>
              <button class="btn btn-light" data-delete="${t.id}">Supprimer</button>
            </td>` : ''}
          </tr>`;
      }
      $('#tasks-body').innerHTML = lignes || '<tr><td colspan="7">Aucune tâche.</td></tr>';

      activerBoutons();
    } catch (e) {
      alertMessage(e.message, 'error');
    }
  }

  // ----- ÉTAPE 3 : faire réagir les boutons du tableau -----
  function activerBoutons() {
    // Changer le statut
    document.querySelectorAll('[data-status]').forEach(select => {
      select.onchange = async () => {
        try {
          await updateTaskStatus(select.dataset.status, select.value);
          alertMessage('Statut mis à jour.');
        } catch (e) {
          alertMessage(e.message, 'error');
        }
      };
    });

    // Modifier
    document.querySelectorAll('[data-edit]').forEach(bouton => {
      bouton.onclick = () => {
        const tache = taches.find(t => t.id === Number(bouton.dataset.edit));
        ouvrirFormulaire(tache);
      };
    });

    // Supprimer
    document.querySelectorAll('[data-delete]').forEach(bouton => {
      bouton.onclick = async () => {
        if (!confirm('Supprimer cette tâche ?')) return;
        try {
          await deleteTask(bouton.dataset.delete);
          await chargerTaches();
          alertMessage('Tâche supprimée.');
        } catch (e) {
          alertMessage(e.message, 'error');
        }
      };
    });
  }

  // ----- ÉTAPE 4 : formulaire Ajouter / Modifier -----
  function ouvrirFormulaire(old = null) {
    // Ouvre la fenêtre avec le HTML du <template id="form-task">
    showDialog(old ? 'Modifier la tâche' : 'Nouvelle tâche',
      $('#form-task').innerHTML,
      async valeurs => {
        const donnees = {
          ...valeurs,
          projetId: Number(valeurs.projetId),
          responsableId: valeurs.responsableId ? Number(valeurs.responsableId) : null,
          dateLimite: valeurs.dateLimite || null
        };
        if (old) await updateTask(old.id, donnees);
        else await createTask(donnees);

        await chargerTaches();
        alertMessage('Tâche enregistrée.');
      });

    // La fenêtre est maintenant dans la page : on la remplit
    const fenetre = document.querySelector('dialog');
    const champ = nom => fenetre.querySelector(`[name="${nom}"]`);

    // Listes venant de la base de données
    champ('projetId').innerHTML = choix.projets
      .map(p => `<option value="${p.id}">${esc(p.label)}</option>`).join('');
    champ('responsableId').innerHTML += choix.utilisateurs
      .map(u => `<option value="${u.id}">${esc(u.label)}</option>`).join('');

    // Modification : on remet les anciennes valeurs
    if (old) {
      champ('titre').value = old.titre;
      champ('description').value = old.description || '';
      champ('projetId').value = old.projetId;
      champ('responsableId').value = old.responsableId || '';
      champ('priorite').value = old.priorite;
      champ('statut').value = old.statut;
      champ('dateLimite').value = old.dateLimite || '';
    }
  }

  // ----- DÉMARRAGE -----
  try {
    if (gestionnaire) choix = await getTaskOptions();  // projets + utilisateurs
    await afficherPage();                              // CORRIGÉ 2 : await
    await chargerTaches();
  } catch (e) {
    $('#content').textContent = 'Erreur : ' + e.message;
  }
}