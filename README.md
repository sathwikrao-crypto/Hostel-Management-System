

Live Website Link:https://hostel-management-system-i2fd.onrender.com


## Screenshots

### Login Page
![Login Page](./pictures/screenshots/login.png)


## 1. Project Overview
A full-stack web application for hostel administrators to manage student residents, room
assignments, admission records and hostel fees.

- Add, view, edit and delete students (delete asks for confirmation)
- Search by name, ID or room, or select a student from a dropdown showing ID and name
- Blocks A, B and C with 100 rooms each; the next room is allotted automatically
- Room capacity limit, so rooms cannot be overbooked
- Automatic calculation of pending fees
- Dashboard: total students, rooms occupied, fees collected, pending fees
- Reports: pending-fee defaulters, room occupants, admissions between two dates

## 2. Technology Stack
| Technology | Why it is used |
|---|---|
| Java 17 | Long-term support Java version |
| Spring Boot 3.5 | Embedded Tomcat server and auto-configuration |
| Spring Web | REST API with JSON |
| Spring Data JPA + Hibernate | Database access without hand-written SQL |
| MySQL 8 + Connector/J | Permanent data storage |
| Jakarta Bean Validation | Validates incoming data |
| HTML5, CSS3, Bootstrap 5, Vanilla JavaScript, Fetch API | Responsive frontend |
| Maven | Build and dependency management |

Bootstrap 5.3.9 and Bootstrap Icons 1.13.1 are stored in `static/vendor/` (with their MIT
licences), so the pages look correct without internet access.

## 3. Architecture (Four Layers)
```
Browser (HTML + JS)  --JSON-->  Controller --> Service --> Repository --> MySQL
```
1. **Presentation - `HostelController`**: receives HTTP requests, accepts and returns DTOs,
   sets status codes and calls the service. It never touches the database.
2. **Business Logic - `HostelService` / `HostelServiceImpl`**: validates name, room number,
   dates and fees, calculates pending fees, handles "not found" and converts entity <-> DTO.
3. **Persistence - `HostelRepository`**: extends `JpaRepository<HostelStudent, Integer>` and
   declares `findByPendingFeesGreaterThan`, `findByRoomNumber`, `findByAdmissionDateBetween`
   and `findByRoomNumberStartingWith`.
4. **Database - MySQL**: database `hostel_management_db`, table `HostelStudents`.

`GlobalExceptionHandler` turns every error into a clean JSON response without stack traces.

### Table `HostelStudents`
| Column | Type | Constraint |
|---|---|---|
| StudentID | INT | Primary key, auto increment |
| StudentName | VARCHAR(100) | NOT NULL |
| RoomNumber | VARCHAR(10) | NOT NULL |
| AdmissionDate | DATE | NOT NULL |
| TotalFees | DECIMAL(10,2) | NOT NULL |
| FeesPaid | DECIMAL(10,2) | NOT NULL |
| PendingFees | DECIMAL(10,2) | NOT NULL |

### Business Rules
- `PendingFees = TotalFees - FeesPaid`, calculated in the service with `BigDecimal`. A
  `pendingFees` or `studentId` value in a request body is ignored.
- Fees: zero or more, at most 2 decimals, at most 99,999,999.99; paid cannot exceed total.
- Admission date: from 1900 up to today (no future dates).

### Blocks and Rooms
- Blocks **A, B, C**, rooms **1 to 100** in each (300 rooms), stored as `A-1` ... `C-100`.
- Validation regex: `^[ABC]-([1-9][0-9]?|100)$`. Input is trimmed and upper-cased.
- Capacity: `hostel.room-capacity=2` in `application.properties` (use `1` for single rooms).
- Automatic allotment: the first **empty** room of the chosen block, counting from 1. When no
  room is empty, the first room with a free bed. Any other room with a free bed can be chosen.
- A full room is rejected by the backend with HTTP 400.
- A vacated room (after delete or transfer) becomes available again.
- The capacity lock works for one running copy of the application.
- To change blocks or room counts, edit the constants in `HostelServiceImpl.java` and
  `static/js/app.js`, the `<div class="stat-label">out of 300</div>` text in `index.html`,
  and the block message in the service.

### Upgrading from the earlier version
Old room numbers such as `101` or `G01` stay visible but must be changed to a block room the
next time the student is edited. To start again with the new sample data (**this erases all
student records**), run `DROP TABLE hostel_management_db.HostelStudents;` and then the SQL
script.

## 4. Folder Structure
```
HostelManagementSystem/
├── pom.xml                         Maven dependencies and build
├── README.md
├── .gitignore
├── database/
│   └── hostel_management_db.sql    Database, table and sample records
└── src/main/
    ├── java/com/hostelmanagement/
    │   ├── HostelManagementApplication.java
    │   ├── controller/HostelController.java
    │   ├── service/HostelService.java, HostelServiceImpl.java
    │   ├── repository/HostelRepository.java
    │   ├── entity/HostelStudent.java
    │   ├── dto/HostelStudentDTO.java, BlockRoomsDTO.java, RoomDTO.java
    │   └── exception/StudentNotFoundException.java, InvalidDataException.java,
    │                 GlobalExceptionHandler.java, ErrorResponse.java
    └── resources/
        ├── application.properties
        └── static/
            ├── index.html
            ├── css/style.css
            ├── js/app.js
            └── vendor/             Bootstrap and Bootstrap Icons
```


## Administrator login
- Login page: `http://localhost:8080/login.html`
- Demo email: `admin@hostel.com`
- Demo password: `HostelAdmin@123`
- Override credentials with `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables.
- `/api/**` endpoints require an authenticated session.

Demo note: change the default password before deployment. CSRF protection is disabled in this demo configuration to keep the existing JavaScript REST calls compatible; enable it and add token handling before production use.
