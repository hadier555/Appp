package com.example

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class GameReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val appCtx = context.applicationContext
    try {
      if (GameNotificationManager.isEnabled(appCtx)) {
        GameNotificationManager.postNextReminder(appCtx, isTest = false)
      }
    } catch (_: Exception) {
      // Never crash receiver
    }
  }
}

class BootReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val action = intent?.action ?: return
    val appCtx = context.applicationContext
    if (
      action == Intent.ACTION_BOOT_COMPLETED ||
        action == Intent.ACTION_MY_PACKAGE_REPLACED ||
        action == Intent.ACTION_TIME_CHANGED ||
        action == Intent.ACTION_TIMEZONE_CHANGED ||
        action == "android.intent.action.QUICKBOOT_POWERON"
    ) {
      try {
        GameNotificationManager.ensureChannels(appCtx)
        if (GameNotificationManager.isEnabled(appCtx)) {
          // Resume promptly after reboot/time change (45 min or remaining interval)
          GameNotificationManager.scheduleNext(appCtx, delayMsOverride = 45L * 60L * 1000L, force = true)
        }
      } catch (_: Exception) {
        // Ignore safely
      }
    }
  }
}
