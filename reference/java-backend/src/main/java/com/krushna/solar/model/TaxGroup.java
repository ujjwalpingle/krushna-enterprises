package com.krushna.solar.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * A configurable GST tax group (e.g. 5%, 12%, 18%). Items are assigned to a
 * group and GST is computed per-group so an invoice can mix multiple rates.
 */
@Entity
@Table(name = "tax_groups")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TaxGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(name = "gst_rate", nullable = false, precision = 5, scale = 2)
    private java.math.BigDecimal gstRate;

    @Column(name = "sort_order")
    private Integer sortOrder;

    @Column(nullable = false)
    private boolean active = true;

    public TaxGroup(String name, java.math.BigDecimal gstRate, Integer sortOrder) {
        this.name = name;
        this.gstRate = gstRate;
        this.sortOrder = sortOrder;
    }
}
