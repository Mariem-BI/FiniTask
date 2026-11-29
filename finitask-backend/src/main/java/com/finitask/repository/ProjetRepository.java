
package com.finitask.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.finitask.entity.Projet;

public interface ProjetRepository extends JpaRepository<Projet, Long> {

    // Projets associés à une équipe
    List<Projet> findByEquipeId(Long equipeId);

    boolean existsByEquipeId(Long equipeId);
}
