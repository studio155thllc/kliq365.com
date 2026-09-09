package com.kliq365.app

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.concurrent.TimeUnit

/** Server-Sent Events client for /api/realtime/stream with exponential backoff. */
class RealtimeClient(private val onEvent: (String, String) -> Unit) {
    private val client = OkHttpClient.Builder()
        .readTimeout(0, TimeUnit.MILLISECONDS) // long-lived stream
        .build()

    fun start(scope: CoroutineScope) = scope.launch(Dispatchers.IO) {
        var backoffMs = 1000L
        while (isActive) {
            val token = AuthStore.token()
            if (token == null) {
                delay(2000)
                continue
            }
            try {
                val request = Request.Builder()
                    .url("${KliqApi.baseUrl}/api/realtime/stream")
                    .header("Accept", "text/event-stream")
                    .header("Authorization", "Bearer $token")
                    .build()
                client.newCall(request).execute().use { response ->
                    val source = response.body?.source() ?: return@use
                    backoffMs = 1000L
                    var event = "message"
                    val data = StringBuilder()
                    while (isActive && !source.exhausted()) {
                        val line = source.readUtf8LineStrict()
                        when {
                            line.startsWith("event: ") -> event = line.removePrefix("event: ")
                            line.startsWith("data: ") -> data.append(line.removePrefix("data: "))
                            line.isEmpty() -> {
                                if (data.isNotEmpty()) onEvent(event, data.toString())
                                event = "message"
                                data.clear()
                            }
                        }
                    }
                }
            } catch (_: Exception) {
                // fall through to backoff
            }
            delay(backoffMs)
            backoffMs = (backoffMs * 2).coerceAtMost(30_000)
        }
    }
}
