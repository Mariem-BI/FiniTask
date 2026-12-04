package com.finitask.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.finitask.enums.Role;
import com.finitask.enums.StatutProjet;

public record DashboardResponse(
        long totalUtilisateurs,
        Map<Role, Long> utilisateursParRole,
        long totalEquipes,
        long totalProjets,
        Map<StatutProjet, Long> projetsParStatut,
        List<ProjetSuivi> projets) {

    public record ProjetSuivi(
            Long id, String nom, String equipe, StatutProjet statut,
            LocalDate dateLimite, Long joursRestants,
            long totalTaches, long tachesTerminees, int taux,
            long tachesEnRetard, boolean enRetard) {
    }
}