package com.krushna.solar.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

/** Payload for creating/updating a Quotation. */
public class QuotationRequest {
    private Long customerId;
    private String customerName;
    private String customerAddress;
    private String billTo;
    private String billToAddress;
    private String shipToAddress;
    private String reference;
    private String placeOfSupply;
    private LocalDate validUpto;
    private String status;

    @NotNull(message = "At least one line is required")
    private List<LineInput> lines;

    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getCustomerAddress() { return customerAddress; }
    public void setCustomerAddress(String customerAddress) { this.customerAddress = customerAddress; }
    public String getBillTo() { return billTo; }
    public void setBillTo(String billTo) { this.billTo = billTo; }
    public String getBillToAddress() { return billToAddress; }
    public void setBillToAddress(String billToAddress) { this.billToAddress = billToAddress; }
    public String getShipToAddress() { return shipToAddress; }
    public void setShipToAddress(String shipToAddress) { this.shipToAddress = shipToAddress; }
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
    public String getPlaceOfSupply() { return placeOfSupply; }
    public void setPlaceOfSupply(String placeOfSupply) { this.placeOfSupply = placeOfSupply; }
    public LocalDate getValidUpto() { return validUpto; }
    public void setValidUpto(LocalDate validUpto) { this.validUpto = validUpto; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public List<LineInput> getLines() { return lines; }
    public void setLines(List<LineInput> lines) { this.lines = lines; }
}
