package org.example.seniorplus.controller;

import lombok.RequiredArgsConstructor;
import org.example.seniorplus.domain.Cuidador;
import org.example.seniorplus.domain.Idoso;
import org.example.seniorplus.domain.Role;
import org.example.seniorplus.domain.Usuario;
import org.example.seniorplus.dto.CaregiverLinkRequest;
import org.example.seniorplus.dto.IdosoRequest;
import org.example.seniorplus.repository.UsuarioRepository;
import org.example.seniorplus.service.ElderlyAccessService;
import org.example.seniorplus.service.CaregiverLinkService;
import org.example.seniorplus.service.IdosoService;
import org.example.seniorplus.service.ProfilePhotoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.security.Principal;
import java.util.List;
import java.util.Optional;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

@RestController
@RequestMapping("/api/v1/idoso")
@RequiredArgsConstructor
public class IdosoController {

    private final IdosoService idosoService;

    private final UsuarioRepository usuarioRepository;

    private final ElderlyAccessService accessService;
    private final CaregiverLinkService caregiverLinkService;
    private final ProfilePhotoService photos;

    @GetMapping
    public ResponseEntity<List<Idoso>> findAll(Principal principal) {
       List<Idoso> idosos = accessService.listAccessibleResidents(principal);
       return ResponseEntity.ok().body(idosos);
   }

    @GetMapping(value = "/{cpf}")
    public ResponseEntity<Idoso> findById(@PathVariable String cpf, Principal principal) {
        Idoso find = idosoService.buscarPorCpf(accessService.requireResidentAccess(cpf, principal));
        return find != null ? ResponseEntity.ok(find) : ResponseEntity.notFound().build();
    }

    @GetMapping("/cuidador/{cpf}")
    public ResponseEntity<List<Idoso>> findByCaregiver(@PathVariable String cpf, Principal principal) {
        accessService.requireCaregiverAccess(cpf, principal);
        List<Idoso> vinculados = accessService.listResidentsOfCaregiver(cpf);
        return ResponseEntity.ok(vinculados);
    }

    @GetMapping("/informacoesIdoso")
    public ResponseEntity<Idoso> getCurrentElderly(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Optional<Usuario> usuarioOpt = usuarioRepository.findByEmail(principal.getName());
        if (usuarioOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Usuario usuario = usuarioOpt.get();
        Role role = usuario.getRole();

        if (role == Role.ROLE_IDOSO) {
            Idoso idoso = idosoService.buscarPorCpf(usuario.getCpf());
            idoso.setCuidadores(accessService.listCaregiversOfResident(idoso));
            return ResponseEntity.ok(idoso);
        }

        if (role == Role.ROLE_CUIDADOR) {
            List<Idoso> vinculados = accessService.listResidentsOfCaregiver(usuario.getCpf());
            if (vinculados.isEmpty()) {
                return ResponseEntity.noContent().build();
            }
            return ResponseEntity.ok(vinculados.get(0));
        }

        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    @PostMapping
    public ResponseEntity<Idoso> save(@RequestBody IdosoRequest request, Principal principal) {
        accessService.requireResidentCreation(request.getCpf(), request.getCuidadorCpf(), principal);
        accessService.requireCaregiverAssignment(request.getCuidadorCpf(), principal);
        Idoso entity = mapToEntity(request);
        entity.setFotoUrl(photos.prepare(entity.getFotoUrl(), null, "idoso", entity.getCpf()));
        Idoso saved = idosoService.criar(entity);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping(value = "/{cpf}")
    public ResponseEntity<Idoso> update(@PathVariable String cpf, @RequestBody IdosoRequest request, Principal principal) {
        String residentCpf = accessService.requireResidentAccess(cpf, principal);
        accessService.requireCaregiverAssignment(request.getCuidadorCpf(), principal);
        Idoso entity = mapToEntity(request);
        entity.setFotoUrl(photos.prepare(entity.getFotoUrl(), idosoService.buscarPorCpf(residentCpf).getFotoUrl(),
                "idoso", residentCpf));
        Idoso updated = idosoService.atualizar(cpf, entity);
        return ResponseEntity.ok(updated);
    }

    @PutMapping(value = "/{cpf}/cuidador")
    public ResponseEntity<Idoso> linkCaregiver(@PathVariable String cpf, @RequestBody CaregiverLinkRequest request, Principal principal) {
        accessService.requireResidentAccess(cpf, principal);
        if (request.getCuidadorCpf() == null || request.getCuidadorCpf().isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        accessService.requireCaregiverAssignment(request.getCuidadorCpf(), principal);
        Idoso updated = idosoService.atribuirCuidador(cpf, request.getCuidadorCpf());
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping(value = "/{cpf}/cuidador")
    public ResponseEntity<Idoso> unlinkCaregiver(@PathVariable String cpf, Principal principal) {
        String authorizedCpf = accessService.requireResidentAccess(cpf, principal);
        Idoso updated = caregiverLinkService.desvincular(authorizedCpf, principal);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping(value = "/{cpf}")
    public ResponseEntity<Void> delete(@PathVariable String cpf, Principal principal) {
        idosoService.deletar(accessService.requireResidentAccess(cpf, principal));
        return ResponseEntity.noContent().build();
    }

    private Idoso mapToEntity(IdosoRequest request) {
        Idoso idoso = new Idoso();

        String cpfNormalizado = normalizarCpf(request.getCpf());
        idoso.setCpf(cpfNormalizado);
        idoso.setRg(request.getRg());
        idoso.setNome(request.getNome());
        idoso.setEmail(request.getEmail());

        if (request.getDataNascimento() != null && !request.getDataNascimento().isBlank()) {
            try {
                LocalDate date = parseDataNascimento(request.getDataNascimento());
                idoso.setDataNascimento(date);
            } catch (DateTimeParseException ex) {
                throw new IllegalArgumentException("Data de nascimento inválida: " + request.getDataNascimento(), ex);
            }
        } else {
            idoso.setDataNascimento((LocalDate) null);
        }

        idoso.setTelefone(request.getTelefone());
        idoso.setGenero(request.getGenero());
        idoso.setEstadoCivil(request.getEstadoCivil());
        idoso.setIdade(request.getIdade());
        idoso.setPeso(request.getPeso());
        idoso.setAltura(request.getAltura());
        idoso.setTipoSanguineo(request.getTipoSanguineo());
        idoso.setObservacao(request.getObservacao());
        idoso.setAlergias(request.getAlergias());
        idoso.setFotoUrl(request.getFotoUrl());
        idoso.setNomeContatoEmergencia(request.getNomeContatoEmergencia());
        idoso.setContatoEmergencia(request.getContatoEmergencia());
        idoso.setImc(request.getImc());

        String cuidadorCpf = normalizarCpf(request.getCuidadorCpf());
        if (cuidadorCpf != null && !cuidadorCpf.isBlank()) {
            Cuidador cuidador = new Cuidador();
            cuidador.setCpf(cuidadorCpf);
            idoso.setCuidador(cuidador);
        }

        return idoso;
    }

    private LocalDate parseDataNascimento(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        String trimmed = value.trim();
        try {
            return LocalDate.parse(trimmed);
        } catch (DateTimeParseException ignored) {
            // Tenta os formatos legados abaixo.
        }

        try {
            java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
            return LocalDate.parse(trimmed, formatter);
        } catch (DateTimeParseException ignored) {
            // Tenta o formato com hífens abaixo.
        }

        java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy");
        return LocalDate.parse(trimmed, formatter);
    }

    private String normalizarCpf(String value) {
        if (value == null) {
            return null;
        }
        String digits = value.replaceAll("\\D", "");
        if (digits.length() == 11) {
            return digits;
        }
        return value.trim();
    }

}
