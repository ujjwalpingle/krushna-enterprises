package com.krushna.solar.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krushna.solar.dto.*;
import com.krushna.solar.model.Quotation;
import com.krushna.solar.model.QuotationLine;
import com.krushna.solar.model.Customer;
import com.krushna.solar.repository.CustomerRepository;
import com.krushna.solar.repository.QuotationLineRepository;
import com.krushna.solar.repository.QuotationRepository;
import com.krushna.solar.util.AmountCalculator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class QuotationService {

    private final QuotationRepository quotationRepo;
    private final QuotationLineRepository lineRepo;
    private final TaxGroupService taxGroupService;
    private final CustomerRepository customerRepo;
    private final DocumentNumberGenerator numberGen;
    private final ObjectMapper objectMapper;

    public QuotationService(QuotationRepository quotationRepo, QuotationLineRepository lineRepo,
                           TaxGroupService taxGroupService, CustomerRepository customerRepo,
                           DocumentNumberGenerator numberGen, ObjectMapper objectMapper) {
        this.quotationRepo = quotationRepo;
        this.lineRepo = lineRepo;
        this.taxGroupService = taxGroupService;
        this.customerRepo = customerRepo;
        this.numberGen = numberGen;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public QuotationResponse create(QuotationRequest req) {
        Quotation q = new Quotation();
        q.setQuotationNumber(numberGen.next((int) quotationRepo.count()));
        q.setStatus(parseStatus(req.getStatus()));
        q.setCreatedDate(LocalDate.now());
        q.setValidUpto(req.getValidUpto());
        q.setReference(req.getReference());
        q.setPlaceOfSupply(defaultStr(req.getPlaceOfSupply(), "Maharashtra"));
        applyCustomer(q, req);

        Quotation saved = quotationRepo.save(q);
        List<QuotationLine> lines = persistLines(req, saved.getId());
        return toResponse(saved, lines);
    }

    @Transactional
    public QuotationResponse update(Long id, QuotationRequest req) {
        Quotation q = quotationRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Quotation not found: " + id));
        q.setReference(req.getReference());
        if (req.getValidUpto() != null) q.setValidUpto(req.getValidUpto());
        if (req.getPlaceOfSupply() != null) q.setPlaceOfSupply(req.getPlaceOfSupply());
        applyCustomer(q, req);

        lineRepo.deleteByQuotationId(id);
        List<QuotationLine> lines = persistLines(req, id);
        Quotation saved = quotationRepo.save(q);
        return toResponse(saved, lines);
    }

    @Transactional
    public QuotationResponse changeStatus(Long id, Quotation.Status status) {
        Quotation q = quotationRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Quotation not found: " + id));
        q.setStatus(status);
        Quotation saved = quotationRepo.save(q);
        return toResponse(saved, lineRepo.findByQuotationIdOrderByLineNoAsc(id));
    }

    @Transactional(readOnly = true)
    public QuotationResponse get(Long id) {
        Quotation q = quotationRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Quotation not found: " + id));
        return toResponse(q, lineRepo.findByQuotationIdOrderByLineNoAsc(id));
    }

    @Transactional(readOnly = true)
    public List<QuotationResponse> list() {
        return quotationRepo.findByOrderByCreatedDateDesc().stream()
                .map(q -> toResponse(q, lineRepo.findByQuotationIdOrderByLineNoAsc(q.getId())))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<QuotationResponse> listByStatus(Quotation.Status status) {
        return quotationRepo.findByStatusOrderByCreatedDateDesc(status).stream()
                .map(q -> toResponse(q, lineRepo.findByQuotationIdOrderByLineNoAsc(q.getId())))
                .collect(Collectors.toList());
    }

    @Transactional
    public void delete(Long id) {
        if (!quotationRepo.existsById(id)) {
            throw new IllegalArgumentException("Quotation not found: " + id);
        }
        lineRepo.deleteByQuotationId(id);
        quotationRepo.deleteById(id);
    }

    // ---- helpers ----

    private void applyCustomer(Quotation q, QuotationRequest req) {
        if (req.getCustomerId() != null) {
            Customer c = customerRepo.findById(req.getCustomerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + req.getCustomerId()));
            q.setCustomerId(c.getId());
            q.setCustomerName(c.getName());
            q.setCustomerAddress(c.fullAddress());
            if (req.getBillTo() == null) q.setBillTo(c.getName());
            if (req.getBillToAddress() == null) q.setBillToAddress(c.fullAddress());
        } else {
            q.setCustomerName(req.getCustomerName());
            q.setCustomerAddress(req.getCustomerAddress());
            q.setBillTo(req.getBillTo());
            q.setBillToAddress(req.getBillToAddress());
        }
        q.setShipToAddress(req.getShipToAddress());
    }

    private List<QuotationLine> persistLines(QuotationRequest req, Long quotationId) {
        List<QuotationLine> lines = new ArrayList<>();
        int no = 1;
        for (LineInput in : req.getLines()) {
            QuotationLine l = new QuotationLine();
            l.setQuotationId(quotationId);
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

    public QuotationResponse toResponse(Quotation q, List<QuotationLine> lines) {
        QuotationResponse r = new QuotationResponse();
        r.setId(q.getId());
        r.setQuotationNumber(q.getQuotationNumber());
        r.setStatus(q.getStatus() == null ? null : q.getStatus().name());
        r.setCustomerId(q.getCustomerId());
        r.setCustomerName(q.getCustomerName());
        r.setCustomerAddress(q.getCustomerAddress());
        r.setBillTo(q.getBillTo());
        r.setBillToAddress(q.getBillToAddress());
        r.setShipToAddress(q.getShipToAddress());
        r.setReference(q.getReference());
        r.setPlaceOfSupply(q.getPlaceOfSupply());
        r.setCreatedDate(q.getCreatedDate());
        r.setValidUpto(q.getValidUpto());
        r.setConvertedInvoiceId(q.getConvertedInvoiceId());

        List<AmountCalculator.LineItemInput> items = new ArrayList<>();
        List<QuotationResponse.LineView> lineViews = new ArrayList<>();
        for (QuotationLine l : lines) {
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

        q.setTotalAmount(res.total());
        q.setGrandTotal(res.grandTotal());
        writeSnapshot(q, r);
        return r;
    }

    private void writeSnapshot(Quotation q, QuotationResponse r) {
        try {
            q.setSnapshot(objectMapper.writeValueAsString(r));
        } catch (JsonProcessingException e) {
            q.setSnapshot("{}");
        }
    }

    private Quotation.Status parseStatus(String s) {
        if (s == null || s.isBlank()) return Quotation.Status.DRAFT;
        try {
            return Quotation.Status.valueOf(s.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return Quotation.Status.DRAFT;
        }
    }

    private String defaultStr(String v, String def) {
        return (v == null || v.isBlank()) ? def : v;
    }
}

