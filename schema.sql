-- Create database if not exists
CREATE DATABASE IF NOT EXISTS notes_hub;
USE notes_hub;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);

-- Subjects table
CREATE TABLE IF NOT EXISTS subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    semester INT NOT NULL
);

-- Files table
CREATE TABLE IF NOT EXISTS files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uploaded_by INT NOT NULL,
    subject_id INT NOT NULL,
    type ENUM('Notes', 'Previous Year Paper', 'Assignment') NOT NULL,
    filename VARCHAR(255) NOT NULL,
    filepath VARCHAR(255) NOT NULL,
    upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);

-- Pre-populate Subjects table for BCA semesters (Semesters 1 to 6)
-- Only insert if the subjects table is empty
INSERT INTO subjects (name, semester) 
SELECT * FROM (
    -- Semester 1
    SELECT 'Programming in C' AS name, 1 AS semester UNION ALL
    SELECT 'Mathematical Foundation of Computer Science', 1 UNION ALL
    SELECT 'Principles of Management', 1 UNION ALL
    SELECT 'Technical Communication', 1 UNION ALL
    
    -- Semester 2
    SELECT 'Data Structures using C', 2 UNION ALL
    SELECT 'Digital Electronics & Computer Organization', 2 UNION ALL
    SELECT 'Discrete Mathematics', 2 UNION ALL
    SELECT 'Environmental Studies', 2 UNION ALL
    
    -- Semester 3
    SELECT 'Object Oriented Programming using C++', 3 UNION ALL
    SELECT 'Database Management Systems (DBMS)', 3 UNION ALL
    SELECT 'Software Engineering', 3 UNION ALL
    SELECT 'Computer Architecture', 3 UNION ALL
    
    -- Semester 4
    SELECT 'Java Programming', 4 UNION ALL
    SELECT 'Operating Systems', 4 UNION ALL
    SELECT 'Computer Networks', 4 UNION ALL
    SELECT 'Web Technologies (HTML, CSS, JS)', 4 UNION ALL
    
    -- Semester 5
    SELECT 'Full stack Development', 5 UNION ALL
    SELECT 'Cyber security', 5 UNION ALL
    SELECT 'Disaster Management', 5 UNION ALL
    SELECT 'Introduction to Data Science', 5 UNION ALL
    SELECT 'Machine Learning', 5 UNION ALL
    SELECT 'Business Analytics using R', 5 UNION ALL
    SELECT 'Digital Image Processing', 5 UNION ALL
    SELECT 'Neural Network', 5 UNION ALL
    SELECT 'Natural Language Processing', 5 UNION ALL
    
    -- Semester 6
    SELECT 'Software Development lab', 6 UNION ALL
    SELECT 'Generative AI', 6 UNION ALL
    SELECT 'Big Data Analytics', 6 UNION ALL
    SELECT 'Cloud Computing for Data Analytics', 6 UNION ALL
    SELECT 'Deep Learning', 6 UNION ALL
    SELECT 'Predictive Analytics Using R', 6
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM subjects LIMIT 1);
