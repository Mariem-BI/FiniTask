
package com.finitask.dto;

import java.time.LocalDate;
import java.util.List;

public class EquipeResponse {

    private Long id;
    private String nom;
    private String description;
    private LocalDate dateCreation;

    // Identifiant et nom complet du responsable de l'équipe
    private Long responsableId;
    private String responsable;

    private List<UtilisateurResponse> membres;

    public EquipeResponse(Long id, String nom, String description,
            LocalDate dateCreation, Long responsableId,
            String responsable,
            List<UtilisateurResponse> membres) {
        this.id = id;
        this.nom = nom;
        this.description = description;
        this.dateCreation = dateCreation;
        this.responsableId = responsableId;
        this.responsable = responsable;
        this.membres = membres;
    }

    public Long getId() {
        return id;
    }

    public String getNom() {
        return nom;
    }

    public String getDescription() {
        return description;
    }

    public LocalDate getDateCreation() {
        return dateCreation;
    }

    public Long getResponsableId() {
        return responsableId;
    }

    public String getResponsable() {
        return responsable;
    }

    public List<UtilisateurResponse> getMembres() {
        return membres;
    }
}
