# Timba — Claude Code Project Guide

## Overview
Timba is a React Native + Expo mobile app for tracking poker chip balances during live sessions. It runs 100% offline using AsyncStorage for local persistence. No backend, no login.

## Tech Stack
- **React Native 0.76** + **Expo ~52** (`android/` generado con `expo prebuild`)
- **React 18.3**
- **TypeScript ~5.3** (strict mode)
- **Expo Router v4** (file-based routing, tab navigator)
- **Zustand ^4** (state management)
- **@react-native-async-storage/async-storage 1.23** (local persistence)

## Project Structure
```
timba/
├── app/              # Expo Router screens (tab pages)
│   ├── _layout.tsx   # Root tab layout + store hydration
│   ├── index.tsx     # Main session screen (Mesa)
│   ├── players.tsx   # Player CRUD
│   ├── history.tsx   # Transaction history + undo
│   └── settings.tsx  # Game configuration
├── src/
│   ├── components/   # Reusable UI components
│   ├── store/        # Zustand stores (config, players, session)
│   ├── hooks/        # Custom hooks
│   ├── utils/        # Pure helpers (currency, balance math)
│   ├── types/        # Shared TypeScript types
│   └── theme.ts      # Design tokens (colors, spacing, fonts)
└── assets/           # Icons / splash (Expo managed)
```

## Key Business Rules

### Zero-Sum Invariant
All session player balances must sum to exactly $0. Every transaction debits one player and credits another by the same amount. The `BalanceIndicator` component shows a warning if `sum ≠ 0`.

### Game Value Calculation
```
gameValue = denominations.reduce((sum, d) => sum + d.value * d.count, 0) * multiplier
```
Default denominations: 5×$50 + 5×$25 + 5×$10 + 5×$5 + 5×$1 = $455 base  
Default multiplier: ×10 → **$4,550 per game**

### Transaction Flow
1. User picks `fromPlayer` (pays/loses) and `toPlayer` (receives/gains)
2. `amount` is positive dollars
3. `fromPlayer.balance -= amount`; `toPlayer.balance += amount`
4. Transaction pushed to `session.transactions`
5. Undo reverses the last transaction and pops it from the array

Los saldos **siempre se recalculan desde las transacciones** (`computeBalances`, en centavos enteros) — nunca sumar/restar a mano sobre `balance`. En los stores (session, history, players), toda mutación pasa por `commit()`, que hace `set` síncrono antes de persistir con `createPersister` (`src/store/persist.ts`, cola de escrituras) para que acciones seguidas no se pisen.

Las operaciones de varios pasos van en **un solo commit**: `startSession(ids, { config, buyIn })` y `addPlayerToSession(id, buyIn)` registran los buy-ins junto con la sesión/jugador.

### Config congelada por partida
`Session.config` guarda la config al empezar. En pantallas usar `useSessionGame()` (`src/hooks`) para obtener `config`/`gameValue`: devuelve la de la partida si existe, o la actual si no. No usar `useConfigStore().gameValue` dentro de una partida.

### Jugadores en partida
No se puede borrar un jugador que está en `session.players` (activa o cerrándose); `deletePlayer` lo ignora.

### Historial
`ArchivedSession.transactions` guarda los movimientos de la partida (las partidas viejas no los tienen: es opcional).

### Formato
`src/utils/currency.ts` formatea en español a mano (`$4.550`, `10,5`, `30 nov 14:05`), sin `toLocaleString`, para que sea igual en Hermes, web y tests. Para leer montos tipeados usar `parsePositiveAmount` (acepta coma o punto).

### Pagos a realizar (settlements)
- Se calculan con `computeSettlements` (`src/utils/balance.ts`) a partir de los saldos netos; las partidas archivadas los recalculan desde `playerResults`.
- Cada monto se redondea **hacia arriba** a 1 decimal (`roundUpToTenth`: 10.33 → 10.4). Nunca hacia abajo: quien cobra no puede recibir menos de lo que le corresponde.
- El CSV de Tricount (`src/utils/tricountCsv.ts`) usa exactamente esos mismos montos.

### Backup
`src/utils/backup.ts` exporta/restaura todas las claves de AsyncStorage que empiezan con `@timba:`. Si agregás una clave nueva, usá ese prefijo para que entre en el backup. Los `loadX()` de los stores deben resetear al estado inicial cuando su clave no existe (lo necesita la restauración).

## Store Architecture
Each store has its own AsyncStorage key and a `loadX()` action called once from `app/_layout.tsx` on mount.

| Store | Key | Responsibility |
|-------|-----|----------------|
| `useConfigStore` | `@timba:config` | GameConfig (multiplier, denominations) |
| `usePlayersStore` | `@timba:players` | Saved Player[] with CRUD |
| `useSessionStore` | `@timba:session` | Active Session with transactions |

## Development Commands
```bash
npm install          # Install dependencies
npx expo start       # Start dev server (scan QR with Expo Go)
npx expo start --android
npx expo start --ios
npm test             # Jest (jest-expo) — tests en src/utils/__tests__
```

## Color Scheme
| Token | Hex | Use |
|-------|-----|-----|
| background | #0d1117 | Screen backgrounds |
| surface | #161b22 | Cards, sheets |
| surfaceRaised | #1c2128 | Inputs, chips |
| border | #30363d | Dividers |
| text | #e6edf3 | Primary text |
| textSecondary | #8b949e | Labels, hints |
| green | #3fb950 | Positive balance, gains |
| red | #f85149 | Negative balance, losses |
| yellow | #d29922 | Warnings, latest tx badge |
| blue | #58a6ff | Actions, selections |
| accent | #f0b429 | Identidad: logo, tab activo, líder de la mesa |
| felt | #1f6f4a | Verde paño (logo) |
| greenMuted / redMuted / blueMuted / yellowMuted | — | Fondos apagados de estados |
| overlay | rgba(0,0,0,0.7) | Fondo de modales |

Todo color, radio (`Radius`) y mínimo táctil (`TOUCH_MIN`) sale de `src/theme.ts`: no escribir hex ni `borderRadius` a mano. Para montos que cambian en vivo usar `tabularNums`.

## UI compartida (`src/components/ui/`)
- `Icon`: único set de íconos (`MaterialCommunityIcons`). No usar emojis como íconos de interfaz (no se tiñen y cambian según plataforma); los emojis quedan solo en texto para compartir y medallas.
- `Button`: variantes `primary`, `outline`, `danger`, `dangerOutline`, `successOutline`, `ghost`; prop `compact` para usar dentro de cards.
- `BottomSheet`: todos los modales inferiores (fade + slide, handle, título con cerrar, `KeyboardAvoidingView`, cerrar tocando afuera).
- `AmountPicker`: "1 juego" o monto libre (buy-in, comprar/vender a banca).
- `Avatar`: iniciales con color estable por id. `ChipLogo`: logo de ficha. `Toast`: aviso con "Deshacer" (en la Mesa deshace con `removeTransaction(id)`, no con `undoLastTransaction`).

## Build Scripts
| Script | Cuándo usar |
|--------|-------------|
| `npm run build` | Cambios de código JS/TS (uso diario) |
| `npm run build:clean` | Solo cuando cambiás dependencias o `app.json` |

**NUNCA tocar la configuración del build sin probar primero.** El `--parallel` en Gradle hace que Metro y Gradle corran al mismo tiempo, lo que causa `EBUSY` si Metro watchea la carpeta `android/`. Por eso existe `metro.config.js` con `blockList` para excluir `android/` del watcher de Metro. No eliminar ni modificar ese archivo.

**Optimizaciones ya aplicadas** (no volver a tocar):
- `~/.gradle/gradle.properties`: `org.gradle.caching=true`, `configureondemand=true`, `jvmargs=-Xmx4g`
- `metro.config.js`: excluye `android/` del watcher
- `gradlew ... --build-cache` en ambos scripts

## Common Gotchas
- **Expo Router entry**: `"main": "expo-router/entry"` in package.json is required.
- **SafeAreaView**: Always import from `react-native-safe-area-context`, not `react-native`.
- **Keyboard avoidance**: Use `KeyboardAvoidingView` with `behavior="padding"` on iOS and `"height"` on Android in modals.
- **AsyncStorage is async**: All store mutation actions are `async`; always `await` them in effects or handlers that chain operations.
- **Alert.alert no funciona en web**: Usar `ConfirmDialog` (`src/components`) para confirmaciones y texto de error en línea para validaciones, no `Alert.alert`.
- **Vibración**: `hapticSuccess()` (`src/utils/haptics.ts`, usa `expo-haptics`; no hace nada en web).
- **Splash**: `_layout.tsx` mantiene el splash hasta que cargan todos los stores.
