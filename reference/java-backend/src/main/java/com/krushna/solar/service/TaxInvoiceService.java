package com.krushna.solar.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krushna.solar.dto.*;
import com.krushna.solar.model.*;
import com.krushna.solar.repository.*;
import com.krushna.solar.util.AmountCalculator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TaxInvoiceService {

    private final TaxInvoiceRepository invoiceRepo;
    private final TaxInvoiceLineRepository lineRepo;
    private final QuotationRepository quotationRepo;
    private final QuotationLineRepository quotationLineRepo;
    private final TaxGroupService taxGroupService;
    private final CustomerRepository customerRepo;
    private final DocumentNumberGenerator numberGen;
    private final ObjectMapper objectMapper;

    public TaxInvoiceService(TaxInvoiceRepository invoiceRepo, TaxInvoiceLineRepository lineRepo,
                            QuotationRepository quotationRepo, QuotationLineRepository quotationLineRepo,
                            TaxGroupService taxGroupService, CustomerRepository customerRepo,
                            DocumentNumberGenerator numberGen, ObjectMapper objectMapper) {
        this.invoiceRepo = invoiceRepo;
        this.lineRepo = lineRepo;
        this.quotationRepo = quotationRepo;
        this.quotationLineRepo = quotationLineRepo;
        this.taxGroupService = taxGroupService;
        this.customerRepo = customerRepo;
        this.numberGen = numberGen;
        this.objectMapper = objectMapper;
    }

    /** Create a tax invoice directly from a request payload (standalone). */
    @Transactional
    public TaxInvoiceResponse create(TaxInvoiceRequest req) {
        TaxInvoice inv = new TaxInvoice();
        inv.setInvoiceNumber(numberGen.next((int) invoiceRepo.count()));
        inv.setInvoiceDate(req.getInvoiceDate() == null ? LocalDate.now() : req.getInvoiceDate());
        inv.setPlaceOfSupply(defaultStr(req.getPlaceOfSupply(), "Maharashtra"));
        inv.setCustomerGstin(req.getCustomerGstin());
        inv.setCustomerPan(req.getCustomerPan());
        inv.setRemarks(req.getRemarks());

        applyCustomer(inv, req);
        TaxInvoice saved = invoiceRepo.save(inv);
        List<TaxInvoiceLine> lines = persistLines(req, saved.getId());
        return toResponse(saved, lines);
    }

    /** Convert an existing quotation into a tax invoice, copying its lines. */
    @Transactional
    public TaxInvoiceResponse convertFromQuotation(Long quotationId) {
        Quotation q = quotationRepo.findById(quotationId)
                .orElseThrow(() -> new IllegalArgumentException("Quotation not found: " + quotationId));
        if (q.getConvertedInvoiceId() != null) {
            return get(q.getConvertedInvoiceId());
        }
        List<QuotationLine> qLines = quotationLineRepo.findByQuotationIdOrderByLineNoAsc(quotationId);
        if (qLines.isEmpty()) {
            throw new IllegalStateException("Quotation has no lines to convert: " + quotationId);
        }

        TaxInvoice inv = new TaxInvoice();
        inv.setInvoiceNumber(numberGen.next((int) invoiceRepo.count()));
        inv.setSourceQuotationId(quotationId);
        inv.setInvoiceDate(LocalDate.now());
        inv.setPlaceOfSupply(q.getPlaceOfSupply());
        inv.setBillToName(q.getBillTo() != null ? q.getBillTo() : q.getCustomerName());
        inv.setBillToAddress(q.getBillToAddress() != null ? q.getBillToAddress() : q.getCustomerAddress());
        inv.setShipToAddress(q.getShipToAddress());
        TaxInvoice saved = invoiceRepo.save(inv);

        List<TaxInvoiceLine> lines = new ArrayList<>();
        for (QuotationLine ql : qLines) {
            TaxInvoiceLine il = new TaxInvoiceLine();
            il.setTaxInvoiceId(saved.getId());
            il.setLineNo(ql.getLineNo());
            il.setDescription(ql.getDescription());
            il.setHsnSac(ql.getHsnSac());
            il.setQty(ql.getQty());
            il.setRate(ql.getRate());
            il.setTaxGroupId(ql.getTaxGroupId());
            il.setGstRate(ql.getGstRate());
            il.setAmount(ql.getAmount());
            lines.add(il);
        }
        List<TaxInvoiceLine> savedLines = new ArrayList<>(lineRepo.saveAll(lines));

        q.setStatus(Quotation.Status.CONVERTED);
        quotationRepo.save(q);

        TaxInvoiceResponse resp = toResponse(saved, savedLines);
        q.setConvertedInvoiceId(saved.getId());
        quotationRepo.save(q);
        return resp;
    }

    @Transactional
    public void markConverted(Long quotationId, Long invoiceId) {
        Quotation q = quotationRepo.findById(quotationId).orElse(null);
        if (q != null) {
            q.setConvertedInvoiceId(invoiceId);
            quotationRepo.save(q);
        }
    }

    @Transactional
    public TaxInvoiceResponse update(Long id, TaxInvoiceRequest req) {
        TaxInvoice inv = invoiceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Tax Invoice not found: " + id));
        if (req.getInvoiceDate() != null) inv.setInvoiceDate(req.getInvoiceDate());
        if (req.getPlaceOfSupply() != null) inv.setPlaceOfSupply(req.getPlaceOfSupply());
        inv.setCustomerGstin(req.getCustomerGstin());
        inv.setCustomerPan(req.getCustomerPan());
        inv.setRemarks(req.getRemarks());
        applyCustomer(inv, req);

        lineRepo.deleteByTaxInvoiceId(id);
        List<TaxInvoiceLine> lines = persistLines(req, id);
        TaxInvoice saved = invoiceRepo.save(inv);
        return toResponse(saved, lines);
    }

    @Transactional
    public TaxInvoiceResponse changeStatus(Long id, TaxInvoice.Status status) {
        TaxInvoice inv = invoiceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Tax Invoice not found: " + id));
        inv.setStatus(status);
        TaxInvoice saved = invoiceRepo.save(inv);
        return toResponse(saved, lineRepo.findByTaxInvoiceIdOrderByLineNoAsc(id));
    }

    @Transactional(readOnly = true)
    public TaxInvoiceResponse get(Long id) {
        TaxInvoice inv = invoiceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Tax Invoice not found: " + id));
        return toResponse(inv, lineRepo.findByTaxInvoiceIdOrderByLineNoAsc(id));
    }

    @Transactional(readOnly = true)
    public List<TaxInvoiceResponse> list() {
        return invoiceRepo.findByOrderByInvoiceDateDesc().stream()
                .map(inv -> toResponse(inv, lineRepo.findByTaxInvoiceIdOrderByLineNoAsc(inv.getId())))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TaxInvoiceResponse> listByStatus(TaxInvoice.Status status) {
        return invoiceRepo.findByStatusOrderByInvoiceDateDesc(status).stream()
                .map(inv -> toResponse(inv, lineRepo.findByTaxInvoiceIdOrderByLineNoAsc(inv.getId())))
                .collect(Collectors.toList());
    }

    @Transactional
    public void delete(Long id) {
        if (!invoiceRepo.existsById(id)) {
            throw new IllegalArgumentException("Tax Invoice not found: " + id);
        }
        lineRepo.deleteByTaxInvoiceId(id);
        invoiceRepo.deleteById(id);
    }

    // ---- helpers ----

    private void applyCustomer(TaxInvoice inv, TaxInvoiceRequest req) {
        if (req.getCustomerId() != null) {
            Customer c = customerRepo.findById(req.getCustomerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + req.getCustomerId()));
            if (req.getBillToName() == null) inv.setBillToName(c.getName());
            if (req.getBillToAddress() == null) inv.setBillToAddress(c.fullAddress());
            if (req.getCustomerGstin() == null) inv.setCustomerGstin(c.getGstin());
            if (req.getCustomerPan() == null) inv.setCustomerPan(c.getPan());
        } else {
            inv.setBillToName(req.getBillToName());
            inv.setBillToAddress(req.getBillToAddress());
        }
        inv.setShipToAddress(req.getShipToAddress());
    }

    private List<TaxInvoiceLine> persistLines(TaxInvoiceRequest req, Long invoiceId) {
        List<TaxInvoiceLine> lines = new ArrayList<>();
        int no = 1;
        for (LineInput in : req.getLines()) {
            TaxInvoiceLine l = new TaxInvoiceLine();
            l.setTaxInvoiceId(invoiceId);
            l.setLineNo(no++);
            l.setDescription(in.getDescription());
            l.setHsnSac(in.getHsnSac());
            l.setQty(in.getQty() == null ? BigDecimal.ZERO : in.getQty());
            l.setRate(in.getRate() == null ? BigDecimal.ZERO : in.getRate());
            l.setTaxGroupId(in.getTaxGroupId());
            BigDecimal rate = resolveRate(in);
            l.setGstRate(rate == null ? BigDecimal.ZERO : rate);
            l.setAmount(l.getQty().multiply(l.getRate()));
            lines.add(l);
        }
        return new ArrayList<>(lineRepo.saveAll(lines));
    }

    private BigDecimal resolveRate(LineInput in) {
        if (in.getTaxGroupId() != null) return taxGroupService.resolveRate(in.getTaxGroupId());
        if (in.getGstRate() != null) return in.getGstRate();
        return null;
    }

    private String defaultStr(String v, String def) {
        return (v == null || v.isBlank()) ? def : v;
    }
    public TaxInvoiceResponse toResponse(TaxInvoice inv, List<TaxInvoiceLine> lines) {
        TaxInvoiceResponse r = new TaxInvoiceResponse();
        r.setId(inv.getId());
        r.setInvoiceNumber(inv.getInvoiceNumber());
        r.setStatus(inv.getStatus() == null ? null : inv.getStatus().name());
        r.setSourceQuotationId(inv.getSourceQuotationId());
        r.setInvoiceDate(inv.getInvoiceDate());
        r.setPlaceOfSupply(inv.getPlaceOfSupply());
        r.setBillToName(inv.getBillToName());
        r.setBillToAddress(inv.getBillToAddress());
        r.setShipToAddress(inv.getShipToAddress());
        r.setCustomerGstin(inv.getCustomerGstin());
        r.setCustomerPan(inv.getCustomerPan());
        r.setRemarks(inv.getRemarks());

        List<AmountCalculator.LineItemInput> items = new ArrayList<>();
        List<QuotationResponse.LineView> lineViews = new ArrayList<>();
        for (TaxInvoiceLine l : lines) {
            items.add(new AmountCalculator.LineItemInput(l.getDescription(), l.getHsnSac(),
                    l.getQty(), l.getRate(),
                    l.getTaxGroupId() == null ? null : l.getTaxGroupId().intValue(),
                    l.getGstRate()));
            QuotationResponse.LineView lv = new QuotationResponse.LineView();
            lv.description = l.getDescription();
            lv.hsnSac = l.getHsnSac();
            lv.qty = l.getQty();
            lv.rate = l.getRate();
            lv.taxGroupId = l.getTaxGroupId();
            lv.gstRate = l.getGstRate();
            lv.amount = l.getAmount();
            lineViews.add(lv);
        }
        r.setLines(lineViews);

        AmountCalculator.CalculationResult res = AmountCalculator.calculate(items);
        List<QuotationResponse.TaxGroupView> tvs = new ArrayList<>();
        for (AmountCalculator.TaxGroupResult g : res.taxGroups()) {
            QuotationResponse.TaxGroupView tv = new QuotationResponse.TaxGroupView();
            tv.taxGroupId = g.taxGroupId() == null ? null : g.taxGroupId().longValue();
            tv.gstRate = g.gstRate();
            tv.taxableAmount = g.taxableAmount();
            tv.gstAmount = g.gstAmount();
            tv.subtotal = g.groupSubtotal();
            tvs.add(tv);
        }
        r.setTaxGroups(tvs);
        r.setTotalAmount(res.total());
        r.setRoundOff(res.roundOff());
        r.setGrandTotal(res.grandTotal());
        r.setAmountInWords(res.amountInWords());

        inv.setTotalAmount(res.total());
        inv.setGrandTotal(res.grandTotal());
        inv.setAmountInWords(r.getAmountInWords());
        writeSnapshot(inv, r);
        return r;
    }

    private void writeSnapshot(TaxInvoice inv, TaxInvoiceResponse r) {
        try {
            inv.setSnapshot(objectMapper.writeValueAsString(r));
        } catch (JsonProcessingException e) {
            inv.setSnapshot("{}");
        }
    }

}

