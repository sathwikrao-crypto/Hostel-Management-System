package com.hostelmanagement.exception;

/** Thrown when no student exists with the requested ID (HTTP 404). */
public class StudentNotFoundException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public StudentNotFoundException(Integer id) {
        super("Student not found with ID: " + id);
    }
}
