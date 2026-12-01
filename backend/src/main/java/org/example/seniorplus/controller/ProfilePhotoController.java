package org.example.seniorplus.controller;

import java.security.Principal;
import java.util.UUID;

import lombok.RequiredArgsConstructor;
import org.example.seniorplus.repository.CuidadorRepository;
import org.example.seniorplus.repository.IdosoRepository;
import org.example.seniorplus.service.ElderlyAccessService;
import org.example.seniorplus.service.ProfilePhotoService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/profile-images")
@RequiredArgsConstructor
public class ProfilePhotoController {
    private final ElderlyAccessService access;
    private final IdosoRepository residents;
    private final CuidadorRepository caregivers;
    private final ProfilePhotoService photos;

    @GetMapping("/{kind}/{cpf}/{id}")
    public ResponseEntity<byte[]> get(@PathVariable String kind, @PathVariable String cpf,
                                      @PathVariable UUID id, Principal principal) {
        String current;
        if ("idoso".equals(kind)) {
            access.requireResidentAccess(cpf, principal);
            current = residents.findById(cpf).map(r -> r.getFotoUrl()).orElse(null);
        } else if ("cuidador".equals(kind)) {
            access.requireCaregiverPhotoAccess(cpf, principal);
            current = caregivers.findById(cpf).map(c -> c.getFotoUrl()).orElse(null);
        } else {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        String reference = "profile-image:" + kind + ":" + cpf + ":" + id;
        if (!reference.equals(current)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var image = photos.read(reference);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .contentType(MediaType.parseMediaType(image.contentType())).body(image.contents());
    }
}
