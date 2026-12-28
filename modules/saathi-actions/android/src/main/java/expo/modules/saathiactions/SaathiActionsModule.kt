package expo.modules.saathiactions

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.CallLog
import android.provider.ContactsContract
import android.telephony.SmsManager
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SaathiActionsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SaathiActions")

    AsyncFunction("searchContacts") { queries: List<String> ->
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, String>>()
      val granted = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.READ_CONTACTS
      ) == PackageManager.PERMISSION_GRANTED

      if (!granted) {
        return@AsyncFunction emptyList<Map<String, String>>()
      }

      val normalizedQueries = queries
        .map { it.trim().lowercase() }
        .filter { it.isNotEmpty() }

      val results = mutableListOf<Map<String, Any>>()
      val seen = mutableSetOf<String>()

      val projection = arrayOf(
        ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
        ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
        ContactsContract.CommonDataKinds.Phone.NUMBER
      )

      context.contentResolver.query(
        ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
        projection,
        null,
        null,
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
            if (lowerName == q) {
              score = maxOf(score, 100)
            } else if (nameTokens.any { it == q }) {
              score = maxOf(score, 90)
            } else if (lowerName.startsWith(q)) {
              score = maxOf(score, 80)
            } else if (nameTokens.any { it.startsWith(q) }) {
              score = maxOf(score, 70)
            } else if (lowerName.contains(q)) {
              score = maxOf(score, 55)
            }
          }

          if (normalizedQueries.isNotEmpty() && score == 0) continue

          val cleanDigits = number.replace(Regex("[^0-9+]"), "")
          val dedupeKey = "$lowerName|$cleanDigits"
          if (!seen.add(dedupeKey)) continue

          results.add(
            mapOf(
              "id" to (cursor.getString(idIdx) ?: dedupeKey),
              "name" to name,
              "number" to number,
              "score" to score
            )
          )
        }
      }

      val maxItems = if (normalizedQueries.isEmpty()) 100 else 5
      results
        .sortedWith(
          compareByDescending<Map<String, Any>> { it["score"] as Int }
            .thenBy { (it["name"] as String).lowercase() }
        )
        .take(maxItems)
    }

    AsyncFunction("makeDirectCall") { phoneNumber: String ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      val cleaned = phoneNumber.replace(Regex("[^0-9+*#]"), "")
      if (cleaned.isEmpty()) return@AsyncFunction false

      val hasCallPermission = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.CALL_PHONE
      ) == PackageManager.PERMISSION_GRANTED

      val action = if (hasCallPermission) Intent.ACTION_CALL else Intent.ACTION_DIAL
      val intent = Intent(action, Uri.parse("tel:${Uri.encode(cleaned)}")).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }

      return@AsyncFunction try {
        context.startActivity(intent)
        true
      } catch (_: Exception) {
        false
      }
    }

    AsyncFunction("sendDirectSms") { phoneNumber: String, message: String ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      val cleaned = phoneNumber.replace(Regex("[^0-9+]"), "")
      if (cleaned.isEmpty() || message.isBlank()) return@AsyncFunction false

      val hasSmsSend = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.SEND_SMS
      ) == PackageManager.PERMISSION_GRANTED

      if (!hasSmsSend) {
        return@AsyncFunction false
      }

      return@AsyncFunction try {
        val smsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          context.getSystemService(SmsManager::class.java)
        } else {
          @Suppress("DEPRECATION")
          SmsManager.getDefault()
        }
        val parts = smsManager.divideMessage(message)
        if (parts.size > 1) {
          smsManager.sendMultipartTextMessage(cleaned, null, parts, null, null)
        } else {
          smsManager.sendTextMessage(cleaned, null, message, null, null)
        }
        true
      } catch (_: Exception) {
        false
      }
    }

    AsyncFunction("readCallLog") { limit: Int ->
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, Any>>()
      val granted = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.READ_CALL_LOG
      ) == PackageManager.PERMISSION_GRANTED

      if (!granted) return@AsyncFunction emptyList<Map<String, Any>>()

      val results = mutableListOf<Map<String, Any>>()
      val projection = arrayOf(
        CallLog.Calls._ID,
        CallLog.Calls.NUMBER,
        CallLog.Calls.CACHED_NAME,
        CallLog.Calls.TYPE,
        CallLog.Calls.DATE,
        CallLog.Calls.DURATION
      )
      val safeLimit = limit.coerceIn(1, 100)

      context.contentResolver.query(
        CallLog.Calls.CONTENT_URI,
        projection,
        null,
        null,
        "${CallLog.Calls.DATE} DESC LIMIT $safeLimit"
      )?.use { cursor ->
        val idIdx = cursor.getColumnIndexOrThrow(CallLog.Calls._ID)
        val numIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.NUMBER)
        val nameIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.CACHED_NAME)
        val typeIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.TYPE)
        val dateIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.DATE)
        val durIdx = cursor.getColumnIndexOrThrow(CallLog.Calls.DURATION)

        while (cursor.moveToNext()) {
          val callType = when (cursor.getInt(typeIdx)) {
            CallLog.Calls.INCOMING_TYPE -> "incoming"
            CallLog.Calls.OUTGOING_TYPE -> "outgoing"
            CallLog.Calls.MISSED_TYPE -> "missed"
            CallLog.Calls.REJECTED_TYPE -> "rejected"
            else -> "unknown"
          }
          results.add(
            mapOf(
              "id" to cursor.getString(idIdx),
              "number" to (cursor.getString(numIdx) ?: ""),
              "name" to (cursor.getString(nameIdx) ?: ""),
              "type" to callType,
              "date" to cursor.getLong(dateIdx),
              "duration" to cursor.getInt(durIdx)
            )
          )
        }
      }
      results
    }
  }
}
