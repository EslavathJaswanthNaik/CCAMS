-- ============================================
-- College Club Activity Management System
-- Database Schema (MySQL)
-- ============================================

CREATE DATABASE IF NOT EXISTS ccams;
USE ccams;

-- -----------------------------------------------
-- STUDENT Table
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS Student (
    student_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    department VARCHAR(100),
    year INT
);

-- -----------------------------------------------
-- CLUB Table
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS Club (
    club_id INT AUTO_INCREMENT PRIMARY KEY,
    club_name VARCHAR(100) NOT NULL,
    description TEXT,
    created_date DATE NOT NULL DEFAULT (CURRENT_DATE)
);

-- -----------------------------------------------
-- ADMIN Table
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS Admin (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('system_admin', 'club_admin') NOT NULL DEFAULT 'club_admin',
    club_id INT,
    FOREIGN KEY (club_id) REFERENCES Club(club_id) ON DELETE SET NULL
);

-- -----------------------------------------------
-- EVENT Table
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS Event (
    event_id INT AUTO_INCREMENT PRIMARY KEY,
    event_name VARCHAR(150) NOT NULL,
    event_date DATE NOT NULL,
    location VARCHAR(200),
    club_id INT NOT NULL,
    FOREIGN KEY (club_id) REFERENCES Club(club_id) ON DELETE CASCADE
);

-- -----------------------------------------------
-- MEMBERSHIP Table
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS Membership (
    membership_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    club_id INT NOT NULL,
    join_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    FOREIGN KEY (student_id) REFERENCES Student(student_id) ON DELETE CASCADE,
    FOREIGN KEY (club_id) REFERENCES Club(club_id) ON DELETE CASCADE,
    UNIQUE KEY unique_membership (student_id, club_id)
);

-- -----------------------------------------------
-- REGISTRATION Table
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS Registration (
    registration_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    event_id INT NOT NULL,
    registration_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    status ENUM('registered', 'attended', 'absent') DEFAULT 'registered',
    FOREIGN KEY (student_id) REFERENCES Student(student_id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES Event(event_id) ON DELETE CASCADE,
    UNIQUE KEY unique_registration (student_id, event_id)
);

-- ============================================
-- SAMPLE DATA
-- ============================================

-- Clubs
INSERT INTO Club (club_name, description, created_date) VALUES
('Coding Club', 'A club for programming enthusiasts and competitive coders.', '2023-01-15'),
('Photography Club', 'Capture moments and learn the art of photography.', '2023-02-10'),
('Robotics Club', 'Build and program robots for competitions.', '2023-03-05'),
('Literary Club', 'Debates, poetry, and creative writing events.', '2023-04-20');

-- Admins (passwords are bcrypt hashes of 'admin123')
INSERT INTO Admin (name, email, password, role, club_id) VALUES
('System Administrator', 'sysadmin@nitc.ac.in', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'system_admin', NULL),
('Coding Club Admin', 'codingadmin@nitc.ac.in', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'club_admin', 1),
('Photography Admin', 'photoadmin@nitc.ac.in', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'club_admin', 2);

-- Students (passwords are bcrypt hashes of 'student123')
INSERT INTO Student (name, email, password, department, year) VALUES
('Jaswanth Naik', 'jaswanth@nitc.ac.in', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Computer Science', 2),
('Hari Charan Teja', 'haricharan@nitc.ac.in', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Computer Science', 2),
('Pavan Teja', 'pavanteja@nitc.ac.in', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Computer Science', 2);

-- Events
INSERT INTO Event (event_name, event_date, location, club_id) VALUES
('Hackathon 2025', '2025-08-15', 'Seminar Hall A', 1),
('Code Sprint', '2025-09-01', 'CS Lab 3', 1),
('Photography Walk', '2025-08-20', 'NIT Campus', 2),
('Robot Wars 2025', '2025-10-10', 'Mechanical Workshop', 3),
('Poetry Night', '2025-08-25', 'Open Air Theatre', 4);

-- Memberships
INSERT INTO Membership (student_id, club_id, join_date) VALUES
(1, 1, '2024-01-10'),
(1, 3, '2024-02-15'),
(2, 1, '2024-01-12'),
(2, 2, '2024-03-01'),
(3, 4, '2024-01-20');

-- Registrations
INSERT INTO Registration (student_id, event_id, registration_date, status) VALUES
(1, 1, '2025-07-01', 'registered'),
(1, 4, '2025-07-05', 'registered'),
(2, 1, '2025-07-02', 'registered'),
(2, 3, '2025-07-08', 'registered'),
(3, 5, '2025-07-10', 'registered');
