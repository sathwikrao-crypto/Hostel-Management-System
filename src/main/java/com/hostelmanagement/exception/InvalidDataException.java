package com.hostelmanagement.exception;

/** Thrown when a business rule is broken: room number, fees or dates (HTTP 400). */
public class InvalidDataException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    /** Name of the field that is wrong, used to highlight it in the UI. */
    private final String field;

    public InvalidDataException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
