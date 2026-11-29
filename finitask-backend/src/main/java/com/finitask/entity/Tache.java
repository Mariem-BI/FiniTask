package com.finitask.entity;

import java.time.LocalDate;

import com.finitask.enums.*;

import jakarta.persistence.*;

@Entity
public class Tache {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String titre;

    @Column(length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PrioriteTache priorite = PrioriteTache.MOYENNE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutTache statut = StatutTache.A_FAIRE;

    private LocalDate dateLimite;

    public Long getId() {
        return id;
    }

    public String getTitre() {
        return titre;
    }

    public String getDescription() {
        return description;
    }

    public PrioriteTache getPriorite() {
        return priorite;
    }

    public StatutTache getStatut() {
        return statut;
    }

    public LocalDate getDateLimite() {
        return dateLimite;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setPriorite(PrioriteTache priorite) {
        this.priorite = priorite;
    }

    public void setStatut(StatutTache statut) {
        this.statut = statut;
    }

    public void setDateLimite(LocalDate dateLimite) {
        this.dateLimite = dateLimite;
    }

    @ManyToOne(optional = false)
    private Projet projet;

    @ManyToOne
    private Utilisateur responsable; // 0..1

    public Projet getProjet() {
        return projet;
    }

    public void setProjet(Projet projet) {
        this.projet = projet;
    }

    public Utilisateur getResponsable() {
        return responsable;
    }

    public void setResponsable(Utilisateur responsable) {
        this.responsable = responsable;
    }

}
