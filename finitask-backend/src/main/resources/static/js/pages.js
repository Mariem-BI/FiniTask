import { dashboardPage } from './dashboard.js';
import { tasksPage } from './tasks.js';
import { renderTeams } from './teams.js';
import { renderProjects } from './projects.js';
import { usersPage } from './user.js';
import { profilPage } from './profil.js';

// Point d'entrée utilisé par main.js
export async function renderPage(page, user) {
  switch (page) {
    case 'dashboard':
      await dashboardPage(user);
      break;
    case 'profil':
      profilPage(user); 
      break;
    case 'users':
      await usersPage(user);
      break;
    case 'tasks':
      await tasksPage(user);
      break;
    case 'teams':
      await renderTeams(user);
      break;
    case 'projects':
      await renderProjects(user);
      break;
    default:
      location.replace('index.html');
  }
}