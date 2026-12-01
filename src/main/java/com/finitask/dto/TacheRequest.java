
package com.finitask.dto;

import java.time.LocalDate;

import com.finitask.enums.PrioriteTache;
import com.finitask.enums.StatutTache;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class TacheRequest {

        @NotBlank(message = "Le titre de la tâche est obligatoire")
        private String titre;

        private String description;

        @NotNull(message = "Le responsable de la tâche est obligatoire")
        private Long responsableId;

        private PrioriteTache priorite;

        private StatutTache statut;

        private LocalDate dateLimite;

        private Long projetId;

        public Long getProjetId() {
                return projetId;
        }

        public void setProjetId(Long projetId) {
                this.projetId = projetId;
        }

        public String getTitre() {
                return titre;
        }

        public void setTitre(String titre) {
                this.titre = titre;
        }

        public String getDescription() {
                return description;
        }

        public void setDescription(String description) {
                this.description = description;
        }

        public Long getResponsableId() {
                return responsableId;
        }

        public void setResponsableId(Long responsableId) {
                this.responsableId = responsableId;
        }

        public PrioriteTache getPriorite() {
                return priorite;
        }

        public void setPriorite(PrioriteTache priorite) {
                this.priorite = priorite;
        }

        public StatutTache getStatut() {
                return statut;
        }

        public void setStatut(StatutTache statut) {
                this.statut = statut;
        }

        public LocalDate getDateLimite() {
                return dateLimite;
        }

        public void setDateLimite(LocalDate dateLimite) {
                this.dateLimite = dateLimite;
        }
}
