package com.kliq365.app.domain.repository

import com.kliq365.app.data.network.Message
import kotlinx.coroutines.flow.Flow

interface MessageRepository {
    suspend fun getMessages(page: Int): Result<List<Message>>
    suspend fun sendMessage(message: Message): Result<Message>
    fun getLocalMessages(): Flow<List<Message>>
}
