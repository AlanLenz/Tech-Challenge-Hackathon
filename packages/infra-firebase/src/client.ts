import {
  getApp,
  getApps,
  initializeApp,
  type FirebaseApp,
  type FirebaseOptions,
} from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

export interface FirebaseClientConfig extends FirebaseOptions {
  useEmulator?: boolean;
  firestoreEmulatorHost?: string;
  authEmulatorHost?: string;
}

export interface FirebaseClients {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

const emulatorConnectedApps = new Set<string>();

export function createFirebaseClients(
  config: FirebaseClientConfig,
  appName = '[DEFAULT]',
): FirebaseClients {
  const existing = getApps().find((candidate) => candidate.name === appName);
  const app = existing ?? initializeApp(config, appName === '[DEFAULT]' ? undefined : appName);

  const auth = getAuth(app);
  const db = getFirestore(app);

  if (config.useEmulator && !emulatorConnectedApps.has(app.name)) {
    const [fsHost = '127.0.0.1', fsPortStr = '8080'] = (
      config.firestoreEmulatorHost ?? '127.0.0.1:8080'
    ).split(':');
    const authUrl = config.authEmulatorHost
      ? config.authEmulatorHost.startsWith('http')
        ? config.authEmulatorHost
        : `http://${config.authEmulatorHost}`
      : 'http://127.0.0.1:9099';

    connectFirestoreEmulator(db, fsHost, Number(fsPortStr));
    connectAuthEmulator(auth, authUrl, { disableWarnings: true });
    emulatorConnectedApps.add(app.name);
  }

  return { app: getApp(app.name), auth, db };
}
