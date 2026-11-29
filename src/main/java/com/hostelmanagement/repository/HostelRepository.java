package com.hostelmanagement.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hostelmanagement.entity.HostelStudent;

/**
 * Persistence layer. CRUD methods are inherited from JpaRepository;
 * Spring Data builds the queries below from the method names.
 */
@Repository
public interface HostelRepository extends JpaRepository<HostelStudent, Integer> {

    List<HostelStudent> findByPendingFeesGreaterThan(BigDecimal amount);

    List<HostelStudent> findByRoomNumber(String roomNumber);

    List<HostelStudent> findByAdmissionDateBetween(LocalDate start, LocalDate end);

    /** Used to find the residents of a block, for example prefix "A-". */
    List<HostelStudent> findByRoomNumberStartingWith(String prefix);
}
