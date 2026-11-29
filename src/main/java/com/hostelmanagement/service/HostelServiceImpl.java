package com.hostelmanagement.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostelmanagement.dto.BlockRoomsDTO;
import com.hostelmanagement.dto.HostelStudentDTO;
import com.hostelmanagement.dto.RoomDTO;
import com.hostelmanagement.entity.HostelStudent;
import com.hostelmanagement.exception.InvalidDataException;
import com.hostelmanagement.exception.StudentNotFoundException;
import com.hostelmanagement.repository.HostelRepository;

/** All business rules live in this class. */
@Service
public class HostelServiceImpl implements HostelService {

    /**
     * The hostel has blocks A, B and C with rooms 1 to 100 in each.
     * Valid room numbers: A-1 ... A-100, B-1 ... B-100, C-1 ... C-100.
     * If you change blocks or room count, update ROOM_PATTERN here and the
     * matching constants at the top of static/js/app.js.
     */
    private static final List<String> BLOCKS = List.of("A", "B", "C");
    private static final int ROOMS_PER_BLOCK = 100;
    private static final Pattern ROOM_PATTERN = Pattern.compile("^[ABC]-([1-9][0-9]?|100)$");

    /** Largest value that fits in DECIMAL(10,2). */
    private static final BigDecimal MAX_AMOUNT = new BigDecimal("99999999.99");

    private final HostelRepository repository;

    /** Number of students who can share one room (hostel.room-capacity). */
    private final int roomCapacity;

    public HostelServiceImpl(HostelRepository repository,
            @Value("${hostel.room-capacity:2}") int roomCapacity) {
        if (roomCapacity < 1) {
            throw new IllegalArgumentException("hostel.room-capacity must be at least 1");
        }
        this.repository = repository;
        this.roomCapacity = roomCapacity;
    }

    /*
     * Add, update and delete are "synchronized" so that two requests cannot
     * take the last bed of a room at the same moment. They are deliberately not
     * @Transactional: save() commits before the lock is released.
     * This protects a single running copy of the application.
     */
    @Override
    public synchronized HostelStudentDTO addStudent(HostelStudentDTO dto) {
        HostelStudent student = new HostelStudent();
        applyChanges(student, dto);
        return toDto(repository.save(student));
    }

    @Override
    @Transactional(readOnly = true)
    public List<HostelStudentDTO> getAllStudents() {
        return toDtoList(repository.findAll(Sort.by("studentId")));
    }

    @Override
    @Transactional(readOnly = true)
    public HostelStudentDTO getStudentById(Integer id) {
        return toDto(findStudent(id));
    }

    @Override
    public synchronized HostelStudentDTO updateStudent(Integer id, HostelStudentDTO dto) {
        HostelStudent student = findStudent(id);
        applyChanges(student, dto);
        return toDto(repository.save(student));
    }

    @Override
    public synchronized void deleteStudent(Integer id) {
        repository.delete(findStudent(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<HostelStudentDTO> getStudentsWithPendingFeesAbove(BigDecimal amount) {
        if (amount == null || amount.signum() < 0) {
            throw new InvalidDataException("amount", "Amount must be zero or greater");
        }
        return toDtoList(repository.findByPendingFeesGreaterThan(amount));
    }

    @Override
    @Transactional(readOnly = true)
    public List<HostelStudentDTO> getStudentsByRoom(String roomNumber) {
        return toDtoList(repository.findByRoomNumber(validateRoomNumber(roomNumber)));
    }

    @Override
    @Transactional(readOnly = true)
    public List<HostelStudentDTO> getStudentsAdmittedBetween(LocalDate start, LocalDate end) {
        if (start == null || end == null) {
            throw new InvalidDataException("start", "Both start date and end date are required");
        }
        if (start.isAfter(end)) {
            throw new InvalidDataException("start", "Start date cannot be after end date");
        }
        return toDtoList(repository.findByAdmissionDateBetween(start, end));
    }

    @Override
    @Transactional(readOnly = true)
    public BlockRoomsDTO getRoomsOfBlock(String block) {
        String code = block == null ? "" : block.strip().toUpperCase(Locale.ROOT);
        if (!BLOCKS.contains(code)) {
            throw new InvalidDataException("block", "Block must be A, B or C");
        }
        Map<String, Long> occupancy = repository.findByRoomNumberStartingWith(code + "-").stream()
                .collect(Collectors.groupingBy(
                        s -> s.getRoomNumber().toUpperCase(Locale.ROOT), Collectors.counting()));

        List<RoomDTO> rooms = IntStream.rangeClosed(1, ROOMS_PER_BLOCK)
                .mapToObj(number -> code + "-" + number)
                .map(room -> new RoomDTO(room, occupancy.getOrDefault(room, 0L).intValue(), roomCapacity))
                .collect(Collectors.toList());

        // First empty room in number order; once none is empty, the first with a free bed.
        String suggested = rooms.stream()
                .filter(r -> r.occupied() == 0)
                .findFirst()
                .or(() -> rooms.stream().filter(r -> r.occupied() < r.capacity()).findFirst())
                .map(RoomDTO::roomNumber)
                .orElse(null);

        return new BlockRoomsDTO(code, suggested, rooms);
    }

    // ------------------------------------------------------------------
    // Validation and calculation helpers
    // ------------------------------------------------------------------

    /** Validates the input, copies it onto the entity and calculates pending fees. */
    private void applyChanges(HostelStudent student, HostelStudentDTO dto) {
        if (dto == null) {
            throw new InvalidDataException("student", "Student details are required");
        }
        String name = validateName(dto.getStudentName());
        String room = validateRoomNumber(dto.getRoomNumber());
        LocalDate admissionDate = validateAdmissionDate(dto.getAdmissionDate());
        BigDecimal totalFees = validateAmount("totalFees", "Total fees", dto.getTotalFees());
        BigDecimal feesPaid = validateAmount("feesPaid", "Fees paid", dto.getFeesPaid());
        if (feesPaid.compareTo(totalFees) > 0) {
            throw new InvalidDataException("feesPaid", "Fees paid cannot exceed total fees");
        }

        // A student who keeps the same room already has a bed in it.
        if (!room.equalsIgnoreCase(student.getRoomNumber())
                && repository.findByRoomNumber(room).size() >= roomCapacity) {
            throw new InvalidDataException("roomNumber", "Room " + room + " is full");
        }

        student.setStudentName(name);
        student.setRoomNumber(room);
        student.setAdmissionDate(admissionDate);
        student.setTotalFees(totalFees);
        student.setFeesPaid(feesPaid);
        // Always calculated here; the value sent by the client is never used.
        student.setPendingFees(totalFees.subtract(feesPaid));
    }

    private String validateName(String name) {
        if (name == null || name.isBlank()) {
            throw new InvalidDataException("studentName", "Student name is required");
        }
        String trimmed = name.strip();
        if (trimmed.length() > 100) {
            throw new InvalidDataException("studentName", "Student name cannot exceed 100 characters");
        }
        return trimmed;
    }

    /** Trims, converts to upper case and checks the format. */
    private String validateRoomNumber(String roomNumber) {
        if (roomNumber == null || roomNumber.isBlank()) {
            throw new InvalidDataException("roomNumber", "Room number is required");
        }
        String room = roomNumber.strip().toUpperCase(Locale.ROOT);
        if (room.length() > 10 || !ROOM_PATTERN.matcher(room).matches()) {
            throw new InvalidDataException("roomNumber",
                    "Invalid room number. Choose block A, B or C and a room from 1 to 100");
        }
        return room;
    }

    private LocalDate validateAdmissionDate(LocalDate date) {
        if (date == null) {
            throw new InvalidDataException("admissionDate", "Admission date is required");
        }
        if (date.isAfter(LocalDate.now())) {
            throw new InvalidDataException("admissionDate", "Admission date cannot be in the future");
        }
        // MySQL DATE supports years from 1000
        if (date.getYear() < 1900) {
            throw new InvalidDataException("admissionDate", "Admission date must be in 1900 or later");
        }
        return date;
    }

    private BigDecimal validateAmount(String field, String label, BigDecimal amount) {
        if (amount == null) {
            throw new InvalidDataException(field, label + " is required");
        }
        if (amount.signum() < 0) {
            throw new InvalidDataException(field, label + " cannot be negative");
        }
        if (amount.compareTo(MAX_AMOUNT) > 0) {
            throw new InvalidDataException(field, label + " cannot exceed " + MAX_AMOUNT.toPlainString());
        }
        if (amount.stripTrailingZeros().scale() > 2) {
            throw new InvalidDataException(field, label + " can have at most 2 decimal places");
        }
        return amount.setScale(2);
    }

    private HostelStudent findStudent(Integer id) {
        return repository.findById(id).orElseThrow(() -> new StudentNotFoundException(id));
    }

    // ------------------------------------------------------------------
    // Entity to DTO conversion
    // ------------------------------------------------------------------

    private HostelStudentDTO toDto(HostelStudent s) {
        return new HostelStudentDTO(s.getStudentId(), s.getStudentName(), s.getRoomNumber(),
                s.getAdmissionDate(), s.getTotalFees(), s.getFeesPaid(), s.getPendingFees());
    }

    private List<HostelStudentDTO> toDtoList(List<HostelStudent> students) {
        return students.stream()
                .sorted(Comparator.comparing(HostelStudent::getStudentId))
                .map(this::toDto)
                .collect(Collectors.toList());
    }
}
