package com.app.server.service;

import com.app.server.dto.request.BrandRequest;
import com.app.server.dto.request.CategoryRequest;
import com.app.server.dto.request.PerfumeRequest;
import com.app.server.entity.Brand;
import com.app.server.entity.Category;
import com.app.server.entity.Perfume;
import com.app.server.exception.DuplicateResourceException;
import com.app.server.exception.RelationshipConflictException;
import com.app.server.exception.ResourceNotFoundException;
import com.app.server.repository.BrandRepository;
import com.app.server.repository.CategoryRepository;
import com.app.server.repository.PerfumeRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CatalogServiceTests {

    @Mock
    private BrandRepository brandRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private PerfumeRepository perfumeRepository;

    private BrandService brands;
    private CategoryService categories;
    private PerfumeService perfumes;

    @BeforeEach
    void setUp() {
        brands = new BrandService(brandRepository, perfumeRepository);
        categories = new CategoryService(categoryRepository, perfumeRepository);
        perfumes = new PerfumeService(perfumeRepository, brands, categories);
    }

    @Test
    void createsPerfumeWithResolvedRelationships() {
        when(brandRepository.findById(1L)).thenReturn(Optional.of(new Brand("Dior", null)));
        when(categoryRepository.findById(2L)).thenReturn(Optional.of(new Category("Men", null)));
        when(perfumeRepository.saveAndFlush(any(Perfume.class))).thenAnswer(call -> call.getArgument(0));

        var perfume = perfumes.create(request(25));

        assertThat(perfume.name()).isEqualTo("Sauvage");
        assertThat(perfume.brand().name()).isEqualTo("Dior");
        assertThat(perfume.category().name()).isEqualTo("Men");
        assertThat(perfume.stock()).isEqualTo(25);
    }

    @Test
    void rejectsUnknownBrandBeforeWriting() {
        assertThatThrownBy(() -> perfumes.create(request(25)))
                .isInstanceOf(ResourceNotFoundException.class).hasMessageContaining("Brand with ID 1");
        verifyNoInteractions(perfumeRepository, categoryRepository);
    }

    @Test
    void rejectsUnknownCategoryBeforeWriting() {
        when(brandRepository.findById(1L)).thenReturn(Optional.of(new Brand("Dior", null)));

        assertThatThrownBy(() -> perfumes.create(request(25)))
                .isInstanceOf(ResourceNotFoundException.class).hasMessageContaining("Category with ID 2");
        verifyNoInteractions(perfumeRepository);
    }

    @Test
    void updatesStockAndDeletesAnExistingPerfume() {
        var brand = new Brand("Dior", null);
        var category = new Category("Men", null);
        var perfume = new Perfume("Sauvage", "Woody", new BigDecimal("950.00"), 25, 100, "/image.jpg", true,
                brand, category);
        when(perfumeRepository.findById(4L)).thenReturn(Optional.of(perfume));
        when(brandRepository.findById(1L)).thenReturn(Optional.of(brand));
        when(categoryRepository.findById(2L)).thenReturn(Optional.of(category));

        var updated = perfumes.update(4L, request(0));
        assertThat(updated.stock()).isZero();
        assertThat(updated.featured()).isTrue();
        perfumes.delete(4L);
        verify(perfumeRepository).delete(perfume);
    }

    @Test
    void detectsDuplicateBrandAndCategoryNames() {
        when(brandRepository.existsByNameIgnoreCase("dior")).thenReturn(true);
        when(categoryRepository.existsByNameIgnoreCase("men")).thenReturn(true);

        assertThatThrownBy(() -> brands.create(new BrandRequest(" dior ", null)))
                .isInstanceOf(DuplicateResourceException.class);
        assertThatThrownBy(() -> categories.create(new CategoryRequest("men", null)))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void preventsDeletingReferencedBrandAndCategory() {
        when(brandRepository.findById(1L)).thenReturn(Optional.of(new Brand("Dior", null)));
        when(categoryRepository.findById(2L)).thenReturn(Optional.of(new Category("Men", null)));
        when(perfumeRepository.existsByBrandId(1L)).thenReturn(true);
        when(perfumeRepository.existsByCategoryId(2L)).thenReturn(true);

        assertThatThrownBy(() -> brands.delete(1L)).isInstanceOf(RelationshipConflictException.class);
        assertThatThrownBy(() -> categories.delete(2L)).isInstanceOf(RelationshipConflictException.class);
    }

    private static PerfumeRequest request(int stock) {
        return new PerfumeRequest(" Sauvage ", "A fresh and woody fragrance.", new BigDecimal("950.00"),
                stock, 100, "/image.jpg", 1L, 2L, null);
    }
}
