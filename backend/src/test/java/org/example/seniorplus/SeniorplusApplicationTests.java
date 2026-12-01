package org.example.seniorplus;

import org.example.seniorplus.domain.Idoso;
import org.example.seniorplus.domain.Cuidador;
import org.example.seniorplus.domain.CaregiverLinkRequest;
import org.example.seniorplus.dto.MensagemRequest;
import org.example.seniorplus.dto.MensagemResponse;
import org.example.seniorplus.dto.UsuarioResponse;
import org.example.seniorplus.domain.Role;
import org.example.seniorplus.domain.Usuario;
import org.example.seniorplus.repository.IdosoRepository;
import org.example.seniorplus.repository.MensagemRepository;
import org.example.seniorplus.repository.UsuarioRepository;
import org.example.seniorplus.repository.CuidadorRepository;
import org.example.seniorplus.repository.CaregiverLinkRequestRepository;
import org.example.seniorplus.domain.CaregiverLinkStatus;
import org.example.seniorplus.service.MensagemService;
import org.example.seniorplus.service.CaregiverLinkService;
import org.example.seniorplus.service.AzureStorageService;
import org.example.seniorplus.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.List;
import java.sql.DriverManager;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@SpringBootTest
@AutoConfigureMockMvc
class SeniorplusApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private IdosoRepository idosoRepository;

    @Autowired
    private MensagemService mensagemService;

    @Autowired
    private MensagemRepository mensagemRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private CuidadorRepository cuidadorRepository;

    @Autowired
    private CaregiverLinkService caregiverLinkService;

    @Autowired
    private CaregiverLinkRequestRepository linkRepository;

    @MockitoBean
    private AzureStorageService storage;

    @Autowired
    private JwtService jwtService;

    @BeforeEach
    void limparMensagensDeTeste() {
        mensagemRepository.deleteAll();
        idosoRepository.deleteById("12345678901");
    }

    @Test
    void contextLoads() {
    }

    @Test
    void actuatorHealthReportsDatabaseStatus() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components.db.status").value("UP"));
    }

        @Test
        void azureFrontendCanReachRegistrationButOtherOriginsAreRejected() throws Exception {
        String origin = "https://icy-rock-0cc47c010.5.azurestaticapps.net";
        mockMvc.perform(options("/api/v1/auth/register")
                .header("Origin", origin)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "content-type"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", origin));
        mockMvc.perform(post("/api/v1/auth/register")
                .header("Origin", origin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isBadRequest())
            .andExpect(header().string("Access-Control-Allow-Origin", origin));
        mockMvc.perform(post("/api/v1/auth/register")
                .header("Origin", "https://untrusted.example")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isForbidden());
        }

        @Test
        @Transactional
        void registrationAndLoginWorkFromAzureOrigin() throws Exception {
        String origin = "https://icy-rock-0cc47c010.5.azurestaticapps.net";
        String registration = "{\"nome\":\"QA\",\"cpf\":\"98765432109\",\"email\":\"qa@example.invalid\",\"senha\":\"test-password\",\"tipoUsuario\":\"Cuidador\",\"aceitaTermos\":true,\"versaoTermos\":\"1.0-minuta\"}";
        mockMvc.perform(post("/api/v1/auth/register").header("Origin", origin)
                .contentType(MediaType.APPLICATION_JSON).content(registration))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty());
        Usuario registered = usuarioRepository.findByEmail("qa@example.invalid").orElseThrow();
        assertEquals("1.0-minuta", registered.getTermosVersao());
        org.junit.jupiter.api.Assertions.assertNotNull(registered.getTermosAceitosEm());
        mockMvc.perform(post("/api/v1/auth/register").header("Origin", origin)
                .contentType(MediaType.APPLICATION_JSON).content(registration))
            .andExpect(status().isConflict());
        mockMvc.perform(post("/api/v1/auth/login").header("Origin", origin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"qa@example.invalid\",\"senha\":\"test-password\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty());
        mockMvc.perform(post("/api/v1/auth/login").header("Origin", origin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"qa@example.invalid\",\"senha\":\"wrong-password\"}"))
            .andExpect(status().isUnauthorized());
        }

    @Test
    void registrationRejectsMissingOrOutdatedTerms() throws Exception {
        String payload = "{\"nome\":\"QA\",\"cpf\":\"98765432109\",\"email\":\"qa@example.invalid\",\"senha\":\"test-password\",\"tipoUsuario\":\"Cuidador\"";
        for (String consent : List.of("}", ",\"aceitaTermos\":false,\"versaoTermos\":\"1.0-minuta\"}",
                ",\"aceitaTermos\":true,\"versaoTermos\":\"0.9\"}")) {
            mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(payload + consent))
                .andExpect(status().isBadRequest());
        }
        assertFalse(usuarioRepository.existsByEmail("qa@example.invalid"));
    }

        @Test
        @Transactional
        void unlinkRevokesAcceptedRequestAndOnlyTheActingCaregiver() throws Exception {
            String ownerToken = registerTestUser("unlink-owner@example.invalid", "11111111111", "Cuidador");
            String otherToken = registerTestUser("unlink-other@example.invalid", "22222222222", "Cuidador");
            String residentToken = registerTestUser("unlink-resident@example.invalid", "33333333333", "Idoso");
            Cuidador owner = cuidadorRepository.save(new Cuidador("11111111111", null, "Cuidador", "owner@example.invalid", null, null));
            cuidadorRepository.save(new Cuidador("22222222222", null, "Outro", "other@example.invalid", null, null));
            Idoso resident = new Idoso();
            resident.setCpf("33333333333");
            resident.setNome("Idoso");
            resident.setCuidador(owner);
            idosoRepository.save(resident);
            for (String cpf : List.of("11111111111", "22222222222")) {
                CaregiverLinkRequest link = new CaregiverLinkRequest();
                link.setIdosoCpf(resident.getCpf());
                link.setCuidadorCpf(cpf);
                link.setStatus(CaregiverLinkStatus.ACCEPTED);
                linkRepository.save(link);
            }

            mockMvc.perform(delete("/api/v1/idoso/33333333333/cuidador").header("Authorization", "Bearer " + otherToken))
                    .andExpect(status().isOk());
            mockMvc.perform(get("/api/v1/idosos/33333333333/eventos").header("Authorization", "Bearer " + otherToken))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/idosos/33333333333/medicamentos").header("Authorization", "Bearer " + ownerToken))
                    .andExpect(status().isOk());
            assertEquals("11111111111", idosoRepository.findById("33333333333").orElseThrow().getCuidador().getCpf());

            mockMvc.perform(delete("/api/v1/idoso/33333333333/cuidador").header("Authorization", "Bearer " + ownerToken))
                    .andExpect(status().isOk());
            mockMvc.perform(get("/api/v1/idoso/cuidador/11111111111").header("Authorization", "Bearer " + ownerToken))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
            mockMvc.perform(get("/api/v1/idosos/33333333333/medicamentos").header("Authorization", "Bearer " + ownerToken))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/idosos/33333333333/eventos").header("Authorization", "Bearer " + residentToken))
                    .andExpect(status().isOk());
        }

        @Test
        @Transactional
        void medicationsAndEventsAreIsolatedByResident() throws Exception {
            String first = registerTestUser("isolation-one@example.invalid", "11111111111", "Idoso");
            String second = registerTestUser("isolation-two@example.invalid", "22222222222", "Idoso");
            for (String cpf : List.of("11111111111", "22222222222")) {
                Idoso resident = new Idoso();
                resident.setCpf(cpf);
                resident.setNome("Idoso");
                idosoRepository.save(resident);
            }
            String medication = "{\"nomeMedicamento\":\"Teste privado\",\"dosagem\":\"1\",\"formaAdministracao\":\"Oral\","
                    + "\"dataInicio\":\"2026-12-01\",\"nomeUsuario\":\"Teste\",\"horarios\":[]}";
            String event = "{\"titulo\":\"Evento privado\",\"data\":\"2026-12-01\",\"horaInicio\":\"10:00\"}";
            mockMvc.perform(post("/api/v1/idosos/11111111111/medicamentos").header("Authorization", "Bearer " + first)
                    .contentType(MediaType.APPLICATION_JSON).content(medication)).andExpect(status().isCreated());
            mockMvc.perform(post("/api/v1/idosos/11111111111/eventos").header("Authorization", "Bearer " + first)
                    .contentType(MediaType.APPLICATION_JSON).content(event)).andExpect(status().isCreated());
            for (String resource : List.of("medicamentos", "eventos")) {
                mockMvc.perform(get("/api/v1/idosos/11111111111/" + resource).header("Authorization", "Bearer " + second))
                        .andExpect(status().isForbidden());
                mockMvc.perform(get("/api/v1/idosos/22222222222/" + resource).header("Authorization", "Bearer " + second))
                        .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
                mockMvc.perform(get("/api/v1/idosos/11111111111/" + resource).header("Authorization", "Bearer " + first))
                        .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
            }
        }
    @Test
    @Transactional
    void caregiverProfileIsPrivateToOwnerAndSharedWithLinkedResident() throws Exception {
        String ownerToken = registerTestUser("owner@example.invalid", "11111111111", "Cuidador");
        String otherToken = registerTestUser("other@example.invalid", "22222222222", "Cuidador");
        String residentToken = registerTestUser("resident@example.invalid", "33333333333", "Idoso");
        mockMvc.perform(get("/api/v1/caregiver-profile").header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isNoContent());
        String profile = "{\"displayName\":\"Nome compartilhado\",\"headline\":\"Cuidador\",\"about\":\"Sobre\","
                + "\"phone\":\"11999999999\",\"email\":\"contato@example.invalid\",\"connectionMessage\":\"Olá\"}";
        mockMvc.perform(put("/api/v1/caregiver-profile").header("Authorization", "Bearer " + ownerToken)
                .contentType(MediaType.APPLICATION_JSON).content(profile))
                .andExpect(status().isOk()).andExpect(jsonPath("$.displayName").value("Nome compartilhado"));
        mockMvc.perform(get("/api/v1/caregiver-profile").header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isNoContent());
        mockMvc.perform(put("/api/v1/caregiver-profile").header("Authorization", "Bearer " + residentToken)
                .contentType(MediaType.APPLICATION_JSON).content(profile))
                .andExpect(status().isForbidden());

        Cuidador owner = cuidadorRepository.findById("11111111111").orElseThrow();
        Idoso resident = new Idoso();
        resident.setCpf("33333333333");
        resident.setNome("Idoso de teste");
        resident.setCuidador(owner);
        idosoRepository.save(resident);
        CaregiverLinkRequest link = new CaregiverLinkRequest();
        link.setCuidadorCpf(owner.getCpf());
        link.setIdosoCpf(resident.getCpf());
        assertEquals("Nome compartilhado", caregiverLinkService.mapearDto(link).getCuidadorNome());
        mockMvc.perform(get("/api/v1/idoso/informacoesIdoso").header("Authorization", "Bearer " + residentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cuidador.displayName").value("Nome compartilhado"))
                .andExpect(jsonPath("$.cuidador.profilePhone").value("11999999999"))
                .andExpect(jsonPath("$.cuidador.profileEmail").value("contato@example.invalid"));
    }

    private String registerTestUser(String email, String cpf, String role) throws Exception {
        String json = "{\"nome\":\"Teste\",\"cpf\":\"" + cpf + "\",\"email\":\"" + email
                + "\",\"senha\":\"test-password\",\"tipoUsuario\":\"" + role
                + "\",\"aceitaTermos\":true,\"versaoTermos\":\"1.0-minuta\"}";
        String response = mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return new ObjectMapper().readTree(response).get("token").asText();
    }

    @Test
    @Transactional
    void profilePhotosUsePrivateStorageAndRequireLinkedAccess() throws Exception {
        String ownerToken = registerTestUser("owner-photo@example.invalid", "11111111111", "Cuidador");
        String otherToken = registerTestUser("other-photo@example.invalid", "22222222222", "Cuidador");
        String residentToken = registerTestUser("resident-photo@example.invalid", "33333333333", "Idoso");
        String png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/JkUAAAAASUVORK5CYII=";
        String imageId = "00000000-0000-0000-0000-000000000001";
        when(storage.isConfigured()).thenReturn(true);
        when(storage.uploadProfilePhoto(any(byte[].class), eq("image/png"), any(String.class))).thenReturn(imageId);
        when(storage.downloadProfilePhoto(eq(imageId), any(String.class))).thenReturn(
                new AzureStorageService.ProfilePhotoData(java.util.Base64.getDecoder().decode(png), "image/png"));
        String profile = "{\"displayName\":\"Cuidador\",\"photoUrl\":\"data:image/png;base64," + png + "\"}";
        mockMvc.perform(put("/api/v1/caregiver-profile").header("Authorization", "Bearer " + ownerToken)
                .contentType(MediaType.APPLICATION_JSON).content(profile))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.photoUrl").value("profile-image:cuidador:11111111111:" + imageId));

        Idoso resident = new Idoso();
        resident.setCpf("33333333333");
        resident.setNome("Idoso");
        resident.setCuidador(cuidadorRepository.findById("11111111111").orElseThrow());
        idosoRepository.save(resident);
        String update = "{\"cpf\":\"33333333333\",\"nome\":\"Idoso\",\"cuidadorCpf\":\"11111111111\","
                + "\"fotoUrl\":\"data:image/png;base64," + png + "\"}";
        mockMvc.perform(put("/api/v1/idoso/33333333333").header("Authorization", "Bearer " + ownerToken)
                .contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoUrl").value("profile-image:idoso:33333333333:" + imageId));

        String residentPhoto = "/api/v1/profile-images/idoso/33333333333/" + imageId;
        String caregiverPhoto = "/api/v1/profile-images/cuidador/11111111111/" + imageId;
        mockMvc.perform(get(residentPhoto).header("Authorization", "Bearer " + residentToken))
                .andExpect(status().isOk()).andExpect(header().string("Content-Type", "image/png"));
        mockMvc.perform(get(caregiverPhoto).header("Authorization", "Bearer " + residentToken))
                .andExpect(status().isOk());
        mockMvc.perform(get(residentPhoto).header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(caregiverPhoto).header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(residentPhoto)).andExpect(status().isForbidden());
    }

    @Test
    @Transactional
    void queueDiagnosticsRequireAdminAndReportUnconfiguredStorage() throws Exception {
        Usuario admin = new Usuario();
        admin.setNome("Admin");
        admin.setEmail("admin-queue@example.invalid");
        admin.setSenha("hash");
        admin.setRole(Role.ROLE_ADMIN);
        usuarioRepository.save(admin);
        String adminToken = jwtService.generateToken(admin).getToken();
        String userToken = registerTestUser("caregiver-queue@example.invalid", "11111111111", "Cuidador");
        mockMvc.perform(get("/api/v1/admin/reminder-queue").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/reminder-queue").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isServiceUnavailable());
        when(storage.isConfigured()).thenReturn(true);
        when(storage.queueStatus()).thenReturn(new AzureStorageService.QueueStatus(
                "lembretes-medicacao", 2, "lembretes-medicacao-failed", 1));
        mockMvc.perform(get("/api/v1/admin/reminder-queue").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("lembretes-medicacao"))
                .andExpect(jsonPath("$.quantidadeAproximada").value(2))
                .andExpect(jsonPath("$.falhasAproximadas").value(1));
    }

    @Test
    void profileAndTermsMigrationsPreserveExistingRows() throws Exception {
        try (var connection = DriverManager.getConnection("jdbc:h2:mem:migrationtest;MODE=MySQL", "sa", "");
             var statement = connection.createStatement()) {
            statement.execute("CREATE TABLE usuarios (id INT PRIMARY KEY)");
            statement.execute("CREATE TABLE cuidadores (cpf VARCHAR(14) PRIMARY KEY)");
            statement.execute("INSERT INTO usuarios VALUES (1)");
            statement.execute("INSERT INTO cuidadores VALUES ('11111111111')");
            ScriptUtils.executeSqlScript(connection, new ClassPathResource("db/migration/V17__registration_terms.sql"));
            ScriptUtils.executeSqlScript(connection, new ClassPathResource("db/migration/V18__caregiver_profile.sql"));
            try (var rows = statement.executeQuery("SELECT termos_versao, termos_aceitos_em FROM usuarios WHERE id = 1")) {
                org.junit.jupiter.api.Assertions.assertTrue(rows.next());
                assertNull(rows.getString(1));
                assertNull(rows.getTimestamp(2));
            }
            statement.execute("UPDATE cuidadores SET profile_display_name = 'Teste' WHERE cpf = '11111111111'");
            try (var rows = statement.executeQuery("SELECT profile_display_name FROM cuidadores")) {
                org.junit.jupiter.api.Assertions.assertTrue(rows.next());
                assertEquals("Teste", rows.getString(1));
            }
        }
    }

    @Test
    void chatMensagemPodeSerEnviadaEListadaPeloCpfDoIdoso() {
        Idoso idoso = new Idoso();
        idoso.setCpf("12345678901");
        idoso.setNome("Idoso de teste");
        idosoRepository.save(idoso);

        MensagemRequest request = new MensagemRequest();
        request.setIdosoCpf(idoso.getCpf());
        request.setRemetente("Cuidador de teste");
        request.setDestinatario(idoso.getNome());
        request.setConteudo("Mensagem de teste do chat");

        MensagemResponse enviada = mensagemService.salvarMensagem(request);
        List<MensagemResponse> historico = mensagemService.getMensagensDoIdoso(idoso.getCpf(), null);

        assertEquals(1, historico.size());
        assertEquals(enviada.getId(), historico.get(0).getId());
        assertEquals("Mensagem de teste do chat", historico.get(0).getConteudo());
        assertEquals(idoso.getCpf(), historico.get(0).getIdosoCpf());
        assertNull(historico.get(0).getIdosoId());
    }

    @Test
    void chatRejeitaIdentificadorQueNaoSejaCpf() {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> mensagemService.getMensagensDoIdoso(null, "resident-42"));

        assertEquals(400, error.getStatusCode().value());
    }

    @Test
    void usuarioResponseNeverSerializesPasswordHash() throws Exception {
        Usuario usuario = new Usuario();
        usuario.setId(5L);
        usuario.setEmail("idoso@example.com");
        usuario.setNome("Idoso de teste");
        usuario.setCpf("12345678901");
        usuario.setRole(Role.ROLE_IDOSO);
        usuario.setSenha("hash-nao-deve-vazar");

        String json = new ObjectMapper().writeValueAsString(UsuarioResponse.from(usuario));

        assertFalse(json.contains("senha"));
        assertFalse(json.contains("password"));
        assertFalse(json.contains("hash-nao-deve-vazar"));
    }

}
