package expo.modules.saathiactions

import android.Manifest
import android.content.BroadcastReceiver
import android.content.ContentProviderOperation
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.provider.AlarmClock
import android.provider.CallLog
import android.provider.CalendarContract
import android.provider.ContactsContract
import android.telephony.SmsManager
import android.telephony.SmsMessage
import android.util.Log
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Locale
import java.util.TimeZone

class SaathiActionsModule : Module() {

  private var smsReceiver: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("SaathiActions")

    Events("onSmsReceived")

    OnCreate {
      val context = appContext.reactContext ?: return@OnCreate
      registerSmsReceiver(context)
    }

    OnDestroy {
      val context = appContext.reactContext ?: return@OnDestroy
      unregisterSmsReceiver(context)
    }

    // ── Contacts ────────────────────────────────────────────────────────────

    AsyncFunction("searchContacts") { queries: List<String> ->
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, Any>>()
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
        return@AsyncFunction emptyList<Map<String, Any>>()
      }
      val normalizedQueries = queries.map { it.trim().lowercase() }.filter { it.isNotEmpty() }
      val results = mutableListOf<Map<String, Any>>()
      val seen = mutableSetOf<String>()
      val projection = arrayOf(
        ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
        ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
        ContactsContract.CommonDataKinds.Phone.NUMBER
      )
      context.contentResolver.query(
        ContactsContract.CommonDataKinds.Phone.CONTENT_URI, projection, null, null,
        "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} ASC"
      )?.use { cursor ->
        val idIdx = cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.CONTACT_ID)
        val nameIdx = cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME)
        val numIdx = cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.NUMBER)
        while (cursor.moveToNext()) {
          val name = (cursor.getString(nameIdx) ?: "").trim()
          val number = (cursor.getString(numIdx) ?: "").trim()
          if (name.isEmpty() || number.isEmpty()) continue
          val lowerName = name.lowercase()
          val nameTokens = lowerName.split(Regex("\\s+")).filter { it.isNotEmpty() }
          var score = 0
          for (q in normalizedQueries) {
            score = maxOf(score, when {
              lowerName == q -> 100
              nameTokens.any { it == q } -> 90
              lowerName.startsWith(q) -> 80
              nameTokens.any { it.startsWith(q) } -> 70
              lowerName.contains(q) -> 55
              else -> 0
            })
          }
          if (normalizedQueries.isNotEmpty() && score == 0) continue
          val cleanDigits = number.replace(Regex("[^0-9+]"), "")
          val dedupeKey = "$lowerName|$cleanDigits"
          if (!seen.add(dedupeKey)) continue
          results.add(mapOf("id" to (cursor.getString(idIdx) ?: dedupeKey), "name" to name, "number" to number, "score" to score))
        }
      }
      val maxItems = if (normalizedQueries.isEmpty()) 100 else 5
      results.sortedWith(compareByDescending<Map<String, Any>> { it["score"] as Int }.thenBy { (it["name"] as String).lowercase() }).take(maxItems)
    }

    AsyncFunction("saveContact") { name: String, phone: String ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.WRITE_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
        Log.w("SaathiActions", "saveContact: WRITE_CONTACTS not granted")
        return@AsyncFunction false
      }
      val cleanedName = name.trim()
      val cleanedPhone = phone.replace(Regex("[^0-9+]"), "")
      if (cleanedName.isEmpty() || cleanedPhone.isEmpty()) {
        return@AsyncFunction false
      }

      // Prefer ONLY real writable phone/Google accounts — never WhatsApp/Telegram/read-only sync adapters
      val allowedAccountTypes = setOf(
        "com.google",
        "com.xiaomi",
        "com.android.localphone",
        "vnd.sec.contact.phone"
      )
      var accountType: String? = null
      var accountName: String? = null
      try {
        context.contentResolver.query(
          ContactsContract.RawContacts.CONTENT_URI,
          arrayOf(ContactsContract.RawContacts.ACCOUNT_TYPE, ContactsContract.RawContacts.ACCOUNT_NAME),
          "${ContactsContract.RawContacts.ACCOUNT_TYPE} IS NOT NULL AND ${ContactsContract.RawContacts.ACCOUNT_NAME} IS NOT NULL",
          null,
          null
        )?.use { cursor ->
          while (cursor.moveToNext()) {
            val type = cursor.getString(0) ?: continue
            val acct = cursor.getString(1) ?: continue
            if (type !in allowedAccountTypes) continue
            if (accountType == null) {
              accountType = type
              accountName = acct
            }
            if (type == "com.google") {
              accountType = type
              accountName = acct
              break
            }
          }
        }
      } catch (e: Exception) {
        Log.w("SaathiActions", "saveContact: account lookup failed", e)
      }

      fun tryInsert(acctType: String?, acctName: String?): Boolean {
        val rawInsert = ContentProviderOperation.newInsert(ContactsContract.RawContacts.CONTENT_URI)
          .withValue(ContactsContract.RawContacts.ACCOUNT_TYPE, acctType)
          .withValue(ContactsContract.RawContacts.ACCOUNT_NAME, acctName)
          .build()
        val ops = arrayListOf(
          rawInsert,
          ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
            .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
            .withValue(ContactsContract.Data.MIMETYPE, ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE)
            .withValue(ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME, cleanedName).build(),
          ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
            .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
            .withValue(ContactsContract.Data.MIMETYPE, ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE)
            .withValue(ContactsContract.CommonDataKinds.Phone.NUMBER, cleanedPhone)
            .withValue(ContactsContract.CommonDataKinds.Phone.TYPE, ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE).build()
        )
        val batchResults = context.contentResolver.applyBatch(ContactsContract.AUTHORITY, ops)
        val created = batchResults.isNotEmpty() && batchResults[0].uri != null
        Log.i("SaathiActions", "saveContact inserted=$created account=$acctType name=$cleanedName")
        return created
      }

      return@AsyncFunction try {
        tryInsert(accountType, accountName)
      } catch (e: Exception) {
        Log.e("SaathiActions", "saveContact failed for account=$accountType, retrying local", e)
        if (accountType != null) {
          try {
            tryInsert(null, null)
          } catch (e2: Exception) {
            Log.e("SaathiActions", "saveContact local retry failed", e2)
            false
          }
        } else {
          false
        }
      }
    }

    // ── Calls ────────────────────────────────────────────────────────────────

    AsyncFunction("makeDirectCall") { phoneNumber: String ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      val cleaned = phoneNumber.replace(Regex("[^0-9+*#]"), "")
      if (cleaned.isEmpty()) return@AsyncFunction false
      val hasCallPermission = ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED
      val action = if (hasCallPermission) Intent.ACTION_CALL else Intent.ACTION_DIAL
      val intent = Intent(action, Uri.parse("tel:${Uri.encode(cleaned)}")).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
      return@AsyncFunction try { context.startActivity(intent); true } catch (_: Exception) { false }
    }

    AsyncFunction("sendDirectSms") { phoneNumber: String, message: String ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      val cleaned = phoneNumber.replace(Regex("[^0-9+]"), "")
      if (cleaned.isEmpty() || message.isBlank()) return@AsyncFunction false
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
        return@AsyncFunction false
      }
      return@AsyncFunction try {
        val smsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) context.getSystemService(SmsManager::class.java)
          else @Suppress("DEPRECATION") SmsManager.getDefault()
        val parts = smsManager.divideMessage(message)
        if (parts.size > 1) smsManager.sendMultipartTextMessage(cleaned, null, parts, null, null)
        else smsManager.sendTextMessage(cleaned, null, message, null, null)
        true
      } catch (_: Exception) { false }
    }

    AsyncFunction("readCallLog") { limit: Int ->
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, Any>>()
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CALL_LOG) != PackageManager.PERMISSION_GRANTED) {
        Log.w("SaathiActions", "readCallLog: READ_CALL_LOG not granted")
        return@AsyncFunction emptyList<Map<String, Any>>()
      }
      val safeLimit = limit.coerceIn(1, 100)
      val results = mutableListOf<Map<String, Any>>()
      val projection = arrayOf(CallLog.Calls._ID, CallLog.Calls.NUMBER, CallLog.Calls.CACHED_NAME, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION)
      try {
        // Avoid putting LIMIT in sortOrder — Android 10+ rejects it with IllegalArgumentException
        context.contentResolver.query(
          CallLog.Calls.CONTENT_URI,
          projection,
          null,
          null,
          "${CallLog.Calls.DATE} DESC"
        )?.use { cursor ->
          val idIdx = cursor.getColumnIndexOrThrow(CallLog.Calls._ID)
          val numIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.NUMBER)
          val nameIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.CACHED_NAME)
          val typeIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.TYPE)
          val dateIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.DATE)
          val durIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.DURATION)
          while (cursor.moveToNext() && results.size < safeLimit) {
            val callType = when (cursor.getInt(typeIdx)) {
              CallLog.Calls.INCOMING_TYPE -> "incoming"
              CallLog.Calls.OUTGOING_TYPE -> "outgoing"
              CallLog.Calls.MISSED_TYPE -> "missed"
              CallLog.Calls.REJECTED_TYPE -> "rejected"
              else -> "unknown"
            }
            results.add(mapOf(
              "id" to (cursor.getString(idIdx) ?: ""),
              "number" to (cursor.getString(numIdx) ?: ""),
              "name" to (cursor.getString(nameIdx) ?: ""),
              "type" to callType,
              "date" to cursor.getLong(dateIdx),
              "duration" to cursor.getInt(durIdx)
            ))
          }
        }
      } catch (e: Exception) {
        Log.e("SaathiActions", "readCallLog failed", e)
      }
      results
    }

    // ── Location ─────────────────────────────────────────────────────────────

    AsyncFunction("getLocation") {
      val context = appContext.reactContext ?: return@AsyncFunction null
      val hasFine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
      val hasCoarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
      if (!hasFine && !hasCoarse) return@AsyncFunction null

      val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
      var location: android.location.Location? = null
      for (provider in listOf("fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER)) {
        try { location = lm.getLastKnownLocation(provider); if (location != null) break } catch (_: Exception) {}
      }
      location ?: return@AsyncFunction null

      val result = mutableMapOf<String, Any>("lat" to location.latitude, "lng" to location.longitude, "accuracy" to location.accuracy.toDouble())
      try {
        @Suppress("DEPRECATION")
        val geocoder = Geocoder(context, Locale.getDefault())
        val addresses = geocoder.getFromLocation(location.latitude, location.longitude, 1)
        if (!addresses.isNullOrEmpty()) {
          val addr = addresses[0]
          val parts = listOfNotNull(addr.subLocality, addr.locality, addr.adminArea, addr.postalCode).filter { it.isNotBlank() }
          result["address"] = parts.joinToString(", ")
          result["city"] = addr.locality ?: ""
          result["state"] = addr.adminArea ?: ""
        }
      } catch (_: Exception) {}
      result
    }

    // ── Calendar ─────────────────────────────────────────────────────────────

    AsyncFunction("readCalendarEvents") { daysAhead: Int ->
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, Any>>()
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED) {
        return@AsyncFunction emptyList<Map<String, Any>>()
      }
      val now = System.currentTimeMillis()
      val end = now + (daysAhead.coerceIn(1, 30).toLong() * 24 * 60 * 60 * 1000)
      val results = mutableListOf<Map<String, Any>>()
      val projection = arrayOf(
        CalendarContract.Events._ID, CalendarContract.Events.TITLE,
        CalendarContract.Events.DTSTART, CalendarContract.Events.DTEND,
        CalendarContract.Events.ALL_DAY, CalendarContract.Events.EVENT_LOCATION,
        CalendarContract.Events.DESCRIPTION
      )
      context.contentResolver.query(
        CalendarContract.Events.CONTENT_URI, projection,
        "${CalendarContract.Events.DTSTART} >= ? AND ${CalendarContract.Events.DTSTART} <= ? AND ${CalendarContract.Events.DELETED} = 0",
        arrayOf(now.toString(), end.toString()),
        "${CalendarContract.Events.DTSTART} ASC"
      )?.use { cursor ->
        while (cursor.moveToNext() && results.size < 20) {
          results.add(mapOf(
            "id" to (cursor.getString(0) ?: ""),
            "title" to (cursor.getString(1) ?: "No title"),
            "startMs" to cursor.getLong(2),
            "endMs" to cursor.getLong(3),
            "allDay" to (cursor.getInt(4) == 1),
            "location" to (cursor.getString(5) ?: ""),
            "description" to (cursor.getString(6) ?: "")
          ))
        }
      }
      results
    }

    AsyncFunction("createCalendarEvent") { title: String, startMs: Long, durationMinutes: Int, description: String ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.WRITE_CALENDAR) != PackageManager.PERMISSION_GRANTED) {
        return@AsyncFunction false
      }
      var calId = 1L
      var foundWritable = false
      context.contentResolver.query(
        CalendarContract.Calendars.CONTENT_URI,
        arrayOf(CalendarContract.Calendars._ID),
        "${CalendarContract.Calendars.VISIBLE} = 1 AND ${CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL} >= ${CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR}",
        null, null
      )?.use { if (it.moveToFirst()) { calId = it.getLong(0); foundWritable = true } }
      if (!foundWritable) {
        context.contentResolver.query(
          CalendarContract.Calendars.CONTENT_URI,
          arrayOf(CalendarContract.Calendars._ID),
          "${CalendarContract.Calendars.VISIBLE} = 1",
          null, null
        )?.use { if (it.moveToFirst()) calId = it.getLong(0) }
      }

      return@AsyncFunction try {
        val values = ContentValues().apply {
          put(CalendarContract.Events.CALENDAR_ID, calId)
          put(CalendarContract.Events.TITLE, title)
          put(CalendarContract.Events.DESCRIPTION, description)
          put(CalendarContract.Events.DTSTART, startMs)
          put(CalendarContract.Events.DTEND, startMs + durationMinutes * 60_000L)
          put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().id)
        }
        context.contentResolver.insert(CalendarContract.Events.CONTENT_URI, values) != null
      } catch (_: Exception) { false }
    }

    // ── Alarm ────────────────────────────────────────────────────────────────

    AsyncFunction("setAlarm") { label: String, hour: Int, minute: Int ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      return@AsyncFunction try {
        val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
          putExtra(AlarmClock.EXTRA_HOUR, hour)
          putExtra(AlarmClock.EXTRA_MINUTES, minute)
          putExtra(AlarmClock.EXTRA_MESSAGE, label)
          putExtra(AlarmClock.EXTRA_SKIP_UI, false)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        true
      } catch (_: Exception) { false }
    }
  }

  // ── SMS BroadcastReceiver ─────────────────────────────────────────────────

  private fun registerSmsReceiver(context: Context) {
    smsReceiver = object : BroadcastReceiver() {
      override fun onReceive(ctx: Context?, intent: Intent?) {
        val bundle = intent?.extras ?: return
        val pdus = bundle.get("pdus") as? Array<*> ?: return
        for (pdu in pdus) {
          val msg = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            SmsMessage.createFromPdu(pdu as ByteArray, bundle.getString("format"))
          } else {
            @Suppress("DEPRECATION")
            SmsMessage.createFromPdu(pdu as ByteArray)
          }
          sendEvent("onSmsReceived", mapOf(
            "address" to (msg.originatingAddress ?: ""),
            "body" to (msg.messageBody ?: ""),
            "timestamp" to System.currentTimeMillis()
          ))
        }
      }
    }
    val filter = IntentFilter("android.provider.Telephony.SMS_RECEIVED")
    filter.priority = IntentFilter.SYSTEM_HIGH_PRIORITY
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      context.registerReceiver(smsReceiver, filter, Context.RECEIVER_EXPORTED)
    } else {
      context.registerReceiver(smsReceiver, filter)
    }
  }

  private fun unregisterSmsReceiver(context: Context) {
    smsReceiver?.let {
      try { context.unregisterReceiver(it) } catch (_: Exception) {}
      smsReceiver = null
    }
  }
}
