package com.hostelmanagement.dto;

/** Occupancy of one room. */
public record RoomDTO(String roomNumber, int occupied, int capacity) {
}
