package com.kliq365.app.data.network

import com.google.gson.annotations.SerializedName

data class LoginRequest(
    val email: String,
    val password: String
)

data class AuthResponse(
    val token: String,
    @SerializedName("user_id") val userId: String
)

data class UserProfile(
    val id: String,
    val email: String?,
    @SerializedName("display_name") val displayName: String?,
    val bio: String?,
    @SerializedName("avatar_url") val avatarUrl: String?
)

data class ProfileData(
    @SerializedName("display_name") val displayName: String? = null,
    val bio: String? = null,
    @SerializedName("avatar_url") val avatarUrl: String? = null
)

data class MessagesResponse(
    val messages: List<Message>
)

data class Message(
    val id: String,
    val content: String,
    val timestamp: Long,
    @SerializedName("sender_id") val senderId: String
)
