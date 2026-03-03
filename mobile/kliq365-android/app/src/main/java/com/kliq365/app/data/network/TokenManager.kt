package com.kliq365.app.data.network

object TokenManager {
    private const val KEY_ACCESS_TOKEN = "kliq365_access_token"
    private var token: String? = null

    fun getAccessToken(): String? = token
    fun setAccessToken(value: String?) { token = value }
}
