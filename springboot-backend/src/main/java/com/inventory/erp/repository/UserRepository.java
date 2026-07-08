package com.inventory.erp.repository;

import com.inventory.erp.model.User;
import com.inventory.erp.model.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, String> {
    
    // Custom query method for finding users based on their active Role-Based status
    Optional<User> findByRole(UserRole role);
}
