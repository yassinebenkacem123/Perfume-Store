package com.app.server.service;

import com.app.server.dto.request.CategoryRequest;
import com.app.server.dto.response.CategoryResponse;
import com.app.server.entity.Category;
import com.app.server.exception.DuplicateResourceException;
import com.app.server.exception.RelationshipConflictException;
import com.app.server.exception.ResourceNotFoundException;
import com.app.server.mapper.CatalogMapper;
import com.app.server.repository.CategoryRepository;
import com.app.server.repository.PerfumeRepository;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categories;
    private final PerfumeRepository perfumes;

    public CategoryService(CategoryRepository categories, PerfumeRepository perfumes) {
        this.categories = categories;
        this.perfumes = perfumes;
    }

    public List<CategoryResponse> list() {
        Sort.TypedSort<Category> sort = Sort.sort(Category.class);
        return categories.findAll(sort.by(Category::getName).and(sort.by(Category::getId)))
                .stream().map(CatalogMapper::toResponse).toList();
    }

    public CategoryResponse get(Long id) {
        return CatalogMapper.toResponse(findEntity(id));
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        String name = request.name().strip();
        if (categories.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Category", name);
        }
        return CatalogMapper.toResponse(categories.save(new Category(name, request.description())));
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = findEntity(id);
        String name = request.name().strip();
        if (categories.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Category", name);
        }
        category.update(name, request.description());
        return CatalogMapper.toResponse(category);
    }

    @Transactional
    public void delete(Long id) {
        Category category = findEntity(id);
        if (perfumes.existsByCategoryId(id)) {
            throw new RelationshipConflictException("Category with ID " + id + " is still associated with perfumes");
        }
        categories.delete(category);
    }

    Category findEntity(Long id) {
        return categories.findById(id).orElseThrow(() -> new ResourceNotFoundException("Category", id));
    }
}
