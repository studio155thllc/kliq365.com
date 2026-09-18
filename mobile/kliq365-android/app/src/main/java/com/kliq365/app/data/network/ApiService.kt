package com.kliq365.app.data.network

import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query
import retrofit2.Response as RetrofitResponse

interface ApiService {
    @POST("auth/login")
    suspend fun login(@Body credentials: LoginRequest): RetrofitResponse<AuthResponse>

    @POST("auth/refresh")
    suspend fun refresh(@Body body: RefreshRequest): RetrofitResponse<RefreshResponse>

    @POST("auth/logout")
    suspend fun logout(@Body body: LogoutRequest): RetrofitResponse<Map<String, Boolean>>

    @POST("device/register")
    suspend fun registerDevice(@Body body: DeviceRegisterRequest): RetrofitResponse<DeviceRegisterResponse>

    @GET("config")
    suspend fun getConfig(@Query("platform") platform: String = "android"): RetrofitResponse<MobileConfigResponse>

    @GET("posts")
    suspend fun getFeed(
        @Query("page") page: Int,
        @Query("limit") limit: Int
    ): RetrofitResponse<PostsResponse>

    @GET("messages/threads")
    suspend fun getMessageThreads(
        @Query("page") page: Int,
        @Query("limit") limit: Int
    ): RetrofitResponse<MessageThreadsResponse>

    @POST("messages/{threadId}/send")
    suspend fun sendMessage(
        @Path("threadId") threadId: String,
        @Body body: SendMessageRequest
    ): RetrofitResponse<SendMessageResponse>
}
