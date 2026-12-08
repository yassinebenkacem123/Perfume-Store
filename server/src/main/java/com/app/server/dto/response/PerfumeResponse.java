package com.app.server.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PerfumeResponse(
        Long id,
        String name,
        String description,
        BigDecimal price,
        int stock,
        int volume,
        String imageUrl,
        boolean featured,
        Reference brand,
        Reference category,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {

    public record Reference(Long id, String name) {
    }
}
