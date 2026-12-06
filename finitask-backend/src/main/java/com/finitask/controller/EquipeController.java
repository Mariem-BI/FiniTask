
package com.finitask.controller;

import com.finitask.dto.EquipeResponse;
import com.finitask.dto.ProjetResponse;
import com.finitask.dto.UtilisateurResponse;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import com.finitask.dto.EquipeRequest;

import com.finitask.service.EquipeService;

@RestController
@RequestMapping("/api/equipes")
@PreAuthorize("hasRole('ADMINISTRATEUR') or hasRole('CHEF_PROJET')")
public class EquipeController {

        private final EquipeService equipeService;

        public EquipeController(EquipeService equipeService) {
                this.equipeService = equipeService;
        }

        // Afficher les équipes accessibles
        @GetMapping
        public List<EquipeResponse> getAllEquipes(
                        Authentication authentication) {

                return equipeService.getAllEquipes(authentication.getName());
        }

        // Consulter une équipe
        @GetMapping("/{id}")
        @Transactional(readOnly = true)
        public EquipeResponse getEquipe(
                        @PathVariable Long id,
                        Authentication authentication) {

                return equipeService.getEquipe(id, authentication.getName());
        }

        // Lister les projets d'une équipe
        @GetMapping("/{id}/projets")
        public List<ProjetResponse> getProjets(
                        @PathVariable Long id,
                        Authentication authentication) {

                return equipeService.getProjets(id, authentication.getName());
        }

        // Employés et chefs proposés dans le formulaire
        @GetMapping("/employes")
        public List<UtilisateurResponse> getEmployes() {

                return equipeService.getEmployes();
        }

        // Ajouter une équipe
        @PostMapping
        @ResponseStatus(HttpStatus.CREATED)
        @Transactional
        public EquipeResponse createEquipe(
                        @Valid @RequestBody EquipeRequest request,
                        Authentication authentication) {

                return equipeService.createEquipe(
                                request, authentication.getName());
        }

        // Modifier une équipe
        @PutMapping("/{id}")
        @Transactional
        public EquipeResponse updateEquipe(
                        @PathVariable Long id,
                        @Valid @RequestBody EquipeRequest request,
                        Authentication authentication) {

                return equipeService.updateEquipe(
                                id, request, authentication.getName());
        }

        // Ajouter un membre
        @PutMapping("/{id}/membres/{utilisateurId}")
        public EquipeResponse ajouterMembre(
                        @PathVariable Long id,
                        @PathVariable Long utilisateurId,
                        Authentication authentication) {

                return equipeService.ajouterMembre(
                                id, utilisateurId, authentication.getName());
        }

        // Retirer un membre
        @DeleteMapping("/{id}/membres/{utilisateurId}")
        public EquipeResponse retirerMembre(
                        @PathVariable Long id,
                        @PathVariable Long utilisateurId,
                        Authentication authentication) {

                return equipeService.retirerMembre(
                                id, utilisateurId, authentication.getName());
        }

        // Supprimer une équipe
        @DeleteMapping("/{id}")
        @Transactional
        @ResponseStatus(HttpStatus.NO_CONTENT)
        public void deleteEquipe(
                        @PathVariable Long id,
                        Authentication authentication) {

                equipeService.deleteEquipe(id, authentication.getName());
        }
}
