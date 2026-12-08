package com.app.server.config;

import com.app.server.service.AccountService;
import jakarta.validation.Validator;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AdminBootstrap {

    @Bean
    ApplicationRunner provisionAdministrator(AccountService accounts, Validator validator,
            @Value("${ADMIN_EMAIL:}") String email, @Value("${ADMIN_PASSWORD:}") String password) {
        return args -> {
            if (email.isBlank() && password.isEmpty()) {
                return;
            }
            BootstrapCredentials credentials = new BootstrapCredentials(email.strip(), password);
            if (!validator.validate(credentials).isEmpty()) {
                throw new IllegalStateException("Set ADMIN_EMAIL to a valid address and ADMIN_PASSWORD to 8–128 characters.");
            }
            accounts.provisionAdmin(credentials.email(), credentials.password());
        };
    }

    private record BootstrapCredentials(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 128) String password) {}
}
