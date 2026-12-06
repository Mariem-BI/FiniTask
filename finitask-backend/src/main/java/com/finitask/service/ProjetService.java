
package com.finitask.service;

import com.finitask.dto.ProjetRequest;
import com.finitask.dto.ProjetResponse;
import com.finitask.dto.TacheRequest;
import com.finitask.dto.TacheResponse;

import com.finitask.entity.Equipe;
import com.finitask.entity.Projet;
import com.finitask.enums.Role;
import com.finitask.entity.Tache;
import com.finitask.entity.Utilisateur;

import com.finitask.enums.PrioriteTache;
import com.finitask.enums.StatutTache;

import com.finitask.repository.EquipeRepository;
import com.finitask.repository.ProjetRepository;
import com.finitask.repository.TacheRepository;
import com.finitask.repository.UtilisateurRepository;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ProjetService {

    private final ProjetRepository projetRepository;
    private final EquipeRepository equipeRepository;
    private final TacheRepository tacheRepository;
    private final UtilisateurRepository utilisateurRepository;

    public ProjetService(
            ProjetRepository projetRepository,
            EquipeRepository equipeRepository,
            TacheRepository tacheRepository,
            UtilisateurRepository utilisateurRepository) {

        this.projetRepository = projetRepository;
        this.equipeRepository = equipeRepository;
        this.tacheRepository = tacheRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    // ==============================
    // CONSULTATION DES PROJETS
    // ==============================

    @Transactional(readOnly = true)
    public List<ProjetResponse> getProjets(String email) {

        Utilisateur connecte = trouverConnecte(email);

        Sort tri = Sort.by("nom");

        List<Projet> projets;

        if (connecte.getRole() == Role.ADMINISTRATEUR) {

            projets = projetRepository.findAll(tri);

        } else if (connecte.getRole() == Role.CHEF_PROJET) {

            projets = projetRepository.trouverParResponsable(
                    connecte.getId(), tri);

        } else {

            projets = projetRepository.trouverParMembre(
                    connecte.getId(), tri);
        }

        return projets.stream()
                .map(ProjetResponse::de)
                .toList();
    }

    // Détails d'un projet
    @Transactional(readOnly = true)
    public ProjetResponse getProjet(Long id, String email) {

        Utilisateur connecte = trouverConnecte(email);

        return ProjetResponse.de(
                trouverProjetVisible(id, connecte));
    }

    // Liste des tâches d'un projet
    @Transactional(readOnly = true)
    public List<TacheResponse> getTaches(Long id, String email) {

        Utilisateur connecte = trouverConnecte(email);

        trouverProjetVisible(id, connecte);

        return tacheRepository.findByProjetId(id)
                .stream()
                .map(TacheResponse::de)
                .toList();
    }

    // ==============================
    // GESTION DES PROJETS
    // ==============================

    @Transactional
    public ProjetResponse createProjet(
            ProjetRequest request, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Equipe equipe = trouverEquipeGerable(
                request.getEquipeId(), connecte);

        Projet projet = new Projet();

        remplirProjet(projet, request, equipe);

        return ProjetResponse.de(
                projetRepository.save(projet));
    }

    // Modifier un projet
    @Transactional
    public ProjetResponse updateProjet(
            Long id, ProjetRequest request, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Projet projet = trouverProjetGerable(id, connecte);

        Equipe equipe = trouverEquipeGerable(
                request.getEquipeId(), connecte);

        remplirProjet(projet, request, equipe);

        return ProjetResponse.de(
                projetRepository.save(projet));
    }

    // Supprimer un projet
    @Transactional
    public void deleteProjet(Long id, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Projet projet = trouverProjetGerable(id, connecte);

        projet.getTaches().clear();

        projetRepository.delete(projet);
    }

    // ==============================
    // GESTION DES TACHES
    // ==============================

    @Transactional
    public TacheResponse ajouterTache(
            Long id, TacheRequest request, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Projet projet = trouverProjetGerable(id, connecte);

        Tache tache = new Tache();

        tache.setTitre(request.getTitre().trim());
        tache.setDescription(request.getDescription());
        tache.setDateLimite(request.getDateLimite());

        tache.setStatut(
                request.getStatut() != null
                        ? request.getStatut()
                        : StatutTache.A_FAIRE);

        tache.setPriorite(
                request.getPriorite() != null
                        ? request.getPriorite()
                        : PrioriteTache.MOYENNE);

        tache.setResponsable(
                trouverMembreAssignable(
                        request.getResponsableId(), projet));

        tache.setProjet(projet);

        return TacheResponse.de(
                tacheRepository.save(tache));
    }

    // ==============================
    // METHODES UTILITAIRES
    // ==============================

    // Rechercher l'utilisateur connecté
    private Utilisateur trouverConnecte(String email) {

        return utilisateurRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Utilisateur connecté introuvable"));
    }

    // Rechercher un projet
    private Projet trouverProjet(Long id) {

        return projetRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Projet introuvable"));
    }

    // Rechercher une équipe
    private Equipe trouverEquipe(Long id) {

        return equipeRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Équipe introuvable"));
    }

    // Vérifier si l'utilisateur est responsable de l'équipe
    private boolean estResponsable(
            Projet projet, Utilisateur utilisateur) {

        Equipe equipe = projet.getEquipe();

        return equipe != null
                && equipe.getResponsable() != null
                && equipe.getResponsable().getId()
                .equals(utilisateur.getId());
    }

    // Visibilité pour le chef de projet
    private boolean estVisibleParChef(
            Projet projet, Utilisateur chef) {

        return estResponsable(projet, chef);
    }

    // Visibilité pour le membre
    private boolean estVisibleParMembre(
            Projet projet, Utilisateur membre) {

        return projet.getEquipe() != null
                && projet.getEquipe().getMembres().stream()
                .anyMatch(m ->
                        m.getId().equals(membre.getId()));
    }

    // Vérifier si le projet est visible
    private Projet trouverProjetVisible(
            Long id, Utilisateur connecte) {

        Projet projet = trouverProjet(id);

        boolean visible =
                connecte.getRole() == Role.ADMINISTRATEUR

                        || (connecte.getRole() == Role.CHEF_PROJET
                        && estVisibleParChef(projet, connecte))

                        || (connecte.getRole() == Role.MEMBRE
                        && estVisibleParMembre(projet, connecte));

        if (!visible) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Vous n'avez pas accès à ce projet");
        }

        return projet;
    }

    // Vérifier si le projet est gérable
    private Projet trouverProjetGerable(
            Long id, Utilisateur connecte) {

        Projet projet = trouverProjet(id);

        if (!estResponsable(projet, connecte)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Seul le responsable de l'équipe du projet peut le gérer");
        }

        return projet;
    }

    // Vérifier si le chef peut gérer l'équipe
    private Equipe trouverEquipeGerable(
            Long id, Utilisateur connecte) {

        Equipe equipe = trouverEquipe(id);

        boolean responsable = equipe.getResponsable() != null
                && equipe.getResponsable().getId()
                .equals(connecte.getId());

        if (!responsable) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Vous n'êtes pas le responsable de cette équipe");
        }

        return equipe;
    }

    // Vérifier le responsable d'une tâche
    private Utilisateur trouverMembreAssignable(
            Long id, Projet projet) {

        Utilisateur utilisateur = utilisateurRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Utilisateur introuvable : " + id));

        Equipe equipe = projet.getEquipe();

        boolean dansLEquipe =
                utilisateur.getId().equals(
                        equipe.getResponsable().getId())

                        || equipe.getMembres().stream()
                        .anyMatch(m ->
                                m.getId().equals(utilisateur.getId()));

        if (!dansLEquipe) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le responsable de la tâche doit faire partie "
                            + "de l'équipe du projet");
        }

        return utilisateur;
    }

    // Remplir les informations du projet
    private void remplirProjet(
            Projet projet,
            ProjetRequest request,
            Equipe equipe) {

        if (request.getDateDebut() != null
                && request.getDateLimite() != null
                && request.getDateLimite()
                .isBefore(request.getDateDebut())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La date limite ne peut pas être avant la date de début");
        }

        projet.setNom(request.getNom().trim());
        projet.setDescription(request.getDescription());
        projet.setDateDebut(request.getDateDebut());
        projet.setDateLimite(request.getDateLimite());
        projet.setStatut(request.getStatut());
        projet.setEquipe(equipe);
    }
}
