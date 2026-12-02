package com.finitask.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.finitask.dto.DashboardResponse;
import com.finitask.service.DashboardService;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    // Retourne les statistiques du tableau de bord (administrateur seulement)
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @GetMapping("/dashboard")
    public DashboardResponse dashboard(Authentication auth) {
        return service.dashboard(auth.getName());
    }
}