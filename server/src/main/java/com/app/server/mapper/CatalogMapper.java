package com.app.server.mapper;

import com.app.server.dto.response.BrandResponse;
import com.app.server.dto.response.CategoryResponse;
import com.app.server.dto.response.PerfumeResponse;
import com.app.server.dto.response.PerfumeResponse.Reference;
import com.app.server.entity.Brand;
import com.app.server.entity.Category;
import com.app.server.entity.Perfume;

public final class CatalogMapper {

    private CatalogMapper() {
    }

    public static BrandResponse toResponse(Brand brand) {
        return new BrandResponse(brand.getId(), brand.getName(), brand.getDescription());
    }

    public static CategoryResponse toResponse(Category category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getDescription());
    }

    public static PerfumeResponse toResponse(Perfume perfume) {
        Brand brand = perfume.getBrand();
        Category category = perfume.getCategory();
        return new PerfumeResponse(
                perfume.getId(), perfume.getName(), perfume.getDescription(), perfume.getPrice(),
                perfume.getStock(), perfume.getVolume(), perfume.getImageUrl(), perfume.isFeatured(),
                new Reference(brand.getId(), brand.getName()),
                new Reference(category.getId(), category.getName()),
                perfume.getCreatedAt(), perfume.getUpdatedAt()
        );
    }
}
