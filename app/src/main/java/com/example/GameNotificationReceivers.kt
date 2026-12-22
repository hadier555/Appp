package com.example

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class GameReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (GameNotificationManager.isEnabled(context)) {
      GameNotificationManager.postNextReminder(context, isTest = false)
    }
  }
}

class BootReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val action = intent?.action ?: return
    if (
      action == Intent.ACTION_BOOT_COMPLETED ||
        action == Intent.ACTION_MY_PACKAGE_REPLACED
    ) {
      GameNotificationManager.ensureChannels(context)
      if (GameNotificationManager.isEnabled(context)) {
        // First reminder 1 hour after reboot, then resumes normal interval
        GameNotificationManager.scheduleNext(context, delayMsOverride = 60L * 60L * 1000L)
      }
    }
  }
}
