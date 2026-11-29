
package com.finitask.controller;

import com.finitask.dto.EquipeRequest;
import com.finitask.dto.EquipeResponse;
import com.finitask.dto.ProjetResponse;
import com.finitask.dto.UtilisateurResponse;
import com.finitask.entity.Equipe;
import com.finitask.entity.Projet;
import com.finitask.entity.Role;
import com.finitask.entity.Utilisateur;
import com.finitask.repository.EquipeRepository;
import com.finitask.repository.ProjetRepository;
import com.finitask.repository.UtilisateurRepository;

import jakarta.validation.Valid;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;

// Règle d'accès :
// - l'administrateur gère toutes les équipes ;
// - un chef de projet gère uniquement les équipes dont il est le responsable.
@RestController
@RequestMapping("/api/equipes")
@PreAuthorize("hasRole('ADMINISTRATEUR') or hasRole('CHEF_PROJET')")
public class EquipeController {

    private final EquipeRepository equipeRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final ProjetRepository projetRepository;

    public EquipeController(EquipeRepository equipeRepository,
                            UtilisateurRepository utilisateurRepository,
                            ProjetRepository projetRepository) {
        this.equipeRepository = equipeRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.projetRepository = projetRepository;
    }

    // Afficher les équipes accessibles :
    // toutes pour l'administrateur, les siennes pour un chef de projet
    @GetMapping
    @Transactional(readOnly = true)
    public List<EquipeResponse> getAllEquipes(
            Authentication authentication) {

        Utilisateur connecte = trouverConnecte(authentication);

        Sort tri = Sort.by("nom");

        List<Equipe> equipes = estAdministrateur(connecte)
                ? equipeRepository.findAll(tri)
                : equipeRepository.findByResponsableId(
                        connecte.getId(), tri);

        return equipes.stream()
                .map(this::convertirEnEquipeResponse)
                .toList();
    }

    // Consulter une équipe
    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public EquipeResponse getEquipe(
            @PathVariable Long id,
            Authentication authentication) {

        Utilisateur connecte = trouverConnecte(authentication);

        return convertirEnEquipeResponse(
                trouverEquipeAccessible(id, connecte)
        );
    }

    // Lister les projets associés à une équipe
    @GetMapping("/{id}/projets")
    @Transactional(readOnly = true)
    public List<ProjetResponse> getProjets(
            @PathVariable Long id,
            Authentication authentication) {

        Utilisateur connecte = trouverConnecte(authentication);

        trouverEquipeAccessible(id, connecte);

        return projetRepository.findByEquipeId(id)
                .stream()
                .map(this::convertirEnProjetResponse)
                .toList();
    }

    // Employés et chefs de projet proposés dans le formulaire
    @GetMapping("/employes")
    @Transactional(readOnly = true)
    public List<UtilisateurResponse> getEmployes() {

        return utilisateurRepository.findAll()
                .stream()
                .filter(u -> u.getRole() == Role.MEMBRE
                        || u.getRole() == Role.CHEF_PROJET)
                .map(this::convertirEnUtilisateurResponse)
                .toList();
    }

    // Ajouter une équipe
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public EquipeResponse createEquipe(
            @Valid @RequestBody EquipeRequest request,
            Authentication authentication) {

        Utilisateur connecte = trouverConnecte(authentication);

        Equipe equipe = new Equipe();

        remplirEquipe(equipe, request, connecte);

        Equipe saved = equipeRepository.save(equipe);

        return convertirEnEquipeResponse(saved);
    }

    // Modifier une équipe
    @PutMapping("/{id}")
    @Transactional
    public EquipeResponse updateEquipe(
            @PathVariable Long id,
            @Valid @RequestBody EquipeRequest request,
            Authentication authentication) {

        Utilisateur connecte = trouverConnecte(authentication);

        Equipe equipe = trouverEquipeAccessible(id, connecte);

        remplirEquipe(equipe, request, connecte);

        Equipe updated = equipeRepository.save(equipe);

        return convertirEnEquipeResponse(updated);
    }

    // Ajouter un membre à une équipe
    @PutMapping("/{id}/membres/{utilisateurId}")
    @Transactional
    public EquipeResponse ajouterMembre(
            @PathVariable Long id,
            @PathVariable Long utilisateurId,
            Authentication authentication) {

        Utilisateur connecte = trouverConnecte(authentication);

        Equipe equipe = trouverEquipeAccessible(id, connecte);

        equipe.getMembres().add(
                trouverUtilisateurAvecRole(
                        utilisateurId,
                        Role.MEMBRE,
                        "Les membres doivent avoir le rôle MEMBRE"
                )
        );

        return convertirEnEquipeResponse(
                equipeRepository.save(equipe)
        );
    }

    // Retirer un membre d'une équipe
    @DeleteMapping("/{id}/membres/{utilisateurId}")
    @Transactional
    public EquipeResponse retirerMembre(
            @PathVariable Long id,
            @PathVariable Long utilisateurId,
            Authentication authentication) {

        Utilisateur connecte = trouverConnecte(authentication);

        Equipe equipe = trouverEquipeAccessible(id, connecte);

        equipe.getMembres().removeIf(
                membre -> membre.getId().equals(utilisateurId)
        );

        return convertirEnEquipeResponse(
                equipeRepository.save(equipe)
        );
    }

    // Supprimer une équipe
    @DeleteMapping("/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteEquipe(
            @PathVariable Long id,
            Authentication authentication) {

        Utilisateur connecte = trouverConnecte(authentication);

        Equipe equipe = trouverEquipeAccessible(id, connecte);

        // Une équipe associée à des projets ne peut pas être supprimée
        if (projetRepository.existsByEquipeId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Impossible de supprimer cette équipe "
                            + "car elle est associée à des projets"
            );
        }

        equipe.getMembres().clear();

        equipeRepository.delete(equipe);
    }

    // Rechercher un utilisateur et vérifier qu'il a le rôle attendu
    private Utilisateur trouverUtilisateurAvecRole(
            Long id, Role role, String messageRole) {

        Utilisateur utilisateur = utilisateurRepository
                .findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Utilisateur introuvable : " + id
                        )
                );

        if (utilisateur.getRole() != role) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    messageRole
                );
        }

        return utilisateur;
    }

    // Rechercher l'utilisateur connecté
    private Utilisateur trouverConnecte(Authentication authentication) {

        return utilisateurRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Utilisateur connecté introuvable"
                        )
                );
    }

    // Rechercher une équipe par son identifiant
    private Equipe trouverEquipe(Long id) {

        return equipeRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Équipe introuvable"
                        )
                );
    }

    // Rechercher une équipe et vérifier que l'utilisateur
    // connecté a le droit de la gérer
    private Equipe trouverEquipeAccessible(
            Long id, Utilisateur connecte) {

        Equipe equipe = trouverEquipe(id);

        boolean estResponsable = equipe.getResponsable() != null
                && equipe.getResponsable().getId()
                        .equals(connecte.getId());

        if (!estAdministrateur(connecte) && !estResponsable) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Seul le responsable de cette équipe peut la gérer"
            );
        }

        return equipe;
    }

    private boolean estAdministrateur(Utilisateur utilisateur) {
        return utilisateur.getRole() == Role.ADMINISTRATEUR;
    }

    // Remplir les informations d'une équipe
    private void remplirEquipe(Equipe equipe, EquipeRequest request,
                               Utilisateur connecte) {

        equipe.setNom(request.getNom().trim());
        equipe.setDescription(request.getDescription());

        // Responsable : l'administrateur désigne un chef de projet,
        // un chef de projet est toujours le responsable de son équipe
        Utilisateur responsable = connecte;

        if (estAdministrateur(connecte)) {
            responsable = trouverUtilisateurAvecRole(
                    request.getResponsableId(),
                    Role.CHEF_PROJET,
                    "Le responsable doit être un chef de projet"
            );
        }
        equipe.setResponsable(responsable);

        // Membres : la liste reçue remplace l'ancienne
        equipe.getMembres().clear();

        if (request.getMembresIds() != null) {

            for (Long membreId : request.getMembresIds()) {
                equipe.getMembres().add(
                        trouverUtilisateurAvecRole(
                                membreId,
                                Role.MEMBRE,
                                "Les membres doivent avoir le rôle MEMBRE"
                        )
                );
            }
        }
    }

    // Convertir une équipe en réponse JSON
    private EquipeResponse convertirEnEquipeResponse(Equipe equipe) {

        Utilisateur responsable = equipe.getResponsable();

        String nomResponsable = "Non défini";

        if (responsable != null) {
            nomResponsable = responsable.getPrenom()
                    + " " + responsable.getNom();
        }

        // Membres triés par nom puis prénom
        List<UtilisateurResponse> membres = equipe.getMembres()
                .stream()
                .sorted(Comparator
                        .comparing(Utilisateur::getNom)
                        .thenComparing(Utilisateur::getPrenom))
                .map(this::convertirEnUtilisateurResponse)
                .toList();

        return new EquipeResponse(
                equipe.getId(),
                equipe.getNom(),
                equipe.getDescription(),
                equipe.getDateCreation(),
                responsable == null ? null : responsable.getId(),
                nomResponsable,
                membres
        );
    }

    // Convertir un projet en réponse JSON
    private ProjetResponse convertirEnProjetResponse(Projet projet) {

        return new ProjetResponse(
                projet.getId(),
                projet.getNom(),
                projet.getDescription(),
                projet.getStatut(),
                projet.getDateLimite()
        );
    }

    // Convertir un utilisateur en réponse JSON (sans mot de passe)
    private UtilisateurResponse convertirEnUtilisateurResponse(
            Utilisateur utilisateur) {

        return new UtilisateurResponse(
                utilisateur.getId(),
                utilisateur.getNom(),
                utilisateur.getPrenom(),
                utilisateur.getEmail(),
                utilisateur.getRole()
        );
    }
}
