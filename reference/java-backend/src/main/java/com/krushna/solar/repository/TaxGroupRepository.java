package com.krushna.solar.repository;

import com.krushna.solar.model.TaxGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaxGroupRepository extends JpaRepository<TaxGroup, Long> {
    List<TaxGroup> findByOrderBySortOrderAsc();
    boolean existsByName(String name);
}
