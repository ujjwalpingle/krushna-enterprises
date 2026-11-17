package com.krushna.solar.repository;

import com.krushna.solar.model.TaxInvoice;
import com.krushna.solar.model.TaxInvoice.Status;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaxInvoiceRepository extends JpaRepository<TaxInvoice, Long> {
    List<TaxInvoice> findByOrderByInvoiceDateDesc();

    List<TaxInvoice> findByStatusOrderByInvoiceDateDesc(Status status);

    boolean existsByInvoiceNumber(String invoiceNumber);
}
