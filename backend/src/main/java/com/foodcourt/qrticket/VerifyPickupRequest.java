package com.foodcourt.qrticket;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record VerifyPickupRequest(
        @NotBlank(message = "QR payload or ticket token is required")
        @Size(max = 300, message = "QR payload is too long")
        String qrInput
) {
}
