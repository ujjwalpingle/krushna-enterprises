package com.krushna.solar.service;

import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Generates sequential document numbers in the form "YYMM-NNN"
 * (e.g. 2610-001). The sequence is derived from the number of existing rows
 * passed in, so it is safe with a unique column on the document number.
 */
@Component
public class DocumentNumberGenerator {

    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyMM");
    private static final String PREFIX = "S.Q.";

    /**
     * @param sequence zero-based index of the new document
     * @return formatted number such as "2610-001"
     */
    public String next(int sequence) {
        String period = LocalDateTime.now().format(MONTH_FMT);
        return String.format("%s-%03d", period, sequence + 1);
    }

    public String prefix() {
        return PREFIX;
    }
}
