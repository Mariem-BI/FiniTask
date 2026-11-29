package com.finitask.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import com.finitask.dto.*;
import com.finitask.entity.*;
import com.finitask.enums.*;
import com.finitask.enums.Role;
import com.finitask.repository.*;

@Service
@Transactional
public class TacheService {

    private final TacheRepository tacheRepository;
    private final ProjetRepository projetRepository;
    private final UtilisateurRepository utilisateurRepository;

    public TacheService(TacheRepository tacheRepository,
            ProjetRepository projetRepository,
            UtilisateurRepository utilisateurRepository) {
        this.tacheRepository = tacheRepository;
        this.projetRepository = projetRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    // ---------- Utilitaires ----------

    // Retrouve l'utilisateur connecté grâce à son e-mail
    private Utilisateur current(String email) {
        return utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
    }

    // Vérifie si l'utilisateur est un simple membre
    private boolean estMembre(Utilisateur u) {
        return u.getRole() == Role.MEMBRE;
    }

    // Bloque l'action si l'utilisateur est un membre
    private void exigerGestionnaire(Utilisateur u) {
        if (estMembre(u)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Action réservée au chef de projet ou à l'administrateur.");
        }
    }

    // Cherche une tâche par son id, sinon erreur 404
    private Tache trouver(Long id) {
        return tacheRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Tâche introuvable."));
    }

    // Un membre ne peut accéder qu'à ses propres tâches
    private void verifierAcces(Utilisateur u, Tache t) {
        if (estMembre(u) && (t.getResponsable() == null
                || !t.getResponsable().getId().equals(u.getId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Cette tâche ne vous est pas attribuée.");
        }
    }

    // Une tâche est en retard si la date limite est passée et qu'elle n'est pas
    // terminée
    private boolean enRetard(Tache t) {
        return t.getDateLimite() != null
                && t.getDateLimite().isBefore(LocalDate.now())
                && t.getStatut() != StatutTache.TERMINEE;
    }

    // Transforme une entité Tache en réponse envoyée au frontend
    private TacheResponse toResponse(Tache t) {
        return TacheResponse.de(t);
    }

    // Copie les données du formulaire dans la tâche
    // Copie les données du formulaire dans la tâche
    private void appliquer(Tache t, TacheRequest req) {
        t.setTitre(req.getTitre().trim());
        t.setDescription(req.getDescription());

        t.setPriorite(req.getPriorite() != null
                ? req.getPriorite()
                : PrioriteTache.MOYENNE);

        t.setStatut(req.getStatut() != null
                ? req.getStatut()
                : StatutTache.A_FAIRE);

        t.setDateLimite(req.getDateLimite());

        t.setProjet(projetRepository.findById(req.getProjetId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Projet introuvable.")));

        t.setResponsable(req.getResponsableId() == null ? null
                : utilisateurRepository.findById(req.getResponsableId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.BAD_REQUEST, "Responsable introuvable.")));
    }
    // ---------- CRUD ----------

    // Liste les tâches avec filtres (un membre ne voit que les siennes)
    @Transactional(readOnly = true)
    public List<TacheResponse> lister(String email, Long projetId, StatutTache statut,
            PrioriteTache priorite, Long responsableId, String q) {
        Utilisateur u = current(email);
        if (estMembre(u)) {
            responsableId = u.getId();
        }
        String recherche = (q == null || q.isBlank()) ? null : q.trim();
        return tacheRepository.rechercher(projetId, statut, priorite, responsableId, recherche)
                .stream().map(this::toResponse).toList();
    }

    // Retourne une tâche par son id
    @Transactional(readOnly = true)
    public TacheResponse obtenir(String email, Long id) {
        Utilisateur u = current(email);
        Tache t = trouver(id);
        verifierAcces(u, t);
        return toResponse(t);
    }

    // Crée une nouvelle tâche (admin ou chef de projet)
    public TacheResponse creer(String email, TacheRequest req) {
        exigerGestionnaire(current(email));
        Tache t = new Tache();
        appliquer(t, req);
        return toResponse(tacheRepository.save(t));
    }

    // Modifie une tâche existante (admin ou chef de projet)
    public TacheResponse modifier(String email, Long id, TacheRequest req) {
        exigerGestionnaire(current(email));
        Tache t = trouver(id);
        appliquer(t, req);
        return toResponse(tacheRepository.save(t));
    }

    // Change uniquement le statut (autorisé aussi pour le membre responsable)
    public TacheResponse changerStatut(String email, Long id, StatutTache statut) {
        Utilisateur u = current(email);
        Tache t = trouver(id);
        verifierAcces(u, t);
        t.setStatut(statut);
        return toResponse(tacheRepository.save(t));
    }

    // Supprime une tâche (admin ou chef de projet)
    public void supprimer(String email, Long id) {
        exigerGestionnaire(current(email));
        tacheRepository.delete(trouver(id));
    }

    // Donne les listes de projets et d'utilisateurs pour les formulaires
    @Transactional(readOnly = true)
    public OptionsResponse options(String email) {
        exigerGestionnaire(current(email));
        var projets = projetRepository.findAll().stream()
                .map(p -> new OptionsResponse.Option(p.getId(), p.getNom())).toList();
        var users = utilisateurRepository.findAll().stream()
                .map(x -> new OptionsResponse.Option(x.getId(), x.getPrenom() + " " + x.getNom())).toList();
        return new OptionsResponse(projets, users);
    }
}
