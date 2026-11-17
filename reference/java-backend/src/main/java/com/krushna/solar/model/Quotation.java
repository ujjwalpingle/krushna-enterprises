package com.krushna.solar.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * A solar quotation. Status drives the workflow:
 * DRAFT -> PENDING -> ACCEPTED (can convert to invoice) or REJECTED/CANCELLED.
 */
@Entity
@Table(name = "quotations")
@Data
@SuperBuilder
@NoArgsConstructor
public class Quotation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "quotation_number", nullable = false, unique = true)
    private String quotationNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.DRAFT;

    @Column(name = "customer_id")
    private Long customerId;

    private String customerName;
    @Lob
    private String customerAddress;

    @Column(name = "bill_to")
    private String billTo;
    @Lob
    private String billToAddress;
    @Lob
    private String shipToAddress;

    private String reference;
    @Column(name = "place_of_supply")
    private String placeOfSupply = "Maharashtra";

    @Column(name = "created_date")
    private LocalDate createdDate;

    @Column(name = "valid_upto")
    private LocalDate validUpto;

    @Column(name = "total_amount")
    private BigDecimal totalAmount = BigDecimal.ZERO;
    @Column(name = "grand_total")
    private BigDecimal grandTotal = BigDecimal.ZERO;

    /** Immutable snapshot of the document at the time it was generated. */
    @Lob
    private String snapshot;

    /** Optimistic lock so concurrent conversions cannot double-issue invoices. */
    @Version
    private Long version;

    @Column(name = "converted_invoice_id")
    private Long convertedInvoiceId;

    @Column(name = "created_by")
    private String createdBy;

    @Column(name = "updated_by")
    private String updatedBy;

    public enum Status { DRAFT, PENDING, ACCEPTED, REJECTED, CANCELLED, CONVERTED }
}
