package com.krushna.solar.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Pure, framework-independent calculation engine for Solar Quotations and Tax
 * Invoices. All monetary math uses BigDecimal with HALF_UP rounding to 2 dp,
 * matching the Indian Tax Invoice layout:
 *
 *   - Items are grouped by their assigned tax group (which carries a GST %).
 *   - Per-group: subtotal(amount) + GST = group subtotal.
 *   - Total   = sum of group subtotals.
 *   - RoundOff = round(total, nearest rupee) - total.
 *   - GrandTotal = total + roundOff.
 *
 * The engine is decoupled from JPA so it can be unit tested in isolation.
 */
public final class AmountCalculator {

    public static final int SCALE = 2;
    public static final RoundingMode ROUNDING = RoundingMode.HALF_UP;

    private AmountCalculator() {
    }

    /** A single line as input to the calculator. */
    public record LineItemInput(
            String description,
            String hsnSac,
            BigDecimal qty,
            BigDecimal rate,
            Integer taxGroupId,
            BigDecimal gstRate) {

        public BigDecimal amount() {
            return mul(qty, rate).setScale(SCALE, ROUNDING);
        }
    }

    /** One tax group with its computed subtotal and GST. */
    public record TaxGroupResult(
            Integer taxGroupId,
            BigDecimal gstRate,
            List<LineItemInput> lines,
            BigDecimal taxableAmount,
            BigDecimal gstAmount,
            BigDecimal groupSubtotal) {}

    /** Full result of a quotation / invoice calculation. */
    public record CalculationResult(
            List<TaxGroupResult> taxGroups,
            BigDecimal total,
            BigDecimal roundOff,
            BigDecimal grandTotal,
            String amountInWords) {}

    /**
     * Calculate grouped GST totals. Items are bucketed by taxGroupId
     * (falling back to a default group with 0% GST if null). Groups are kept in
     * insertion order so output matches the document.
     */
    public static CalculationResult calculate(List<LineItemInput> items) {
        Map<Integer, List<LineItemInput>> grouped = new LinkedHashMap<>();
        Map<Integer, BigDecimal> rates = new LinkedHashMap<>();
        for (LineItemInput item : items) {
            int key = item.taxGroupId() == null ? 0 : item.taxGroupId();
            grouped.computeIfAbsent(key, k -> new ArrayList<>()).add(item);
            rates.putIfAbsent(key, item.gstRate() == null ? BigDecimal.ZERO : item.gstRate());
        }

        List<TaxGroupResult> groupResults = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;

        for (Map.Entry<Integer, List<LineItemInput>> e : grouped.entrySet()) {
            int key = e.getKey();
            List<LineItemInput> lines = e.getValue();
            BigDecimal rate = rates.getOrDefault(key, BigDecimal.ZERO);

            BigDecimal taxable = BigDecimal.ZERO;
            for (LineItemInput line : lines) {
                taxable = add(taxable, line.amount());
            }
            taxable = taxable.setScale(SCALE, ROUNDING);
            BigDecimal gst = taxable.multiply(rate).divide(BigDecimal.valueOf(100), SCALE, ROUNDING);
            BigDecimal groupSubtotal = add(taxable, gst).setScale(SCALE, ROUNDING);
            total = add(total, groupSubtotal);

            groupResults.add(new TaxGroupResult(
                    key == 0 ? null : key,
                    rate.setScale(SCALE, RoundingMode.HALF_UP),
                    lines,
                    taxable,
                    gst,
                    groupSubtotal));
        }

        total = total.setScale(SCALE, ROUNDING);
        BigDecimal rounded = total.setScale(0, ROUNDING);
        BigDecimal roundOff = rounded.subtract(total);
        BigDecimal grandTotal = rounded;
        String words = IndianNumberWords.toWords(grandTotal);

        return new CalculationResult(groupResults, total, roundOff, grandTotal, words);
    }

    static BigDecimal mul(BigDecimal a, BigDecimal b) {
        if (a == null || b == null) {
            return BigDecimal.ZERO.setScale(SCALE, ROUNDING);
        }
        return a.multiply(b).setScale(SCALE, ROUNDING);
    }

    static BigDecimal add(BigDecimal a, BigDecimal b) {
        return (a == null ? BigDecimal.ZERO : a)
                .add(b == null ? BigDecimal.ZERO : b);
    }
}
