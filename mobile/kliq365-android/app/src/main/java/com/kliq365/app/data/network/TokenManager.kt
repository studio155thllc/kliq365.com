package com.kliq365.app.data.network

import java.util.UUID

object TokenManager {
    private var accessToken: String? = null
    private var refreshToken: String? = null
    private val deviceId: String = UUID.randomUUID().toString()
    private const val appVersion = "1.0.0"

    fun getAccessToken(): String? = accessToken
    fun setAccessToken(value: String?) { accessToken = value }

    fun getRefreshToken(): String? = refreshToken
    fun setRefreshToken(value: String?) { refreshToken = value }

    fun getDeviceId(): String = deviceId
    fun getAppVersion(): String = appVersion
}
