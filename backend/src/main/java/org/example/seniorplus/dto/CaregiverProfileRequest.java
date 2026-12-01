package org.example.seniorplus.dto;

public record CaregiverProfileRequest(String displayName, String headline, String about, String photoUrl,
                                      String phone, String email, String connectionMessage) {
}
