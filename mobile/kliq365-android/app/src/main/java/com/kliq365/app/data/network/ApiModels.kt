package com.kliq365.app.data.network

import com.google.gson.annotations.SerializedName

data class LoginRequest(
    val email: String,
    val password: String,
    @SerializedName("device_id") val deviceId: String? = null,
    @SerializedName("app_version") val appVersion: String? = null,
    val platform: String = "android",
)

data class AuthResponse(
    val token: String,
    @SerializedName("refresh_token") val refreshToken: String,
    val user: MobileUser,
    @SerializedName("expires_in") val expiresIn: Int,
)

data class RefreshRequest(
    @SerializedName("refresh_token") val refreshToken: String,
)

data class RefreshResponse(
    val token: String,
    @SerializedName("expires_in") val expiresIn: Int,
)

data class LogoutRequest(
    @SerializedName("device_id") val deviceId: String? = null,
    @SerializedName("refresh_token") val refreshToken: String? = null,
)

data class DeviceRegisterRequest(
    @SerializedName("device_id") val deviceId: String,
    val platform: String = "android",
    @SerializedName("os_version") val osVersion: String? = null,
    @SerializedName("app_version") val appVersion: String? = null,
    @SerializedName("fcm_token") val fcmToken: String? = null,
)

data class DeviceRegisterResponse(
    @SerializedName("device_id") val deviceId: String,
    @SerializedName("registered_at") val registeredAt: String,
)

data class MobileUser(
    val id: String,
    val email: String?,
    val username: String?,
    val name: String?,
    val avatar: String?,
    val verified: Boolean = false,
)

data class MobileConfigResponse(
    @SerializedName("api_url") val apiUrl: String,
    @SerializedName("ws_url") val wsUrl: String,
    @SerializedName("socket_path") val socketPath: String,
    @SerializedName("agora_app_id") val agoraAppId: String?,
    val features: Map<String, Boolean>,
    @SerializedName("version_min") val versionMin: String,
    @SerializedName("latest_version") val latestVersion: String,
)

data class PostsResponse(
    val posts: List<MobilePost>,
    @SerializedName("next_page_cursor") val nextPageCursor: String?,
)

data class MobilePost(
    val id: String,
    val title: String?,
    val content: String?,
    val author: MobileAuthor,
    @SerializedName("likes_count") val likesCount: Int,
    @SerializedName("comments_count") val commentsCount: Int,
    val media: List<MobileMedia>,
    @SerializedName("created_at") val createdAt: String,
)

data class MobileAuthor(
    val id: String,
    val username: String,
    val avatar: String?,
    val verified: Boolean = false,
)

data class MobileMedia(
    val type: String,
    val url: String,
    @SerializedName("thumbnail_url") val thumbnailUrl: String?,
)

data class MessageThreadsResponse(
    val threads: List<MessageThread>,
    val page: Int,
    val limit: Int,
    val total: Int,
)

data class MessageThread(
    val id: String,
    val recipient: MobileAuthor,
    @SerializedName("last_message") val lastMessage: String,
    @SerializedName("unread_count") val unreadCount: Int,
    @SerializedName("updated_at") val updatedAt: String?,
)

data class SendMessageRequest(
    val text: String,
)

data class SendMessageResponse(
    @SerializedName("message_id") val messageId: String,
    @SerializedName("sent_at") val sentAt: String,
)

/** Inbox row mapped from message threads for the existing Messages UI. */
data class Message(
    val id: String,
    val content: String,
    val timestamp: Long,
    @SerializedName("sender_id") val senderId: String,
)
