
package com.finitask.repository;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.finitask.entity.Projet;

public interface ProjetRepository extends JpaRepository<Projet, Long> {

        // Projets associés à une équipe
        List<Projet> findByEquipeId(Long equipeId);

        boolean existsByEquipeId(Long equipeId);

        // Projets des équipes dont l'utilisateur est le responsable
        @Query("SELECT p FROM Projet p WHERE p.equipe.responsable.id = :utilisateurId")
        List<Projet> trouverParResponsable(
                        @Param("utilisateurId") Long utilisateurId, Sort sort);

        // Projets des équipes dont l'utilisateur est membre
        @Query("SELECT p FROM Projet p JOIN p.equipe.membres m WHERE m.id = :utilisateurId")
        List<Projet> trouverParMembre(
                        @Param("utilisateurId") Long utilisateurId, Sort sort);

        List<Projet> findByEquipeResponsableId(Long responsableId);

        List<Projet> findDistinctByEquipeMembresId(Long membreId);
}
