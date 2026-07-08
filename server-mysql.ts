import mysql from "mysql2/promise";
import { User, UserRole } from "./src/types";
import { mockUsers } from "./src/data/mockData";

// User-specified connection parameters
const MYSQL_HOST = process.env.MYSQL_HOST || "localhost";
const MYSQL_PORT = parseInt(process.env.MYSQL_PORT || "3306", 10);
const MYSQL_USER = process.env.MYSQL_USER || "root";
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || "//oppoA11K";
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || "inventory_erp";

export interface MySQLStatus {
  connected: boolean;
  host: string;
  port: number;
  user: string;
  database: string;
  isFallback: boolean;
  error: string | null;
}

export const mysqlStatus: MySQLStatus = {
  connected: false,
  host: MYSQL_HOST,
  port: MYSQL_PORT,
  user: MYSQL_USER,
  database: MYSQL_DATABASE,
  isFallback: true,
  error: "Not connected",
};

let pool: mysql.Pool | null = null;

export async function initMySQL() {
  try {
    console.log(`Connecting to MySQL at ${MYSQL_HOST}:${MYSQL_PORT} with user ${MYSQL_USER}...`);
    
    // First connection pool to establish database or verify server
    const tempPool = mysql.createPool({
      host: MYSQL_HOST,
      port: MYSQL_PORT,
      user: MYSQL_USER,
      password: MYSQL_PASSWORD,
      connectionLimit: 1,
      connectTimeout: 3000, // 3s timeout for quick failure detection
    });

    // Test connection
    const connection = await tempPool.getConnection();
    console.log("MySQL connection test successful, creating database if not exists...");
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}\``);
    connection.release();
    await tempPool.end();

    // Now establish the final pool to the correct database
    pool = mysql.createPool({
      host: MYSQL_HOST,
      port: MYSQL_PORT,
      user: MYSQL_USER,
      password: MYSQL_PASSWORD,
      database: MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
    });

    // Setup role-based auth table
    await setupAuthTables();

    mysqlStatus.connected = true;
    mysqlStatus.isFallback = false;
    mysqlStatus.error = null;
    console.log("MySQL database successfully initialized for role-based authentication!");
  } catch (error: any) {
    mysqlStatus.connected = false;
    mysqlStatus.isFallback = true;
    mysqlStatus.error = error.message;
    console.log("MySQL Initialization Status: Falling back to in-memory local storage.", error.message);
  }
}

async function setupAuthTables() {
  if (!pool) return;

  const conn = await pool.getConnection();
  try {
    // Create users table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS \`users\` (
        \`id\` VARCHAR(50) PRIMARY KEY,
        \`name\` VARCHAR(100) NOT NULL,
        \`email\` VARCHAR(100) NOT NULL,
        \`role\` VARCHAR(50) NOT NULL,
        \`status\` VARCHAR(50) NOT NULL,
        \`password\` VARCHAR(100) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Check if password column exists, if not, add it
    try {
      const [cols]: any = await conn.query("SHOW COLUMNS FROM `users` LIKE 'password'");
      if (!cols || cols.length === 0) {
        console.log("Altering MySQL users table to add password column...");
        await conn.query("ALTER TABLE `users` ADD COLUMN `password` VARCHAR(100) NOT NULL DEFAULT 'password123'");
        // Update default passwords for existing users
        const defaultPasswords: { [key: string]: string } = {
          U001: "sarah123",
          U002: "david123",
          U003: "alex123",
          U004: "elena123",
          U005: "marcus123"
        };
        for (const [uid, pass] of Object.entries(defaultPasswords)) {
          await conn.query("UPDATE `users` SET `password` = ? WHERE `id` = ?", [pass, uid]);
        }
      }
    } catch (colErr: any) {
      console.log("Reinitializing user configuration:", colErr.message);
      await conn.query("DROP TABLE IF EXISTS `users`");
      await conn.query(`
        CREATE TABLE \`users\` (
          \`id\` VARCHAR(50) PRIMARY KEY,
          \`name\` VARCHAR(100) NOT NULL,
          \`email\` VARCHAR(100) NOT NULL,
          \`role\` VARCHAR(50) NOT NULL,
          \`status\` VARCHAR(50) NOT NULL,
          \`password\` VARCHAR(100) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    }

    // Check if table is empty, if so, seed it
    const [rows]: any = await conn.query("SELECT COUNT(*) as count FROM `users`");
    if (rows[0] && rows[0].count === 0) {
      console.log("Seeding default role-based users into MySQL...");
      const defaultPasswords: { [key: string]: string } = {
        U001: "sarah123",
        U002: "david123",
        U003: "alex123",
        U004: "elena123",
        U005: "marcus123",
        U006: "12341234"
      };
      for (const u of mockUsers) {
        const password = defaultPasswords[u.id] || "password123";
        await conn.query(
          "INSERT INTO `users` (`id`, `name`, `email`, `role`, `status`, `password`) VALUES (?, ?, ?, ?, ?, ?)",
          [u.id, u.name, u.email, u.role, u.status, password]
        );
      }
    } else {
      // Ensure Super Admin Sarah has her original email
      await conn.query("UPDATE `users` SET `email` = 'sarah.admin@inventoryai.com' WHERE `id` = 'U001'");
      // Ensure the new admin user REEGAN is present in MySQL
      try {
        const [userRows]: any = await conn.query("SELECT * FROM `users` WHERE `id` = 'U006'");
        if (!userRows || userRows.length === 0) {
          console.log("Inserting REEGAN admin user into MySQL...");
          await conn.query(
            "INSERT INTO `users` (`id`, `name`, `email`, `role`, `status`, `password`) VALUES ('U006', 'REEGAN', 'reeganrock81@gmail.com', 'Super Admin', 'Active', '12341234')"
          );
        } else {
          await conn.query(
            "UPDATE `users` SET `name` = 'REEGAN', `email` = 'reeganrock81@gmail.com', `password` = '12341234', `role` = 'Super Admin', `status` = 'Active' WHERE `id` = 'U006'"
          );
        }
      } catch (insertErr: any) {
        console.error("Failed to insert/update REEGAN in MySQL:", insertErr.message);
      }
    }
  } finally {
    conn.release();
  }
}

// Auth actions: query database for roles
export async function getMySQLUsers(): Promise<User[]> {
  if (!pool || !mysqlStatus.connected) {
    throw new Error("MySQL not connected");
  }

  const [rows]: any = await pool.query("SELECT * FROM `users`");
  return rows as User[];
}

export async function authenticateMySQLUser(role: UserRole): Promise<User | null> {
  if (!pool || !mysqlStatus.connected) {
    throw new Error("MySQL not connected");
  }

  const [rows]: any = await pool.query("SELECT * FROM `users` WHERE `role` = ? LIMIT 1", [role]);
  if (rows && rows.length > 0) {
    const u = rows[0];
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as UserRole,
      status: u.status
    };
  }
  return null;
}

export async function authenticateMySQLUserWithCredentials(email: string, password: string): Promise<User | null> {
  if (!pool || !mysqlStatus.connected) {
    throw new Error("MySQL not connected");
  }

  const [rows]: any = await pool.query("SELECT * FROM `users` WHERE `email` = ? AND `password` = ? LIMIT 1", [email, password]);
  if (rows && rows.length > 0) {
    const u = rows[0];
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as UserRole,
      status: u.status
    };
  }
  return null;
}
