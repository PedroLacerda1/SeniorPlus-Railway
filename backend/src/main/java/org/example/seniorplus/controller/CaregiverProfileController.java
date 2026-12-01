package org.example.seniorplus.controller;

import java.security.Principal;

import lombok.RequiredArgsConstructor;
import org.example.seniorplus.domain.Cuidador;
import org.example.seniorplus.domain.Role;
import org.example.seniorplus.domain.Usuario;
import org.example.seniorplus.dto.CaregiverProfileRequest;
import org.example.seniorplus.repository.CuidadorRepository;
import org.example.seniorplus.repository.UsuarioRepository;
import org.example.seniorplus.service.ProfilePhotoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/caregiver-profile")
@RequiredArgsConstructor
public class CaregiverProfileController {
    private final UsuarioRepository users;
    private final CuidadorRepository caregivers;
    private final ProfilePhotoService photos;

    @GetMapping
    public ResponseEntity<CaregiverProfileRequest> get(Principal principal) {
        Usuario user = requireCaregiver(principal);
        return caregivers.findById(user.getCpf())
                .filter(c -> c.getDisplayName() != null)
                .map(c -> ResponseEntity.ok(toProfile(c)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping
    public CaregiverProfileRequest update(@RequestBody CaregiverProfileRequest request, Principal principal) {
        Usuario user = requireCaregiver(principal);
        if (request.displayName() == null || request.displayName().isBlank()
                || tooLong(request.displayName(), 255) || tooLong(request.headline(), 255)
                || tooLong(request.phone(), 255) || tooLong(request.email(), 255)
                || tooLong(request.about(), 65535) || tooLong(request.connectionMessage(), 65535)
                || tooLong(request.photoUrl(), 2_500_000)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dados do perfil inválidos ou muito longos.");
        }
        Cuidador caregiver = caregivers.findById(user.getCpf()).orElseGet(() ->
                new Cuidador(user.getCpf(), null, user.getNome(), user.getEmail(), null, null));
        caregiver.setDisplayName(request.displayName().trim());
        caregiver.setHeadline(request.headline());
        caregiver.setAbout(request.about());
        caregiver.setFotoUrl(photos.prepare(request.photoUrl(), caregiver.getFotoUrl(), "cuidador", user.getCpf()));
        caregiver.setProfilePhone(request.phone());
        caregiver.setProfileEmail(request.email());
        caregiver.setConnectionMessage(request.connectionMessage());
        return toProfile(caregivers.save(caregiver));
    }

    private Usuario requireCaregiver(Principal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        Usuario user = users.findByEmail(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (user.getRole() != Role.ROLE_CUIDADOR || user.getCpf() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return user;
    }

    private boolean tooLong(String value, int max) {
        return value != null && value.length() > max;
    }

    private CaregiverProfileRequest toProfile(Cuidador c) {
        return new CaregiverProfileRequest(c.getDisplayName(), c.getHeadline(), c.getAbout(), c.getFotoUrl(),
                c.getProfilePhone(), c.getProfileEmail(), c.getConnectionMessage());
    }
}
