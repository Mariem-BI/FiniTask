package com.finitask.dto;

import java.util.List;
import java.util.Map;

import com.finitask.enums.PrioriteTache;
import com.finitask.enums.StatutTache;

public record DashboardResponse(
        long totalProjets,
        long totalTaches,
        long tachesEnRetard,
        int tauxAvancement,
        Map<StatutTache, Long> parStatut,
        Map<PrioriteTache, Long> parPriorite,
        List<ProjetProgression> projets) {
    public record ProjetProgression(Long id, String nom, long total, long terminees, int taux) {
    }
}