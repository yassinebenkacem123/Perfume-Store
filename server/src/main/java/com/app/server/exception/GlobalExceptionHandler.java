package com.app.server.exception;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Object> notFound(ResourceNotFoundException exception, HttpServletRequest request) {
        return error(HttpStatus.NOT_FOUND, exception.getMessage(), request);
    }

    @ExceptionHandler({DuplicateResourceException.class, RelationshipConflictException.class})
    public ResponseEntity<Object> conflict(RuntimeException exception, HttpServletRequest request) {
        return error(HttpStatus.CONFLICT, exception.getMessage(), request);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Object> integrityConflict(HttpServletRequest request) {
        return error(HttpStatus.CONFLICT, "The change conflicts with a catalog data constraint", request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> unexpectedError(Exception exception, HttpServletRequest request) {
        LOG.error("Unhandled exception serving {}", request.getRequestURI(), exception);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred", request);
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception exception, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        HttpServletRequest servletRequest = ((ServletWebRequest) request).getRequest();
        HttpStatus status = HttpStatus.valueOf(statusCode.value());
        Map<String, String> fields = new LinkedHashMap<>();

        if (exception instanceof BindException binding) {
            binding.getFieldErrors().forEach(field -> fields.putIfAbsent(
                    field.getField(), field.isBindingFailure() ? "Invalid value" : field.getDefaultMessage()));
            binding.getGlobalErrors().forEach(field -> fields.putIfAbsent(
                    field.getObjectName(), field.getDefaultMessage()));
        } else if (exception instanceof HandlerMethodValidationException validation && status.is4xxClientError()) {
            validation.getParameterValidationResults().forEach(result -> result.getResolvableErrors()
                    .forEach(error -> fields.putIfAbsent(
                            result.getMethodParameter().getParameterName(), error.getDefaultMessage())));
        }

        String message = status.is5xxServerError() ? "An unexpected error occurred" : status.getReasonPhrase();
        if (status == HttpStatus.BAD_REQUEST) {
            message = fields.isEmpty() ? "The request body or parameters are invalid" : "Request validation failed";
        }
        return super.handleExceptionInternal(
                exception, payload(status, message, servletRequest, fields), headers, status, request);
    }

    private ResponseEntity<Object> error(HttpStatus status, String message, HttpServletRequest request) {
        return ResponseEntity.status(status).body(payload(status, message, request, Map.of()));
    }

    private Map<String, Object> payload(
            HttpStatus status, String message, HttpServletRequest request, Map<String, String> fields) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("status", status.value());
        result.put("error", status.getReasonPhrase());
        result.put("message", message);
        result.put("path", request.getRequestURI());
        result.put("timestamp", Instant.now().toString());
        if (!fields.isEmpty()) {
            result.put("fieldErrors", fields);
        }
        return result;
    }
}
