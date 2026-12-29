import { Platform } from 'react-native';
import type * as SQLiteType from 'expo-sqlite';

let dbPromise: Promise<SQLiteType.SQLiteDatabase | null> | null = null;

/**
 * Retorna a instância assíncrona do banco SQLite em dispositivos nativos (Android/iOS).
 * Na Web, retorna null para evitar o erro de SharedArrayBuffer no navegador,
 * permitindo que o CollectionRepository utilize o fallback em localStorage.
 */
export function getDatabase(): Promise<SQLiteType.SQLiteDatabase | null> {
  if (Platform.OS === 'web') {
    return Promise.resolve(null);
  }

  if (!dbPromise) {
    // Carregamento sob demanda para não inicializar workers WASM na Web
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const SQLite = require('expo-sqlite') as typeof SQLiteType;
    dbPromise = SQLite.openDatabaseAsync('reciclarota.db');
  }

  return dbPromise;
}
