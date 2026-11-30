export interface Player {
  id: string;
  name: string;
  alias?: string;
  createdAt: number;
}

export interface Denomination {
  value: number;
  count: number;
}

export interface GameConfig {
  multiplier: number; // default 10
  denominations: Denomination[]; // [{50,5},{25,5},{10,5},{5,5},{1,5}]
}

export interface SessionPlayer {
  playerId: string;
  balance: number; // in $, positive = winning, negative = owing
}

export const BANCA_ID = '__banca__';

export interface Transaction {
  id: string;
  timestamp: number;
  fromPlayerId: string; // who pays / loses chips — BANCA_ID = banca
  toPlayerId: string;   // who receives / gains chips — BANCA_ID = banca
  amount: number;       // always positive
  note?: string;
}

export interface Session {
  id: string;
  startedAt: number;
  players: SessionPlayer[];
  transactions: Transaction[];
  isActive: boolean;
  /**
   * Config del juego congelada al empezar la partida: cambiar la config
   * a mitad de partida no altera el valor del juego de esta sesión.
   * Opcional porque las sesiones guardadas por versiones viejas no la tienen.
   */
  config?: GameConfig;
}

export interface ArchivedSession {
  id: string;
  startedAt: number;
  endedAt: number;
  playerResults: {
    playerId: string;
    playerName: string;
    netResult: number;
  }[];
  transactionCount: number;
  gameValue: number;
  // stats added in schema v2
  biggestWinner?: { name: string; amount: number };
  biggestLoser?: { name: string; amount: number };
  totalInPlay?: number;
  durationMs?: number;
  /** Movimientos de la partida (desde v3; las partidas viejas no los tienen). */
  transactions?: Transaction[];
}

// Schema versions for migration
export const SCHEMA_VERSIONS = {
  session: 1,
  history: 2,
  config: 1,
} as const;
