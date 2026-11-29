package com.hostelmanagement.dto;

import java.util.List;

/**
 * All rooms of one block. suggestedRoom is the room to allot next,
 * or null when the block is full.
 */
public record BlockRoomsDTO(String block, String suggestedRoom, List<RoomDTO> rooms) {
}
