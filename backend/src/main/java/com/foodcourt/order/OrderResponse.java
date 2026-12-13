package com.foodcourt.order;

import com.foodcourt.qrticket.QrTicketDto;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderCode,
        Long stallId,
        String stallName,
        String stallEmoji,
        String stallAccentColor,
        String stallLocation,
        String customerName,
        String customerPhone,
        BigDecimal totalAmount,
        OrderStatus orderStatus,
        PaymentStatus paymentStatus,
        PaymentMethod paymentMethod,
        Integer queueNumber,
        Integer queuePosition,
        Integer estimatedWaitMinutes,
        String notes,
        String rejectionReason,
        Instant createdAt,
        Instant acceptedAt,
        Instant preparingAt,
        Instant readyAt,
        Instant collectedAt,
        QrTicketDto qrTicket,
        List<OrderItemResponse> items
) {
}
