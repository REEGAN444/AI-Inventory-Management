package com.inventory.erp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ErpBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(ErpBackendApplication.class, args);
        System.out.println("=================================================");
        System.out.println("  Enterprise Spring Boot ERP Backend is Ready!   ");
        System.out.println("  Connected to MySQL Storage on localhost:3306   ");
        System.out.println("=================================================");
    }
}
