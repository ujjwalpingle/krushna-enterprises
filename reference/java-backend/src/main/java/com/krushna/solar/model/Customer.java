package com.krushna.solar.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Customer (Bill-To / Ship-To) record. */
@Entity
@Table(name = "customers")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String addressLine1;
    private String addressLine2;
    private String city;

    @Column(nullable = false)
    private String state = "Maharashtra";

    @Column(nullable = false)
    private String pincode = "000000";

    private String gstin;
    private String pan;
    private String email;
    private String phone;

    private boolean active = true;

    public Customer(String name, String city, String state) {
        this.name = name;
        this.city = city;
        this.state = state;
    }

    public String fullAddress() {
        StringBuilder sb = new StringBuilder();
        sb.append(name);
        if (addressLine1 != null && !addressLine1.isBlank()) sb.append('\n').append(addressLine1);
        if (addressLine2 != null && !addressLine2.isBlank()) sb.append('\n').append(addressLine2);
        if (city != null && !city.isBlank()) {
            sb.append('\n').append(city)
                    .append(pincode != null ? " - " + pincode : "");
        }
        if (state != null && !state.isBlank()) sb.append('\n').append(state);
        return sb.toString();
    }
}
