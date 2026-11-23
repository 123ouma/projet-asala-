package com.hotelreservation.dto.response;

import com.hotelreservation.enums.Role;

public record UserResponse(Long id, String email, Role role) {}
