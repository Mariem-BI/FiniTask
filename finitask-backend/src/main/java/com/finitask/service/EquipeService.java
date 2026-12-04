
package com.finitask.service;

import com.finitask.dto.EquipeRequest;
import com.finitask.dto.EquipeResponse;
import com.finitask.dto.ProjetResponse;
import com.finitask.dto.UtilisateurResponse;

import com.finitask.entity.Equipe;
import com.finitask.enums.Role;
import com.finitask.entity.Utilisateur;

import com.finitask.repository.EquipeRepository;
import com.finitask.repository.ProjetRepository;
import com.finitask.repository.UtilisateurRepository;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;

@Service
public class EquipeService {

    private final EquipeRepository equipeRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final ProjetRepository projetRepository;

    public EquipeService(
            EquipeRepository equipeRepository,
            UtilisateurRepository utilisateurRepository,
            ProjetRepository projetRepository) {

        this.equipeRepository = equipeRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.projetRepository = projetRepository;
    }

    // =====================================
    // CONSULTATION DES EQUIPES
    // =====================================

    // Afficher les équipes accessibles
    @Transactional(readOnly = true)
    public List<EquipeResponse> getAllEquipes(String email) {

        Utilisateur connecte = trouverConnecte(email);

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
    @Transactional(readOnly = true)
    public EquipeResponse getEquipe(Long id, String email) {

        Utilisateur connecte = trouverConnecte(email);

        return convertirEnEquipeResponse(
                trouverEquipeAccessible(id, connecte));
    }

    // Lister les projets d'une équipe
    @Transactional(readOnly = true)
    public List<ProjetResponse> getProjets(Long id, String email) {

        Utilisateur connecte = trouverConnecte(email);

        trouverEquipeAccessible(id, connecte);

        return projetRepository.findByEquipeId(id)
                .stream()
                .map(ProjetResponse::de)
                .toList();
    }

    // Employés et chefs de projet proposés dans le formulaire
    @Transactional(readOnly = true)
    public List<UtilisateurResponse> getEmployes() {

        return utilisateurRepository.findAll()
                .stream()
                .filter(u -> u.getRole() == Role.MEMBRE
                        || u.getRole() == Role.CHEF_PROJET)
                .map(this::convertirEnUtilisateurResponse)
                .toList();
    }

    // =====================================
    // GESTION DES EQUIPES
    // =====================================

    // Ajouter une équipe
    @Transactional
    public EquipeResponse createEquipe(
            EquipeRequest request, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Equipe equipe = new Equipe();

        remplirEquipe(equipe, request, connecte);

        Equipe saved = equipeRepository.save(equipe);

        return convertirEnEquipeResponse(saved);
    }

    // Modifier une équipe
    @Transactional
    public EquipeResponse updateEquipe(
            Long id, EquipeRequest request, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Equipe equipe = trouverEquipeAccessible(id, connecte);

        remplirEquipe(equipe, request, connecte);

        Equipe updated = equipeRepository.save(equipe);

        return convertirEnEquipeResponse(updated);
    }

    // Ajouter un membre à une équipe
    @Transactional
    public EquipeResponse ajouterMembre(
            Long id, Long utilisateurId, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Equipe equipe = trouverEquipeAccessible(id, connecte);

        equipe.getMembres().add(
                trouverUtilisateurAvecRole(
                        utilisateurId,
                        Role.MEMBRE,
                        "Les membres doivent avoir le rôle MEMBRE")
        );

        return convertirEnEquipeResponse(
                equipeRepository.save(equipe));
    }

    // Retirer un membre d'une équipe
    @Transactional
    public EquipeResponse retirerMembre(
            Long id, Long utilisateurId, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Equipe equipe = trouverEquipeAccessible(id, connecte);

        equipe.getMembres().removeIf(
                membre -> membre.getId().equals(utilisateurId)
        );

        return convertirEnEquipeResponse(
                equipeRepository.save(equipe));
    }

    // Supprimer une équipe
    @Transactional
    public void deleteEquipe(Long id, String email) {

        Utilisateur connecte = trouverConnecte(email);

        Equipe equipe = trouverEquipeAccessible(id, connecte);

        // Une équipe associée à des projets ne peut pas être supprimée
        if (projetRepository.existsByEquipeId(id)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Impossible de supprimer cette équipe "
                            + "car elle est associée à des projets");
        }

        equipe.getMembres().clear();

        equipeRepository.delete(equipe);
    }

    // =====================================
    // METHODES UTILITAIRES
    // =====================================

    // Rechercher un utilisateur et vérifier son rôle
    private Utilisateur trouverUtilisateurAvecRole(
            Long id, Role role, String messageRole) {

        Utilisateur utilisateur = utilisateurRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Utilisateur introuvable : " + id));

        if (utilisateur.getRole() != role) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    messageRole);
        }

        return utilisateur;
    }

    // Rechercher l'utilisateur connecté
    private Utilisateur trouverConnecte(String email) {

        return utilisateurRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Utilisateur connecté introuvable"));
    }

    // Rechercher une équipe par son identifiant
    private Equipe trouverEquipe(Long id) {

        return equipeRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Équipe introuvable"));
    }

    // Vérifier si l'utilisateur peut accéder à l'équipe
    private Equipe trouverEquipeAccessible(
            Long id, Utilisateur connecte) {

        Equipe equipe = trouverEquipe(id);

        boolean estResponsable = equipe.getResponsable() != null
                && equipe.getResponsable().getId()
                .equals(connecte.getId());

        if (!estAdministrateur(connecte) && !estResponsable) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Seul le responsable de cette équipe peut la gérer");
        }

        return equipe;
    }

    // Vérifier si l'utilisateur est administrateur
    private boolean estAdministrateur(Utilisateur utilisateur) {

        return utilisateur.getRole() == Role.ADMINISTRATEUR;
    }

    // Remplir les informations d'une équipe
    private void remplirEquipe(
            Equipe equipe,
            EquipeRequest request,
            Utilisateur connecte) {

        equipe.setNom(request.getNom().trim());
        equipe.setDescription(request.getDescription());

        // L'administrateur choisit le chef responsable.
        // Le chef connecté devient responsable de son équipe.
        Utilisateur responsable = connecte;

        if (estAdministrateur(connecte)) {

            responsable = trouverUtilisateurAvecRole(
                    request.getResponsableId(),
                    Role.CHEF_PROJET,
                    "Le responsable doit être un chef de projet");
        }

        equipe.setResponsable(responsable);

        // Remplacer la liste des membres
        equipe.getMembres().clear();

        if (request.getMembresIds() != null) {

            for (Long membreId : request.getMembresIds()) {

                equipe.getMembres().add(
                        trouverUtilisateurAvecRole(
                                membreId,
                                Role.MEMBRE,
                                "Les membres doivent avoir le rôle MEMBRE")
                );
            }
        }
    }

    // =====================================
    // CONVERSION DES DTO
    // =====================================

    // Convertir une équipe en EquipeResponse
    private EquipeResponse convertirEnEquipeResponse(Equipe equipe) {

        Utilisateur responsable = equipe.getResponsable();

        String nomResponsable = "Non défini";

        if (responsable != null) {
            nomResponsable = responsable.getPrenom()
                    + " " + responsable.getNom();
        }

        // Trier les membres par nom puis prénom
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

    // Convertir un utilisateur en UtilisateurResponse
    // Sans exposer le mot de passe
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
