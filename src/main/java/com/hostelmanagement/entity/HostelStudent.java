package com.hostelmanagement.entity;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

/** JPA entity mapped to the MySQL table HostelStudents. */
@Entity
@Table(name = "HostelStudents")
public class HostelStudent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "StudentID")
    private Integer studentId;

    @NotBlank(message = "Student name is required")
    @Size(max = 100, message = "Student name cannot exceed 100 characters")
    @Column(name = "StudentName", nullable = false, length = 100)
    private String studentName;

    @NotBlank(message = "Room number is required")
    @Size(max = 10, message = "Room number cannot exceed 10 characters")
    @Column(name = "RoomNumber", nullable = false, length = 10)
    private String roomNumber;

    @NotNull(message = "Admission date is required")
    @PastOrPresent(message = "Admission date cannot be in the future")
    @Column(name = "AdmissionDate", nullable = false)
    private LocalDate admissionDate;

    @NotNull(message = "Total fees is required")
    @DecimalMin(value = "0.00", message = "Total fees cannot be negative")
    @Digits(integer = 8, fraction = 2, message = "Total fees allows 8 digits and 2 decimals")
    @Column(name = "TotalFees", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalFees;

    @NotNull(message = "Fees paid is required")
    @DecimalMin(value = "0.00", message = "Fees paid cannot be negative")
    @Digits(integer = 8, fraction = 2, message = "Fees paid allows 8 digits and 2 decimals")
    @Column(name = "FeesPaid", nullable = false, precision = 10, scale = 2)
    private BigDecimal feesPaid;

    @NotNull(message = "Pending fees is required")
    @DecimalMin(value = "0.00", message = "Pending fees cannot be negative")
    @Digits(integer = 8, fraction = 2, message = "Pending fees allows 8 digits and 2 decimals")
    @Column(name = "PendingFees", nullable = false, precision = 10, scale = 2)
    private BigDecimal pendingFees;

    /** Required by JPA. */
    public HostelStudent() {
    }

    /** Last safety net: checked automatically before the record is saved. */
    @AssertTrue(message = "Fees paid cannot exceed total fees")
    public boolean isFeesPaidWithinTotal() {
        return totalFees == null || feesPaid == null || feesPaid.compareTo(totalFees) <= 0;
    }

    public Integer getStudentId() {
        return studentId;
    }

    public void setStudentId(Integer studentId) {
        this.studentId = studentId;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getRoomNumber() {
        return roomNumber;
    }

    public void setRoomNumber(String roomNumber) {
        this.roomNumber = roomNumber;
    }

    public LocalDate getAdmissionDate() {
        return admissionDate;
    }

    public void setAdmissionDate(LocalDate admissionDate) {
        this.admissionDate = admissionDate;
    }

    public BigDecimal getTotalFees() {
        return totalFees;
    }

    public void setTotalFees(BigDecimal totalFees) {
        this.totalFees = totalFees;
    }

    public BigDecimal getFeesPaid() {
        return feesPaid;
    }

    public void setFeesPaid(BigDecimal feesPaid) {
        this.feesPaid = feesPaid;
    }

    public BigDecimal getPendingFees() {
        return pendingFees;
    }

    public void setPendingFees(BigDecimal pendingFees) {
        this.pendingFees = pendingFees;
    }
}
