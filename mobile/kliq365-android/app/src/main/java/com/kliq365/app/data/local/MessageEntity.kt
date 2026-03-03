package com.kliq365.app.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.kliq365.app.data.network.Message

@Entity(tableName = "messages")
data class MessageEntity(
    @PrimaryKey val id: String,
    val content: String,
    val timestamp: Long,
    val senderId: String,
    val isRead: Boolean = false
) {
    fun toMessage(): Message = Message(id, content, timestamp, senderId)
}

fun Message.toEntity(): MessageEntity = MessageEntity(
    id = id,
    content = content,
    timestamp = timestamp,
    senderId = senderId,
    isRead = false
)
