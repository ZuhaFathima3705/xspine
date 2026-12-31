-- ==========================================
-- WORKTRACK DATABASE
-- Client & Project Work Management System
-- ==========================================

CREATE DATABASE IF NOT EXISTS worktrack_db;

USE worktrack_db;


-- ==========================================
-- 1. USERS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,

    role ENUM(
        'Super Admin',
        'Admin',
        'User'
    ) NOT NULL DEFAULT 'User',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 2. CLIENTS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS clients (
    client_id INT AUTO_INCREMENT PRIMARY KEY,
    client_name VARCHAR(150) NOT NULL UNIQUE,
    contact_person VARCHAR(100),
    email VARCHAR(150),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 3. PROJECTS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS projects (
    project_id INT AUTO_INCREMENT PRIMARY KEY,

    client_id INT NOT NULL,
    project_name VARCHAR(200) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_project_client
    FOREIGN KEY (client_id)
    REFERENCES clients(client_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);


-- ==========================================
-- 4. JOBS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS jobs (
    job_id INT AUTO_INCREMENT PRIMARY KEY,

    project_id INT NOT NULL,

    job_name VARCHAR(200) NOT NULL,

    assigned_by INT NOT NULL,
    assigned_to INT NOT NULL,

    assigned_on DATE NOT NULL,
    delivery_date DATE NOT NULL,

    status ENUM(
        'Not Started',
        'Work in Progress',
        'Completed',
        'Shared with Client',
        'Correction Required',
        'Approved'
    ) NOT NULL DEFAULT 'Not Started',

    remarks TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_job_project
    FOREIGN KEY (project_id)
    REFERENCES projects(project_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,

    CONSTRAINT fk_job_assigned_by
    FOREIGN KEY (assigned_by)
    REFERENCES users(user_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,

    CONSTRAINT fk_job_assigned_to
    FOREIGN KEY (assigned_to)
    REFERENCES users(user_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);


-- ==========================================
-- 5. CHECK DATABASE TABLES
-- ==========================================

SHOW TABLES;