package com.finitask.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.finitask.dto.DashboardResponse;
import com.finitask.dto.DashboardResponse.ProjetSuivi;
import com.finitask.entity.Projet;
import com.finitask.entity.Tache;
import com.finitask.entity.Utilisateur;
import com.finitask.enums.Role;
import com.finitask.enums.StatutProjet;
import com.finitask.enums.StatutTache;
import com.finitask.repository.EquipeRepository;
import com.finitask.repository.ProjetRepository;
import com.finitask.repository.TacheRepository;
import com.finitask.repository.UtilisateurRepository;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final TacheRepository tacheRepository;
    private final ProjetRepository projetRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final EquipeRepository equipeRepository;

    public DashboardService(TacheRepository tacheRepository,
            ProjetRepository projetRepository,
            UtilisateurRepository utilisateurRepository,
            EquipeRepository equipeRepository) {
        this.tacheRepository = tacheRepository;
        this.projetRepository = projetRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.equipeRepository = equipeRepository;
    }

    // Une tâche est en retard si la date limite est passée et qu'elle n'est pas terminée
    private boolean enRetard(Tache t) {
        return t.getDateLimite() != null
                && t.getDateLimite().isBefore(LocalDate.now())
                && t.getStatut() != StatutTache.TERMINEE;
    }

    // Calcule les statistiques du tableau de bord administrateur
    public DashboardResponse dashboard() {
        List<Utilisateur> utilisateurs = utilisateurRepository.findAll();
        List<Projet> projets = projetRepository.findAll();
        List<Tache> taches = tacheRepository.findAll();

        // 1. Utilisateurs par rôle (tous les rôles à 0 au départ)
        Map<Role, Long> parRole = new EnumMap<>(Role.class);
        for (Role r : Role.values())
            parRole.put(r, 0L);
        utilisateurs.forEach(u -> parRole.merge(u.getRole(), 1L, Long::sum));

        // 2. Projets par statut (tous les statuts à 0 au départ)
        Map<StatutProjet, Long> parStatut = new EnumMap<>(StatutProjet.class);
        for (StatutProjet s : StatutProjet.values())
            parStatut.put(s, 0L);
        projets.forEach(p -> parStatut.merge(p.getStatut(), 1L, Long::sum));

        // 3. Suivi de chaque projet
        Map<Long, List<Tache>> tachesParProjet = taches.stream()
                .filter(t -> t.getProjet() != null)
                .collect(Collectors.groupingBy(t -> t.getProjet().getId()));

        List<ProjetSuivi> suivis = projets.stream()
                .map(p -> suivre(p, tachesParProjet.getOrDefault(p.getId(), List.of())))
                .sorted(Comparator
                        .comparingInt((ProjetSuivi s) -> s.statut() == StatutProjet.TERMINE ? 1 : 0) // terminés en dernier
                        .thenComparingInt(s -> s.enRetard() ? 0 : 1)                                 // en retard en premier
                        .thenComparingLong(s -> -s.tachesEnRetard())                                  // plus de tâches en retard d'abord
                        .thenComparing(ProjetSuivi::dateLimite,
                                Comparator.nullsLast(Comparator.naturalOrder())))                     // échéance la plus proche
                .toList();

        return new DashboardResponse(
                utilisateurs.size(), parRole,
                equipeRepository.count(),
                projets.size(), parStatut,
                suivis);
    }

    // Calcule l'avancement et le retard d'un projet
    private ProjetSuivi suivre(Projet p, List<Tache> taches) {
        LocalDate today = LocalDate.now();

        long total = taches.size();
        long terminees = taches.stream().filter(t -> t.getStatut() == StatutTache.TERMINEE).count();
        int taux = total == 0 ? 0 : (int) Math.round(terminees * 100.0 / total);
        long retard = taches.stream().filter(this::enRetard).count();

        LocalDate limite = p.getDateLimite();
        Long joursRestants = limite == null ? null : ChronoUnit.DAYS.between(today, limite);

        // Le projet est en retard si sa date limite est passée et qu'il n'est pas terminé
        boolean projetEnRetard = p.getStatut() != StatutProjet.TERMINE
                && limite != null && limite.isBefore(today);

        return new ProjetSuivi(
                p.getId(), p.getNom(),
                p.getEquipe() == null ? null : p.getEquipe().getNom(),
                p.getStatut(), limite, joursRestants,
                total, terminees, taux, retard, projetEnRetard);
    }
}