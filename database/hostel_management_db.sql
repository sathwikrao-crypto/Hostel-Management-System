-- ============================================================
-- Hostel Management System - MySQL 8 setup script
-- Safe to run more than once: it never drops or overwrites data.
-- ============================================================

CREATE DATABASE IF NOT EXISTS hostel_management_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE hostel_management_db;

CREATE TABLE IF NOT EXISTS HostelStudents (
    StudentID     INT            NOT NULL AUTO_INCREMENT,
    StudentName   VARCHAR(100)   NOT NULL,
    RoomNumber    VARCHAR(10)    NOT NULL,
    AdmissionDate DATE           NOT NULL,
    TotalFees     DECIMAL(10,2)  NOT NULL,
    FeesPaid      DECIMAL(10,2)  NOT NULL,
    PendingFees   DECIMAL(10,2)  NOT NULL,
    PRIMARY KEY (StudentID),
    CONSTRAINT chk_total_fees   CHECK (TotalFees >= 0),
    CONSTRAINT chk_fees_paid    CHECK (FeesPaid >= 0 AND FeesPaid <= TotalFees),
    CONSTRAINT chk_pending_fees CHECK (PendingFees = TotalFees - FeesPaid)
);

-- Optional sample records, inserted only when the table is empty.
INSERT INTO HostelStudents
    (StudentName, RoomNumber, AdmissionDate, TotalFees, FeesPaid, PendingFees)
SELECT * FROM (
    SELECT 'Aarav Sharma' AS n, 'A-1'  AS r, DATE '2026-01-15' AS d, 50000.00 AS t, 30000.00 AS p, 20000.00 AS q
    UNION ALL SELECT 'Priya Nair',   'A-1',  DATE '2026-02-03', 50000.00, 50000.00,     0.00
    UNION ALL SELECT 'Rohan Gupta',  'A-2', DATE '2026-06-20', 55000.00, 35000.00, 20000.00
    UNION ALL SELECT 'Sneha Reddy',  'B-1', DATE '2026-07-11', 48000.00, 48000.00,     0.00
    UNION ALL SELECT 'Imran Khan',   'C-1',  DATE '2026-08-05', 45000.00, 10000.00, 35000.00
) AS sample
WHERE NOT EXISTS (SELECT 1 FROM HostelStudents);

-- Verify
DESCRIBE HostelStudents;
SELECT * FROM HostelStudents;
