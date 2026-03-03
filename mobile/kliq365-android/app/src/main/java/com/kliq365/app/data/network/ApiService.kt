package com.kliq365.app.data.network

import okhttp3.Interceptor
import okhttp3.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Path
import retrofit2.http.Query
import retrofit2.Response as RetrofitResponse

interface ApiService {
    @POST("auth/login")
    suspend fun login(@Body credentials: LoginRequest): RetrofitResponse<AuthResponse>

    @GET("users/{userId}")
    suspend fun getUserProfile(@Path("userId") userId: String): RetrofitResponse<UserProfile>

    @PUT("users/{userId}")
    suspend fun updateProfile(
        @Path("userId") userId: String,
        @Body data: ProfileData
    ): RetrofitResponse<UserProfile>

    @GET("messages")
    suspend fun getMessages(
        @Query("page") page: Int,
        @Query("limit") limit: Int
    ): RetrofitResponse<MessagesResponse>
}
