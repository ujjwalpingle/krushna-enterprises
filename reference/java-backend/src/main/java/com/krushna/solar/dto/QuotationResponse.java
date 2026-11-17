package com.krushna.solar.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Full quotation view including recomputed grouped tax totals. */
public class QuotationResponse {
    private Long id;
    private String quotationNumber;
    private String status;
    private Long customerId;
    private String customerName;
    private String customerAddress;
    private String billTo;
    private String billToAddress;
    private String shipToAddress;
    private String reference;
    private String placeOfSupply;
    private LocalDate createdDate;
    private LocalDate validUpto;

    private List<LineView> lines;
    private List<TaxGroupView> taxGroups;
    private BigDecimal totalAmount;
    private BigDecimal roundOff;
    private BigDecimal grandTotal;
    private String amountInWords;
    private Long convertedInvoiceId;

    public static class LineView {
        public String description;
        public String hsnSac;
        public BigDecimal qty;
        public BigDecimal rate;
        public Long taxGroupId;
        public BigDecimal gstRate;
        public BigDecimal amount;
    }

    public static class TaxGroupView {
        public Long taxGroupId;
        public BigDecimal gstRate;
        public BigDecimal taxableAmount;
        public BigDecimal gstAmount;
        public BigDecimal subtotal;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getQuotationNumber() { return quotationNumber; }
    public void setQuotationNumber(String quotationNumber) { this.quotationNumber = quotationNumber; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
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
    public LocalDate getCreatedDate() { return createdDate; }
    public void setCreatedDate(LocalDate createdDate) { this.createdDate = createdDate; }
    public LocalDate getValidUpto() { return validUpto; }
    public void setValidUpto(LocalDate validUpto) { this.validUpto = validUpto; }
    public List<LineView> getLines() { return lines; }
    public void setLines(List<LineView> lines) { this.lines = lines; }
    public List<TaxGroupView> getTaxGroups() { return taxGroups; }
    public void setTaxGroups(List<TaxGroupView> taxGroups) { this.taxGroups = taxGroups; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
    public BigDecimal getRoundOff() { return roundOff; }
    public void setRoundOff(BigDecimal roundOff) { this.roundOff = roundOff; }
    public BigDecimal getGrandTotal() { return grandTotal; }
    public void setGrandTotal(BigDecimal grandTotal) { this.grandTotal = grandTotal; }
    public String getAmountInWords() { return amountInWords; }
    public void setAmountInWords(String amountInWords) { this.amountInWords = amountInWords; }
    public Long getConvertedInvoiceId() { return convertedInvoiceId; }
    public void setConvertedInvoiceId(Long convertedInvoiceId) { this.convertedInvoiceId = convertedInvoiceId; }
}
