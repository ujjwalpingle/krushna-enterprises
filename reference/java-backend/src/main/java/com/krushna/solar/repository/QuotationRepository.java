package com.krushna.solar.repository;

import com.krushna.solar.model.Quotation;
import com.krushna.solar.model.Quotation.Status;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuotationRepository extends JpaRepository<Quotation, Long> {
    List<Quotation> findByOrderByCreatedDateDesc();

    List<Quotation> findByStatusOrderByCreatedDateDesc(Status status);

    boolean existsByQuotationNumber(String quotationNumber);
}
