package com.kliq365.app.data.repository

import com.kliq365.app.data.local.AppDatabase
import com.kliq365.app.data.local.toEntity
import com.kliq365.app.data.network.Message
import com.kliq365.app.data.network.NetworkManager
import com.kliq365.app.domain.repository.MessageRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class MessageRepositoryImpl(
    private val apiService: com.kliq365.app.data.network.ApiService = NetworkManager.api,
    private val messageDao: com.kliq365.app.data.local.MessageDao
) : MessageRepository {

    override suspend fun getMessages(page: Int): Result<List<Message>> {
        return try {
            val response = apiService.getMessageThreads(page, 20)
            if (response.isSuccessful && response.body() != null) {
                val messages = response.body()!!.threads.map { thread ->
                    Message(
                        id = thread.id,
                        content = thread.lastMessage,
                        timestamp = System.currentTimeMillis(),
                        senderId = thread.recipient.id,
                    )
                }
                messages.forEach { messageDao.insertMessage(it.toEntity()) }
                Result.success(messages)
            } else {
                Result.failure(Exception("Failed to fetch messages"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun sendMessage(message: Message): Result<Message> {
        messageDao.insertMessage(message.toEntity())
        return Result.success(message)
    }

    override fun getLocalMessages(): Flow<List<Message>> {
        return messageDao.getAllMessages().map { entities ->
            entities.map { it.toMessage() }
        }
    }
}
