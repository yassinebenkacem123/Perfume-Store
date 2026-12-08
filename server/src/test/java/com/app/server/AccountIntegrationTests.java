package com.app.server;

import com.app.server.repository.CustomerAccountRepository;
import com.app.server.repository.BrandRepository;
import com.app.server.repository.CategoryRepository;
import com.app.server.entity.Brand;
import com.app.server.entity.Category;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:account-tests;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "ADMIN_EMAIL=admin@example.test",
    "ADMIN_PASSWORD=local-test-password"
})
@AutoConfigureMockMvc
class AccountIntegrationTests {

    private static final String REGISTER = """
            {"name":"Test Customer","email":"Customer@example.test","password":"example-passphrase"}
            """;
    private static final String LOGIN = """
            {"email":"CUSTOMER@example.test","password":"example-passphrase"}
            """;

    @Autowired
    MockMvc mvc;

    @Autowired
    CustomerAccountRepository accounts;

    @Autowired
    BrandRepository brands;

    @Autowired
    CategoryRepository categories;

    @Test
    void registersAuthenticatesRestoresAndEndsSession() throws Exception {
        mvc.perform(get("/api/auth/session")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(REGISTER))
                .andExpect(status().isForbidden());

        MvcResult csrf = fetchCsrf(new MockHttpSession());
        MockHttpSession session = (MockHttpSession) csrf.getRequest().getSession(false);
        String guestSessionId = session.getId();

        mvc.perform(post("/api/auth/register").session(session).header("X-CSRF-TOKEN", token(csrf))
                        .contentType(MediaType.APPLICATION_JSON).content(REGISTER))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("customer@example.test"))
                .andExpect(jsonPath("$.admin").value(false))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        assertThat(session.getId()).isNotEqualTo(guestSessionId);
        assertThat(accounts.findByEmail("customer@example.test").orElseThrow().getPasswordHash())
                .isNotBlank().isNotEqualTo("example-passphrase");

        mvc.perform(get("/api/auth/session").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Customer"));

        mvc.perform(post("/api/auth/logout").session(session).header("X-CSRF-TOKEN", token(csrf)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/logout").session(session).header("X-CSRF-TOKEN", token(fetchCsrf(session))))
                .andExpect(status().isNoContent());
        assertThat(session.isInvalid()).isTrue();

        MockHttpSession nextSession = new MockHttpSession();
        String nextToken = token(fetchCsrf(nextSession));
        mvc.perform(post("/api/auth/register").session(nextSession).header("X-CSRF-TOKEN", nextToken)
                        .contentType(MediaType.APPLICATION_JSON).content(REGISTER.toLowerCase(java.util.Locale.ROOT)))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/auth/login").session(nextSession).header("X-CSRF-TOKEN", nextToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(LOGIN.replace("example-passphrase", "incorrect-password")))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").session(nextSession).header("X-CSRF-TOKEN", nextToken)
                        .contentType(MediaType.APPLICATION_JSON).content(LOGIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("customer@example.test"));
        mvc.perform(get("/api/auth/session").session(nextSession)).andExpect(status().isOk());
        mvc.perform(post("/api/perfumes").session(nextSession).header("X-CSRF-TOKEN", token(fetchCsrf(nextSession)))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminManagesProductsAndPublicCatalogReflectsChanges() throws Exception {
        long brandId = brands.saveAndFlush(new Brand("Test Brand", null)).getId();
        long categoryId = categories.saveAndFlush(new Category("Test Family", null)).getId();
        String product = """
                {"name":"Admin Perfume","description":"Catalog test","price":49.95,"stock":3,"volume":50,
                "imageUrl":"/images/golden-elixir.webp","brandId":%d,"categoryId":%d,"featured":true}
                """.formatted(brandId, categoryId);

        MockHttpSession visitor = new MockHttpSession();
        mvc.perform(post("/api/perfumes").session(visitor).header("X-CSRF-TOKEN", token(fetchCsrf(visitor)))
                        .contentType(MediaType.APPLICATION_JSON).content(product))
                .andExpect(status().isUnauthorized());
        MockHttpSession admin = new MockHttpSession();
        mvc.perform(post("/api/auth/login").session(admin).header("X-CSRF-TOKEN", token(fetchCsrf(admin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@example.test","password":"local-test-password"}
                                """))
                .andExpect(status().isOk()).andExpect(jsonPath("$.admin").value(true));

        mvc.perform(post("/api/perfumes").session(admin).contentType(MediaType.APPLICATION_JSON).content(product))
                .andExpect(status().isForbidden());

        String token = token(fetchCsrf(admin));
        MvcResult created = mvc.perform(post("/api/perfumes").session(admin).header("X-CSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_JSON).content(product))
                .andExpect(status().isCreated()).andReturn();
        String path = created.getResponse().getHeader("Location");
        mvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.stock").value(3));
        mvc.perform(put(path).session(admin).header("X-CSRF-TOKEN", token).contentType(MediaType.APPLICATION_JSON)
                        .content(product.replace("\"stock\":3", "\"stock\":7")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.stock").value(7));
        mvc.perform(delete(path).session(admin).header("X-CSRF-TOKEN", token)).andExpect(status().isNoContent());
        mvc.perform(get(path)).andExpect(status().isNotFound());
    }

    private MvcResult fetchCsrf(MockHttpSession session) throws Exception {
        return mvc.perform(get("/api/auth/csrf").session(session)).andExpect(status().isOk()).andReturn();
    }

    private String token(MvcResult csrf) throws Exception {
        return JsonPath.read(csrf.getResponse().getContentAsString(), "$.token");
    }
}
