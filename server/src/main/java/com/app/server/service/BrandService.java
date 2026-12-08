package com.app.server.service;

import com.app.server.dto.request.BrandRequest;
import com.app.server.dto.response.BrandResponse;
import com.app.server.entity.Brand;
import com.app.server.exception.DuplicateResourceException;
import com.app.server.exception.RelationshipConflictException;
import com.app.server.exception.ResourceNotFoundException;
import com.app.server.mapper.CatalogMapper;
import com.app.server.repository.BrandRepository;
import com.app.server.repository.PerfumeRepository;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class BrandService {

    private final BrandRepository brands;
    private final PerfumeRepository perfumes;

    public BrandService(BrandRepository brands, PerfumeRepository perfumes) {
        this.brands = brands;
        this.perfumes = perfumes;
    }

    public List<BrandResponse> list() {
        Sort.TypedSort<Brand> sort = Sort.sort(Brand.class);
        return brands.findAll(sort.by(Brand::getName).and(sort.by(Brand::getId)))
                .stream().map(CatalogMapper::toResponse).toList();
    }

    public BrandResponse get(Long id) {
        return CatalogMapper.toResponse(findEntity(id));
    }

    @Transactional
    public BrandResponse create(BrandRequest request) {
        String name = request.name().strip();
        if (brands.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Brand", name);
        }
        return CatalogMapper.toResponse(brands.save(new Brand(name, request.description())));
    }

    @Transactional
    public BrandResponse update(Long id, BrandRequest request) {
        Brand brand = findEntity(id);
        String name = request.name().strip();
        if (brands.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Brand", name);
        }
        brand.update(name, request.description());
        return CatalogMapper.toResponse(brand);
    }

    @Transactional
    public void delete(Long id) {
        Brand brand = findEntity(id);
        if (perfumes.existsByBrandId(id)) {
            throw new RelationshipConflictException("Brand with ID " + id + " is still associated with perfumes");
        }
        brands.delete(brand);
    }

    Brand findEntity(Long id) {
        return brands.findById(id).orElseThrow(() -> new ResourceNotFoundException("Brand", id));
    }
}
