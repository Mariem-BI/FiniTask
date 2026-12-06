
package com.finitask.repository;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import com.finitask.entity.Equipe;

public interface EquipeRepository extends JpaRepository<Equipe, Long> {

    // Équipes dont un utilisateur est le responsable
    List<Equipe> findByResponsableId(Long responsableId, Sort sort);

    long countByResponsableId(Long responsableId);

}
