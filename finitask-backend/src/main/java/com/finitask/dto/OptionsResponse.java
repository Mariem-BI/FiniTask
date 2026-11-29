package com.finitask.dto;

import java.util.List;

public record OptionsResponse(List<Option> projets, List<Option> utilisateurs) {
    public record Option(Long id, String label) {
    }
}