package com.foodcourt;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class FoodCourtPhase2QrPickupIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void qrTicketValidationEnforcesOrderStateAndSingleUse() throws Exception {
        MvcResult stallsResult = mockMvc.perform(get("/api/stalls"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode stalls = objectMapper.readTree(stallsResult.getResponse().getContentAsString());
        long stallId = stalls.get(0).get("id").asLong();
        long otherStallId = stalls.get(1).get("id").asLong();

        MvcResult menuResult = mockMvc.perform(get("/api/stalls/" + stallId + "/menu"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode item = objectMapper.readTree(menuResult.getResponse().getContentAsString()).get("items").get(0);
        long itemId = item.get("id").asLong();
        String groupName = item.get("customizationGroups").get(0).get("name").asText();
        String optionLabel = item.get("customizationGroups").get(0).get("options").get(0).get("label").asText();

        String orderPayload = """
                {
                  "stallId": %d,
                  "customerName": "Priya Nair",
                  "customerPhone": "9811122233",
                  "idempotencyKey": "phase2-qr-test-001",
                  "items": [
                    {
                      "menuItemId": %d,
                      "quantity": 1,
                      "customizations": { "%s": ["%s"] }
                    }
                  ]
                }
                """.formatted(stallId, itemId, groupName, optionLabel);

        MvcResult placeResult = mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.qrTicket.status").value("ACTIVE"))
                .andReturn();

        JsonNode orderJson = objectMapper.readTree(placeResult.getResponse().getContentAsString());
        long orderId = orderJson.get("id").asLong();
        String qrPayload = orderJson.get("qrTicket").get("qrPayload").asText();
        String token = orderJson.get("qrTicket").get("token").asText();

        String verifyBody = objectMapper.writeValueAsString(java.util.Map.of("qrInput", qrPayload));

        // 1. Cannot verify while PLACED
        mockMvc.perform(post("/api/vendor/stalls/" + stallId + "/pickup/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(verifyBody))
                .andExpect(status().isBadRequest());

        // Transition to PREPARING -> READY
        mockMvc.perform(patch("/api/vendor/orders/" + orderId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/vendor/orders/" + orderId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"READY\"}"))
                .andExpect(status().isOk());

        // 2. Wrong stall cannot redeem ticket
        mockMvc.perform(post("/api/vendor/stalls/" + otherStallId + "/pickup/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(verifyBody))
                .andExpect(status().isBadRequest());

        // 3. Tampered orderCode with real token is rejected
        String tamperedBody = objectMapper.writeValueAsString(
                java.util.Map.of("qrInput", "SWIGGYEVENTS:v1:FC-FAKE00:" + token)
        );
        mockMvc.perform(post("/api/vendor/stalls/" + stallId + "/pickup/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(tamperedBody))
                .andExpect(status().isBadRequest());

        // 4. Inspect succeeds without consuming ticket
        mockMvc.perform(post("/api/vendor/stalls/" + stallId + "/pickup/inspect")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(verifyBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.code").value("VALID_READY"));

        // 5. Verify completes pickup and marks ticket VERIFIED
        mockMvc.perform(post("/api/vendor/stalls/" + stallId + "/pickup/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(verifyBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.order.orderStatus").value("COLLECTED"))
                .andExpect(jsonPath("$.order.qrTicket.status").value("VERIFIED"));

        // 6. Replaying same QR ticket fails
        mockMvc.perform(post("/api/vendor/stalls/" + stallId + "/pickup/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(verifyBody))
                .andExpect(status().isBadRequest());
    }
}
