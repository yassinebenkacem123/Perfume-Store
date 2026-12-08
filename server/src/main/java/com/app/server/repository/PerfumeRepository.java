package com.app.server.repository;

import com.app.server.entity.Perfume;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface PerfumeRepository extends JpaRepository<Perfume, Long>, JpaSpecificationExecutor<Perfume> {

    @Override
    @EntityGraph(attributePaths = {"brand", "category"})
    List<Perfume> findAll(Specification<Perfume> specification, Sort sort);

    boolean existsByBrandId(Long brandId);

    boolean existsByCategoryId(Long categoryId);
}
