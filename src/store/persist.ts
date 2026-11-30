import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cola de escrituras para una clave de AsyncStorage: cada escritura espera a
 * la anterior, así el disco siempre termina con el último estado aunque se
 * disparen varias acciones seguidas (doble toque, etc.).
 *
 * Patrón de uso en un store: hacer `set(...)` SÍNCRONO y recién después
 * llamar a `write(...)`, para que la siguiente acción que haga `get()` ya vea
 * el cambio y no lo pise.
 */
export function createPersister(key: string) {
  let queue: Promise<void> = Promise.resolve();

  return function write(value: unknown | null): Promise<void> {
    const run = queue.then(() =>
      value === null
        ? AsyncStorage.removeItem(key)
        : AsyncStorage.setItem(key, JSON.stringify(value))
    );
    queue = run.catch(() => {});
    return run;
  };
}
