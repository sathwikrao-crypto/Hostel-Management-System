package com.hostelmanagement.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

/** Data exchanged between the frontend and the REST API. */
public class HostelStudentDTO {

    /** Sent in responses only. Any value in a request body is ignored. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Integer studentId;

    @NotBlank(message = "Student name is required")
    @Size(max = 100, message = "Student name cannot exceed 100 characters")
    private String studentName;

    @NotBlank(message = "Room number is required")
    @Size(max = 10, message = "Room number cannot exceed 10 characters")
    private String roomNumber;

    @NotNull(message = "Admission date is required")
    @PastOrPresent(message = "Admission date cannot be in the future")
    private LocalDate admissionDate;

    @NotNull(message = "Total fees is required")
    @DecimalMin(value = "0.00", message = "Total fees cannot be negative")
    @Digits(integer = 8, fraction = 2, message = "Total fees allows 8 digits and 2 decimals")
    private BigDecimal totalFees;

    @NotNull(message = "Fees paid is required")
    @DecimalMin(value = "0.00", message = "Fees paid cannot be negative")
    @Digits(integer = 8, fraction = 2, message = "Fees paid allows 8 digits and 2 decimals")
    private BigDecimal feesPaid;

    /** Calculated by the backend. Any value in a request body is ignored. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private BigDecimal pendingFees;

    public HostelStudentDTO() {
    }

    public HostelStudentDTO(Integer studentId, String studentName, String roomNumber,
            LocalDate admissionDate, BigDecimal totalFees, BigDecimal feesPaid, BigDecimal pendingFees) {
        this.studentId = studentId;
        this.studentName = studentName;
        this.roomNumber = roomNumber;
        this.admissionDate = admissionDate;
        this.totalFees = totalFees;
        this.feesPaid = feesPaid;
        this.pendingFees = pendingFees;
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
