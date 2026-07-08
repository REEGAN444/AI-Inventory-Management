package com.inventory.erp.config;

import com.inventory.erp.model.User;
import com.inventory.erp.model.UserRole;
import com.inventory.erp.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;

    public DataInitializer(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        if (userRepository.count() == 0) {
            System.out.println("No user data found in MySQL users table. Seeding initial role-based users...");
            
            List<User> initialUsers = Arrays.asList(
                new User("USR01", "Alex Vance", "alex.vance@company.com", UserRole.ADMIN, "Active"),
                new User("USR02", "Sarah Jenkins", "sarah.j@company.com", UserRole.WAREHOUSE_MANAGER, "Active"),
                new User("USR03", "Marcus Brody", "marcus@company.com", UserRole.SALES_CLERK, "Active"),
                new User("USR04", "David Kim", "david.k@company.com", UserRole.SUPPLY_CHAIN_SPECIALIST, "Active"),
                new User("USR05", "Elena Rostova", "elena.r@company.com", UserRole.AUDITOR, "Active")
            );

            userRepository.saveAll(initialUsers);
            System.out.println("Default role-based users seeded successfully into MySQL database!");
        } else {
            System.out.println("MySQL database contains existing users. Seeding skipped.");
        }
    }
}
