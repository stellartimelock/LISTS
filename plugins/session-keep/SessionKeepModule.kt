package com.stellartimelock.stellaros.session

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Build
import android.provider.DocumentsContract
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyPermanentlyInvalidatedException
import android.security.keystore.KeyProperties
import android.security.keystore.UserNotAuthenticatedException
import android.util.Base64
import android.view.View
import android.view.autofill.AutofillId
import android.view.autofill.AutofillManager
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.bridge.WritableArray
import com.facebook.react.uimanager.UIManagerHelper
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Persistable SAF grants, keystore-wrapped derived key, and a stable seed autofill id.
 * The plain seed is never written. Key bytes are wiped after wrap and unwrap.
 */
class SessionKeepModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  private var pickPromise: Promise? = null
  private var importPromise: Promise? = null
  private var lockedWhileAway = false

  private val screenReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      val action = intent?.action
      if (action == Intent.ACTION_SCREEN_OFF || action == Intent.ACTION_USER_PRESENT) {
        lockedWhileAway = true
      }
    }
  }

  private val activityListener = object : com.facebook.react.bridge.ActivityEventListener {
    override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
      if (requestCode == REQUEST_IMPORT) {
        val promise = importPromise ?: return
        importPromise = null
        if (resultCode != Activity.RESULT_OK || data?.data == null) {
          promise.resolve(null)
          return
        }
        promise.resolve(data.data.toString())
        return
      }
      if (requestCode != REQUEST_PICK) return
      val promise = pickPromise ?: return
      pickPromise = null
      if (resultCode != Activity.RESULT_OK || data?.data == null) {
        promise.resolve(null)
        return
      }
      val uri = data.data ?: run {
        promise.resolve(null)
        return
      }
      try {
        persistTree(uri)
        if (!grantCovers(uri)) {
          promise.reject("NOT_PERSISTED", "Couldn't keep read and write access to that folder.")
          return
        }
        promise.resolve(uri.toString())
      } catch (e: SecurityException) {
        promise.reject("NOT_PERSISTED", "Couldn't keep read and write access to that folder.")
      }
    }

    override fun onNewIntent(intent: Intent) {}
  }

  init {
    ctx.addActivityEventListener(activityListener)
    val filter = IntentFilter().apply {
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(Intent.ACTION_USER_PRESENT)
    }
    if (Build.VERSION.SDK_INT >= 33) {
      ctx.registerReceiver(screenReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      ctx.registerReceiver(screenReceiver, filter)
    }
  }

  override fun getName(): String = "SessionKeep"

  override fun invalidate() {
    try {
      ctx.unregisterReceiver(screenReceiver)
    } catch (_: Exception) {
    }
    ctx.removeActivityEventListener(activityListener)
    super.invalidate()
  }

  @ReactMethod
  fun pickSaveTree(suggestedRelativePath: String, promise: Promise) {
    if (pickPromise != null) {
      promise.reject("BUSY", "A folder picker is already open.")
      return
    }
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Couldn't open the folder picker.")
      return
    }
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
      addFlags(
        Intent.FLAG_GRANT_READ_URI_PERMISSION or
          Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
          Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
          Intent.FLAG_GRANT_PREFIX_URI_PERMISSION,
      )
      val relative = suggestedRelativePath.trim().trim('/')
      if (relative.isNotEmpty()) {
        val docId = "primary:$relative"
        val initial = DocumentsContract.buildDocumentUri(
          "com.android.externalstorage.documents",
          docId,
        )
        putExtra(DocumentsContract.EXTRA_INITIAL_URI, initial)
      }
    }
    pickPromise = promise
    try {
      activity.startActivityForResult(intent, REQUEST_PICK)
    } catch (e: Exception) {
      pickPromise = null
      promise.reject("PICK_FOLDER", "Couldn't open the folder picker.")
    }
  }

  @ReactMethod
  fun pickOpenDocument(suggestedRelativePath: String, promise: Promise) {
    if (importPromise != null) {
      promise.reject("BUSY", "A file picker is already open.")
      return
    }
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Couldn't open the file picker.")
      return
    }
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "*/*"
      putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/json", "*/*"))
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      val relative = suggestedRelativePath.trim().trim('/')
      if (relative.isNotEmpty()) {
        val docId = "primary:$relative"
        val initial = DocumentsContract.buildDocumentUri(
          "com.android.externalstorage.documents",
          docId,
        )
        putExtra(DocumentsContract.EXTRA_INITIAL_URI, initial)
      }
    }
    importPromise = promise
    try {
      activity.startActivityForResult(intent, REQUEST_IMPORT)
    } catch (e: Exception) {
      importPromise = null
      promise.reject("PICK_FILE", "Couldn't open the file picker.")
    }
  }

  @ReactMethod
  fun shareDocument(uriString: String, mimeType: String, title: String, promise: Promise) {
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Couldn't open the share sheet.")
      return
    }
    val uri = Uri.parse(uriString)
    val send = Intent(Intent.ACTION_SEND).apply {
      type = mimeType.ifBlank { "application/json" }
      putExtra(Intent.EXTRA_STREAM, uri)
      putExtra(Intent.EXTRA_SUBJECT, title)
      clipData = ClipData.newRawUri(title, uri)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    try {
      activity.startActivity(Intent.createChooser(send, title.ifBlank { "Share" }))
      promise.resolve(true)
    } catch (_: Exception) {
      promise.reject("SHARE", "Couldn't open the share sheet.")
    }
  }

  @ReactMethod
  fun takePersistable(uri: String, promise: Promise) {
    try {
      persistTree(Uri.parse(uri))
      promise.resolve(grantCovers(Uri.parse(uri)))
    } catch (_: SecurityException) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun persistedUriPermissions(promise: Promise) {
    val out: WritableArray = Arguments.createArray()
    for (perm in ctx.contentResolver.persistedUriPermissions) {
      val map = Arguments.createMap()
      map.putString("uri", perm.uri.toString())
      map.putBoolean("read", perm.isReadPermission)
      map.putBoolean("write", perm.isWritePermission)
      out.pushMap(map)
    }
    promise.resolve(out)
  }

  @ReactMethod
  fun moveTaskToBack(promise: Promise) {
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      promise.resolve(activity.moveTaskToBack(true))
    }
  }

  @ReactMethod
  fun consumeLockedWhileAway(promise: Promise) {
    val locked = lockedWhileAway
    lockedWhileAway = false
    promise.resolve(locked)
  }

  @ReactMethod
  fun hasWrappedKey(promise: Promise) {
    promise.resolve(readWrap() != null && keystoreKey() != null)
  }

  @ReactMethod
  fun deleteWrappedKey(promise: Promise) {
    clearWrap()
    promise.resolve(true)
  }

  @ReactMethod
  fun wrapDerivedKey(base64Key: String, promise: Promise) {
    val raw = try {
      Base64.decode(base64Key, Base64.NO_WRAP)
    } catch (_: IllegalArgumentException) {
      promise.resolve(null)
      return
    }
    if (raw.size != 32) {
      raw.fill(0)
      promise.resolve(null)
      return
    }
    val activity = ctx.currentActivity as? FragmentActivity
    if (activity == null) {
      raw.fill(0)
      promise.reject("NO_ACTIVITY", "Couldn't open the fingerprint prompt.")
      return
    }
    authenticate(
      activity,
      onOk = {
        try {
          val record = encryptDerived(raw)
          raw.fill(0)
          if (record == null) {
            promise.reject("WRAP", "Couldn't save a fingerprint unlock.")
          } else {
            val map = Arguments.createMap()
            map.putString("iv", record.first)
            map.putString("ciphertext", record.second)
            promise.resolve(map)
          }
        } catch (e: Exception) {
          raw.fill(0)
          clearWrap()
          promise.reject("WRAP", e.message ?: "Couldn't save a fingerprint unlock.")
        }
      },
      onCancel = {
        raw.fill(0)
        promise.resolve(null)
      },
    )
  }

  @ReactMethod
  fun unwrapDerivedKey(promise: Promise) {
    if (readWrap() == null) {
      promise.resolve(null)
      return
    }
    val activity = ctx.currentActivity as? FragmentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Couldn't open the fingerprint prompt.")
      return
    }
    authenticate(
      activity,
      onOk = {
        try {
          val raw = decryptDerived()
          if (raw == null) {
            promise.reject("UNWRAP", "Couldn't unlock with fingerprint.")
          } else {
            val encoded = Base64.encodeToString(raw, Base64.NO_WRAP)
            raw.fill(0)
            promise.resolve(encoded)
          }
        } catch (_: KeyPermanentlyInvalidatedException) {
          clearWrap()
          promise.reject("UNWRAP", "Fingerprint unlock is no longer valid.")
        } catch (_: UserNotAuthenticatedException) {
          promise.reject("UNWRAP", "Fingerprint is required.")
        } catch (e: Exception) {
          promise.reject("UNWRAP", e.message ?: "Couldn't unlock with fingerprint.")
        }
      },
      onCancel = { promise.resolve(null) },
    )
  }

  @ReactMethod
  fun bindSeedField(viewTag: Int, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      val view = resolveView(viewTag)
      if (view == null) {
        promise.resolve(false)
        return@runOnUiThread
      }
      stampSeedField(view)
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun refillSeedField(viewTag: Int, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      val view = resolveView(viewTag)
      val manager = ctx.getSystemService(AutofillManager::class.java)
      if (view == null || manager == null) {
        promise.resolve(false)
        return@runOnUiThread
      }
      stampSeedField(view)
      manager.notifyViewExited(view)
      manager.cancel()
      view.post {
        manager.notifyViewEntered(view)
        manager.requestAutofill(view)
      }
      promise.resolve(true)
    }
  }

  private fun stampSeedField(view: View) {
    // Leave view.id alone. React Native uses it as the react tag for focus events.
    // Autofill gets a separate id that stays the same each time this field is opened.
    view.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_YES
    view.setAutofillHints(View.AUTOFILL_HINT_PASSWORD, "seed")
    val stable = stableAutofillId(view) ?: return
    if (view.autofillId != stable) view.autofillId = stable
  }

  private fun stableAutofillId(view: View): AutofillId? {
    cachedAutofillId?.let { return it }
    val virtual = com.stellartimelock.stellaros.R.id.megalist_seed_field
    val created = newAutofillId(null, virtual) ?: newAutofillId(view.autofillId, virtual)
    cachedAutofillId = created
    return created
  }

  private fun newAutofillId(parent: AutofillId?, virtual: Int): AutofillId? {
    return try {
      if (parent != null) {
        val ctor = AutofillId::class.java.getDeclaredConstructor(
          AutofillId::class.java,
          Int::class.javaPrimitiveType,
        )
        ctor.isAccessible = true
        ctor.newInstance(parent, virtual) as AutofillId
      } else {
        val ctor = AutofillId::class.java.getDeclaredConstructor(Int::class.javaPrimitiveType)
        ctor.isAccessible = true
        ctor.newInstance(virtual) as AutofillId
      }
    } catch (_: Exception) {
      null
    }
  }

  private fun resolveView(viewTag: Int): View? {
    return try {
      UIManagerHelper.getUIManagerForReactTag(ctx, viewTag)?.resolveView(viewTag)
    } catch (_: Exception) {
      null
    }
  }

  private fun persistTree(uri: Uri) {
    val resolver = ctx.currentActivity?.contentResolver ?: ctx.contentResolver
    resolver.takePersistableUriPermission(uri, PERSIST_FLAGS)
  }

  private fun grantCovers(uri: Uri): Boolean {
    return ctx.contentResolver.persistedUriPermissions.any { perm ->
      sameUri(perm.uri, uri) && perm.isReadPermission && perm.isWritePermission
    }
  }

  private fun sameUri(a: Uri, b: Uri): Boolean {
    if (a == b || a.toString() == b.toString()) return true
    return Uri.decode(a.toString()) == Uri.decode(b.toString())
  }

  private fun prefs() = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun readWrap(): Pair<ByteArray, ByteArray>? {
    val iv = prefs().getString(PREF_IV, null) ?: return null
    val ct = prefs().getString(PREF_CT, null) ?: return null
    return try {
      Base64.decode(iv, Base64.NO_WRAP) to Base64.decode(ct, Base64.NO_WRAP)
    } catch (_: IllegalArgumentException) {
      null
    }
  }

  private fun clearWrap() {
    prefs().edit().remove(PREF_IV).remove(PREF_CT).commit()
    try {
      val ks = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
      if (ks.containsAlias(KEY_ALIAS)) ks.deleteEntry(KEY_ALIAS)
    } catch (_: Exception) {
    }
  }

  private fun keystoreKey(): SecretKey? {
    return try {
      val ks = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
      ks.getKey(KEY_ALIAS, null) as? SecretKey
    } catch (_: Exception) {
      null
    }
  }

  private fun getOrCreateKey(): SecretKey {
    keystoreKey()?.let { return it }
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
    val builder = KeyGenParameterSpec.Builder(
      KEY_ALIAS,
      KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
    )
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .setUserAuthenticationRequired(true)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      builder.setUserAuthenticationParameters(
        AUTH_VALID_SECONDS,
        KeyProperties.AUTH_BIOMETRIC_STRONG,
      )
    } else {
      @Suppress("DEPRECATION")
      builder.setUserAuthenticationValidityDurationSeconds(0)
    }
    generator.init(builder.build())
    return generator.generateKey()
  }

  private fun encryptDerived(raw: ByteArray): Pair<String, String>? {
    return try {
      encryptWithKey(raw, getOrCreateKey())
    } catch (_: KeyPermanentlyInvalidatedException) {
      clearWrap()
      encryptWithKey(raw, getOrCreateKey())
    }
  }

  private fun encryptWithKey(raw: ByteArray, key: SecretKey): Pair<String, String> {
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.ENCRYPT_MODE, key)
    val ct = cipher.doFinal(raw)
    val ivB64 = Base64.encodeToString(cipher.iv, Base64.NO_WRAP)
    val ctB64 = Base64.encodeToString(ct, Base64.NO_WRAP)
    prefs().edit().putString(PREF_IV, ivB64).putString(PREF_CT, ctB64).commit()
    return ivB64 to ctB64
  }

  private fun decryptDerived(): ByteArray? {
    val stored = readWrap() ?: return null
    val key = keystoreKey() ?: return null
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, stored.first))
    val raw = cipher.doFinal(stored.second)
    return if (raw.size == 32) raw else null
  }

  private fun authenticate(
    activity: FragmentActivity,
    onOk: () -> Unit,
    onCancel: () -> Unit,
  ) {
    val executor = ContextCompat.getMainExecutor(activity)
    val prompt = BiometricPrompt(
      activity,
      executor,
      object : BiometricPrompt.AuthenticationCallback() {
        override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
          onOk()
        }

        override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
          onCancel()
        }
      },
    )
    val info = BiometricPrompt.PromptInfo.Builder()
      .setTitle("Unlock Mega List")
      .setSubtitle("Use your fingerprint")
      .setNegativeButtonText("Cancel")
      .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
      .build()
    try {
      prompt.authenticate(info)
    } catch (_: Exception) {
      onCancel()
    }
  }

  companion object {
    private var cachedAutofillId: AutofillId? = null
    private const val REQUEST_PICK = 7302
    private const val REQUEST_IMPORT = 7303
    private const val PERSIST_FLAGS =
      Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
    private const val ANDROID_KEYSTORE = "AndroidKeyStore"
    private const val KEY_ALIAS = "megalist_derived_wrap_v2"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"
    private const val PREFS = "megalist_keystore_wrap_v2"
    private const val PREF_IV = "iv"
    private const val PREF_CT = "ct"
    private const val AUTH_VALID_SECONDS = 30
  }
}
