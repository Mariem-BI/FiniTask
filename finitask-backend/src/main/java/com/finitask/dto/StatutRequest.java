package com.finitask.dto;

import com.finitask.enums.StatutTache;

import jakarta.validation.constraints.NotNull;

public record StatutRequest(@NotNull StatutTache statut) {
}