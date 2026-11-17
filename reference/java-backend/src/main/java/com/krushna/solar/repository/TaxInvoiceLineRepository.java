package com.krushna.solar.repository;

import com.krushna.solar.model.TaxInvoiceLine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface TaxInvoiceLineRepository extends JpaRepository<TaxInvoiceLine, Long> {

    List<TaxInvoiceLine> findByTaxInvoiceIdOrderByLineNoAsc(Long taxInvoiceId);

    @Transactional
    void deleteByTaxInvoiceId(Long taxInvoiceId);
}
