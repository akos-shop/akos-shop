import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyD84RJIHkC6dbNT87stdE09JgiygxFaEM8',
  authDomain: 'akos-152a1.firebaseapp.com',
  projectId: 'akos-152a1',
  storageBucket: 'akos-152a1.firebasestorage.app',
  messagingSenderId: '6835450705',
  appId: '1:6835450705:web:0280b1f4983b7af3301970',
};

export function getClientAuth() {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return getAuth(app);
}
