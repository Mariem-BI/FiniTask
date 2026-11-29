package com.finitask.service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.finitask.dto.DashboardResponse;
import com.finitask.entity.Tache;
import com.finitask.entity.Utilisateur;
import com.finitask.enums.PrioriteTache;
import com.finitask.enums.Role;
import com.finitask.enums.StatutTache;
import com.finitask.repository.ProjetRepository;
import com.finitask.repository.TacheRepository;
import com.finitask.repository.UtilisateurRepository;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final TacheRepository tacheRepository;
    private final ProjetRepository projetRepository;
    private final UtilisateurRepository utilisateurRepository;

    public DashboardService(TacheRepository tacheRepository,
            ProjetRepository projetRepository,
            UtilisateurRepository utilisateurRepository) {
        this.tacheRepository = tacheRepository;
        this.projetRepository = projetRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    // Retrouve l'utilisateur connecté grâce à son e-mail
    private Utilisateur current(String email) {
        return utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
    }

    // Admin et chef de projet voient tout, le membre voit seulement ses tâches
    private List<Tache> tachesVisibles(Utilisateur u) {
        return u.getRole() == Role.MEMBRE
                ? tacheRepository.findByResponsableId(u.getId())
                : tacheRepository.findAll();
    }

    // Une tâche est en retard si la date limite est passée et qu'elle n'est pas
    // terminée
    private boolean enRetard(Tache t) {
        return t.getDateLimite() != null
                && t.getDateLimite().isBefore(LocalDate.now())
                && t.getStatut() != StatutTache.TERMINEE;
    }

    // Calcule toutes les statistiques du tableau de bord
    public DashboardResponse dashboard(String email) {
        Utilisateur u = current(email);
        List<Tache> taches = tachesVisibles(u);

        // Taux d'avancement global
        long terminees = taches.stream()
                .filter(t -> t.getStatut() == StatutTache.TERMINEE).count();
        int taux = taches.isEmpty() ? 0 : (int) Math.round(terminees * 100.0 / taches.size());

        // Compteurs par statut et par priorité (tous à 0 au départ)
        Map<StatutTache, Long> parStatut = new EnumMap<>(StatutTache.class);
        for (StatutTache s : StatutTache.values())
            parStatut.put(s, 0L);

Map<PrioriteTache, Long> parPriorite = new EnumMap<>(PrioriteTache.class);
        for (PrioriteTache p : PrioriteTache.values())
            parPriorite.put(p, 0L);

        taches.forEach(t -> {
            parStatut.merge(t.getStatut(), 1L, Long::sum);
            parPriorite.merge(t.getPriorite(), 1L, Long::sum);
        });

        // Progression de chaque projet
        List<DashboardResponse.ProjetProgression> projets = taches.stream()
                .collect(Collectors.groupingBy(Tache::getProjet))
                .entrySet().stream()
                .map(e -> {
                    long total = e.getValue().size();
                    long ok = e.getValue().stream()
                            .filter(t -> t.getStatut() == StatutTache.TERMINEE).count();
                    return new DashboardResponse.ProjetProgression(
                            e.getKey().getId(), e.getKey().getNom(),
                            total, ok, (int) Math.round(ok * 100.0 / total));
                })
                .sorted(Comparator.comparing(DashboardResponse.ProjetProgression::nom))
                .toList();

        return new DashboardResponse(
                projetRepository.count(),
                taches.size(),
                taches.stream().filter(this::enRetard).count(),
                taux, parStatut, parPriorite, projets);
    }
}