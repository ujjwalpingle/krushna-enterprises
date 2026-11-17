package com.krushna.solar.repository;

import com.krushna.solar.model.QuotationLine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface QuotationLineRepository extends JpaRepository<QuotationLine, Long> {

    List<QuotationLine> findByQuotationIdOrderByLineNoAsc(Long quotationId);

    @Transactional
    void deleteByQuotationId(Long quotationId);
}
