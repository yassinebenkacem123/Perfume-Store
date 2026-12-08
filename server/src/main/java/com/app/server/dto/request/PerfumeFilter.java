package com.app.server.dto.request;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record PerfumeFilter(
        @Size(max = 160) String search,
        @Positive Long brandId,
        @Positive Long categoryId,
        @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal minPrice,
        @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal maxPrice,
        Boolean featured,
        @Pattern(regexp = "featured|price-low|price-high", message = "must be featured, price-low, or price-high")
        String sort
) {

    @AssertTrue(message = "minPrice must be less than or equal to maxPrice")
    public boolean isValidPriceRange() {
        return minPrice == null || maxPrice == null || minPrice.compareTo(maxPrice) <= 0;
    }
}
