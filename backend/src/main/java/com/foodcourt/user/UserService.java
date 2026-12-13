package com.foodcourt.user;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional
    public User findOrCreateGuestCustomer(String name, String phone) {
        String normalizedPhone = phone.trim();
        String normalizedName = name.trim();
        return userRepository.findFirstByPhoneAndRole(normalizedPhone, Role.CUSTOMER)
                .map(existing -> {
                    if (!existing.getName().equals(normalizedName)) {
                        existing.setName(normalizedName);
                    }
                    return existing;
                })
                .orElseGet(() -> userRepository.save(new User(normalizedName, normalizedPhone, Role.CUSTOMER)));
    }
}
