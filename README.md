# Hostel Management System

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

## 5. Prerequisites
- JDK 17 (check with `java -version`)
- Eclipse IDE for Enterprise Java and Web Developers (includes Maven support)
- MySQL Server 8 and MySQL Workbench
- Internet connection for the first build (Maven downloads libraries)
- Maven 3.6.3+ only if you build from the command line

## 6. Database Setup (MySQL Workbench)
1. Start the MySQL server and open MySQL Workbench.
2. Open your local connection and enter your password.
3. Choose **File > Open SQL Script** and select `database/hostel_management_db.sql`.
4. Click the lightning icon (Execute) to run the whole script. It creates the database,
   the table and 5 sample records. Running it again does not duplicate or erase data.
5. Verify:
```sql
USE hostel_management_db;
SHOW TABLES;
DESCRIBE HostelStudents;
SELECT * FROM HostelStudents;
```
To start with an empty table, delete the `INSERT` statement from the script before running it.
On Windows, MySQL may display the table name in lower case; this is normal.

Run the script **before** the first start. The application can create the database and table
by itself, but then the extra `CHECK` constraints from the script are not added.

## 7. Import into Eclipse
1. Extract `HostelManagementSystem.zip`.
2. Open Eclipse.
3. Select **File > Import**.
4. Choose **Maven > Existing Maven Projects**, then **Next**.
5. **Browse** to the extracted `HostelManagementSystem` folder (the one containing `pom.xml`).
6. Tick `pom.xml` and click **Finish**.
7. Wait for Maven to download dependencies (progress bar at the bottom right).
8. If errors remain: right-click the project > **Maven > Update Project** > tick
   **Force Update of Snapshots/Releases** > OK.
9. Check Java 17: **Window > Preferences > Java > Installed JREs** > add and tick JDK 17.

## 8. Database Credentials
Defaults for local development: username `root`, password `root`.
If yours differ, use environment variables.

**Eclipse:** **Run > Run Configurations** > select `HostelManagementApplication`
(run it once first) > **Environment** tab > **Add**:

| Name | Value |
|---|---|
| DB_USERNAME | your MySQL username |
| DB_PASSWORD | your MySQL password |

**Windows Command Prompt:** `set DB_USERNAME=root` then `set DB_PASSWORD=yourpassword`

**PowerShell:** `$env:DB_PASSWORD="yourpassword"`

**Linux / macOS:** `export DB_PASSWORD='yourpassword'`

`DB_URL` can also be set if MySQL uses a different host or port. Do not commit real
passwords to Git.

## 9. Running the Application
1. In Eclipse open `HostelManagementApplication.java`.
2. Right-click > **Run As > Java Application** (or **Spring Boot App** with Spring Tools).
3. Wait for `Started HostelManagementApplication` in the Console.
4. Open **http://localhost:8080/**

Command line (inside the project folder):
```
mvn clean package
java -jar target/hostel-management-system-1.0.0.jar
```
Stop with the red square in Eclipse or `Ctrl+C`. Data stays in MySQL after restarting.

## 10. API Documentation
Base URL: `http://localhost:8080/api/v1/hostel-students`

| Method | URL (after base) | Purpose | Success | Errors |
|---|---|---|---|---|
| POST | (none) | Add student | 201 + student | 400 |
| GET | (none) | List all students | 200 + list | |
| GET | `/rooms?block=A` | Room occupancy and next room of a block | 200 | 400 |
| GET | `/{id}` | Get one student | 200 + student | 400, 404 |
| PUT | `/{id}` | Update student (send all fields) | 200 + student | 400, 404 |
| DELETE | `/{id}` | Delete student | 204, no body | 400, 404 |
| GET | `/reports/pending-fees` | Pending fees above zero | 200 + list | |
| GET | `/reports/room?roomNo=A-1` | Occupants of a room | 200 + list | 400 |
| GET | `/reports/admissions?start=2026-01-01&end=2026-12-31` | Admissions in range (both dates included) | 200 + list | 400 |

Unexpected server or database errors return 500.

### Sample request (POST and PUT)
```json
{
  "studentName": "Asha Verma",
  "roomNumber": "A-3",
  "admissionDate": "2026-07-15",
  "totalFees": 50000,
  "feesPaid": 30000
}
```
### Sample response (`studentId` depends on your data)
```json
{
  "studentId": 6,
  "studentName": "Asha Verma",
  "roomNumber": "A-3",
  "admissionDate": "2026-07-15",
  "totalFees": 50000.00,
  "feesPaid": 30000.00,
  "pendingFees": 20000.00
}
```
The list endpoints return an array of these objects (`[]` when nothing matches).
GET and DELETE need no request body.

### Sample response: `GET /rooms?block=A` (list shortened)
```json
{
  "block": "A",
  "suggestedRoom": "A-3",
  "rooms": [
    { "roomNumber": "A-1", "occupied": 2, "capacity": 2 },
    { "roomNumber": "A-2", "occupied": 1, "capacity": 2 },
    { "roomNumber": "A-3", "occupied": 0, "capacity": 2 }
  ]
}
```

### Sample error response
```json
{
  "timestamp": "2026-11-29T20:15:00",
  "status": 400,
  "error": "Bad Request",
  "message": "Fees paid cannot exceed total fees",
  "path": "/api/v1/hostel-students",
  "fieldErrors": { "feesPaid": "Fees paid cannot exceed total fees" }
}
```

## 11. Testing

### Using the frontend
| # | Action | Expected result |
|---|---|---|
| 1 | Open the home page | Cards and table show database records |
| 2 | Add Student: total 50000, paid 35000 | Preview and saved pending = ₹15,000; badge Pending |
| 3 | Edit it: paid 50000 | Pending ₹0; badge Paid; no new row |
| 4 | Paid greater than total | Message under Fees Paid; not saved |
| 5 | Choose block A in the Add form; also try a future date | Next room selected automatically; future date rejected |
| 6 | Click the search box, pick a student; also type a name or room | Dropdown lists ID and name; table filtered |
| 7 | Fill both beds of a room, open the Add form again | That room shows "full" and cannot be chosen |
| 8 | Delete, then Cancel | Nothing changes |
| 9 | Delete, then confirm | Row removed; cards update |
| 10 | Run each of the three reports | Matching records; defaulters show a total |
| 11 | Start date after end date | Validation message |
| 12 | Restart the application | Records are still there |

### Using Postman
Create a request with the method and URL from section 10. For POST and PUT choose
**Body > raw > JSON** and paste the sample. Try these error cases:
- `GET /9999` gives 404
- body with `"feesPaid": 90000` gives 400
- body with `"pendingFees": 1` is accepted, but the value is recalculated
- `/reports/admissions?start=2026-12-31&end=2026-01-01` gives 400

## 12. Troubleshooting
| Problem | Solution |
|---|---|
| `Communications link failure` / `Connection refused` | Start the MySQL service; check port 3306 |
| `Access denied for user` | Set `DB_USERNAME` / `DB_PASSWORD` (section 8) |
| `Unknown database` | Run the SQL script (section 6) |
| `Port 8080 was already in use` | Stop the other program, or set `server.port=8081` and open that port |
| Dependencies not downloading | Check internet or proxy; Maven > Update Project with Force Update; delete `~/.m2/repository` and retry |
| `release version 17 not supported` | Select JDK 17 in Eclipse (section 7, step 9) |
| `Failed to configure a DataSource` or startup errors | Read the last `Caused by:` line; check `application.properties` is under `src/main/resources` |
| Page loads but shows "Cannot reach the server" | Start the application; open `http://localhost:8080/`, not the HTML file directly |
| Old page after editing frontend | Hard refresh with `Ctrl+F5` |

## 13. Limitations
- No login or user roles: use on a local machine only.
- All rooms have the same capacity.
- No payment history: only the current total and paid amounts are stored.
- No pagination: suitable for a small hostel.


## Administrator login
- Login page: `http://localhost:8080/login.html`
- Demo email: `admin@hostel.com`
- Demo password: `HostelAdmin@123`
- Override credentials with `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables.
- `/api/**` endpoints require an authenticated session.

Demo note: change the default password before deployment. CSRF protection is disabled in this demo configuration to keep the existing JavaScript REST calls compatible; enable it and add token handling before production use.
