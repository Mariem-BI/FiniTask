package com.finitask.dto;

import java.util.List;
import java.util.Map;

import com.finitask.enums.PrioriteTache;
import com.finitask.enums.Role;
import com.finitask.enums.StatutProjet;
import com.finitask.enums.StatutTache;

// Tableau de bord de l'administrateur
public record DashboardResponse(
        long totalUtilisateurs,
        Map<Role, Long> utilisateursParRole,
        long totalEquipes,
        long totalProjets,
        Map<StatutProjet, Long> projetsParStatut,
        long totalTaches,
        long tachesEnRetard,
        Map<StatutTache, Long> tachesParStatut,
        Map<PrioriteTache, Long> tachesParPriorite) {

    // Tableau de bord du chef de projet
    public record Chef(
            long totalEquipes,
            long totalProjets,
            long totalTaches,
            long tachesEnRetard,
            Map<StatutProjet, Long> projetsParStatut,
            Map<StatutTache, Long> tachesParStatut,
            Map<PrioriteTache, Long> tachesParPriorite,
            List<ProjetChef> projets) {
    }

    public record ProjetChef(
            Long id, String nom, String equipe, StatutProjet statut,
            long totalTaches, long tachesTerminees, long tachesEnRetard) {
    }

    // Tableau de bord du membre
    public record Membre(
            long totalTaches,
            long tachesEnRetard,
            Map<StatutTache, Long> tachesParStatut,
            List<ProjetMembre> projets) {
    }

    public record ProjetMembre(
            Long id, String nom, long totalTaches,
            Map<StatutTache, Long> tachesParStatut) {
    }
}