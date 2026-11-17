package com.krushna.solar.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Full tax-invoice view including grouped tax totals and amount-in-words. */
public class TaxInvoiceResponse {
    private Long id;
    private String invoiceNumber;
    private String status;
    private Long sourceQuotationId;
    private LocalDate invoiceDate;
    private String placeOfSupply;
    private String billToName;
    private String billToAddress;
    private String shipToAddress;
    private String customerGstin;
    private String customerPan;
    private String remarks;

    private List<QuotationResponse.LineView> lines;
    private List<QuotationResponse.TaxGroupView> taxGroups;
    private BigDecimal totalAmount;
    private BigDecimal roundOff;
    private BigDecimal grandTotal;
    private String amountInWords;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getInvoiceNumber() { return invoiceNumber; }
    public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Long getSourceQuotationId() { return sourceQuotationId; }
    public void setSourceQuotationId(Long sourceQuotationId) { this.sourceQuotationId = sourceQuotationId; }
    public LocalDate getInvoiceDate() { return invoiceDate; }
    public void setInvoiceDate(LocalDate invoiceDate) { this.invoiceDate = invoiceDate; }
    public String getPlaceOfSupply() { return placeOfSupply; }
    public void setPlaceOfSupply(String placeOfSupply) { this.placeOfSupply = placeOfSupply; }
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
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public List<QuotationResponse.LineView> getLines() { return lines; }
    public void setLines(List<QuotationResponse.LineView> lines) { this.lines = lines; }
    public List<QuotationResponse.TaxGroupView> getTaxGroups() { return taxGroups; }
    public void setTaxGroups(List<QuotationResponse.TaxGroupView> taxGroups) { this.taxGroups = taxGroups; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
    public BigDecimal getRoundOff() { return roundOff; }
    public void setRoundOff(BigDecimal roundOff) { this.roundOff = roundOff; }
    public BigDecimal getGrandTotal() { return grandTotal; }
    public void setGrandTotal(BigDecimal grandTotal) { this.grandTotal = grandTotal; }
    public String getAmountInWords() { return amountInWords; }
    public void setAmountInWords(String amountInWords) { this.amountInWords = amountInWords; }
}
