# Hostel Management System

A web-based application developed using Spring Boot and MySQL to manage hostel students, block-wise room allotment and fee records efficiently.

## Features

- Administrator login with email and password
- Add new hostel students
- View all students
- Update existing student details
- Delete a student with a confirmation dialog
- Search or select a student from a dropdown (ID and name)
- Block-wise room allotment (Blocks A, B and C, rooms 1 to 100 each)
- Automatic selection of the next available room
- Room capacity check to prevent overbooking
- Automatic calculation of pending fees
- Dashboard with total students, rooms occupied, fees collected and pending fees
- Pending fee defaulters report
- Room occupants report
- Admissions report by date range
- Input validation and clear error messages
- Responsive user interface

## Technologies Used

- Java 17
- Spring Boot
- Spring MVC (REST API)
- Spring Data JPA / Hibernate
- MySQL
- HTML
- CSS
- JavaScript
- Bootstrap 5
- Maven

## Student Details

The system manages the following information:

- Student ID
- Student Name
- Room Number (for example `A-1`, `B-25`, `C-100`)
- Admission Date
- Total Fees
- Fees Paid
- Pending Fees

## Validation Rules

- Student name is required (maximum 100 characters).
- Room must be in Block A, B or C, numbered 1 to 100.
- A room cannot have more students than its capacity (default 2).
- Admission date is required and cannot be in the future.
- Total fees and fees paid cannot be negative.
- Fees paid cannot exceed total fees.
- Pending fees = Total fees - Fees paid (always calculated by the backend).
- Report start date cannot be after the end date.

## Database Setup

1. Install MySQL.
2. Run `database/hostel_management_db.sql` in MySQL Workbench. It creates the database `hostel_management_db` and the required tables.
3. Configure your MySQL username with the `DB_USERNAME` environment variable (default: `root`).
4. Set your database password using the `DB_PASSWORD` environment variable.
5. Optionally set the administrator login using `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

## How to Run

1. Clone this repository:

   ```
   git clone https://github.com/<your-username>/<your-repository-name>.git
   ```

2. Open the project in Eclipse / Spring Tool Suite (**File > Import > Existing Maven Projects**).
3. Configure the MySQL database (see Database Setup).
4. Set the `DB_PASSWORD` environment variable (**Run > Run Configurations > Environment**).
5. Run `HostelManagementApplication.java` as a Spring Boot application.
6. Open your browser and visit:

   ```
   http://localhost:8080/login.html
   ```

7. Sign in with the administrator account:

   | Email | Password |
   |-------|----------|
   | `admin@hostel.com` | `HostelAdmin@123` |

> These are demo credentials for evaluation only. Change them with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables before real use.

## API Endpoints

Base URL: `/api/v1/hostel-students` (all endpoints require a signed-in session)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/hostel-students` | Get all students |
| GET | `/api/v1/hostel-students/{id}` | Get student by ID |
| POST | `/api/v1/hostel-students` | Add a new student |
| PUT | `/api/v1/hostel-students/{id}` | Update a student |
| DELETE | `/api/v1/hostel-students/{id}` | Delete a student |
| GET | `/api/v1/hostel-students/rooms?block=A` | Room occupancy and next available room of a block |
| GET | `/api/v1/hostel-students/reports/pending-fees` | Students with pending fees |
| GET | `/api/v1/hostel-students/reports/room?roomNo=A-1` | Occupants of a room |
| GET | `/api/v1/hostel-students/reports/admissions?start=YYYY-MM-DD&end=YYYY-MM-DD` | Admissions in a date range |

## Live Demo

Deployed Website: [https://hostel-management-system-i2fd.onrender.com/login.html](https://hostel-management-system-i2fd.onrender.com/login.html)

> The site is hosted on a free plan, so the first load may take up to a minute.

## Screenshots

### Login Page
![Login Page](screenshots/login.png)

### Dashboard and Student Records
![Dashboard](screenshots/dashboard.png)

### Pending Fee Defaulters Report
![Pending Fees Report](screenshots/pending-fees-report.png)

### Room Occupants Report
![Room Occupants Report](screenshots/room-occupants-report.png)

### Admissions Report by Date Range
![Admissions Report](screenshots/admissions-report.png)

## Author Details

**Name:** YOUR FULL NAME
**USN / Roll Number:** YOUR USN
