import {NativeModules} from 'react-native';

export type RawSms = {id: string; address: string; body: string; date: number};

type SmsReaderNative = {readSince(sinceMs: number, limit: number): Promise<RawSms[]>};

const native = NativeModules.SmsReader as SmsReaderNative | undefined;

export function readSmsSince(sinceMs: number, limit = 1000): Promise<RawSms[]> {
  if (!native) {
    return Promise.reject(new Error('SmsReader native module is missing. Rebuild the app.'));
  }
  return native.readSince(sinceMs, limit);
}