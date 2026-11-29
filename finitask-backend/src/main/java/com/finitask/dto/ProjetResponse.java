
package com.finitask.dto;

import java.time.LocalDate;

import com.finitask.enums.StatutProjet;

// Résumé d'un projet, utilisé pour afficher les projets d'une équipe.
public record ProjetResponse(
    Long id,
    String nom,
    String description,
    StatutProjet statut,
    LocalDate dateLimite
) {}
