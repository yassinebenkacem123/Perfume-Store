package com.app.server;

import com.app.server.config.AccountSecurityConfiguration;
import com.app.server.controller.BrandController;
import com.app.server.controller.CategoryController;
import com.app.server.controller.HealthController;
import com.app.server.controller.PerfumeController;
import com.app.server.dto.request.PerfumeFilter;
import com.app.server.dto.request.PerfumeRequest;
import com.app.server.dto.response.PerfumeResponse;
import com.app.server.dto.response.PerfumeResponse.Reference;
import com.app.server.exception.DuplicateResourceException;
import com.app.server.exception.RelationshipConflictException;
import com.app.server.exception.ResourceNotFoundException;
import com.app.server.service.BrandService;
import com.app.server.service.CategoryService;
import com.app.server.service.PerfumeService;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({BrandController.class, CategoryController.class, PerfumeController.class, HealthController.class})
@Import(AccountSecurityConfiguration.class)
@AutoConfigureMockMvc(addFilters = false)
class CatalogMvcTests {

    private static final String PERFUME_JSON = """
            {
                "name": "Sauvage",
                "description": "A fresh and woody fragrance.",
                "price": 950.00,
                "stock": 25,
                "volume": 100,
                "imageUrl": "/images/perfumes/sauvage.jpg",
                "brandId": 1,
                "categoryId": 2
            }
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private PerfumeService perfumes;

    @MockitoBean
    private BrandService brands;

    @MockitoBean
    private CategoryService categories;

    @Test
    void createsPerfumeAndReturnsLocation() throws Exception {
        when(perfumes.create(any(PerfumeRequest.class))).thenReturn(response());
        mvc.perform(post("/api/perfumes").contentType(MediaType.APPLICATION_JSON).content(PERFUME_JSON))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/perfumes/4"))
                .andExpect(jsonPath("$.price").value(950))
                .andExpect(jsonPath("$.brand.name").value("Dior"))
                .andExpect(jsonPath("$.category.id").value(2));
    }

    @Test
    void listsPerfumesAndBindsCombinedFilters() throws Exception {
        var filter = new PerfumeFilter("Sauv", 1L, 2L, new BigDecimal("900"), new BigDecimal("1000"),
                true, "price-high");
        when(perfumes.list(filter)).thenReturn(List.of(response()));
        mvc.perform(get("/api/perfumes").param("search", "Sauv").param("brandId", "1")
                        .param("categoryId", "2").param("minPrice", "900").param("maxPrice", "1000")
                        .param("featured", "true").param("sort", "price-high"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(4));
        verify(perfumes).list(filter);
    }

    @Test
    void retrievesUpdatesAndDeletesPerfume() throws Exception {
        when(perfumes.get(4L)).thenReturn(response());
        when(perfumes.update(eq(4L), any(PerfumeRequest.class))).thenReturn(response());

        mvc.perform(get("/api/perfumes/4")).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(4));
        mvc.perform(put("/api/perfumes/4").contentType(MediaType.APPLICATION_JSON).content(PERFUME_JSON))
                .andExpect(status().isOk()).andExpect(jsonPath("$.stock").value(25));
        mvc.perform(delete("/api/perfumes/4")).andExpect(status().isNoContent());
        verify(perfumes).delete(4L);
    }

    @Test
    void returnsNotFoundWithRequestPath() throws Exception {
        when(perfumes.get(999L)).thenThrow(new ResourceNotFoundException("Perfume", 999L));

        mvc.perform(get("/api/perfumes/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Perfume with ID 999 was not found"))
                .andExpect(jsonPath("$.path").value("/api/perfumes/999"))
                .andExpect(jsonPath("$.timestamp").isString());
    }

    @Test
    void rejectsNonpositivePriceAndNegativeStock() throws Exception {
        String invalid = PERFUME_JSON.replace("950.00", "0").replace("\"stock\": 25", "\"stock\": -1");

        mvc.perform(post("/api/perfumes").contentType(MediaType.APPLICATION_JSON).content(invalid))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.price").isString())
                .andExpect(jsonPath("$.fieldErrors.stock").isString());
        verifyNoInteractions(perfumes);
    }

    @Test
    void rejectsMalformedFilterAndInvertedPriceRange() throws Exception {
        mvc.perform(get("/api/perfumes").param("brandId", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.brandId").value("Invalid value"));
        mvc.perform(get("/api/perfumes").param("minPrice", "950").param("maxPrice", "400"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.validPriceRange").isString());
        mvc.perform(get("/api/perfumes").param("sort", "stock"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.sort").isString());
        mvc.perform(get("/api/perfumes/-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.id").isString());
        verifyNoInteractions(perfumes);
    }

    @ParameterizedTest
    @ValueSource(strings = {"Brand", "Category"})
    void reportsMissingReference(String resource) throws Exception {
        when(perfumes.create(any(PerfumeRequest.class))).thenThrow(new ResourceNotFoundException(resource, 1L));

        mvc.perform(post("/api/perfumes").contentType(MediaType.APPLICATION_JSON).content(PERFUME_JSON))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(resource + " with ID 1 was not found"));
    }

    @Test
    void reportsDuplicateAndRelationshipConflicts() throws Exception {
        when(brands.create(any())).thenThrow(new DuplicateResourceException("Brand", "Dior"));
        when(categories.create(any())).thenThrow(new DuplicateResourceException("Category", "Men"));
        doThrow(new RelationshipConflictException("Category with ID 2 is still associated with perfumes"))
                .when(categories).delete(2L);

        mvc.perform(post("/api/brands").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Dior\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/categories").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Men\"}"))
                .andExpect(status().isConflict());
        mvc.perform(delete("/api/categories/2")).andExpect(status().isConflict());
    }

    @Test
    void reportsApplicationLiveness() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
    }

    private static PerfumeResponse response() {
        var timestamp = LocalDateTime.of(2026, 12, 8, 12, 0);
        return new PerfumeResponse(4L, "Sauvage", "A fresh and woody fragrance.", new BigDecimal("950.00"),
                25, 100, "/images/perfumes/sauvage.jpg", true, new Reference(1L, "Dior"), new Reference(2L, "Men"),
                timestamp, timestamp);
    }
}
