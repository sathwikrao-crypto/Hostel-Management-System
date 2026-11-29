package com.hostelmanagement.controller;

import java.math.BigDecimal;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hostelmanagement.dto.BlockRoomsDTO;
import com.hostelmanagement.dto.HostelStudentDTO;
import com.hostelmanagement.service.HostelService;

import jakarta.validation.Valid;

/** Presentation layer: receives HTTP requests and delegates to the service. */
@RestController
@RequestMapping("/api/v1/hostel-students")
public class HostelController {

    private final HostelService service;

    public HostelController(HostelService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<HostelStudentDTO> addStudent(@Valid @RequestBody HostelStudentDTO dto) {
        HostelStudentDTO created = service.addStudent(dto);
        URI location = URI.create("/api/v1/hostel-students/" + created.getStudentId());
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public ResponseEntity<List<HostelStudentDTO>> getAllStudents() {
        return ResponseEntity.ok(service.getAllStudents());
    }

    @GetMapping("/rooms")
    public ResponseEntity<BlockRoomsDTO> roomsOfBlock(@RequestParam("block") String block) {
        return ResponseEntity.ok(service.getRoomsOfBlock(block));
    }

    @GetMapping("/{id}")
    public ResponseEntity<HostelStudentDTO> getStudentById(@PathVariable("id") Integer id) {
        return ResponseEntity.ok(service.getStudentById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<HostelStudentDTO> updateStudent(@PathVariable("id") Integer id,
            @Valid @RequestBody HostelStudentDTO dto) {
        return ResponseEntity.ok(service.updateStudent(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(@PathVariable("id") Integer id) {
        service.deleteStudent(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports/pending-fees")
    public ResponseEntity<List<HostelStudentDTO>> pendingFeesReport() {
        return ResponseEntity.ok(service.getStudentsWithPendingFeesAbove(BigDecimal.ZERO));
    }

    @GetMapping("/reports/room")
    public ResponseEntity<List<HostelStudentDTO>> roomReport(@RequestParam("roomNo") String roomNo) {
        return ResponseEntity.ok(service.getStudentsByRoom(roomNo));
    }

    @GetMapping("/reports/admissions")
    public ResponseEntity<List<HostelStudentDTO>> admissionsReport(
            @RequestParam("start") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam("end") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(service.getStudentsAdmittedBetween(start, end));
    }
}
