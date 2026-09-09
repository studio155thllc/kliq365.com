package com.kliq365.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build

class KliqApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        AuthStore.init(this)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(
                NotificationChannel(
                    CHANNEL_SOCIAL,
                    "Social activity",
                    NotificationManager.IMPORTANCE_DEFAULT,
                ).apply { description = "Follows, likes, comments, tips and messages" },
            )
        }
    }

    companion object {
        const val CHANNEL_SOCIAL = "kliq_social"
    }
}
