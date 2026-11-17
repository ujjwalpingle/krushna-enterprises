package com.krushna.solar.util;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class IndianNumberWordsTest {

    @Test
    void lakhsAndThousand() {
        assertEquals("One Lakh Ninety Thousand Only.", IndianNumberWords.toWords(new BigDecimal("192000.00")));
    }

    @Test
    void crores() {
        assertEquals("One Crore Only.", IndianNumberWords.toWords(new BigDecimal("10000000")));
    }

    @Test
    void hundredsAndTens() {
        assertEquals("One Hundred Twenty Three Only.", IndianNumberWords.toWords(new BigDecimal("123")));
    }

    @Test
    void zero() {
        assertEquals("Zero Only.", IndianNumberWords.toWords(BigDecimal.ZERO));
    }

    @Test
    void paiseIncluded() {
        assertEquals("Two Hundred Rupees and Fifty Paise Only.",
                IndianNumberWords.toWords(new BigDecimal("200.50")));
    }
}
