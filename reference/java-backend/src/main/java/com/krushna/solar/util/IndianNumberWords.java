package com.krushna.solar.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Converts a non-negative amount (INR) into Indian English words,
 * using the Indian numbering system (lakh / crore).
 *
 * Example: 192000.00 -> "One Lakh Ninety Thousand Only."
 */
public final class IndianNumberWords {

    private static final String[] ONES = {
        "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
        "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
        "Seventeen", "Eighteen", "Nineteen"
    };
    private static final String[] TENS = {
        "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    };

    private IndianNumberWords() {
    }

    /**
     * Returns the words for the rounded (to nearest rupee) amount, capitalised,
     * terminated with "Only."
     */
    public static String toWords(BigDecimal amount) {
        if (amount == null) {
            return "Zero Only.";
        }
        BigDecimal rounded = amount.setScale(0, RoundingMode.HALF_UP);
        int paise = amount.subtract(rounded).movePointRight(2).setScale(0, RoundingMode.HALF_UP).intValue();

        long rupees = rounded.longValueExact();
        StringBuilder sb = new StringBuilder();

        if (rupees == 0 && paise == 0) {
            return "Zero Only.";
        }

        if (rupees > 0) {
            sb.append(indianRupeesToWords(rupees)).append(" Rupees");
        } else {
            return "Zero Rupees";
        }

        if (paise > 0) {
            sb.append(" and ").append(paise).append(" Paise");
        }
        sb.append(" Only.");
        return sb.toString();
    }

    private static String indianRupeesToWords(long number) {
        StringBuilder result = new StringBuilder();
        // crore
        long crore = number / 100_000_000L;
        number %= 100_000_000L;
        if (crore > 0) {
            appendWords(result, crore, " Crore");
        }
        // lakh
        long lakh = number / 1_000_000L;
        number %= 1_000_000L;
        if (lakh > 0) {
            appendWords(result, lakh, " Lakh");
        }
        // thousand
        long thousand = number / 1000L;
        number %= 1000L;
        if (thousand > 0) {
            appendWords(result, thousand, " Thousand");
        }
        // hundreds and below
        if (number > 0) {
            result.append(hundredsToWords((int) number)).append(" ");
        }
        String s = result.toString().trim();
        // Capitalise first letter
        return s.isEmpty() ? "Zero" : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    private static void appendWords(StringBuilder sb, long value, String suffix) {
        sb.append(hundredsToWords((int) value)).append(suffix).append(" ");
    }

    private static String hundredsToWords(int number) {
        StringBuilder sb = new StringBuilder();
        int hundred = number / 100;
        number %= 100;
        if (hundred > 0) {
            sb.append(ONES[hundred]).append(" Hundred");
            if (number > 0) {
                sb.append(" ");
            }
        }
        if (number > 0) {
            sb.append(twoDigitsToWords(number));
        }
        return sb.toString().trim();
    }

    private static String twoDigitsToWords(int number) {
        if (number < 20) {
            return ONES[number];
        }
        int tens = number / 10;
        int ones = number % 10;
        return TENS[tens] + (ones > 0 ? " " + ONES[ones] : "");
    }
}
