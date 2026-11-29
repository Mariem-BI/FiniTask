package com.finitask.controller;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.*;

import org.springframework.http.HttpStatus;

import com.finitask.dto.*;
import com.finitask.enums.*;
import com.finitask.service.*;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class TacheController {

    private final TacheService service;

    public TacheController(TacheService service) {
        this.service = service;
    }

    @GetMapping("/tasks")
    public List<TacheResponse> lister(Authentication auth,
            @RequestParam(required = false) Long projetId,
            @RequestParam(required = false) StatutTache statut,
            @RequestParam(required = false) PrioriteTache priorite,
            @RequestParam(required = false) Long responsableId,
            @RequestParam(required = false) String q) {
        return service.lister(auth.getName(), projetId, statut, priorite, responsableId, q);
    }

    @GetMapping("/tasks/options")
    public OptionsResponse options(Authentication auth) {
        return service.options(auth.getName());
    }

    @GetMapping("/tasks/{id}")
    public TacheResponse obtenir(Authentication auth, @PathVariable Long id) {
        return service.obtenir(auth.getName(), id);
    }

    @PostMapping("/tasks")
    @ResponseStatus(HttpStatus.CREATED)
    public TacheResponse creer(Authentication auth, @Valid @RequestBody TacheRequest req) {
        return service.creer(auth.getName(), req);
    }

    @PutMapping("/tasks/{id}")
    public TacheResponse modifier(Authentication auth, @PathVariable Long id, @Valid @RequestBody TacheRequest req) {
        return service.modifier(auth.getName(), id, req);
    }

    @PatchMapping("/tasks/{id}/status")
    public TacheResponse statut(Authentication auth, @PathVariable Long id, @Valid @RequestBody StatutRequest req) {
        return service.changerStatut(auth.getName(), id, req.statut());
    }

    @DeleteMapping("/tasks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(Authentication auth, @PathVariable Long id) {
        service.supprimer(auth.getName(), id);
    }
}