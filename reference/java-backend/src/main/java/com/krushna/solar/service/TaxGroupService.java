package com.krushna.solar.service;

import com.krushna.solar.model.TaxGroup;
import com.krushna.solar.repository.TaxGroupRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class TaxGroupService {

    private final TaxGroupRepository repo;
    private final Map<Long, BigDecimal> rateCache = new ConcurrentHashMap<>();

    public TaxGroupService(TaxGroupRepository repo) {
        this.repo = repo;
    }

    public List<TaxGroup> all() {
        return repo.findByOrderBySortOrderAsc();
    }

    public TaxGroup create(TaxGroup group) {
        if (repo.existsByName(group.getName())) {
            throw new IllegalArgumentException("Tax group '" + group.getName() + "' already exists");
        }
        return repo.save(group);
    }

    public TaxGroup update(TaxGroup group) {
        TaxGroup existing = repo.findById(group.getId())
                .orElseThrow(() -> new IllegalArgumentException("Tax group not found: " + group.getId()));
        existing.setName(group.getName());
        existing.setGstRate(group.getGstRate());
        if (group.getSortOrder() != null) existing.setSortOrder(group.getSortOrder());
        existing.setActive(group.isActive());
        return repo.save(existing);
    }

    public void delete(Long id) {
        rateCache.remove(id);
        repo.deleteById(id);
    }

    /** Resolve the GST rate for a tax group id, or null when no group chosen. */
    public BigDecimal resolveRate(Long taxGroupId) {
        if (taxGroupId == null) return null;
        return rateCache.computeIfAbsent(taxGroupId, id ->
                repo.findById(id).map(TaxGroup::getGstRate).orElse(BigDecimal.ZERO));
    }

    public List<TaxGroup> active() {
        return all().stream().filter(TaxGroup::isActive).collect(Collectors.toList());
    }

    public Optional<TaxGroup> find(Long id) {
        return repo.findById(id);
    }
}
