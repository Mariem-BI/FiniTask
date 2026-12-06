
package com.finitask.dto;

import java.time.LocalDate;
import java.util.List;

import com.finitask.entity.Equipe;
import com.finitask.entity.Projet;
import com.finitask.entity.Tache;
import com.finitask.enums.StatutProjet;
import com.finitask.enums.StatutTache;

// Résumé d'un projet, utilisé pour les listes et les détails.
public record ProjetResponse(
        Long id,
        String nom,
        String description,
        LocalDate dateDebut,
        LocalDate dateLimite,
        StatutProjet statut,
        Long equipeId,
        String equipeNom,
        String chefDeProjet,
        int progression) {
    // Convertit un projet en réponse JSON
    public static ProjetResponse de(Projet projet) {

        Equipe equipe = projet.getEquipe();

        String chef = "Non défini";

        if (equipe != null && equipe.getResponsable() != null) {
            chef = equipe.getResponsable().getPrenom()
                    + " " + equipe.getResponsable().getNom();
        }

        return new ProjetResponse(
                projet.getId(),
                projet.getNom(),
                projet.getDescription(),
                projet.getDateDebut(),
                projet.getDateLimite(),
                projet.getStatut(),
                equipe == null ? null : equipe.getId(),
                equipe == null ? null : equipe.getNom(),
                chef,
                calculerProgression(projet));
    }

    // Avancement : pourcentage de tâches terminées du projet
    static int calculerProgression(Projet projet) {

        List<Tache> taches = projet.getTaches();

        if (taches.isEmpty()) {
            return 0;
        }

        long terminees = taches.stream()
                .filter(t -> t.getStatut() == StatutTache.TERMINEE)
                .count();

        return (int) Math.round(terminees * 100.0 / taches.size());
    }
}
