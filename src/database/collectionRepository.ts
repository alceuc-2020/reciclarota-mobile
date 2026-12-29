import { Platform } from 'react-native';
import { getDatabase } from './sqliteDatabase';

export type CollectionStatus = 'PENDING' | 'COMPLETED';

export interface CollectionRecord {
  id?: number;
  driver_code: string; // 'MOT-01', 'MOT-02', 'REC-102'
  point_id: string;
  point_name: string;
  status: CollectionStatus;
  weight_kg: number;
}

export interface SeedPoint {
  id: string | number;
  name: string;
  status?: CollectionStatus;
  weightKg?: number;
}

// 20 pontos de coleta iniciais exclusivos para MOT-01
export const MOT_01_DEFAULT_POINTS: SeedPoint[] = [
  { id: '1', name: 'Ecoponto Rápido - Praça Central' },
  { id: '2', name: 'Condomínio Residencial Green' },
  { id: '3', name: 'Escola Municipal Paulo Freire' },
  { id: '4', name: 'Supermercado Centro Sul' },
  { id: '5', name: 'Parque das Araucárias - Portão 1' },
  { id: '6', name: 'Terminal Rodoviário Municipal' },
  { id: '7', name: 'Hospital Regional - Ala Administrativa' },
  { id: '8', name: 'Mercado Municipal dos Produtores' },
  { id: '9', name: 'Condomínio Solar das Palmeiras' },
  { id: '10', name: 'Centro Esportivo Ginásio Municipal' },
  { id: '11', name: 'Biblioteca Pública Bento Munhoz' },
  { id: '12', name: 'Colégio Estadual Visconde de Guarapuava' },
  { id: '13', name: 'Praça da Bíblia - Ponto Seletivo' },
  { id: '14', name: 'Feira do Produtor - Rua XV de Novembro' },
  { id: '15', name: 'Edifício Comercial Torre Norte' },
  { id: '16', name: 'Cooperativa de Catadores Unidos' },
  { id: '17', name: 'Posto de Saúde Central' },
  { id: '18', name: 'Shopping Cidade dos Lagos - Doca B' },
  { id: '19', name: 'Residencial Jardim das Américas' },
  { id: '20', name: 'Universidade Estadual - Campus Centro' },
];

// 20 pontos de coleta iniciais exclusivos para MOT-02
export const MOT_02_DEFAULT_POINTS: SeedPoint[] = [
  { id: '1', name: 'Ecoponto Bairro Santana' },
  { id: '2', name: 'Condomínio Parque dos Pinheiros' },
  { id: '3', name: 'Escola Estadual Francisco Carneiro Martins' },
  { id: '4', name: 'Supermercado Bonsucesso - Filial Leste' },
  { id: '5', name: 'Parque do Lago - Estacionamento Sul' },
  { id: '6', name: 'Centro Comunitário Primavera' },
  { id: '7', name: 'Unidade de Pronto Atendimento (UPA) Batel' },
  { id: '8', name: 'Condomínio Morada do Sol' },
  { id: '9', name: 'Ginásio de Esportes Santa Cruz' },
  { id: '10', name: 'Supermercado Atacadista Avenida' },
  { id: '11', name: 'Ecoponto Bairro Conradinho' },
  { id: '12', name: 'Residencial Alto da XV' },
  { id: '13', name: 'Creche Municipal Pequeno Príncipe' },
  { id: '14', name: 'Distrito Industrial - Galpão 04' },
  { id: '15', name: 'Praça Ucrânia - Coleta Seletiva' },
  { id: '16', name: 'Centro Universitário - Bloco C' },
  { id: '17', name: 'Condomínio Vila Bela' },
  { id: '18', name: 'Associação de Moradores Boqueirão' },
  { id: '19', name: 'Terminal Urbano da Fonte' },
  { id: '20', name: 'Ecoponto Trianon - Setor Oeste' },
];

const DEFAULT_ROUTES_BY_DRIVER: Record<string, SeedPoint[]> = {
  'MOT-01': MOT_01_DEFAULT_POINTS,
  'MOT-02': MOT_02_DEFAULT_POINTS,
};

const WEB_STORAGE_KEY = 'reciclarota_collections_v1';
let webMemoryFallback: CollectionRecord[] = [];

function readWebRecords(): CollectionRecord[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(WEB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
      return [];
    }
  } catch {
    // Fallback em memória caso localStorage esteja bloqueado
  }
  return [...webMemoryFallback];
}

function writeWebRecords(records: CollectionRecord[]): void {
  webMemoryFallback = [...records];
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(records));
    }
  } catch {
    // Ignora erro de cota/bloqueio do localStorage
  }
}

export class CollectionRepository {
  // Garante a criação da tabela na primeira execução (nativo) ou inicializa storage (Web)
  async up(): Promise<void> {
    if (Platform.OS === 'web') {
      const current = readWebRecords();
      if (current.length === 0) {
        writeWebRecords([]);
      }
      return;
    }

    const db = await getDatabase();
    if (!db) return;

    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS collections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        driver_code TEXT NOT NULL,
        point_id TEXT NOT NULL,
        point_name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING',
        weight_kg REAL NOT NULL DEFAULT 0,
        UNIQUE(driver_code, point_id)
      );
    `);
  }

  // Remove a tabela caso precise recriar do zero
  async down(): Promise<void> {
    if (Platform.OS === 'web') {
      writeWebRecords([]);
      return;
    }

    const db = await getDatabase();
    if (!db) return;

    await db.execAsync(`DROP TABLE IF EXISTS collections;`);
  }

  // Busca todos os pontos de coleta isolados de um motorista em ordem numérica (1 a 20)
  async findByDriver(driverCode: string): Promise<CollectionRecord[]> {
    const normalized = driverCode.trim().toUpperCase();

    if (Platform.OS === 'web') {
      return readWebRecords()
        .filter((r) => r.driver_code === normalized)
        .sort((a, b) => Number(a.point_id) - Number(b.point_id));
    }

    const db = await getDatabase();
    if (!db) return [];

    return await db.getAllAsync<CollectionRecord>(
      'SELECT * FROM collections WHERE driver_code = ? ORDER BY CAST(point_id AS INTEGER) ASC',
      normalized
    );
  }

  // Retorna quantos registros existem no banco para o motorista
  async countByDriver(driverCode: string): Promise<number> {
    const normalized = driverCode.trim().toUpperCase();

    if (Platform.OS === 'web') {
      return readWebRecords().filter((r) => r.driver_code === normalized).length;
    }

    const db = await getDatabase();
    if (!db) return 0;

    const row = await db.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) as total FROM collections WHERE driver_code = ?',
      normalized
    );
    return row?.total ?? 0;
  }

  // Popula os 20 pontos iniciais da rota de um motorista (usa o padrão do motorista se 'points' não for passado)
  async seedDriverRoute(
    driverCode: string,
    points?: SeedPoint[]
  ): Promise<void> {
    const normalized = driverCode.trim().toUpperCase();
    const pointsToSeed =
      points ?? DEFAULT_ROUTES_BY_DRIVER[normalized] ?? MOT_01_DEFAULT_POINTS;

    if (Platform.OS === 'web') {
      const records = readWebRecords();
      let nextId =
        records.reduce((max, item) => Math.max(max, item.id ?? 0), 0) + 1;

      for (const point of pointsToSeed) {
        const pointId = String(point.id);
        const exists = records.some(
          (r) => r.driver_code === normalized && r.point_id === pointId
        );
        if (!exists) {
          records.push({
            id: nextId++,
            driver_code: normalized,
            point_id: pointId,
            point_name: point.name,
            status: point.status ?? 'PENDING',
            weight_kg: point.weightKg ?? 0,
          });
        }
      }

      writeWebRecords(records);
      return;
    }

    const db = await getDatabase();
    if (!db) return;

    await db.withTransactionAsync(async () => {
      for (const point of pointsToSeed) {
        await db.runAsync(
          `INSERT OR IGNORE INTO collections (driver_code, point_id, point_name, status, weight_kg)
           VALUES (?, ?, ?, ?, ?)`,
          normalized,
          String(point.id),
          point.name,
          point.status ?? 'PENDING',
          point.weightKg ?? 0
        );
      }
    });
  }

  // Popula automaticamente as 20 entradas de MOT-01 e as 20 entradas de MOT-02 (40 registros no total)
  async seedDefaultDrivers(): Promise<void> {
    await this.up();
    await this.seedDriverRoute('MOT-01', MOT_01_DEFAULT_POINTS);
    await this.seedDriverRoute('MOT-02', MOT_02_DEFAULT_POINTS);
  }

  // Atualiza um ponto como COMPLETED com o peso informado (usado em collection.tsx)
  async updateCollection(
    driverCode: string,
    pointId: string,
    status: CollectionStatus,
    weightKg: number
  ): Promise<void> {
    const normalized = driverCode.trim().toUpperCase();
    const targetId = String(pointId);

    if (Platform.OS === 'web') {
      const records = readWebRecords().map((r) =>
        r.driver_code === normalized && r.point_id === targetId
          ? { ...r, status, weight_kg: weightKg }
          : r
      );
      writeWebRecords(records);
      return;
    }

    const db = await getDatabase();
    if (!db) return;

    await db.runAsync(
      `UPDATE collections
       SET status = ?, weight_kg = ?
       WHERE driver_code = ? AND point_id = ?`,
      status,
      weightKg,
      normalized,
      targetId
    );
  }

  // Botão "Novo Dia": zera apenas os pontos do motorista logado
  async resetDriverDay(driverCode: string): Promise<void> {
    const normalized = driverCode.trim().toUpperCase();

    if (Platform.OS === 'web') {
      const records = readWebRecords().map((r) =>
        r.driver_code === normalized
          ? { ...r, status: 'PENDING' as CollectionStatus, weight_kg: 0 }
          : r
      );
      writeWebRecords(records);
      return;
    }

    const db = await getDatabase();
    if (!db) return;

    await db.runAsync(
      `UPDATE collections
       SET status = 'PENDING', weight_kg = 0
       WHERE driver_code = ?`,
      normalized
    );
  }
}

export const collectionRepository = new CollectionRepository();
