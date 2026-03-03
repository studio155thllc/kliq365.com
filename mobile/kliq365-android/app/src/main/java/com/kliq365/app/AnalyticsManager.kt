package com.kliq365.app

import android.util.Log

object AnalyticsManager {
    fun logEvent(name: String, parameters: Map<String, Any>? = null) {
        Log.d("Analytics", "Event: $name, Parameters: $parameters")
    }
    fun setUserProperty(name: String, value: String) {
        Log.d("Analytics", "UserProperty: $name = $value")
    }
}
