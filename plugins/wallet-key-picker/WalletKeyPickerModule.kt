package com.stellartimelock.stellaros.wallet

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap

/**
 * startActivityForResult for the StellarTimeLock wallet key picker.
 * The wallet applicationId is com.stellartimelock. The secret extra is copied
 * into the result map for the masked field and is never logged.
 */
class WalletKeyPickerModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx), ActivityEventListener {

  private var pending: Promise? = null
  private var pendingRequestId: String? = null

  init {
    ctx.addActivityEventListener(this)
  }

  override fun getName(): String = "WalletKeyPicker"

  @ReactMethod
  fun isInstalled(promise: Promise) {
    promise.resolve(isWalletInstalled())
  }

  @ReactMethod
  fun pickKey(promise: Promise) {
    if (pending != null) {
      promise.reject("BUSY", "A key picker is already open.")
      return
    }
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Couldn't open StellarTimeLock.")
      return
    }
    val requestId = java.util.UUID.randomUUID().toString()
    val intent = Intent(ACTION).setPackage(WALLET_APP_ID)
    intent.putExtra("requestId", requestId)
    pending = promise
    pendingRequestId = requestId
    try {
      activity.startActivityForResult(intent, REQUEST_CODE)
    } catch (_: ActivityNotFoundException) {
      pending = null
      pendingRequestId = null
      promise.reject("NOT_INSTALLED", "StellarTimeLock isn't installed.")
    } catch (_: SecurityException) {
      pending = null
      pendingRequestId = null
      promise.reject("DENIED", "StellarTimeLock didn't allow this app to pick a key.")
    } catch (_: Exception) {
      pending = null
      pendingRequestId = null
      promise.reject("PICK_KEY", "Couldn't open StellarTimeLock.")
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQUEST_CODE) return
    val promise = pending ?: return
    val sentId = pendingRequestId
    pending = null
    pendingRequestId = null
    val result = Arguments.createMap()
    result.putInt("resultCode", resultCode)
    if (sentId != null) result.putString("requestId", sentId)
    result.putMap("extra", stringExtras(data))
    promise.resolve(result)
  }

  override fun onNewIntent(intent: Intent) {}

  private fun isWalletInstalled(): Boolean {
    return try {
      ctx.packageManager.getPackageInfo(WALLET_APP_ID, 0)
      true
    } catch (_: PackageManager.NameNotFoundException) {
      false
    }
  }

  private fun stringExtras(data: Intent?): WritableMap {
    val map = Arguments.createMap()
    val extras = data?.extras ?: return map
    for (key in EXTRA_KEYS) {
      val value = extras.get(key)
      if (value is String) map.putString(key, value)
    }
    return map
  }

  companion object {
    private const val REQUEST_CODE = 7301
    private const val WALLET_APP_ID = "com.stellartimelock"
    private const val ACTION = "com.stellartimelock.wallet.action.PICK_KEY"
    private val EXTRA_KEYS = arrayOf("requestId", "keyId", "label", "secret", "error")
  }
}
