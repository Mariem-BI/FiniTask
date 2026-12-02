
package com.finitask.controller;

import com.finitask.dto.ProjetRequest;
import com.finitask.dto.ProjetResponse;
import com.finitask.dto.TacheRequest;
import com.finitask.dto.TacheResponse;
import com.finitask.entity.Equipe;
import com.finitask.entity.Projet;
import com.finitask.entity.Tache;
import com.finitask.entity.Utilisateur;
import com.finitask.enums.PrioriteTache;
import com.finitask.enums.StatutTache;
import com.finitask.repository.EquipeRepository;
import com.finitask.repository.ProjetRepository;
import com.finitask.repository.TacheRepository;
import com.finitask.repository.UtilisateurRepository;

import jakarta.validation.Valid;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

// Règles d'accès (cahier des charges) :
// - l'administrateur voit tous les projets mais ne les modifie pas ;
// - un chef de projet gère les projets des équipes dont il est responsable ;
// - un membre voit les projets des équipes auxquelles il participe, sans les modifier.
@RestController
@RequestMapping("/api/projets")
public class ProjetController {

        private final ProjetRepository projetRepository;
        private final EquipeRepository equipeRepository;
        private final TacheRepository tacheRepository;
        private final UtilisateurRepository utilisateurRepository;

        public ProjetController(ProjetRepository projetRepository,
                        EquipeRepository equipeRepository,
                        TacheRepository tacheRepository,
                        UtilisateurRepository utilisateurRepository) {
                this.projetRepository = projetRepository;
                this.equipeRepository = equipeRepository;
                this.tacheRepository = tacheRepository;
                this.utilisateurRepository = utilisateurRepository;
        }

        // Liste des projets accessibles selon le rôle
        @GetMapping
        @Transactional(readOnly = true)
        public List<ProjetResponse> getProjets(
                        Authentication authentication) {

                Utilisateur connecte = trouverConnecte(authentication);

                Sort tri = Sort.by("nom");

                List<Projet> projets;

                if (connecte.getRole() == com.finitask.enums.Role.ADMINISTRATEUR) {
                        projets = projetRepository.findAll(tri);
                } else if (connecte.getRole() == com.finitask.enums.Role.CHEF_PROJET) {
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
        @GetMapping("/{id}")
        @Transactional(readOnly = true)
        public ProjetResponse getProjet(
                        @PathVariable Long id,
                        Authentication authentication) {

                Utilisateur connecte = trouverConnecte(authentication);

                return ProjetResponse.de(trouverProjetVisible(id, connecte));
        }

        // Tâches d'un projet
        @GetMapping("/{id}/taches")
        @Transactional(readOnly = true)
        public List<TacheResponse> getTaches(
                        @PathVariable("id") Long id,
                        Authentication authentication) {

                Utilisateur connecte = trouverConnecte(authentication);

                trouverProjetVisible(id, connecte);

                return tacheRepository.findByProjetId(id)
                                .stream()
                                .map(TacheResponse::de)
                                .toList();
        }

        // Créer un projet (chef de projet uniquement)
        @PostMapping
        @ResponseStatus(HttpStatus.CREATED)
        @Transactional
        @PreAuthorize("hasRole('CHEF_PROJET')")
        public ProjetResponse createProjet(
                        @Valid @RequestBody ProjetRequest request,
                        Authentication authentication) {

                Utilisateur connecte = trouverConnecte(authentication);

                Equipe equipe = trouverEquipeGerable(
                                request.getEquipeId(), connecte);

                Projet projet = new Projet();

                remplirProjet(projet, request, equipe);

                return ProjetResponse.de(
                                projetRepository.save(projet));
        }

        // Modifier un projet (chef de projet responsable de l'équipe)
        @PutMapping("/{id}")
        @Transactional
        @PreAuthorize("hasRole('CHEF_PROJET')")
        public ProjetResponse updateProjet(
                        @PathVariable Long id,
                        @Valid @RequestBody ProjetRequest request,
                        Authentication authentication) {

                Utilisateur connecte = trouverConnecte(authentication);

                Projet projet = trouverProjetGerable(id, connecte);

                Equipe equipe = trouverEquipeGerable(
                                request.getEquipeId(), connecte);

                remplirProjet(projet, request, equipe);

                return ProjetResponse.de(
                                projetRepository.save(projet));
        }

        // Supprimer un projet (ses tâches sont supprimées avec lui)
        @DeleteMapping("/{id}")
        @Transactional
        @ResponseStatus(HttpStatus.NO_CONTENT)
        @PreAuthorize("hasRole('CHEF_PROJET')")
        public void deleteProjet(
                        @PathVariable Long id,
                        Authentication authentication) {

                Utilisateur connecte = trouverConnecte(authentication);

                Projet projet = trouverProjetGerable(id, connecte);

                projet.getTaches().clear();

                projetRepository.delete(projet);
        }

        // Ajouter une tâche au projet (chef de projet responsable de l'équipe)
        @PostMapping("/{id}/taches")
        @ResponseStatus(HttpStatus.CREATED)
        @Transactional
        @PreAuthorize("hasRole('CHEF_PROJET')")
        public TacheResponse ajouterTache(
                        @PathVariable Long id,
                        @Valid @RequestBody TacheRequest request,
                        Authentication authentication) {

                Utilisateur connecte = trouverConnecte(authentication);

                Projet projet = trouverProjetGerable(id, connecte);

                Tache tache = new Tache();

                tache.setTitre(request.getTitre().trim());
                tache.setDescription(request.getDescription());
                tache.setDateLimite(request.getDateLimite());
                tache.setStatut(request.getStatut() != null
                                ? request.getStatut()
                                : StatutTache.A_FAIRE);
                tache.setPriorite(request.getPriorite() != null
                                ? request.getPriorite()
                                : PrioriteTache.MOYENNE);
                tache.setResponsable(trouverMembreAssignable(
                                request.getResponsableId(), projet));
                tache.setProjet(projet);

                return TacheResponse.de(tacheRepository.save(tache));
        }

        // Rechercher l'utilisateur connecté
        private Utilisateur trouverConnecte(Authentication authentication) {

                return utilisateurRepository
                                .findByEmail(authentication.getName())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.UNAUTHORIZED,
                                                "Utilisateur connecté introuvable"));
        }

        // Rechercher un projet par son identifiant
        private Projet trouverProjet(Long id) {

                return projetRepository.findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Projet introuvable"));
        }

        // Rechercher une équipe par son identifiant
        private Equipe trouverEquipe(Long id) {

                return equipeRepository.findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Équipe introuvable"));
        }

        // L'utilisateur est-il responsable de l'équipe du projet ?
        private boolean estResponsable(Projet projet, Utilisateur utilisateur) {

                Equipe equipe = projet.getEquipe();

                return equipe != null
                                && equipe.getResponsable() != null
                                && equipe.getResponsable().getId()
                                                .equals(utilisateur.getId());
        }

        // Projets visibles par un chef : ceux de ses équipes
        private boolean estVisibleParChef(Projet projet, Utilisateur chef) {
                return estResponsable(projet, chef);
        }

        // Projets visibles par un membre : ceux des équipes où il participe
        private boolean estVisibleParMembre(Projet projet, Utilisateur membre) {

                return projet.getEquipe() != null
                                && projet.getEquipe().getMembres().stream()
                                                .anyMatch(m -> m.getId().equals(membre.getId()));
        }

        // Consulter un projet : autorisé pour tous les rôles selon l'équipe
        private Projet trouverProjetVisible(Long id, Utilisateur connecte) {

                Projet projet = trouverProjet(id);

                boolean visible = connecte.getRole() == com.finitask.enums.Role.ADMINISTRATEUR
                                || (connecte.getRole() == com.finitask.enums.Role.CHEF_PROJET
                                                && estVisibleParChef(projet, connecte))
                                || (connecte.getRole() == com.finitask.enums.Role.MEMBRE
                                                && estVisibleParMembre(projet, connecte));

                if (!visible) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Vous n'avez pas accès à ce projet");
                }

                return projet;
        }

        // Gérer un projet : réservé au responsable de l'équipe du projet
        private Projet trouverProjetGerable(Long id, Utilisateur connecte) {

                Projet projet = trouverProjet(id);

                if (!estResponsable(projet, connecte)) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Seul le responsable de l'équipe du projet peut le gérer");
                }

                return projet;
        }

        // Équipe sur laquelle le chef peut rattacher des projets
        private Equipe trouverEquipeGerable(Long id, Utilisateur connecte) {

                Equipe equipe = trouverEquipe(id);

                boolean estResponsable = equipe.getResponsable() != null
                                && equipe.getResponsable().getId()
                                                .equals(connecte.getId());

                if (!estResponsable) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Vous n'êtes pas le responsable de cette équipe");
                }

                return equipe;
        }

        // Responsable d'une tâche : un membre de l'équipe du projet ou son chef
        private Utilisateur trouverMembreAssignable(
                        Long id, Projet projet) {

                Utilisateur utilisateur = utilisateurRepository
                                .findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Utilisateur introuvable : " + id));

                Equipe equipe = projet.getEquipe();

                boolean dansLEquipe = utilisateur.getId()
                                .equals(equipe.getResponsable().getId())
                                || equipe.getMembres().stream()
                                                .anyMatch(m -> m.getId()
                                                                .equals(utilisateur.getId()));

                if (!dansLEquipe) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Le responsable de la tâche doit faire partie "
                                                        + "de l'équipe du projet");
                }

                return utilisateur;
        }

        // Remplir les informations d'un projet
        private void remplirProjet(Projet projet, ProjetRequest request,
                        Equipe equipe) {

                if (request.getDateDebut() != null
                                && request.getDateLimite() != null
                                && request.getDateLimite().isBefore(request.getDateDebut())) {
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
