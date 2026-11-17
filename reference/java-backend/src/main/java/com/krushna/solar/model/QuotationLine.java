package com.krushna.solar.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;

/** A single line within a Quotation. */
@Entity
@Table(name = "quotation_lines")
@Data
@EqualsAndHashCode
public class QuotationLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "quotation_id", nullable = false)
    private Long quotationId;

    @Column(name = "line_no")
    private Integer lineNo;

    private String description;

    @Column(name = "hsn_sac", length = 20)
    private String hsnSac;

    @Column(nullable = false, precision = 12, scale = 4)
    private BigDecimal qty = BigDecimal.ZERO;

    @Column(nullable = false, precision = 14, scale = 4)
    private BigDecimal rate = BigDecimal.ZERO;

    @Column(name = "tax_group_id")
    private Long taxGroupId;

    @Column(name = "gst_rate", precision = 5, scale = 2)
    private BigDecimal gstRate = BigDecimal.ZERO;

    /** Cached line amount = qty * rate (taxable). */
    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;
}
