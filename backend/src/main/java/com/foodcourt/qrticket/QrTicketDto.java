package com.foodcourt.qrticket;

import java.time.Instant;

public record QrTicketDto(
        String token,
        String qrPayload,
        QrTicketStatus status,
        Instant verifiedAt
) {
}
