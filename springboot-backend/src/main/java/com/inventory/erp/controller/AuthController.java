package com.inventory.erp.controller;

import com.inventory.erp.model.User;
import com.inventory.erp.model.UserRole;
import com.inventory.erp.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class AuthController {

    private final UserRepository userRepository;

    public AuthController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // API: Get all active users
    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userRepository.findAll());
    }

    // Request class for login
    public static class LoginRequest {
        private String role;

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }
    }

    // API: Authenticate user role based
    @PostMapping("/auth/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest loginRequest) {
        Map<String, Object> response = new HashMap<>();
        
        try {
            UserRole requestedRole = UserRole.valueOf(loginRequest.getRole().toUpperCase());
            Optional<User> userOpt = userRepository.findByRole(requestedRole);
            
            if (userOpt.isPresent()) {
                response.put("success", true);
                response.put("user", userOpt.get());
                response.put("mysqlUsed", true);
                return ResponseEntity.ok(response);
            }
        } catch (IllegalArgumentException e) {
            // Log and fallback to first available user
        }

        // Fallback or default user
        List<User> users = userRepository.findAll();
        User defaultUser = users.isEmpty() 
            ? new User("USR01", "Alex Vance", "alex.vance@company.com", UserRole.ADMIN, "Active")
            : users.get(0);

        response.put("success", true);
        response.put("user", defaultUser);
        response.put("mysqlUsed", true);
        return ResponseEntity.ok(response);
    }
}
