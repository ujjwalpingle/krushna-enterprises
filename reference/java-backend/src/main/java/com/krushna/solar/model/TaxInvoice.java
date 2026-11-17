package com.krushna.solar.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;

/** A GST Tax Invoice. Can be produced standalone or from an accepted quotation. */
@Entity
@Table(name = "tax_invoices")
@Data
@SuperBuilder
@NoArgsConstructor
public class TaxInvoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "invoice_number", nullable = false, unique = true)
    private String invoiceNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.DRAFT;

    @Column(name = "source_quotation_id")
    private Long sourceQuotationId;

    @Column(name = "invoice_date")
    private LocalDate invoiceDate;

    @Column(name = "place_of_supply")
    private String placeOfSupply = "Maharashtra";

    @Column(name = "bill_to_name")
    private String billToName;
    @Lob
    private String billToAddress;
    @Lob
    private String shipToAddress;

    private String customerGstin;
    private String customerPan;

    @Column(name = "total_amount")
    private BigDecimal totalAmount = BigDecimal.ZERO;
    @Column(name = "grand_total")
    private BigDecimal grandTotal = BigDecimal.ZERO;

    @Column(name = "amount_in_words")
    private String amountInWords;

    private String remarks;

    @Lob
    private String snapshot;

    @Version
    private Long version;

    @Column(name = "created_by")
    private String createdBy;

    @Column(name = "updated_by")
    private String updatedBy;

    public enum Status { DRAFT, PENDING, INVOICED, REJECTED, CANCELLED }
}
