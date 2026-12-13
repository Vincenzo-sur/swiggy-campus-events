package com.foodcourt.seed;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodcourt.menu.CustomizationGroupDto;
import com.foodcourt.menu.CustomizationOptionDto;
import com.foodcourt.menu.MenuItem;
import com.foodcourt.menu.MenuItemRepository;
import com.foodcourt.stall.Stall;
import com.foodcourt.stall.StallRepository;
import com.foodcourt.stall.StallStatus;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Populates realistic university food court stalls and menus on first startup.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final StallRepository stallRepository;
    private final MenuItemRepository menuItemRepository;
    private final ObjectMapper objectMapper;

    public DataSeeder(
            StallRepository stallRepository,
            MenuItemRepository menuItemRepository,
            ObjectMapper objectMapper
    ) {
        this.stallRepository = stallRepository;
        this.menuItemRepository = menuItemRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (stallRepository.count() > 0) {
            return;
        }

        Stall burgerStall = stallRepository.save(new Stall(
                "Flame & Bun",
                "Smashed burgers, crispy peri-peri fries, and toasted brioche wraps.",
                "Burgers & Fries",
                StallStatus.OPEN,
                "North Wing • Counter 01",
                "🍔",
                "#F97316",
                8
        ));

        Stall pizzaStall = stallRepository.save(new Stall(
                "Crust & Fire",
                "Hand-stretched 9-inch stone-baked pizzas and garlic breadsticks.",
                "Artisan Pizza",
                StallStatus.OPEN,
                "North Wing • Counter 02",
                "🍕",
                "#EA580C",
                11
        ));

        Stall southIndianStall = stallRepository.save(new Stall(
                "Dakshin Express",
                "Crisp ghee dosas, fluffy idlis, filter coffee, and fresh chutneys.",
                "South Indian",
                StallStatus.OPEN,
                "Central Atrium • Counter 03",
                "🥞",
                "#16A34A",
                6
        ));

        Stall chineseStall = stallRepository.save(new Stall(
                "Wok & Roll",
                "Smoky hakka noodles, paneer tikka rolls, momos, and chilli bowls.",
                "Indo-Chinese & Rolls",
                StallStatus.OPEN,
                "South Wing • Counter 04",
                "🥡",
                "#E11D48",
                7
        ));

        Stall beverageStall = stallRepository.save(new Stall(
                "Chill & Brew",
                "Cold brew coffee, thick shakes, masala soda, and fresh fruit coolers.",
                "Beverages & Shakes",
                StallStatus.OPEN,
                "Central Atrium • Counter 05",
                "🧋",
                "#0EA5E9",
                4
        ));

        String burgerCustomizations = toJson(List.of(
                new CustomizationGroupDto("Spice Level", true, false, List.of(
                        new CustomizationOptionDto("Mild", BigDecimal.ZERO),
                        new CustomizationOptionDto("Classic", BigDecimal.ZERO),
                        new CustomizationOptionDto("Fiery", BigDecimal.ZERO)
                )),
                new CustomizationGroupDto("Add-ons", false, true, List.of(
                        new CustomizationOptionDto("Extra Cheddar", new BigDecimal("25.00")),
                        new CustomizationOptionDto("Caramelized Onions", new BigDecimal("15.00")),
                        new CustomizationOptionDto("Jalapeños", new BigDecimal("15.00"))
                ))
        ));

        String spiceOnly = toJson(List.of(
                new CustomizationGroupDto("Spice Level", true, false, List.of(
                        new CustomizationOptionDto("Regular", BigDecimal.ZERO),
                        new CustomizationOptionDto("Extra Spicy", BigDecimal.ZERO)
                ))
        ));

        String pizzaCustomizations = toJson(List.of(
                new CustomizationGroupDto("Crust", true, false, List.of(
                        new CustomizationOptionDto("Classic Hand-Tossed", BigDecimal.ZERO),
                        new CustomizationOptionDto("Thin & Crispy", BigDecimal.ZERO),
                        new CustomizationOptionDto("Cheese Burst", new BigDecimal("45.00"))
                )),
                new CustomizationGroupDto("Toppings", false, true, List.of(
                        new CustomizationOptionDto("Extra Mozzarella", new BigDecimal("35.00")),
                        new CustomizationOptionDto("Roasted Jalapeños", new BigDecimal("20.00")),
                        new CustomizationOptionDto("Black Olives", new BigDecimal("20.00"))
                ))
        ));

        String dosaCustomizations = toJson(List.of(
                new CustomizationGroupDto("Style", true, false, List.of(
                        new CustomizationOptionDto("Regular", BigDecimal.ZERO),
                        new CustomizationOptionDto("Ghee Roast", new BigDecimal("20.00")),
                        new CustomizationOptionDto("Extra Crisp", BigDecimal.ZERO)
                )),
                new CustomizationGroupDto("Sides", false, true, List.of(
                        new CustomizationOptionDto("Extra Sambar", new BigDecimal("15.00")),
                        new CustomizationOptionDto("Red Garlic Chutney", new BigDecimal("10.00"))
                ))
        ));

        String rollCustomizations = toJson(List.of(
                new CustomizationGroupDto("Spice Level", true, false, List.of(
                        new CustomizationOptionDto("Mild", BigDecimal.ZERO),
                        new CustomizationOptionDto("Medium", BigDecimal.ZERO),
                        new CustomizationOptionDto("Schezwan Hot", BigDecimal.ZERO)
                )),
                new CustomizationGroupDto("Add-ons", false, true, List.of(
                        new CustomizationOptionDto("Extra Paneer", new BigDecimal("30.00")),
                        new CustomizationOptionDto("Mint Mayo Dip", new BigDecimal("15.00"))
                ))
        ));

        String drinkCustomizations = toJson(List.of(
                new CustomizationGroupDto("Ice & Sugar", true, false, List.of(
                        new CustomizationOptionDto("Regular Ice & Sugar", BigDecimal.ZERO),
                        new CustomizationOptionDto("Less Sugar", BigDecimal.ZERO),
                        new CustomizationOptionDto("No Ice", BigDecimal.ZERO)
                )),
                new CustomizationGroupDto("Boosters", false, true, List.of(
                        new CustomizationOptionDto("Espresso Shot", new BigDecimal("30.00")),
                        new CustomizationOptionDto("Boba Pearls", new BigDecimal("35.00"))
                ))
        ));

        menuItemRepository.saveAll(List.of(
                // Flame & Bun
                new MenuItem(burgerStall, "Crispy Herb Aloo Burger", "Golden spiced potato patty with house garlic mayo and iceberg lettuce.", "Burgers", new BigDecimal("99.00"), true, true, 7, burgerCustomizations),
                new MenuItem(burgerStall, "Double Smash Chicken Burger", "Juicy twin chicken patties, melted cheddar, pickles, and smoky sauce.", "Burgers", new BigDecimal("159.00"), true, false, 9, burgerCustomizations),
                new MenuItem(burgerStall, "Peri-Peri Loaded Fries", "Crisp skin-on fries tossed in peri-peri dust with warm cheese drizzle.", "Sides", new BigDecimal("89.00"), true, true, 5, spiceOnly),
                new MenuItem(burgerStall, "Smoky Paneer Melt Burger", "Char-grilled paneer steak with chipotle slaw in a toasted bun.", "Burgers", new BigDecimal("139.00"), true, true, 8, burgerCustomizations),

                // Crust & Fire
                new MenuItem(pizzaStall, "Classic Margherita (9\")", "San Marzano tomato base, fresh mozzarella, and sweet basil leaves.", "Pizzas", new BigDecimal("179.00"), true, true, 10, pizzaCustomizations),
                new MenuItem(pizzaStall, "Tandoori Paneer Pizza (9\")", "Smoked paneer cubes, red onion, bell peppers, and mint drizzle.", "Pizzas", new BigDecimal("229.00"), true, true, 12, pizzaCustomizations),
                new MenuItem(pizzaStall, "Pepperoni & Jalapeño (9\")", "Crisp chicken pepperoni with pickled jalapeños and oregano.", "Pizzas", new BigDecimal("249.00"), true, false, 12, pizzaCustomizations),
                new MenuItem(pizzaStall, "Cheesy Garlic Breadsticks", "4 oven-baked garlic butter sticks served with marinara dip.", "Sides", new BigDecimal("109.00"), true, true, 7, null),

                // Dakshin Express
                new MenuItem(southIndianStall, "Masala Dosa", "Fermented rice-lentil crepe stuffed with tempered potato masala.", "Dosas", new BigDecimal("85.00"), true, true, 6, dosaCustomizations),
                new MenuItem(southIndianStall, "Mysore Paneer Dosa", "Spicy red garlic chutney spread topped with grated paneer.", "Dosas", new BigDecimal("115.00"), true, true, 7, dosaCustomizations),
                new MenuItem(southIndianStall, "Steamed Idli & Medu Vada Combo", "2 pillowy idlis + 1 crispy medu vada with coconut chutney & sambar.", "Combos", new BigDecimal("75.00"), true, true, 4, null),
                new MenuItem(southIndianStall, "Madras Filter Coffee", "Traditional frothed brass-tumbler filter kaapi.", "Beverages", new BigDecimal("35.00"), true, true, 3, null),

                // Wok & Roll
                new MenuItem(chineseStall, "Paneer Tikka Kathi Roll", "Flaky lachha paratha wrapped around charred paneer, onions, and chutney.", "Rolls", new BigDecimal("110.00"), true, true, 6, rollCustomizations),
                new MenuItem(chineseStall, "Veg Hakka Noodles", "Wok-tossed noodles with crisp cabbage, carrots, spring onion, and soy.", "Noodles & Bowls", new BigDecimal("120.00"), true, true, 7, spiceOnly),
                new MenuItem(chineseStall, "Steamed Chicken Momos (6 pcs)", "Juicy minced chicken dumplings served with fiery red chilli dip.", "Momos", new BigDecimal("105.00"), true, false, 6, spiceOnly),
                new MenuItem(chineseStall, "Chilli Paneer Bowl", "Crispy paneer tossed in garlic soy glaze over steamed fried rice.", "Noodles & Bowls", new BigDecimal("149.00"), true, true, 8, spiceOnly),

                // Chill & Brew
                new MenuItem(beverageStall, "Iced Vietnamese Cold Coffee", "Bold dark-roast espresso shaken over condensed milk and ice.", "Coffee", new BigDecimal("95.00"), true, true, 4, drinkCustomizations),
                new MenuItem(beverageStall, "Belgian Dark Choco Shake", "Thick blended dark chocolate gelato shake with cocoa crumble.", "Shakes", new BigDecimal("125.00"), true, true, 4, drinkCustomizations),
                new MenuItem(beverageStall, "Fresh Mint Masala Nimbu", "Zesty campus refresher with crushed mint, rock salt, and fizz.", "Coolers", new BigDecimal("55.00"), true, true, 3, drinkCustomizations),
                new MenuItem(beverageStall, "Mango Berry Boba Tea", "Chilled Alphonso mango tea with chewy tapioca pearls.", "Boba", new BigDecimal("135.00"), true, true, 4, drinkCustomizations)
        ));
    }

    private String toJson(List<CustomizationGroupDto> groups) {
        try {
            return objectMapper.writeValueAsString(groups);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize seed customizations", ex);
        }
    }
}
