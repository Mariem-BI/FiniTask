package com.finitask.dto;

import java.time.LocalDate;

import com.finitask.entity.Projet;
import com.finitask.entity.Tache;
import com.finitask.entity.Utilisateur;
import com.finitask.enums.PrioriteTache;
import com.finitask.enums.StatutTache;

public record TacheResponse(
        Long id,
        String titre,
        String description,
        String responsable, // conservé pour projects.js (ancien champ)
        Long responsableId, // utilisé par tasks.js
        String responsableNom, // utilisé par tasks.js
        Long projetId, // utilisé par tasks.js
        String projetNom, // utilisé par tasks.js
        PrioriteTache priorite,
        StatutTache statut,
        LocalDate dateLimite,
        boolean enRetard) {

    // Convertit une tâche en réponse JSON
    public static TacheResponse de(Tache tache) {

        Utilisateur resp = tache.getResponsable();
        Projet projet = tache.getProjet();

        String responsableNom = null;

        if (resp != null) {
            responsableNom = resp.getPrenom() + " " + resp.getNom();
        }

        // Une tâche est en retard si sa date limite est dépassée
        // et qu'elle n'est pas terminée
        boolean enRetard = tache.getDateLimite() != null
                && tache.getDateLimite().isBefore(LocalDate.now())
                && tache.getStatut() != StatutTache.TERMINEE;

        return new TacheResponse(
                tache.getId(),
                tache.getTitre(),
                tache.getDescription(),
                responsableNom == null ? "Non définie" : responsableNom,
                resp == null ? null : resp.getId(),
                responsableNom,
                projet == null ? null : projet.getId(),
                projet == null ? null : projet.getNom(),
                tache.getPriorite(),
                tache.getStatut(),
                tache.getDateLimite(),
                enRetard);
    }
}