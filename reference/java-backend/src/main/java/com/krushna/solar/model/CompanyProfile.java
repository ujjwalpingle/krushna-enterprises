package com.krushna.solar.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Singleton company profile: holds the seller details, bank details, signatory
 * name, and logo reference used on every document. Seeded once on startup.
 */
@Entity
@Table(name = "company_profile")
@Data
@NoArgsConstructor
public class CompanyProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String companyName = "Krushna Enterprises";

    private String addressLine1 = "GANESH NAGAR, MAHALE GARDEN, MAKHMALABAD, NASHIK";
    private String pincode = "422003";
    private String state = "Maharashtra";

    private String phone = "+91-9922815952";
    private String email = "vanitapingle1234@gmail.com";
    private String gstin = "27BXRPP6689M1Z3";
    private String pan;

    // Bank details
    @Column(name = "bank_name")
    private String bankName = "Bank Of India";
    @Column(name = "bank_account")
    private String bankAccount = "080810110000150";
    private String ifsc = "BKID0000808";
    @Column(name = "bank_branch")
    private String bankBranch;

    // Signatory / branding
    @Column(name = "signatory_name")
    private String signatoryName = "Authorised Signatory";
    @Column(name = "logo_path")
    private String logoPath;

    @Column(name = "default_place_of_supply")
    private String defaultPlaceOfSupply = "Maharashtra";

    public String fullAddress() {
        StringBuilder sb = new StringBuilder();
        if (addressLine1 != null) sb.append(addressLine1);
        if (pincode != null && !pincode.isBlank()) {
            if (sb.length() > 0) sb.append(',');
            sb.append(' ').append(pincode);
        }
        if (state != null && !state.isBlank()) sb.append('\n').append(state);
        return sb.toString();
    }
}
