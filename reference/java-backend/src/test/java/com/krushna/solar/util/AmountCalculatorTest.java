package com.krushna.solar.util;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AmountCalculatorTest {

    private static final AmountCalculator.CalculationResult REF;

    static {
        List<AmountCalculator.LineItemInput> items = List.of(
                // Group 1 @ 12%
                line(1, "Redren 540W Mono DCR Solar Module", "85414300", 6, "105000.00", 1, "12.00"),
                line(1, "Cathode Power Solar Inverter", "85044090", 1, "24500.00", 1, "12.00"),
                // Group 2 @ 18%
                line(2, "ACDB & DCDB", "85381090", 2, "1950.00", 2, "18.00"),
                line(2, "Solar Net Meter / Gen Meter", "90283010", 2, "2250.00", 2, "18.00"),
                line(2, "Cu 6 SQ mm Copper Cable", "85446020", 120, "49.166667", 2, "18.00"),
                line(2, "Cu Flex 2.5 SQ mm Cable", "85446020", 250, "20.764", 2, "18.00"),
                line(2, "DC Cable", "85446090", 100, "32.38", 2, "18.00"),
                line(2, "Solar Structure", "73089090", 140, "124.092857", 2, "18.00")
        );
        REF = AmountCalculator.calculate(items);
    }

    private static AmountCalculator.LineItemInput line(int id, String desc, String hsn,
                                                       String qty, String rate, int groupId, String gst) {
        return new AmountCalculator.LineItemInput(desc, hsn,
                new BigDecimal(qty), new BigDecimal(rate), groupId, new BigDecimal(gst));
    }

    @Test
    void groupsAreComputed() {
        assertEquals(2, REF.taxGroups().size());
    }

    @Test
    void groupOneSubtotalMatchesReference() {
        AmountCalculator.TaxGroupResult g1 = REF.taxGroups().get(0);
        assertEquals(0, g1.taxableAmount().compareTo(new BigDecimal("129500.00")));
        assertEquals(0, g1.gstAmount().compareTo(new BigDecimal("15540.00")));
        assertEquals(0, g1.groupSubtotal().compareTo(new BigDecimal("145040.00")));
    }

    @Test
    void groupTwoSubtotalMatchesReference() {
        AmountCalculator.TaxGroupResult g2 = REF.taxGroups().get(1);
        assertEquals(0, g2.taxableAmount().compareTo(new BigDecimal("40102.00")));
        assertEquals(0, g2.gstAmount().compareTo(new BigDecimal("7218.36")));
        assertEquals(0, g2.groupSubtotal().compareTo(new BigDecimal("47320.36")));
    }

    @Test
    void totalAndRoundOffMatchReference() {
        assertEquals(0, REF.total().compareTo(new BigDecimal("192360.36")));
        assertEquals(0, REF.roundOff().compareTo(new BigDecimal("-360.36")));
        assertEquals(0, REF.grandTotal().compareTo(new BigDecimal("192000.00")));
    }

    @Test
    void amountInWordsMatchesReference() {
        assertEquals("One Lakh Ninety Thousand Only.", REF.amountInWords());
    }

    @Test
    void zeroItemsProduceZero() {
        var r = AmountCalculator.calculate(List.of());
        assertEquals(0, r.grandTotal().compareTo(BigDecimal.ZERO));
        assertEquals("Zero Only.", r.amountInWords());
        assertTrue(r.taxGroups().isEmpty());
    }

    @Test
    void singleRateRounding() {
        var r = AmountCalculator.calculate(List.of(
                line(1, "X", "HSN", 3, "100.005", 1, "0.00")));
        // 3 * 100.005 = 300.015 -> 300.02 (HALF_UP)
        assertEquals(0, r.total().compareTo(new BigDecimal("300.02")));
    }
}
