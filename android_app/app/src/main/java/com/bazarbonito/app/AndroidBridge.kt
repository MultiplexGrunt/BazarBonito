package com.bazarbonito.app

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.webkit.JavascriptInterface
import android.widget.Toast

class AndroidBridge(private val activity: MainActivity) {

    @JavascriptInterface
    fun getPendingSharedImage(): String? {
        val img = activity.pendingSharedImage
        activity.pendingSharedImage = null
        return img
    }

    @JavascriptInterface
    fun onAppReady() {
        activity.onWebAppReady()
    }

    @JavascriptInterface
    fun vibrate(durationMs: Long) {
        try {
            val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vibratorManager = activity.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                vibratorManager?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator?.vibrate(VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator?.vibrate(durationMs)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    @JavascriptInterface
    fun showToast(message: String) {
        activity.runOnUiThread {
            Toast.makeText(activity, message, Toast.LENGTH_SHORT).show()
        }
    }

    @JavascriptInterface
    fun openWhatsAppChat(phone: String, message: String) {
        activity.runOnUiThread {
            try {
                val encodedMsg = java.net.URLEncoder.encode(message, "UTF-8")
                val url = "https://wa.me/$phone?text=$encodedMsg"
                val intent = android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url))
                intent.setPackage("com.whatsapp")
                try {
                    activity.startActivity(intent)
                } catch (e: Exception) {
                    val fallbackIntent = android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url))
                    activity.startActivity(fallbackIntent)
                }
            } catch (e: Exception) {
                e.printStackTrace()
                Toast.makeText(activity, "No se pudo abrir WhatsApp", Toast.LENGTH_SHORT).show()
            }
        }
    }

    @JavascriptInterface
    fun openWhatsAppGroup(url: String) {
        activity.runOnUiThread {
            try {
                val intent = android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url))
                intent.setPackage("com.whatsapp")
                try {
                    activity.startActivity(intent)
                } catch (e: Exception) {
                    val fallbackIntent = android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url))
                    activity.startActivity(fallbackIntent)
                }
            } catch (e: Exception) {
                e.printStackTrace()
                Toast.makeText(activity, "No se pudo abrir WhatsApp", Toast.LENGTH_SHORT).show()
            }
        }
    }

    @JavascriptInterface
    fun shareImageToWhatsApp(base64DataUrl: String) {
        activity.runOnUiThread {
            try {
                val base64Part = base64DataUrl.substringAfter("base64,", base64DataUrl)
                val bytes = android.util.Base64.decode(base64Part, android.util.Base64.DEFAULT)

                val imagesDir = java.io.File(activity.cacheDir, "images")
                if (!imagesDir.exists()) imagesDir.mkdirs()

                val outFile = java.io.File(imagesDir, "recibo_total.png")
                java.io.FileOutputStream(outFile).use { fos ->
                    fos.write(bytes)
                }

                val authority = "${activity.packageName}.fileprovider"
                val contentUri = androidx.core.content.FileProvider.getUriForFile(activity, authority, outFile)

                val shareIntent = android.content.Intent(android.content.Intent.ACTION_SEND).apply {
                    type = "image/png"
                    putExtra(android.content.Intent.EXTRA_STREAM, contentUri)
                    addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    setPackage("com.whatsapp")
                }

                try {
                    activity.startActivity(shareIntent)
                } catch (e: Exception) {
                    shareIntent.setPackage(null)
                    activity.startActivity(android.content.Intent.createChooser(shareIntent, "Compartir total"))
                }
            } catch (e: Exception) {
                e.printStackTrace()
                Toast.makeText(activity, "No se pudo compartir la imagen", Toast.LENGTH_SHORT).show()
            }
        }
    }

    @JavascriptInterface
    fun isAndroidApp(): Boolean = true
}
