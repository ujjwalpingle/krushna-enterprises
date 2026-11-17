package com.krushna.solar.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

/** Payload for creating a Tax Invoice (standalone or via quotation id). */
public class TaxInvoiceRequest {
    private Long sourceQuotationId;
    private Long customerId;
    private String billToName;
    private String billToAddress;
    private String shipToAddress;
    private String customerGstin;
    private String customerPan;
    private String placeOfSupply;
    private LocalDate invoiceDate;
    private String remarks;

    @NotNull(message = "At least one line is required unless sourced from a quotation")
    private List<LineInput> lines;

    public Long getSourceQuotationId() { return sourceQuotationId; }
    public void setSourceQuotationId(Long sourceQuotationId) { this.sourceQuotationId = sourceQuotationId; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public String getBillToName() { return billToName; }
    public void setBillToName(String billToName) { this.billToName = billToName; }
    public String getBillToAddress() { return billToAddress; }
    public void setBillToAddress(String billToAddress) { this.billToAddress = billToAddress; }
    public String getShipToAddress() { return shipToAddress; }
    public void setShipToAddress(String shipToAddress) { this.shipToAddress = shipToAddress; }
    public String getCustomerGstin() { return customerGstin; }
    public void setCustomerGstin(String customerGstin) { this.customerGstin = customerGstin; }
    public String getCustomerPan() { return customerPan; }
    public void setCustomerPan(String customerPan) { this.customerPan = customerPan; }
    public String getPlaceOfSupply() { return placeOfSupply; }
    public void setPlaceOfSupply(String placeOfSupply) { this.placeOfSupply = placeOfSupply; }
    public LocalDate getInvoiceDate() { return invoiceDate; }
    public void setInvoiceDate(LocalDate invoiceDate) { this.invoiceDate = invoiceDate; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public List<LineInput> getLines() { return lines; }
    public void setLines(List<LineInput> lines) { this.lines = lines; }
}
