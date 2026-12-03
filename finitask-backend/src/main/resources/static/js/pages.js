
// Contenu des pages FiniTask
// Tâches : démonstration locale (API à connecter).

import {
    $,
    escapeHtml as esc,
    title,
    alertMessage,
    showDialog,
    input
} from './ui.js';

import {
    getUsers,
    createUser,
    updateUser,
    deleteUser,
    updateProfile,
    changePassword
} from './api.js';

import { renderTeams } from './teams.js';
import { renderProjects } from './projects.js';

// DONNÉES DE DÉMONSTRATION

const demo = {
    projects: [{
        id: 1,
        nom: 'Application FiniTask',
        description: 'Plateforme de gestion collaborative',
        progression: 75
    }],

    teams: [{
        id: 1,
        nom: 'Équipe développement',
        description: 'Développement du projet',
        membres: 'Équipe FiniTask'
    }],

    tasks: [
        {
            id: 1,
            titre: 'Tester les rôles',
            description: 'Vérifier les autorisations',
            statut: 'À faire'
        },
        {
            id: 2,
            titre: 'Créer les interfaces',
            description: 'Préparer le frontend',
            statut: 'En cours'
        }
    ]
};

// CHARGEMENT ET SAUVEGARDE DES DONNÉES

function load(key) {
    try {
        const list = JSON.parse(
            localStorage.getItem('finitask_demo_' + key)
        );

        return Array.isArray(list) ? list : demo[key];

    } catch {
        return demo[key];
    }
}

function save(key, list) {
    localStorage.setItem(
        'finitask_demo_' + key,
        JSON.stringify(list)
    );
}

function note() {
    return `
        <p class="demo-note">
            Mode démonstration : ces données sont stockées
            uniquement dans ce navigateur.
        </p>
    `;
}

// PROJETS, ÉQUIPES ET TÂCHES

function card(item, text) {
    return `
        <article class="card">
            <h3>${esc(item.nom || item.titre)}</h3>

            <p class="muted">
                ${esc(item.description || '')}
            </p>

            ${text}

            <button
                class="btn btn-light"
                data-edit="${item.id}">
                Modifier
            </button>
        </article>
    `;
}

function demoForm(key, old, render) {

    const configs = {
        projects: [
            input('nom', 'Nom du projet', 'text', old?.nom),

            input(
                'description',
                'Description',
                'text',
                old?.description
            ),

            input(
                'progression',
                'Progression (%)',
                'number',
                old?.progression ?? 0,
                'min="0" max="100"'
            )
        ],

        teams: [
            input(
                'nom',
                "Nom de l'équipe",
                'text',
                old?.nom
            ),

            input(
                'description',
                'Description',
                'text',
                old?.description
            ),

            input(
                'membres',
                'Membres (texte libre)',
                'text',
                old?.membres
            )
        ],

        tasks: [
            input(
                'titre',
                'Titre',
                'text',
                old?.titre
            ),

            input(
                'description',
                'Description',
                'text',
                old?.description
            ),

            `
                <label>
                    Statut

                    <select name="statut">
                        <option ${old?.statut === 'À faire' ? 'selected' : ''}>
                            À faire
                        </option>

                        <option ${old?.statut === 'En cours' ? 'selected' : ''}>
                            En cours
                        </option>

                        <option ${old?.statut === 'Terminée' ? 'selected' : ''}>
                            Terminée
                        </option>
                    </select>
                </label>
            `
        ]
    };

    showDialog(
        old ? 'Modifier' : 'Ajouter',
        configs[key].join(''),
        async values => {

            const list = [...load(key)];

            if (key === 'projects') {
                values.progression = Math.max(
                    0,
                    Math.min(100, Number(values.progression))
                );
            }

            if (old) {
                const index = list.findIndex(
                    item => item.id === old.id
                );

                if (index >= 0) {
                    list[index] = {
                        ...old,
                        ...values
                    };
                }

            } else {
                list.unshift({
                    id: Date.now(),
                    ...values
                });
            }

            save(key, list);

            render();

            alertMessage(
                'Enregistrement effectué (démonstration).'
            );
        }
    );
}

function renderDemo(key) {

    const labels = {
        projects: [
            'Mes projets',
            'Organisez vos projets',
            'Nouveau projet'
        ],

        teams: [
            'Mes équipes',
            'Collaborez efficacement',
            'Nouvelle équipe'
        ],

        tasks: [
            'Mes tâches',
            'Suivez vos tâches',
            'Nouvelle tâche'
        ]
    };

    const [heading, subtitle, action] = labels[key];

    const list = load(key);

    let body = '';

    // AFFICHAGE KANBAN DES TÂCHES

    if (key === 'tasks') {

        body = `
            <div class="kanban">

                ${['À faire', 'En cours', 'Terminée']
            .map(status => `

                    <section class="kanban-column">

                        <h3>
                            ${status}

                            <span class="count">
                                ${list.filter(
                task => task.statut === status
            ).length}
                            </span>
                        </h3>

                        ${
                list.filter(
                    task => task.statut === status
                )
                    .map(item => card(item, ''))
                    .join('')
                || '<p class="muted">Aucune tâche</p>'
            }

                    </section>

                `).join('')}

            </div>
        `;

    } else {

        body = `
            <div class="cards">

                ${list.map(item => card(
            item,

            key === 'projects'
                ? `
                            <p class="muted">
                                Progression :
                                ${esc(item.progression)} %
                            </p>

                            <progress
                                max="100"
                                value="${esc(item.progression)}">
                            </progress>
                        `
                : `
                            <p class="muted">
                                Membres : ${esc(item.membres || '')}
                            </p>
                        `
        )).join('')}

            </div>
        `;
    }

    $('#content').innerHTML =
        title(
            heading,
            subtitle,
            `<button id="add" class="btn btn-primary">
                + ${action}
            </button>`
        )
        +
        '<div id="notice" class="notice" hidden></div>'
        +
        note()
        +
        body;

    // AJOUTER

    $('#add').onclick = () => {
        demoForm(
            key,
            null,
            () => renderDemo(key)
        );
    };

    // MODIFIER

    document.querySelectorAll('[data-edit]').forEach(button => {

        button.onclick = () => {

            const item = list.find(
                item => item.id === Number(button.dataset.edit)
            );

            if (item) {
                demoForm(
                    key,
                    item,
                    () => renderDemo(key)
                );
            }
        };
    });
}

// TABLEAU DE BORD

function dashboard(user) {

    const projects = load('projects');
    const teams = load('teams');
    const tasks = load('tasks');

    $('#content').innerHTML =

        title(
            `Bonjour, ${esc(user.prenom)} 👋`,
            'Bienvenue dans votre espace FiniTask'
        )

        + note()

        + `
            <div class="stats">

                <a class="card stat" href="projects.html">
                    <strong>${projects.length}</strong>
                    <span>Projets</span>
                </a>

                <a class="card stat" href="teams.html">
                    <strong>${teams.length}</strong>
                    <span>Équipes</span>
                </a>

                <a class="card stat" href="tasks.html">
                    <strong>${tasks.length}</strong>
                    <span>Tâches</span>
                </a>

                <div class="card stat">
                    <strong>
                        ${tasks.filter(
            task => task.statut === 'Terminée'
        ).length}
                    </strong>

                    <span>Terminées</span>
                </div>

            </div>

            <div class="card">
                <h2>Projets récents</h2>

                <p>
                    ${
            projects.slice(0, 4)
                .map(project => esc(project.nom))
                .join(' · ')
            || 'Aucun projet'
        }
                </p>
            </div>
        `;
}

// MON PROFIL

function profile(user) {

    $('#content').innerHTML =

        title(
            'Mon profil',
            'Consultez et modifiez vos informations personnelles'
        )

        + `

            <div id="notice" class="notice" hidden></div>

            <section class="card profile">

                <div class="avatar">
                    ${esc(
            (user.prenom?.[0] || '') +
            (user.nom?.[0] || '')
        )}
                </div>

                <h2>
                    ${esc(user.prenom)} ${esc(user.nom)}
                </h2>

                <p class="muted">
                    ${esc(user.email)}
                </p>

                <span class="role">
                    ${esc(user.role)}
                </span>

                <p class="muted">
                    Identifiant : #${esc(user.id)}
                </p>

            </section>

            <!-- MODIFICATION DU PROFIL -->

            <section class="card">

                <h2>Informations personnelles</h2>

                <form id="profile-form">

                    <div class="form-grid">

                        ${input(
            'nom',
            'Nom',
            'text',
            user.nom
        )}

                        ${input(
            'prenom',
            'Prénom',
            'text',
            user.prenom
        )}

                    </div>

                    ${input(
            'email',
            'Adresse e-mail',
            'email',
            user.email
        )}

                    <button
                        class="btn btn-primary"
                        type="submit">

                        Enregistrer les modifications

                    </button>

                </form>

                <p class="muted small">
                    Changer l'adresse e-mail vous déconnecte
                    pour votre sécurité.
                </p>

            </section>

            <!-- CHANGEMENT DU MOT DE PASSE -->

            <section class="card">

                <h2>Changer mon mot de passe</h2>

                <form id="password-form">

                    <label>
                        Ancien mot de passe

                        <input
                            type="password"
                            name="ancienMotDePasse"
                            required>
                    </label>

                    <label>
                        Nouveau mot de passe

                        <input
                            type="password"
                            name="nouveauMotDePasse"
                            minlength="8"
                            required>
                    </label>

                    <label>
                        Confirmer le nouveau mot de passe

                        <input
                            type="password"
                            name="confirmation"
                            minlength="8"
                            required>
                    </label>

                    <button
                        class="btn btn-primary"
                        type="submit">

                        Changer le mot de passe

                    </button>

                </form>

            </section>
        `;

    // MODIFIER LE PROFIL

    $('#profile-form').onsubmit = async event => {

        event.preventDefault();

        const form = event.target;
        const button = form.querySelector('button');

        button.disabled = true;

        try {

            const payload = Object.fromEntries(
                new FormData(form)
            );

            const updated = await updateProfile(payload);

            if (
                updated.email.toLowerCase() !==
                user.email.toLowerCase()
            ) {

                alert(
                    'Adresse e-mail modifiée. Veuillez vous reconnecter.'
                );

                location.replace('login.html');
                return;
            }

            user = updated;

            profile(updated);

            alertMessage(
                'Votre profil a bien été mis à jour.'
            );

        } catch (error) {

            alertMessage(error.message, 'error');

            button.disabled = false;
        }
    };

    // CHANGER LE MOT DE PASSE

    $('#password-form').onsubmit = async event => {

        event.preventDefault();

        const form = event.target;

        const data = Object.fromEntries(
            new FormData(form)
        );

        const button = form.querySelector('button');

        // VÉRIFICATION DE LA CONFIRMATION

        if (
            data.nouveauMotDePasse !== data.confirmation
        ) {

            alertMessage(
                'Les mots de passe ne correspondent pas.',
                'error'
            );

            return;
        }

        button.disabled = true;

        try {

            await changePassword({

                ancienMotDePasse: data.ancienMotDePasse,

                nouveauMotDePasse: data.nouveauMotDePasse

            });

            form.reset();

            alert(
                'Mot de passe modifié ! Veuillez vous reconnecter.'
            );

            location.replace('login.html');

        } catch (error) {

            alertMessage(error.message, 'error');

            button.disabled = false;
        }
    };
}

// GESTION DES UTILISATEURS

const roles = [
    'MEMBRE',
    'CHEF_PROJET',
    'ADMINISTRATEUR'
];

function roleSelect(value) {

    return `
        <label>
            Rôle

            <select name="role" required>

                ${roles.map(role => `

                    <option
                        value="${role}"
                        ${role === value ? 'selected' : ''}>

                        ${role}

                    </option>

                `).join('')}

            </select>
        </label>
    `;
}

async function users(user) {

    // VÉRIFICATION DU RÔLE

    if (user.role !== 'ADMINISTRATEUR') {

        location.replace('index.html');
        return;
    }

    $('#content').innerHTML =

        title(
            'Gestion des utilisateurs',
            'Réservé aux administrateurs',
            `
                <button id="add-user" class="btn btn-primary">
                    + Ajouter un utilisateur
                </button>
            `
        )

        + `

            <div id="notice" class="notice" hidden></div>

            <section class="card">

                <h2>Liste des utilisateurs</h2>

                <!-- RECHERCHE -->

                <input
                    id="search-user"
                    type="search"
                    placeholder="Rechercher par nom ou e-mail">

                <!-- FILTRE PAR RÔLE -->

                <select id="filter-role">

                    <option value="">
                        Tous les rôles
                    </option>

                    <option value="ADMINISTRATEUR">
                        Administrateur
                    </option>

                    <option value="CHEF_PROJET">
                        Chef de projet
                    </option>

                    <option value="MEMBRE">
                        Membre
                    </option>

                </select>

                <div
                    id="user-list"
                    class="table-scroll">

                    <p>Chargement...</p>

                </div>

                <p id="no-users" hidden>
                    Aucun utilisateur trouvé.
                </p>

            </section>
        `;

    // AFFICHER LES UTILISATEURS

    const draw = async () => {

        try {

            const list = await getUsers();

            const search = $('#search-user').value
                .trim()
                .toLowerCase();

            const selectedRole = $('#filter-role').value;

            // FILTRAGE

            const filteredUsers = list.filter(item => {

                const fullName = (
                    `${item.prenom} ${item.nom}`
                ).toLowerCase();

                const email = item.email.toLowerCase();

                const matchesSearch =
                    fullName.includes(search) ||
                    email.includes(search);

                const matchesRole =
                    selectedRole === '' ||
                    item.role === selectedRole;

                return matchesSearch && matchesRole;
            });

            // AFFICHAGE DU TABLEAU

            $('#user-list').innerHTML = `

                <table id="users-table">

                    <thead>

                        <tr>
                            <th>Nom complet</th>
                            <th>E-mail</th>
                            <th>Rôle</th>
                            <th>Actions</th>
                        </tr>

                    </thead>

                    <tbody>

                        ${filteredUsers.map(item => `

                            <tr>

                                <td>
                                    ${esc(item.prenom)}
                                    ${esc(item.nom)}
                                </td>

                                <td>
                                    ${esc(item.email)}
                                </td>

                                <td>
                                    <span class="role">
                                        ${esc(item.role)}
                                    </span>
                                </td>

                                <td>

                                    <button
                                        class="btn btn-light btn-small"
                                        data-edit="${item.id}">

                                        Modifier

                                    </button>

                                    <button
                                        class="btn btn-danger btn-small"
                                        data-delete="${item.id}"

                                        ${
                String(item.id) === String(user.id)
                    ? 'disabled title="Compte connecté"'
                    : ''
            }>

                                        Supprimer

                                    </button>

                                </td>

                            </tr>

                        `).join('')}

                    </tbody>

                </table>
            `;

            // MESSAGE SI AUCUN UTILISATEUR

            $('#no-users').hidden =
                filteredUsers.length !== 0;

            // MODIFIER UN UTILISATEUR

            document.querySelectorAll('[data-edit]').forEach(button => {

                button.onclick = () => {

                    const utilisateur = list.find(
                        item =>
                            String(item.id) === button.dataset.edit
                    );

                    if (utilisateur) {
                        editUser(utilisateur, draw);
                    }
                };
            });

            // SUPPRIMER UN UTILISATEUR

            document.querySelectorAll('[data-delete]').forEach(button => {

                button.onclick = async () => {

                    if (
                        !confirm('Supprimer cet utilisateur ?')
                    ) {
                        return;
                    }

                    try {

                        await deleteUser(button.dataset.delete);

                        await draw();

                        alertMessage(
                            'Utilisateur supprimé.'
                        );

                    } catch (error) {

                        alertMessage(
                            error.message,
                            'error'
                        );
                    }
                };
            });

        } catch (error) {

            $('#user-list').textContent =
                'Erreur : ' + error.message;
        }
    };

    // RECHERCHE EN TEMPS RÉEL

    $('#search-user').oninput = draw;

    // FILTRE PAR RÔLE

    $('#filter-role').onchange = draw;

    // AJOUTER UN UTILISATEUR

    $('#add-user').onclick = () => {
        editUser(null, draw);
    };

    await draw();
}

// FORMULAIRE AJOUTER / MODIFIER UN UTILISATEUR

function editUser(old, reload) {

    const fields =

        input(
            'nom',
            'Nom',
            'text',
            old?.nom
        )

        + input(
            'prenom',
            'Prénom',
            'text',
            old?.prenom
        )

        + input(
            'email',
            'Adresse e-mail',
            'email',
            old?.email
        )

        + roleSelect(old?.role || 'MEMBRE')

        + (
            old
                ? ''
                : input(
                    'motDePasse',
                    'Mot de passe',
                    'password',
                    '',
                    'minlength="6"'
                )
        );

    showDialog(

        old
            ? 'Modifier un utilisateur'
            : 'Ajouter un utilisateur',

        fields,

        async values => {

            try {

                if (old) {

                    await updateUser(old.id, values);

                } else {

                    await createUser(values);
                }

                await reload();

                alertMessage(
                    'Utilisateur enregistré.'
                );

            } catch (error) {

                alertMessage(
                    error.message,
                    'error'
                );
            }
        }
    );
}

// POINT D'ENTRÉE UTILISÉ PAR MAIN.JS

export async function renderPage(page, user) {

    switch (page) {

        case 'dashboard':

            dashboard(user);
            break;

        case 'profil':

            profile(user);
            break;

        case 'users':

            await users(user);
            break;

        case 'teams':

            await renderTeams(user);
            break;

        case 'projects':

            await renderProjects(user);
            break;

        case 'tasks':

            renderDemo(page);
            break;

        default:

            location.replace('index.html');
    }
}
