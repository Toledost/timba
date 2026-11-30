import { useMemo } from 'react';
import { useConfigStore } from '../store/configStore';
import { useSessionStore } from '../store/sessionStore';
import { computeGameValue } from '../utils/balance';
import { GameConfig } from '../types';

/**
 * Config y valor del juego que aplican a la partida en curso: la config
 * congelada al empezar la sesión si existe, o la config actual si no hay
 * sesión (o si es una sesión vieja sin config guardada).
 */
export function useSessionGame(): { config: GameConfig; gameValue: number } {
  const sessionConfig = useSessionStore((s) => s.session?.config);
  const currentConfig = useConfigStore((s) => s.config);
  const config = sessionConfig ?? currentConfig;
  const gameValue = useMemo(
    () => computeGameValue(config.denominations, config.multiplier),
    [config]
  );
  return { config, gameValue };
}
