package com.app.server.service;

import com.app.server.entity.CustomerAccount;
import com.app.server.repository.CustomerAccountRepository;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AccountService {

    private final CustomerAccountRepository accounts;
    private final PasswordEncoder passwords;
    private final String dummyHash;

    public AccountService(CustomerAccountRepository accounts, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    public AccountProfile register(String name, String email, String password) {
        CustomerAccount saved = accounts.saveAndFlush(
                new CustomerAccount(name.strip(), normalizeEmail(email), passwords.encode(password), false));
        return profile(saved);
    }

    public void provisionAdmin(String email, String password) {
        String normalizedEmail = normalizeEmail(email);
        Optional<CustomerAccount> existing = accounts.findByEmail(normalizedEmail);
        if (existing.isPresent()) {
            if (!existing.get().isAdmin()) {
                throw new IllegalStateException("ADMIN_EMAIL belongs to an existing customer. Choose a separate admin address.");
            }
            return;
        }
        accounts.saveAndFlush(new CustomerAccount("Administrator", normalizedEmail, passwords.encode(password), true));
    }

    public Optional<AccountProfile> authenticate(String email, String password) {
        Optional<CustomerAccount> account = accounts.findByEmail(normalizeEmail(email));
        String hash = account.map(item -> item.getPasswordHash()).orElse(dummyHash);
        return passwords.matches(password, hash) ? account.map(this::profile) : Optional.empty();
    }

    private String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private AccountProfile profile(CustomerAccount account) {
        return new AccountProfile(account.getId(), account.getName(), account.getEmail(), account.isAdmin());
    }

    public record AccountProfile(Long id, String name, String email, boolean admin) {}
}
