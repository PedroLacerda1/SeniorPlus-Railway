package org.example.seniorplus.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

class ProfilePhotoServiceTest {
    private final AzureStorageService storage = mock(AzureStorageService.class);
    private final ProfilePhotoService photos = new ProfilePhotoService(storage);

    @Test
    void rejectsForgedReferencesAndInvalidImageContents() {
        String ref = "profile-image:idoso:11111111111:00000000-0000-0000-0000-000000000001";
        assertThrows(ResponseStatusException.class, () -> photos.prepare(ref, null, "idoso", "11111111111"));
        assertEquals(ref, photos.prepare(ref, ref, "idoso", "11111111111"));
        assertThrows(ResponseStatusException.class,
                () -> photos.prepare("data:image/png;base64,dGVzdA==", null, "idoso", "11111111111"));
        verify(storage, never()).uploadProfilePhoto(org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void reportsUnavailableStorageInsteadOfPretendingToSave() {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> photos.prepare("data:image/png;base64,iVBORw0KGgo=", null, "idoso", "11111111111"));
        assertEquals(503, error.getStatusCode().value());
    }
}
