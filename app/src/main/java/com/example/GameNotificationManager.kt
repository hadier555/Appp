package com.example

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.graphics.Color
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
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
  private const val KEY_NEXT_DUE_AT_MS = "next_due_at_ms"
  private const val KEY_PENDING_TEST_AFTER_PERM = "pending_test_after_perm"
  private const val KEY_PENDING_HISTORY = "pending_history_json"

  // v2 high-importance channels so Android shows heads-up banners with sound & vibration
  const val CHANNEL_REMINDERS = "gm_game_reminders_v2"
  const val CHANNEL_REWARDS = "gm_daily_rewards_v2"
  const val CHANNEL_UPDATES = "gm_updates_v2"

  const val EXTRA_OPEN_SCREEN = "gm_open_screen"
  const val EXTRA_OPEN_MODE_ID = "gm_open_mode_id"

  private const val ALARM_REQUEST_CODE = 4201
  private const val WELCOME_NOTIF_ID = 7001
  private const val FIRST_REMINDER_DELAY_MS = 90L * 60L * 1000L // 1.5h for first alert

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
        type = "new_game",
        channelId = CHANNEL_REMINDERS,
        title = "New Game: 12 Tani (Barah Tani)!",
        message = "Challenge smart AI or a friend in Local 2P on the glowing 5x5 diagonal board!",
        targetScreen = "game-details",
        targetModeId = "barahtani",
      ),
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
        title = "Gun Monsters Boss Wave Waiting!",
        message = "Defeat the Mega Titan Boss, collect glowing artifacts, and earn bonus coins!",
        targetScreen = "game-details",
        targetModeId = "gunblaster",
      ),
      ReminderTemplate(
        type = "daily_reward",
        channelId = CHANNEL_REWARDS,
        title = "Free Coins & Lucky Spin Ready",
        message = "Open Game Master to claim your daily bonus coins and spin the lucky wheel!",
        targetScreen = "rewards",
      ),
      ReminderTemplate(
        type = "new_game",
        channelId = CHANNEL_REMINDERS,
        title = "Try 3 Tani (Teen Tani) Duels!",
        message = "Quick-fire 3x3 strategy battles against AI or 2 players. Play a round now!",
        targetScreen = "game-details",
        targetModeId = "teentani",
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
        message = "Grow bigger and beat your best score in Snake Arena today!",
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
        title = "Arrow Escape Challenge",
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
        message = "Watch quick ads in Armory & Shop to unlock rare guns and bright skins!",
        targetScreen = "games",
      ),
    )

  private fun prefs(context: Context) =
    context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  fun ensureChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm =
      context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
    val audioAttrs =
      AudioAttributes.Builder()
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
        .build()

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
          vibrationPattern = longArrayOf(0, 180, 90, 180)
          setSound(soundUri, audioAttrs)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
          setShowBadge(true)
        }

    val rewards =
      NotificationChannel(
          CHANNEL_REWARDS,
          "Daily Rewards & Coins",
          NotificationManager.IMPORTANCE_HIGH,
        )
        .apply {
          description = "Alerts for daily rewards, lucky spins, and bonus coins"
          enableLights(true)
          lightColor = Color.parseColor("#FFD82E")
          enableVibration(true)
          setSound(soundUri, audioAttrs)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
          setShowBadge(true)
        }

    val updates =
      NotificationChannel(
          CHANNEL_UPDATES,
          "Games & Updates",
          NotificationManager.IMPORTANCE_HIGH,
        )
        .apply {
          description = "New games, levels, skin unlocks, and Game Master tips"
          enableLights(true)
          lightColor = Color.parseColor("#9747FF")
          enableVibration(true)
          setSound(soundUri, audioAttrs)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
          setShowBadge(true)
        }

    nm.createNotificationChannel(reminders)
    nm.createNotificationChannel(rewards)
    nm.createNotificationChannel(updates)
  }

  fun hasPermission(context: Context): Boolean {
    val systemEnabled = NotificationManagerCompat.from(context).areNotificationsEnabled()
    if (!systemEnabled) return false
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
        PackageManager.PERMISSION_GRANTED
    } else {
      true
    }
  }

  fun isEnabled(context: Context): Boolean = prefs(context).getBoolean(KEY_ENABLED, true)

  fun setEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_ENABLED, enabled).apply()
    if (enabled) {
      ensureChannels(context)
      scheduleNext(context, force = true)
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
      scheduleNext(context, force = true)
    }
  }

  fun setPendingTestAfterPermission(context: Context, pending: Boolean) {
    prefs(context).edit().putBoolean(KEY_PENDING_TEST_AFTER_PERM, pending).apply()
  }

  fun consumePendingTestAfterPermission(context: Context): Boolean {
    val sp = prefs(context)
    val flag = sp.getBoolean(KEY_PENDING_TEST_AFTER_PERM, false)
    if (flag) sp.edit().putBoolean(KEY_PENDING_TEST_AFTER_PERM, false).apply()
    return flag
  }

  fun openAppNotificationSettings(context: Context) {
    try {
      val intent =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
            putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
          }
        } else {
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = Uri.parse("package:${context.packageName}")
          }
        }
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    } catch (_: Exception) {
      try {
        val fallback =
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = Uri.parse("package:${context.packageName}")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
        context.startActivity(fallback)
      } catch (_: Exception) {
        // Ignore safely
      }
    }
  }

  fun getPrefsJson(context: Context): String {
    return JSONObject()
      .apply {
        put("supported", true)
        put("hasPermission", hasPermission(context))
        put("enabled", isEnabled(context))
        put("intervalHours", getIntervalHours(context))
        put("nextDueAtMs", prefs(context).getLong(KEY_NEXT_DUE_AT_MS, 0L))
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
    prefs(context).edit().remove(KEY_NEXT_DUE_AT_MS).apply()
  }

  /**
   * Called on Activity create/resume: checks if a reminder became overdue while the app was closed
   * and ensures an alarm is scheduled WITHOUT pushing back a valid future alarm!
   */
  fun onAppOpenedOrResumed(context: Context) {
    ensureChannels(context)
    if (!hasPermission(context)) return
    postWelcomeNotificationIfNeeded(context)
    if (!isEnabled(context)) return

    val sp = prefs(context)
    val now = System.currentTimeMillis()
    val nextDue = sp.getLong(KEY_NEXT_DUE_AT_MS, 0L)

    if (nextDue > 0L && now >= nextDue) {
      // Catch up if device battery optimization delayed the background alarm
      postNextReminder(context, isTest = false)
      return
    }
    ensureScheduled(context)
  }

  fun ensureScheduled(context: Context) {
    if (!isEnabled(context)) return
    val now = System.currentTimeMillis()
    val nextDue = prefs(context).getLong(KEY_NEXT_DUE_AT_MS, 0L)
    if (nextDue > now + 60_000L) {
      // Re-register the same trigger time cleanly without pushing it further back
      scheduleAtWallTime(context, nextDue)
      return
    }
    val delay = if (nextDue == 0L) FIRST_REMINDER_DELAY_MS else (getIntervalHours(context) * 60L * 60L * 1000L)
    scheduleNext(context, delayMsOverride = delay, force = true)
  }

  fun scheduleNext(context: Context, delayMsOverride: Long? = null, force: Boolean = true) {
    if (!isEnabled(context)) return
    if (!force) {
      ensureScheduled(context)
      return
    }
    ensureChannels(context)
    val intervalHours = getIntervalHours(context)
    val delayMs = delayMsOverride ?: (intervalHours * 60L * 60L * 1000L)
    val triggerAtWall = System.currentTimeMillis() + delayMs
    prefs(context).edit().putLong(KEY_NEXT_DUE_AT_MS, triggerAtWall).apply()
    scheduleAtWallTime(context, triggerAtWall)
  }

  private fun scheduleAtWallTime(context: Context, triggerAtWallMs: Long) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val pi = alarmPendingIntent(context)
    try {
      am.cancel(pi)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtWallMs, pi)
      } else {
        am.set(AlarmManager.RTC_WAKEUP, triggerAtWallMs, pi)
      }
      val minLeft = ((triggerAtWallMs - System.currentTimeMillis()) / 60000L).coerceAtLeast(1L)
      Log.d(TAG, "Scheduled next game reminder in ~$minLeft min (RTC_WAKEUP)")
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
      Log.w(TAG, "Notifications permission or system toggle is OFF")
      return false
    }

    val largeIcon =
      try {
        BitmapFactory.decodeResource(context.resources, R.drawable.img_gm_app_logo)
      } catch (_: Exception) {
        null
      }

    val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

    val builder =
      NotificationCompat.Builder(context, template.channelId)
        .setSmallIcon(R.drawable.ic_notif_gm)
        .setContentTitle(template.title)
        .setContentText(template.message)
        .setStyle(NotificationCompat.BigTextStyle().bigText(template.message))
        .setColor(Color.parseColor("#168BFF"))
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setDefaults(NotificationCompat.DEFAULT_ALL)
        .setSound(soundUri)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setCategory(NotificationCompat.CATEGORY_REMINDER)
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
        message = "You will get heads-up game & reward alerts every ${getIntervalHours(context)} hours. Tap to play now!",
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

    val notifId = if (isTest) (7300 + (System.currentTimeMillis() % 1000).toInt()) else (7100 + (idx % 20))
    val posted = postNotification(context, notifId, template)
    if (!isTest && isEnabled(context)) {
      scheduleNext(context, force = true)
    }
    return posted
  }
}
