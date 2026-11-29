package com.finitask.repository;

import com.finitask.entity.Tache;
import com.finitask.enums.*;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface TacheRepository extends JpaRepository<Tache, Long> {

        @Query("""
                        select t from Tache t
                        where (:projetId is null or t.projet.id = :projetId)
                          and (:statut is null or t.statut = :statut)
                          and (:priorite is null or t.priorite = :priorite)
                          and (:responsableId is null or t.responsable.id = :responsableId)
                          and (:q is null or lower(t.titre) like lower(concat('%', :q, '%')))
                        order by t.dateLimite asc, t.id desc
                        """)
        List<Tache> rechercher(@Param("projetId") Long projetId,
                        @Param("statut") StatutTache statut,
                        @Param("priorite") PrioriteTache priorite,
                        @Param("responsableId") Long responsableId,
                        @Param("q") String q);

        List<Tache> findByResponsableId(Long responsableId);

        List<Tache> findByProjetId(Long projetId);

        long countByStatut(StatutTache statut);

        long countByDateLimiteBeforeAndStatutNot(LocalDate date, StatutTache statut);

        long countByProjetId(Long projetId);

        long countByProjetIdAndStatut(Long projetId, StatutTache statut);
}