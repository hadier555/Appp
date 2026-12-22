package com.example

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Build
import android.os.SystemClock
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

object GameNotificationManager {
  private const val TAG = "GMNotifications"
  private const val PREFS_NAME = "gm_local_notifications_v1"
  private const val KEY_ENABLED = "enabled"
  private const val KEY_INTERVAL_HOURS = "interval_hours"
  private const val KEY_NEXT_INDEX = "next_index"
  private const val KEY_WELCOME_SENT = "welcome_sent"
  private const val KEY_PENDING_HISTORY = "pending_history_json"

  const val CHANNEL_REMINDERS = "gm_game_reminders"
  const val CHANNEL_REWARDS = "gm_daily_rewards"
  const val CHANNEL_UPDATES = "gm_updates"

  const val EXTRA_OPEN_SCREEN = "gm_open_screen"
  const val EXTRA_OPEN_MODE_ID = "gm_open_mode_id"

  private const val ALARM_REQUEST_CODE = 4201
  private const val WELCOME_NOTIF_ID = 7001

  private data class ReminderTemplate(
    val type: String,
    val channelId: String,
    val title: String,
    val message: String,
    val targetScreen: String,
    val targetModeId: String = "",
  )

  private val REMINDERS =
    listOf(
      ReminderTemplate(
        type = "daily_challenge",
        channelId = CHANNEL_REMINDERS,
        title = "State War: Ready to Conquer?",
        message = "Jump back into State War and capture new territories in your next level!",
        targetScreen = "game-details",
        targetModeId = "statewar",
      ),
      ReminderTemplate(
        type = "new_game",
        channelId = CHANNEL_REMINDERS,
        title = "Gun Monsters Wave Is Waiting",
        message = "Clear 3 monster waves, collect glowing artifacts, and progress your gun unlocks!",
        targetScreen = "game-details",
        targetModeId = "gunblaster",
      ),
      ReminderTemplate(
        type = "daily_reward",
        channelId = CHANNEL_REWARDS,
        title = "Free Coins & Lucky Spin Ready",
        message = "Open Game Master to claim your bonus coins and spin the lucky wheel today.",
        targetScreen = "rewards",
      ),
      ReminderTemplate(
        type = "game_update",
        channelId = CHANNEL_UPDATES,
        title = "Beat Your Next Ludo Match!",
        message = "Roll the dice in Ludo Master and climb the Game Master rankings!",
        targetScreen = "game-details",
        targetModeId = "ludo",
      ),
      ReminderTemplate(
        type = "daily_challenge",
        channelId = CHANNEL_REMINDERS,
        title = "Candy Blast Combo Challenge",
        message = "Match sweet combos and finish 2 more levels in Candy Blast right now!",
        targetScreen = "game-details",
        targetModeId = "candy",
      ),
      ReminderTemplate(
        type = "daily_challenge",
        channelId = CHANNEL_REMINDERS,
        title = "Snake Arena High Score Call",
        message = "Can you grow bigger and beat your best score in Snake Arena today?",
        targetScreen = "game-details",
        targetModeId = "agario",
      ),
      ReminderTemplate(
        type = "game_update",
        channelId = CHANNEL_UPDATES,
        title = "Screw Puzzle: Next Level Open",
        message = "Test your brain on Screw Puzzle and earn extra stars for Trophy Road!",
        targetScreen = "game-details",
        targetModeId = "screw",
      ),
      ReminderTemplate(
        type = "daily_reward",
        channelId = CHANNEL_REWARDS,
        title = "Daily Mission Coins Waiting",
        message = "Finish quick missions inside Game Master to grab extra coins and XP!",
        targetScreen = "rewards",
      ),
      ReminderTemplate(
        type = "daily_challenge",
        channelId = CHANNEL_REMINDERS,
        title = "Cube 2048: Merge to the Top!",
        message = "Keep merging tiles and push your best record higher in Cube 2048.",
        targetScreen = "game-details",
        targetModeId = "cube2048",
      ),
      ReminderTemplate(
        type = "game_update",
        channelId = CHANNEL_UPDATES,
        title = "Arrows Escape Challenge",
        message = "Solve fresh bright arrow puzzles and unlock new milestones today!",
        targetScreen = "game-details",
        targetModeId = "arrows",
      ),
      ReminderTemplate(
        type = "daily_challenge",
        channelId = CHANNEL_REMINDERS,
        title = "Block Blast Fever Time",
        message = "Drop crisp combos in Block Blast and keep your winning streak alive!",
        targetScreen = "game-details",
        targetModeId = "blocks",
      ),
      ReminderTemplate(
        type = "announcement",
        channelId = CHANNEL_UPDATES,
        title = "Unlock Rare Skins & Weapons",
        message = "Watch quick ads in Armory & Shop to progress unlocks for rare guns and skins!",
        targetScreen = "games",
      ),
    )

  private fun prefs(context: Context) =
    context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  fun ensureChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm =
      context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return

    val reminders =
      NotificationChannel(
          CHANNEL_REMINDERS,
          "Game Reminders",
          NotificationManager.IMPORTANCE_HIGH,
        )
        .apply {
          description = "Automatic reminders every few hours to play your favorite games & levels"
          enableLights(true)
          lightColor = Color.parseColor("#168BFF")
          enableVibration(true)
        }

    val rewards =
      NotificationChannel(
          CHANNEL_REWARDS,
          "Daily Rewards & Coins",
          NotificationManager.IMPORTANCE_DEFAULT,
        )
        .apply {
          description = "Alerts for daily rewards, lucky spins, and bonus coins"
          enableLights(true)
          lightColor = Color.parseColor("#FFD82E")
        }

    val updates =
      NotificationChannel(
          CHANNEL_UPDATES,
          "Games & Updates",
          NotificationManager.IMPORTANCE_DEFAULT,
        )
        .apply {
          description = "New levels, skin unlocks, and Game Master tips"
          enableLights(true)
          lightColor = Color.parseColor("#9747FF")
        }

    nm.createNotificationChannel(reminders)
    nm.createNotificationChannel(rewards)
    nm.createNotificationChannel(updates)
  }

  fun hasPermission(context: Context): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
        PackageManager.PERMISSION_GRANTED
    } else {
      NotificationManagerCompat.from(context).areNotificationsEnabled()
    }
  }

  fun isEnabled(context: Context): Boolean = prefs(context).getBoolean(KEY_ENABLED, true)

  fun setEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_ENABLED, enabled).apply()
    if (enabled) {
      ensureChannels(context)
      scheduleNext(context)
    } else {
      cancelScheduled(context)
    }
  }

  fun getIntervalHours(context: Context): Int =
    prefs(context).getInt(KEY_INTERVAL_HOURS, 3).coerceIn(1, 12)

  fun setIntervalHours(context: Context, hours: Int) {
    val clean = hours.coerceIn(1, 12)
    prefs(context).edit().putInt(KEY_INTERVAL_HOURS, clean).apply()
    if (isEnabled(context)) {
      scheduleNext(context)
    }
  }

  fun getPrefsJson(context: Context): String {
    return JSONObject()
      .apply {
        put("supported", true)
        put("hasPermission", hasPermission(context))
        put("enabled", isEnabled(context))
        put("intervalHours", getIntervalHours(context))
      }
      .toString()
  }

  private fun alarmPendingIntent(context: Context): PendingIntent {
    val intent =
      Intent(context.applicationContext, GameReminderReceiver::class.java).apply {
        action = "com.example.ACTION_GAME_REMINDER"
      }
    val flags =
      PendingIntent.FLAG_UPDATE_CURRENT or
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
    return PendingIntent.getBroadcast(context.applicationContext, ALARM_REQUEST_CODE, intent, flags)
  }

  fun cancelScheduled(context: Context) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    try {
      am.cancel(alarmPendingIntent(context))
    } catch (_: Exception) {
      // Ignore safely
    }
  }

  fun scheduleNext(context: Context, delayMsOverride: Long? = null) {
    if (!isEnabled(context)) return
    ensureChannels(context)
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val intervalHours = getIntervalHours(context)
    val delayMs = delayMsOverride ?: (intervalHours * 60L * 60L * 1000L)
    val triggerAt = SystemClock.elapsedRealtime() + delayMs
    val pi = alarmPendingIntent(context)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAt, pi)
      } else {
        am.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAt, pi)
      }
      Log.d(TAG, "Scheduled next local game reminder in ${delayMs / 60000L} min")
    } catch (e: Exception) {
      Log.w(TAG, "Unable to schedule reminder alarm: ${e.message}")
    }
  }

  private fun buildContentIntent(
    context: Context,
    notifId: Int,
    targetScreen: String,
    targetModeId: String,
  ): PendingIntent {
    val intent =
      Intent(context.applicationContext, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        putExtra(EXTRA_OPEN_SCREEN, targetScreen)
        putExtra(EXTRA_OPEN_MODE_ID, targetModeId)
      }
    val flags =
      PendingIntent.FLAG_UPDATE_CURRENT or
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
    return PendingIntent.getActivity(context.applicationContext, notifId, intent, flags)
  }

  private fun enqueueHistory(
    context: Context,
    id: String,
    type: String,
    title: String,
    message: String,
    targetScreen: String,
    targetModeId: String,
  ) {
    try {
      val sp = prefs(context)
      val arr = JSONArray(sp.getString(KEY_PENDING_HISTORY, "[]") ?: "[]")
      val obj =
        JSONObject().apply {
          put("id", id)
          put("type", type)
          put("title", title)
          put("message", message)
          put("targetScreen", targetScreen)
          put("targetModeId", targetModeId)
          put("read", false)
          put("source", "local_alarm")
          put("createdAt", System.currentTimeMillis())
        }
      arr.put(obj)
      // Cap pending queue at 30 items
      val trimmed =
        if (arr.length() > 30) {
          JSONArray().apply {
            for (i in arr.length() - 30 until arr.length()) put(arr.get(i))
          }
        } else {
          arr
        }
      sp.edit().putString(KEY_PENDING_HISTORY, trimmed.toString()).apply()
    } catch (_: Exception) {
      // Ignore safely
    }
  }

  fun consumePendingHistoryJson(context: Context): String {
    val sp = prefs(context)
    val raw = sp.getString(KEY_PENDING_HISTORY, "[]") ?: "[]"
    sp.edit().putString(KEY_PENDING_HISTORY, "[]").apply()
    return raw
  }

  private fun postNotification(
    context: Context,
    notifId: Int,
    template: ReminderTemplate,
  ): Boolean {
    ensureChannels(context)
    if (!hasPermission(context)) {
      Log.w(TAG, "POST_NOTIFICATIONS permission not granted yet")
      return false
    }

    val largeIcon =
      try {
        BitmapFactory.decodeResource(context.resources, R.drawable.img_gm_app_logo)
      } catch (_: Exception) {
        null
      }

    val builder =
      NotificationCompat.Builder(context, template.channelId)
        .setSmallIcon(R.drawable.ic_notif_gm)
        .setContentTitle(template.title)
        .setContentText(template.message)
        .setStyle(NotificationCompat.BigTextStyle().bigText(template.message))
        .setColor(Color.parseColor("#168BFF"))
        .setPriority(
          if (template.channelId == CHANNEL_REMINDERS) NotificationCompat.PRIORITY_HIGH
          else NotificationCompat.PRIORITY_DEFAULT
        )
        .setAutoCancel(true)
        .setContentIntent(
          buildContentIntent(context, notifId, template.targetScreen, template.targetModeId)
        )

    if (largeIcon != null) {
      builder.setLargeIcon(largeIcon)
    }

    return try {
      NotificationManagerCompat.from(context).notify(notifId, builder.build())
      enqueueHistory(
        context = context,
        id = "local_${System.currentTimeMillis()}_$notifId",
        type = template.type,
        title = template.title,
        message = template.message,
        targetScreen = template.targetScreen,
        targetModeId = template.targetModeId,
      )
      Log.d(TAG, "Posted local notification: ${template.title}")
      true
    } catch (se: SecurityException) {
      Log.w(TAG, "SecurityException posting notification: ${se.message}")
      false
    }
  }

  fun postWelcomeNotificationIfNeeded(context: Context) {
    ensureChannels(context)
    if (!hasPermission(context)) return
    val sp = prefs(context)
    if (sp.getBoolean(KEY_WELCOME_SENT, false)) return
    val welcome =
      ReminderTemplate(
        type = "announcement",
        channelId = CHANNEL_REMINDERS,
        title = "Game Master Reminders Active!",
        message = "You will get smart game & level alerts every ${getIntervalHours(context)} hours. Tap to play now!",
        targetScreen = "home",
      )
    if (postNotification(context, WELCOME_NOTIF_ID, welcome)) {
      sp.edit().putBoolean(KEY_WELCOME_SENT, true).apply()
    }
  }

  fun postNextReminder(context: Context, isTest: Boolean = false): Boolean {
    if (!isTest && !isEnabled(context)) return false
    val sp = prefs(context)
    val idx = sp.getInt(KEY_NEXT_INDEX, 0).coerceAtLeast(0) % REMINDERS.size
    val template = REMINDERS[idx]
    val nextIdx = (idx + 1) % REMINDERS.size
    sp.edit().putInt(KEY_NEXT_INDEX, nextIdx).apply()

    val notifId = 7100 + (idx % 20)
    val posted = postNotification(context, notifId, template)
    if (!isTest && isEnabled(context)) {
      scheduleNext(context)
    }
    return posted
  }
}
