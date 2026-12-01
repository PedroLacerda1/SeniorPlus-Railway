package org.example.seniorplus.service;

import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class ProfilePhotoService {
    private static final int MAX_BYTES = 2 * 1024 * 1024;
    private static final Pattern REFERENCE = Pattern.compile(
            "^profile-image:(idoso|cuidador):(\\d{11}):([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$");
    private static final Pattern IMAGE = Pattern.compile("^data:image/(png|jpeg|webp);base64,(.+)$", Pattern.DOTALL);
    private final AzureStorageService storage;

    public String prepare(String photo, String previous, String kind, String cpf) {
        if (photo == null || photo.isBlank()) return photo;
        if (photo.startsWith("profile-image:")) {
            if (!photo.equals(previous)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Referência de foto inválida.");
            return photo;
        }
        if (!photo.startsWith("data:")) return photo;
        Matcher image = IMAGE.matcher(photo);
        if (!image.matches() || image.group(2).length() > ((MAX_BYTES + 2) / 3) * 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Imagem inválida ou maior que 2 MB.");
        }
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(image.group(2));
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Imagem inválida.", ex);
        }
        String type = image.group(1);
        if (bytes.length > MAX_BYTES || !hasSignature(bytes, type)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Imagem inválida ou maior que 2 MB.");
        }
        if (!storage.isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Armazenamento de fotos indisponível.");
        }
        String id = storage.uploadProfilePhoto(bytes, "image/" + type, kind);
        return "profile-image:" + kind + ":" + cpf + ":" + id;
    }

    public AzureStorageService.ProfilePhotoData read(String reference) {
        Matcher matcher = REFERENCE.matcher(reference);
        if (!matcher.matches()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return storage.downloadProfilePhoto(matcher.group(3), matcher.group(1));
    }

    private boolean hasSignature(byte[] b, String type) {
        return switch (type) {
            case "png" -> b.length >= 8 && (b[0] & 255) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                    && b[4] == 13 && b[5] == 10 && b[6] == 26 && b[7] == 10;
            case "jpeg" -> b.length >= 3 && (b[0] & 255) == 0xff && (b[1] & 255) == 0xd8 && (b[2] & 255) == 0xff;
            case "webp" -> b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                    && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
            default -> false;
        };
    }
}
