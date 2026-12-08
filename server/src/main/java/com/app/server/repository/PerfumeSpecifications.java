package com.app.server.repository;

import com.app.server.dto.request.PerfumeFilter;
import com.app.server.entity.Perfume;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

public final class PerfumeSpecifications {

    private PerfumeSpecifications() {
    }

    public static Specification<Perfume> matching(PerfumeFilter filter) {
        return (root, query, builder) -> {
            List<Predicate> conditions = new ArrayList<>();
            if (filter.search() != null && !filter.search().isBlank()) {
                String search = filter.search().strip().toLowerCase(Locale.ROOT);
                Expression<String> catalogText = builder.concat(
                        root.get("name"), builder.concat(" ",
                                builder.concat(root.get("category").get("name"),
                                        builder.concat(" ", root.get("description")))));
                conditions.add(builder.gt(builder.locate(builder.lower(catalogText), search), 0));
            }
            if (filter.brandId() != null) {
                conditions.add(builder.equal(root.get("brand").get("id"), filter.brandId()));
            }
            if (filter.categoryId() != null) {
                conditions.add(builder.equal(root.get("category").get("id"), filter.categoryId()));
            }
            if (filter.minPrice() != null) {
                conditions.add(builder.greaterThanOrEqualTo(root.get("price"), filter.minPrice()));
            }
            if (filter.maxPrice() != null) {
                conditions.add(builder.lessThanOrEqualTo(root.get("price"), filter.maxPrice()));
            }
            if (filter.featured() != null) {
                conditions.add(builder.equal(root.get("featured"), filter.featured()));
            }
            return builder.and(conditions.toArray(Predicate[]::new));
        };
    }
}
