package com.kliq365.app

import android.app.Application

class KLIQ365Application : Application() {
    override fun onCreate() {
        super.onCreate()
        AppContainer.init(this)
    }
}
