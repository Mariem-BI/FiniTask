
package com.finitask.dto;

import java.time.LocalDate;

import com.finitask.entity.Tache;
import com.finitask.enums.PrioriteTache;
import com.finitask.enums.StatutTache;

public record TacheResponse(
        Long id,
        String titre,
        String description,
        String responsable,
        PrioriteTache priorite,
        StatutTache statut,
        LocalDate dateLimite) {
    // Convertit une tâche en réponse JSON
    public static TacheResponse de(Tache tache) {

        String responsable = "Non définie";

        if (tache.getResponsable() != null) {
            responsable = tache.getResponsable().getPrenom()
                    + " " + tache.getResponsable().getNom();
        }

        return new TacheResponse(
                tache.getId(),
                tache.getTitre(),
                tache.getDescription(),
                responsable,
                tache.getPriorite(),
                tache.getStatut(),
                tache.getDateLimite());
    }
}
