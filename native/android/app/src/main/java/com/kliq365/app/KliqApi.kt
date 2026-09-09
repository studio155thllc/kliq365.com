package com.kliq365.app

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.UUID
import java.util.concurrent.TimeUnit

/** Kliq365 REST client — same API as the web app and the iOS app. */
object KliqApi {
    private val json = Json { ignoreUnknownKeys = true; isLenient = true }
    private val jsonMedia = "application/json".toMediaType()

    private val client = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    val baseUrl: String get() = BuildConfig.KLIQ_API_URL.trimEnd('/')

    class ApiException(val status: Int, message: String) : Exception(message)

    private fun request(path: String): Request.Builder {
        val b = Request.Builder().url("$baseUrl$path")
        AuthStore.token()?.let { b.header("Authorization", "Bearer $it") }
        return b
    }

    suspend inline fun <reified T> get(path: String): T = call(path, null)

    suspend inline fun <reified T> post(path: String, body: String?): T = call(path, body ?: "{}")

    suspend inline fun <reified T> call(path: String, body: String?): T = withContext(Dispatchers.IO) {
        val builder = requestBuilder(path)
        if (body != null) {
            builder.post(body.toRequestBody(jsonMediaType()))
            builder.header("Idempotency-Key", UUID.randomUUID().toString())
        }
        client().newCall(builder.build()).execute().use { response ->
            val text = response.body?.string().orEmpty()
            if (response.code == 401) {
                AuthStore.signOut()
                throw ApiException(401, "Please sign in again.")
            }
            if (!response.isSuccessful) throw ApiException(response.code, text)
            jsonParser().decodeFromString(text)
        }
    }

    // Small accessors so the inline functions above stay public-safe.
    fun requestBuilder(path: String): Request.Builder = request(path)
    fun client(): OkHttpClient = client
    fun jsonParser(): Json = json
    fun jsonMediaType() = jsonMedia
}

@Serializable
data class FeedPage(val items: List<FeedItem> = emptyList(), val nextCursor: Int = 0)

@Serializable
data class FeedItem(
    val postId: String,
    val authorId: String? = null,
    val reason: String = "following",
    val createdAt: String = "",
    val score: Double = 0.0,
)

@Serializable
data class KliqNotification(
    val id: String,
    val kind: String,
    val title: String,
    val body: String? = null,
    val link: String? = null,
    val createdAt: String = "",
)

@Serializable
data class NotificationsResponse(val notifications: List<KliqNotification> = emptyList())

@Serializable
data class OkResponse(val ok: Boolean = false)
