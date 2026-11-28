package com.kharcha

import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class SmsReaderModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "SmsReader"

  @ReactMethod
  fun readSince(sinceMs: Double, limit: Int, promise: Promise) {
    try {
      val messages = Arguments.createArray()
      val cursor = reactContext.contentResolver.query(
        Uri.parse("content://sms/inbox"),
        arrayOf("_id", "address", "body", "date"),
        "date > ?",
        arrayOf(sinceMs.toLong().toString()),
        "date DESC"
      )
      cursor?.use {
        val idCol = it.getColumnIndexOrThrow("_id")
        val addressCol = it.getColumnIndexOrThrow("address")
        val bodyCol = it.getColumnIndexOrThrow("body")
        val dateCol = it.getColumnIndexOrThrow("date")
        var count = 0
        while (count < limit && it.moveToNext()) {
          val row = Arguments.createMap()
          row.putString("id", it.getString(idCol))
          row.putString("address", it.getString(addressCol) ?: "")
          row.putString("body", it.getString(bodyCol) ?: "")
          row.putDouble("date", it.getLong(dateCol).toDouble())
          messages.pushMap(row)
          count++
        }
      }
      promise.resolve(messages)
    } catch (e: SecurityException) {
      promise.reject("NO_PERMISSION", "READ_SMS permission is not granted", e)
    } catch (e: Exception) {
      promise.reject("SMS_READ_FAILED", e.message, e)
    }
  }
}