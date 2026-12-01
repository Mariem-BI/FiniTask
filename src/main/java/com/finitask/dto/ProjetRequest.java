
package com.finitask.dto;

import java.time.LocalDate;

import com.finitask.enums.StatutProjet;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class ProjetRequest {

    @NotBlank(message = "Le nom est obligatoire")
    private String nom;

    private String description;

    private LocalDate dateDebut;

    private LocalDate dateLimite;

    @NotNull(message = "L'équipe est obligatoire")
    private Long equipeId;

    @NotNull(message = "Le statut est obligatoire")
    private StatutProjet statut;

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public LocalDate getDateDebut() {
        return dateDebut;
    }

    public void setDateDebut(LocalDate dateDebut) {
        this.dateDebut = dateDebut;
    }

    public LocalDate getDateLimite() {
        return dateLimite;
    }

    public void setDateLimite(LocalDate dateLimite) {
        this.dateLimite = dateLimite;
    }

    public Long getEquipeId() {
        return equipeId;
    }

    public void setEquipeId(Long equipeId) {
        this.equipeId = equipeId;
    }

    public StatutProjet getStatut() {
        return statut;
    }

    public void setStatut(StatutProjet statut) {
        this.statut = statut;
    }
}
