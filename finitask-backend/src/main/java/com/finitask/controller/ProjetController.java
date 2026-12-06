
package com.finitask.controller;

import com.finitask.dto.ProjetRequest;
import com.finitask.dto.ProjetResponse;
import com.finitask.dto.TacheRequest;
import com.finitask.dto.TacheResponse;
import com.finitask.service.ProjetService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projets")
public class ProjetController {

        private final ProjetService projetService;

        public ProjetController(ProjetService projetService) {
                this.projetService = projetService;
        }

        // Liste des projets accessibles
        @GetMapping
        public List<ProjetResponse> getProjets(
                        Authentication authentication) {

                return projetService.getProjets(authentication.getName());
        }

        // Détails d'un projet
        @GetMapping("/{id}")
        public ProjetResponse getProjet(
                        @PathVariable Long id,
                        Authentication authentication) {

                return projetService.getProjet(id, authentication.getName());
        }

        // Tâches d'un projet
        @GetMapping("/{id}/taches")
        public List<TacheResponse> getTaches(
                        @PathVariable Long id,
                        Authentication authentication) {

                return projetService.getTaches(id, authentication.getName());
        }

        // Créer un projet
        @PostMapping
        @ResponseStatus(HttpStatus.CREATED)
        @PreAuthorize("hasRole('CHEF_PROJET')")
        public ProjetResponse createProjet(
                        @Valid @RequestBody ProjetRequest request,
                        Authentication authentication) {

                return projetService.createProjet(
                                request, authentication.getName());
        }

        // Modifier un projet
        @PutMapping("/{id}")
        @PreAuthorize("hasRole('CHEF_PROJET')")
        public ProjetResponse updateProjet(
                        @PathVariable Long id,
                        @Valid @RequestBody ProjetRequest request,
                        Authentication authentication) {

                return projetService.updateProjet(
                                id, request, authentication.getName());
        }

        // Supprimer un projet
        @DeleteMapping("/{id}")
        @ResponseStatus(HttpStatus.NO_CONTENT)
        @PreAuthorize("hasRole('CHEF_PROJET')")
        public void deleteProjet(
                        @PathVariable Long id,
                        Authentication authentication) {

                projetService.deleteProjet(id, authentication.getName());
        }

        // Ajouter une tâche
        @PostMapping("/{id}/taches")
        @ResponseStatus(HttpStatus.CREATED)
        @PreAuthorize("hasRole('CHEF_PROJET')")
        public TacheResponse ajouterTache(
                        @PathVariable Long id,
                        @Valid @RequestBody TacheRequest request,
                        Authentication authentication) {

                return projetService.ajouterTache(
                                id, request, authentication.getName());
        }
}
