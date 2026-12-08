package com.app.server.service;

import com.app.server.dto.request.PerfumeFilter;
import com.app.server.dto.request.PerfumeRequest;
import com.app.server.dto.response.PerfumeResponse;
import com.app.server.entity.Brand;
import com.app.server.entity.Category;
import com.app.server.entity.Perfume;
import com.app.server.exception.ResourceNotFoundException;
import com.app.server.mapper.CatalogMapper;
import com.app.server.repository.PerfumeRepository;
import com.app.server.repository.PerfumeSpecifications;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class PerfumeService {

    private final PerfumeRepository perfumes;
    private final BrandService brands;
    private final CategoryService categories;

    public PerfumeService(PerfumeRepository perfumes, BrandService brands, CategoryService categories) {
        this.perfumes = perfumes;
        this.brands = brands;
        this.categories = categories;
    }

    public List<PerfumeResponse> list(PerfumeFilter filter) {
        String order = filter.sort() == null ? "featured" : filter.sort();
        Sort.TypedSort<Perfume> typedSort = Sort.sort(Perfume.class);
        Sort sort = switch (order) {
            case "price-low" -> typedSort.by(Perfume::getPrice).ascending();
            case "price-high" -> typedSort.by(Perfume::getPrice).descending();
            default -> typedSort.by(Perfume::isFeatured).descending();
        };
        return perfumes.findAll(PerfumeSpecifications.matching(filter), sort.and(typedSort.by(Perfume::getId)))
                .stream().map(CatalogMapper::toResponse).toList();
    }

    public PerfumeResponse get(Long id) {
        return CatalogMapper.toResponse(findEntity(id));
    }

    @Transactional
    public PerfumeResponse create(PerfumeRequest request) {
        Brand brand = brands.findEntity(request.brandId());
        Category category = categories.findEntity(request.categoryId());
        Perfume perfume = new Perfume(
                request.name().strip(), request.description().strip(), request.price(), request.stock(),
                request.volume(), request.imageUrl().strip(), Boolean.TRUE.equals(request.featured()), brand, category
        );
        return CatalogMapper.toResponse(perfumes.saveAndFlush(perfume));
    }

    @Transactional
    public PerfumeResponse update(Long id, PerfumeRequest request) {
        Perfume perfume = findEntity(id);
        Brand brand = brands.findEntity(request.brandId());
        Category category = categories.findEntity(request.categoryId());
        perfume.update(
                request.name().strip(), request.description().strip(), request.price(), request.stock(),
                request.volume(), request.imageUrl().strip(),
                request.featured() == null ? perfume.isFeatured() : request.featured(), brand, category
        );
        perfumes.flush();
        return CatalogMapper.toResponse(perfume);
    }

    @Transactional
    public void delete(Long id) {
        perfumes.delete(findEntity(id));
    }

    private Perfume findEntity(Long id) {
        return perfumes.findById(id).orElseThrow(() -> new ResourceNotFoundException("Perfume", id));
    }
}
