package com.hostelmanagement.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.hostelmanagement.dto.BlockRoomsDTO;
import com.hostelmanagement.dto.HostelStudentDTO;

/** Business operations of the hostel. */
public interface HostelService {

    HostelStudentDTO addStudent(HostelStudentDTO dto);

    List<HostelStudentDTO> getAllStudents();

    HostelStudentDTO getStudentById(Integer id);

    HostelStudentDTO updateStudent(Integer id, HostelStudentDTO dto);

    void deleteStudent(Integer id);

    List<HostelStudentDTO> getStudentsWithPendingFeesAbove(BigDecimal amount);

    List<HostelStudentDTO> getStudentsByRoom(String roomNumber);

    List<HostelStudentDTO> getStudentsAdmittedBetween(LocalDate start, LocalDate end);

    BlockRoomsDTO getRoomsOfBlock(String block);
}
