package com.finitask.service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.finitask.dto.DashboardResponse;
import com.finitask.entity.Projet;
import com.finitask.entity.Tache;
import com.finitask.entity.Utilisateur;
import com.finitask.enums.PrioriteTache;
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

    // ADMIN

    public DashboardResponse dashboard() {
        List<Utilisateur> utilisateurs = utilisateurRepository.findAll();
        List<Projet> projets = projetRepository.findAll();
        List<Tache> taches = tacheRepository.findAll();

        return new DashboardResponse(
                utilisateurs.size(), compter(Role.class, utilisateurs, Utilisateur::getRole),
                equipeRepository.count(),
                projets.size(), compter(StatutProjet.class, projets, Projet::getStatut),
                taches.size(), nbEnRetard(taches),
                compter(StatutTache.class, taches, Tache::getStatut),
                compter(PrioriteTache.class, taches, Tache::getPriorite));
    }

    // CHEF

    public DashboardResponse.Chef dashboardChef(String email) {
        Utilisateur chef = utilisateur(email);

        // Les projets des équipes dont il est le responsable, et leurs tâches
        List<Projet> projets = projetRepository.findByEquipeResponsableId(chef.getId());
        List<Tache> taches = projets.isEmpty() ? List.of() : tacheRepository.findByProjetIn(projets);
        Map<Long, List<Tache>> tachesParProjet = grouperParProjet(taches);

        List<DashboardResponse.ProjetChef> lignes = projets.stream()
                .map(p -> {
                    List<Tache> tp = tachesParProjet.getOrDefault(p.getId(), List.of());
                    return new DashboardResponse.ProjetChef(
                            p.getId(), p.getNom(),
                            p.getEquipe() == null ? null : p.getEquipe().getNom(),
                            p.getStatut(),
                            tp.size(), nbTerminees(tp), nbEnRetard(tp));
                })
                .toList();

        return new DashboardResponse.Chef(
                equipeRepository.countByResponsableId(chef.getId()),
                projets.size(),
                taches.size(), nbEnRetard(taches),
                compter(StatutProjet.class, projets, Projet::getStatut),
                compter(StatutTache.class, taches, Tache::getStatut),
                compter(PrioriteTache.class, taches, Tache::getPriorite),
                lignes);
    }

    // MEMBRE

    public DashboardResponse.Membre dashboardMembre(String email) {
        Utilisateur membre = utilisateur(email);

        // Ses tâches (il en est le responsable)
        List<Tache> taches = tacheRepository.findByResponsableId(membre.getId());
        Map<Long, List<Tache>> tachesParProjet = grouperParProjet(taches);

        // Ses projets : ceux de ses équipes + ceux où il a une tâche (sans doublon)
        Map<Long, Projet> projets = new LinkedHashMap<>();
        for (Projet p : projetRepository.findDistinctByEquipeMembresId(membre.getId()))
            projets.put(p.getId(), p);
        for (Tache t : taches)
            projets.putIfAbsent(t.getProjet().getId(), t.getProjet());

        List<DashboardResponse.ProjetMembre> lignes = projets.values().stream()
                .map(p -> {
                    List<Tache> tp = tachesParProjet.getOrDefault(p.getId(), List.of());
                    return new DashboardResponse.ProjetMembre(
                            p.getId(), p.getNom(), tp.size(),
                            compter(StatutTache.class, tp, Tache::getStatut));
                })
                .sorted(Comparator.comparing(DashboardResponse.ProjetMembre::nom,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();

        return new DashboardResponse.Membre(
                taches.size(), nbEnRetard(taches),
                compter(StatutTache.class, taches, Tache::getStatut),
                lignes);
    }

    // ===================== OUTILS =====================

    private Utilisateur utilisateur(String email) {
        return utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    // Une tâche est en retard si la date limite est passée et qu'elle n'est pas
    // terminée
    private boolean enRetard(Tache t) {
        return t.getDateLimite() != null
                && t.getDateLimite().isBefore(LocalDate.now())
                && t.getStatut() != StatutTache.TERMINEE;
    }

    private long nbEnRetard(List<Tache> taches) {
        return taches.stream().filter(this::enRetard).count();
    }

    private long nbTerminees(List<Tache> taches) {
        return taches.stream().filter(t -> t.getStatut() == StatutTache.TERMINEE).count();
    }

    private Map<Long, List<Tache>> grouperParProjet(List<Tache> taches) {
        return taches.stream()
                .filter(t -> t.getProjet() != null)
                .collect(Collectors.groupingBy(t -> t.getProjet().getId()));
    }

    // Compte les éléments par valeur d'enum (toutes les valeurs à 0 au départ, null
    // ignoré)
    private static <E extends Enum<E>, T> Map<E, Long> compter(Class<E> type, List<T> items, Function<T, E> cle) {
        Map<E, Long> map = new EnumMap<>(type);
        for (E e : type.getEnumConstants())
            map.put(e, 0L);
        for (T item : items) {
            E k = cle.apply(item);
            if (k != null)
                map.merge(k, 1L, Long::sum);
        }
        return map;
    }
}