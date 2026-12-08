package com.app.server.controller;

import com.app.server.dto.request.PerfumeFilter;
import com.app.server.dto.request.PerfumeRequest;
import com.app.server.dto.response.PerfumeResponse;
import com.app.server.service.PerfumeService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/perfumes")
public class PerfumeController {

    private final PerfumeService service;

    public PerfumeController(PerfumeService service) {
        this.service = service;
    }

    @GetMapping
    public List<PerfumeResponse> list(@Valid @ModelAttribute PerfumeFilter filter) {
        return service.list(filter);
    }

    @GetMapping("/{id}")
    public PerfumeResponse get(@PathVariable @Positive Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<PerfumeResponse> create(@Valid @RequestBody PerfumeRequest request) {
        PerfumeResponse response = service.create(request);
        return ResponseEntity.created(URI.create("/api/perfumes/" + response.id())).body(response);
    }

    @PutMapping("/{id}")
    public PerfumeResponse update(@PathVariable @Positive Long id, @Valid @RequestBody PerfumeRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
