import { createBackup, parseBackup, summarizeBackup } from '../backupFormat';

describe('createBackup', () => {
  it('guarda solo las claves de Timba con valor', () => {
    const b = createBackup(
      [
        ['@timba:players', '[{"id":"1"}]'],
        ['@timba:session', null],
        ['otra-app:algo', 'x'],
      ],
      123,
    );
    expect(b).toEqual({
      app: 'timba',
      formatVersion: 1,
      exportedAt: 123,
      data: { '@timba:players': '[{"id":"1"}]' },
    });
  });
});

describe('parseBackup', () => {
  const valid = createBackup([['@timba:history', '[]']], 1);

  it('acepta un backup exportado por la app (ida y vuelta)', () => {
    expect(parseBackup(JSON.stringify(valid))).toEqual(valid);
  });

  it('rechaza texto que no es JSON', () => {
    expect(() => parseBackup('hola')).toThrow('no es un JSON válido');
  });

  it('rechaza JSON que no es de Timba', () => {
    expect(() => parseBackup('{"foo":1}')).toThrow('no es un backup de Timba');
    expect(() => parseBackup('null')).toThrow('no es un backup de Timba');
  });

  it('rechaza backups de una versión más nueva', () => {
    expect(() => parseBackup(JSON.stringify({ ...valid, formatVersion: 99 }))).toThrow('versión más nueva');
  });

  it('rechaza claves ajenas o valores que no son texto', () => {
    expect(() => parseBackup(JSON.stringify({ ...valid, data: { 'otra:clave': 'x' } }))).toThrow('datos inválidos');
    expect(() => parseBackup(JSON.stringify({ ...valid, data: { '@timba:players': 5 } }))).toThrow('datos inválidos');
  });
});

describe('summarizeBackup', () => {
  it('cuenta jugadores, partidas y partida activa', () => {
    const b = createBackup([
      ['@timba:players', '[{},{},{}]'],
      ['@timba:history', '[{},{}]'],
      ['@timba:session', '{}'],
    ], 5);
    expect(summarizeBackup(b)).toEqual({ exportedAt: 5, players: 3, archivedSessions: 2, hasActiveSession: true });
  });

  it('tolera datos faltantes o corruptos', () => {
    const b = createBackup([['@timba:players', 'no-json']], 5);
    expect(summarizeBackup(b)).toEqual({ exportedAt: 5, players: 0, archivedSessions: 0, hasActiveSession: false });
  });
});
