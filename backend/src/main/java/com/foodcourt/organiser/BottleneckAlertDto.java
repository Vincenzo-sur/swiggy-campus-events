package com.foodcourt.organiser;

public record BottleneckAlertDto(
        Long stallId,
        String stallName,
        String stallEmoji,
        String severity,
        String reason
) {
}
