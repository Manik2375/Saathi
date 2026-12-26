package expo.modules.saathishare

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream

class SaathiShareModule : Module() {
  private val pendingItems = mutableListOf<Map<String, Any?>>()
  private var lastProcessedSignature: String? = null

  override fun definition() = ModuleDefinition {
    Name("SaathiShare")

    Events("onSharedItems")

    OnCreate {
      appContext.currentActivity?.intent?.let { intent ->
        processIntent(intent, emitEvent = false)
      }
    }

    OnNewIntent { intent ->
      processIntent(intent, emitEvent = true)
    }

    AsyncFunction("getPendingSharedItems") {
      // Also check launch intent in case OnCreate ran before Activity intent was available
      appContext.currentActivity?.intent?.let { intent ->
        processIntent(intent, emitEvent = false)
      }
      synchronized(pendingItems) {
        pendingItems.toList()
      }
    }

    AsyncFunction("clearPendingSharedItems") {
      synchronized(pendingItems) {
        pendingItems.clear()
      }
      // Clear share action on current intent so reloading JS doesn't re-import it
      appContext.currentActivity?.intent?.let { intent ->
        if (intent.action == Intent.ACTION_SEND || intent.action == Intent.ACTION_SEND_MULTIPLE) {
          intent.action = Intent.ACTION_MAIN
          intent.removeExtra(Intent.EXTRA_STREAM)
          intent.removeExtra(Intent.EXTRA_TEXT)
        }
      }
    }
  }

  private fun processIntent(intent: Intent, emitEvent: Boolean) {
    val action = intent.action ?: return
    if (action != Intent.ACTION_SEND && action != Intent.ACTION_SEND_MULTIPLE) {
      return
    }

    val context = appContext.reactContext ?: return
    val mimeType = intent.type ?: "*/*"

    val signature = buildSignature(intent)
    if (signature != null && signature == lastProcessedSignature) {
      return
    }

    val collected = mutableListOf<Map<String, Any?>>()

    if (action == Intent.ACTION_SEND) {
      val streamUri = getParcelableUri(intent, Intent.EXTRA_STREAM)
      if (streamUri != null) {
        copyUriToSharedItem(context, streamUri, mimeType)?.let { collected.add(it) }
      } else {
        val sharedText = intent.getStringExtra(Intent.EXTRA_TEXT)
        if (!sharedText.isNullOrBlank()) {
          collected.add(
            mapOf(
              "kind" to "text",
              "text" to sharedText,
              "mimeType" to mimeType,
              "fileName" to "Shared text",
              "receivedAt" to System.currentTimeMillis().toDouble()
            )
          )
        }
      }
    } else if (action == Intent.ACTION_SEND_MULTIPLE) {
      val uris = getParcelableUriList(intent, Intent.EXTRA_STREAM)
      for (uri in uris) {
        copyUriToSharedItem(context, uri, mimeType)?.let { collected.add(it) }
      }
    }

    if (collected.isEmpty()) {
      return
    }

    lastProcessedSignature = signature
    synchronized(pendingItems) {
      pendingItems.clear()
      pendingItems.addAll(collected)
    }

    if (emitEvent) {
      sendEvent("onSharedItems", mapOf("items" to collected))
    }
  }

  private fun buildSignature(intent: Intent): String? {
    val parts = mutableListOf(intent.action ?: "", intent.type ?: "")
    getParcelableUri(intent, Intent.EXTRA_STREAM)?.toString()?.let { parts.add(it) }
    getParcelableUriList(intent, Intent.EXTRA_STREAM).forEach { parts.add(it.toString()) }
    intent.getStringExtra(Intent.EXTRA_TEXT)?.let { parts.add(it) }
    return if (parts.size > 2) parts.joinToString("|") else null
  }

  @Suppress("DEPRECATION")
  private fun getParcelableUri(intent: Intent, key: String): Uri? {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      intent.getParcelableExtra(key, Uri::class.java)
    } else {
      intent.getParcelableExtra(key)
    }
  }

  @Suppress("DEPRECATION")
  private fun getParcelableUriList(intent: Intent, key: String): List<Uri> {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      intent.getParcelableArrayListExtra(key, Uri::class.java) ?: emptyList()
    } else {
      intent.getParcelableArrayListExtra<Uri>(key) ?: emptyList()
    }
  }

  private fun copyUriToSharedItem(
    context: Context,
    uri: Uri,
    fallbackMime: String
  ): Map<String, Any?>? {
    val resolver = context.contentResolver
    val resolvedMime = resolver.getType(uri) ?: fallbackMime
    var displayName = "shared_file"
    var sizeBytes: Long? = null

    try {
      resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)
        ?.use { cursor ->
          if (cursor.moveToFirst()) {
            val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
            if (nameIdx >= 0) {
              cursor.getString(nameIdx)?.takeIf { it.isNotBlank() }?.let { displayName = it }
            }
            if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) {
              sizeBytes = cursor.getLong(sizeIdx)
            }
          }
        }
    } catch (_: Exception) {
      // Fallback to default display name
    }

    val safeName = displayName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
    val ext = when {
      safeName.contains('.') -> ""
      resolvedMime.startsWith("image/png") -> ".png"
      resolvedMime.startsWith("image/webp") -> ".webp"
      resolvedMime.startsWith("image/") -> ".jpg"
      resolvedMime == "application/pdf" -> ".pdf"
      else -> ""
    }

    val sharedDir = File(context.cacheDir, "shared")
    if (!sharedDir.exists()) {
      sharedDir.mkdirs()
    }

    val destFile = File(sharedDir, "${System.currentTimeMillis()}_${safeName}$ext")
    return try {
      resolver.openInputStream(uri)?.use { input ->
        FileOutputStream(destFile).use { output ->
          input.copyTo(output)
        }
      } ?: return null

      val finalSize = sizeBytes ?: destFile.length()
      val kind = when {
        resolvedMime.startsWith("image/") -> "image"
        resolvedMime == "application/pdf" || displayName.endsWith(".pdf", ignoreCase = true) -> "pdf"
        else -> "file"
      }

      mapOf(
        "kind" to kind,
        "uri" to Uri.fromFile(destFile).toString(),
        "mimeType" to resolvedMime,
        "fileName" to displayName,
        "sizeBytes" to finalSize.toDouble(),
        "receivedAt" to System.currentTimeMillis().toDouble()
      )
    } catch (_: Exception) {
      null
    }
  }
}
