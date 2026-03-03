package com.kliq365.app

import com.kliq365.app.data.local.AppDatabase
import com.kliq365.app.data.repository.MessageRepositoryImpl
import com.kliq365.app.domain.repository.MessageRepository
import com.kliq365.app.presentation.messages.MessagesViewModel

object AppContainer {
    private var _messageRepository: MessageRepository? = null
    val messageRepository: MessageRepository
        get() = _messageRepository ?: run {
            val db = AppDatabase.getDatabase(instance)
            _messageRepository = MessageRepositoryImpl(messageDao = db.messageDao())
            _messageRepository!!
        }

    lateinit var instance: KLIQ365Application
        private set

    fun init(app: KLIQ365Application) {
        instance = app
    }
}
