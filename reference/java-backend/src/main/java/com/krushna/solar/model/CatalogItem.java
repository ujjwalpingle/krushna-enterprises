package com.krushna.solar.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/** A reusable catalogue entry (e.g. "Redren 540W Mono DCR Solar Module"). */
@Entity
@Table(name = "catalog_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CatalogItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String description;

    @Column(name = "hsn_sac", length = 20)
    private String hsnSac;

    @Column(name = "default_rate", precision = 14, scale = 4)
    private BigDecimal defaultRate = BigDecimal.ZERO;

    @Column(name = "default_tax_group_id")
    private Long defaultTaxGroupId;

    @Column(length = 20)
    private String unit = "Nos";

    private boolean active = true;

    public CatalogItem(String description, String hsnSac, BigDecimal defaultRate, Long defaultTaxGroupId) {
        this.description = description;
        this.hsnSac = hsnSac;
        this.defaultRate = defaultRate;
        this.defaultTaxGroupId = defaultTaxGroupId;
    }
}
