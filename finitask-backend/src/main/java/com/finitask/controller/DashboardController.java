package com.finitask.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.finitask.dto.DashboardResponse;
import com.finitask.service.DashboardService;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @GetMapping
    public DashboardResponse dashboard() {
        return service.dashboard();
    }

    @PreAuthorize("hasRole('CHEF_PROJET')")
    @GetMapping("/chef")
    public DashboardResponse.Chef dashboardChef(Authentication auth) {
        return service.dashboardChef(auth.getName());
    }

    @PreAuthorize("hasRole('MEMBRE')")
    @GetMapping("/membre")
    public DashboardResponse.Membre dashboardMembre(Authentication auth) {
        return service.dashboardMembre(auth.getName());
    }
}