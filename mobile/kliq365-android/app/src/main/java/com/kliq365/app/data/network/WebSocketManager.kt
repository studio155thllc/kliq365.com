package com.kliq365.app.data.network

import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString

class WebSocketManager {
    private var webSocket: WebSocket? = null
    private val client = OkHttpClient()

    fun connect() {
        val request = Request.Builder()
            .url("wss://api.kliq365.com/ws")
            .build()
        webSocket = client.newWebSocket(request, object : WebSocketListener() {
            override fun onMessage(webSocket: WebSocket, text: String) {
                handleMessage(text)
            }
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: okhttp3.Response?) {
                // Handle error
            }
        })
    }

    fun disconnect() {
        webSocket?.close(1000, "Goodbye")
    }

    fun send(message: String) {
        webSocket?.send(message)
    }

    private fun handleMessage(text: String) {
        // Parse and broadcast message
    }
}
