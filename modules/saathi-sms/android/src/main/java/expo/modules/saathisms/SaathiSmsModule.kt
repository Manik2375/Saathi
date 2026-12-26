package expo.modules.saathisms

import android.Manifest
import android.content.pm.PackageManager
import android.provider.Telephony
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SaathiSmsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SaathiSms")

    AsyncFunction("readInbox") { limit: Int ->
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, Any?>>()

      val granted = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.READ_SMS
      ) == PackageManager.PERMISSION_GRANTED

      if (!granted) {
        return@AsyncFunction emptyList<Map<String, Any?>>()
      }

      val maxRows = limit.coerceIn(1, 200)
      val messages = mutableListOf<Map<String, Any?>>()
      val projection = arrayOf(
        Telephony.Sms._ID,
        Telephony.Sms.ADDRESS,
        Telephony.Sms.BODY,
        Telephony.Sms.DATE,
        Telephony.Sms.READ
      )

      context.contentResolver.query(
        Telephony.Sms.Inbox.CONTENT_URI,
        projection,
        null,
        null,
        "${Telephony.Sms.DATE} DESC"
      )?.use { cursor ->
        val idIdx = cursor.getColumnIndexOrThrow(Telephony.Sms._ID)
        val addressIdx = cursor.getColumnIndexOrThrow(Telephony.Sms.ADDRESS)
        val bodyIdx = cursor.getColumnIndexOrThrow(Telephony.Sms.BODY)
        val dateIdx = cursor.getColumnIndexOrThrow(Telephony.Sms.DATE)
        val readIdx = cursor.getColumnIndexOrThrow(Telephony.Sms.READ)

        while (cursor.moveToNext() && messages.size < maxRows) {
          messages.add(
            mapOf(
              "id" to cursor.getString(idIdx),
              "address" to (cursor.getString(addressIdx) ?: "Unknown"),
              "body" to (cursor.getString(bodyIdx) ?: ""),
              "date" to cursor.getLong(dateIdx).toDouble(),
              "read" to (cursor.getInt(readIdx) == 1)
            )
          )
        }
      }

      return@AsyncFunction messages
    }
  }
}
