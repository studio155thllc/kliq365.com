package com.kliq365.app

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

/** Session token storage backed by EncryptedSharedPreferences (Android Keystore). */
object AuthStore {
    private const val KEY_TOKEN = "access_token"
    private var prefs: SharedPreferences? = null
    private var cached: String? = null

    fun init(context: Context) {
        val masterKey = MasterKey.Builder(context)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        prefs = EncryptedSharedPreferences.create(
            context,
            "kliq365_session",
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
        cached = prefs?.getString(KEY_TOKEN, null)
    }

    fun token(): String? = cached ?: prefs?.getString(KEY_TOKEN, null)?.also { cached = it }

    fun save(token: String) {
        cached = token
        prefs?.edit()?.putString(KEY_TOKEN, token)?.apply()
    }

    fun signOut() {
        cached = null
        prefs?.edit()?.remove(KEY_TOKEN)?.apply()
    }

    fun isSignedIn(): Boolean = !token().isNullOrBlank()
}
