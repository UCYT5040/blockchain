## :toolbox: Functions

- [hasConfig](#gear-hasconfig)
- [loadConfig](#gear-loadconfig)
- [saveConfig](#gear-saveconfig)
- [getRuntimeConfig](#gear-getruntimeconfig)
- [saveRuntimeConfig](#gear-saveruntimeconfig)
- [unlockConfig](#gear-unlockconfig)
- [registerConfig](#gear-registerconfig)
- [connect](#gear-connect)

### :gear: hasConfig

| Function | Type |
| ---------- | ---------- |
| `hasConfig` | `() => boolean` |

### :gear: loadConfig

| Function | Type |
| ---------- | ---------- |
| `loadConfig` | `() => StoredClientConfig or null` |

### :gear: saveConfig

| Function | Type |
| ---------- | ---------- |
| `saveConfig` | `(config: StoredClientConfig) => void` |

### :gear: getRuntimeConfig

| Function | Type |
| ---------- | ---------- |
| `getRuntimeConfig` | `(terminal?: any, password?: string or undefined) => RuntimeClientConfig or null` |

### :gear: saveRuntimeConfig

| Function | Type |
| ---------- | ---------- |
| `saveRuntimeConfig` | `(config: RuntimeClientConfig, terminal?: any, password?: string or undefined) => void` |

### :gear: unlockConfig

Prompts the user to unlock `/config.json`, retrying on an incorrect password.
Returns `null` if `/config.json` does not exist or the user cancels with a blank password.

| Function | Type |
| ---------- | ---------- |
| `unlockConfig` | `(terminal?: any) => RuntimeClientConfig or null` |

### :gear: registerConfig

Guides the user through registering this computer (4-digit pairing code or manual entry)
and saving an encrypted `/config.json`. Returns `null` if the user quits.

| Function | Type |
| ---------- | ---------- |
| `registerConfig` | `(terminal?: any) => RuntimeClientConfig or null` |

### :gear: connect

Authenticates and returns a ready-to-use `ClientAPI` instance from `/config.json`.
Runs the built-in password unlock UI (or registration UI if `/config.json` does not exist)
unless `options.password` is provided.

| Function | Type |
| ---------- | ---------- |
| `connect` | `(options?: ConnectOptions or undefined) => ClientAPI` |


## :wrench: Constants

- [REGISTRATION_SITE](#gear-registration_site)

### :gear: REGISTRATION_SITE

| Constant | Type |
| ---------- | ---------- |
| `REGISTRATION_SITE` | `"https://blockchain.hackclub.com/computers"` |


## :factory: SessionManager

### Methods

- [setSessionKey](#gear-setsessionkey)
- [setSessionFromTicket](#gear-setsessionfromticket)
- [getSessionKey](#gear-getsessionkey)
- [hasSession](#gear-hassession)
- [isExpired](#gear-isexpired)
- [removeSession](#gear-removesession)

#### :gear: setSessionKey

| Method | Type |
| ---------- | ---------- |
| `setSessionKey` | `(peerId: string, sessionKey: string, ttlMs?: number or undefined) => void` |

#### :gear: setSessionFromTicket

Stores a session key that was issued by the server.
Returns false if a ticket for this peer that is at least as new has already been used. This stops
captured tickets from bringing back an older session.

| Method | Type |
| ---------- | ---------- |
| `setSessionFromTicket` | `(peerId: string, sessionKey: string, issuedAt: number, ttlMs: number) => boolean` |

#### :gear: getSessionKey

| Method | Type |
| ---------- | ---------- |
| `getSessionKey` | `(peerId: string) => string or null` |

#### :gear: hasSession

| Method | Type |
| ---------- | ---------- |
| `hasSession` | `(peerId: string) => boolean` |

#### :gear: isExpired

| Method | Type |
| ---------- | ---------- |
| `isExpired` | `(peerId: string) => boolean` |

#### :gear: removeSession

| Method | Type |
| ---------- | ---------- |
| `removeSession` | `(peerId: string) => void` |

## :factory: ClientAPI

### Constructors

`public`: Creates a new ClientAPI instance

Parameters:

* `clientId`: The client ID
* `masterKey`: The master key
* `serverId`: The server ID (default: 'SERVER')


### Methods

- [getSessionManager](#gear-getsessionmanager)
- [onP2PRequest](#gear-onp2prequest)
- [onP2PMessage](#gear-onp2pmessage)
- [establishP2PSession](#gear-establishp2psession)
- [listen](#gear-listen)
- [request](#gear-request)
- [requestP2P](#gear-requestp2p)
- [sendP2P](#gear-sendp2p)
- [listCurrency](#gear-listcurrency)
- [getBalance](#gear-getbalance)
- [transfer](#gear-transfer)
- [createTransaction](#gear-createtransaction)
- [authorizeTransaction](#gear-authorizetransaction)
- [processTransaction](#gear-processtransaction)
- [listAutostart](#gear-listautostart)
- [registerAutostart](#gear-registerautostart)
- [unregisterAutostart](#gear-unregisterautostart)

#### :gear: getSessionManager

| Method | Type |
| ---------- | ---------- |
| `getSessionManager` | `() => SessionManager` |

#### :gear: onP2PRequest

Registers a handler function for incoming P2P RPC requests from peers

| Method | Type |
| ---------- | ---------- |
| `onP2PRequest` | `(handler: (this: void, src: string, action: string, params: Record<string, unknown>) => unknown) => void` |

Parameters:

* `handler`: The handler function to register


#### :gear: onP2PMessage

Registers a handler function for incoming direct P2P data messages

| Method | Type |
| ---------- | ---------- |
| `onP2PMessage` | `(handler: (this: void, src: string, payload: DirectMessagePayload) => void) => void` |

Parameters:

* `handler`: The handler function to register


#### :gear: establishP2PSession

Requests a P2P ticket from the central KDC server and sends the handshake ticket to the target peer.

| Method | Type |
| ---------- | ---------- |
| `establishP2PSession` | `(peerId: string) => Promise<string>` |

#### :gear: listen

Continuously listens for incoming network packets and dispatches responses / P2P handlers.
Consider running in parallel using parallel.waitForAny / waitForAll.

| Method | Type |
| ---------- | ---------- |
| `listen` | `() => void` |

#### :gear: request

Issues an RPC request to the Server and returns a Promise for the response.

| Method | Type |
| ---------- | ---------- |
| `request` | `(action: string, params?: Record<string, unknown>) => Promise<unknown>` |

#### :gear: requestP2P

Issues an RPC request directly to a Peer computer using an encrypted P2P session key.
Automatically requests a session key from the server if one is not yet established.

| Method | Type |
| ---------- | ---------- |
| `requestP2P` | `(peerId: string, action: string, params?: Record<string, unknown>) => Promise<unknown>` |

#### :gear: sendP2P

Sends a direct encrypted message (chat/data) to a Peer computer using the shared P2P session key.
Automatically requests a session key from the server if one is not yet established.

| Method | Type |
| ---------- | ---------- |
| `sendP2P` | `(peerId: string, content: any) => Promise<void>` |

#### :gear: listCurrency

Retrieves the balance and transaction list for this client from the server.

| Method | Type |
| ---------- | ---------- |
| `listCurrency` | `() => Promise<CurrencyListResponse>` |

#### :gear: getBalance

Retrieves the current currency balance for this client.

| Method | Type |
| ---------- | ---------- |
| `getBalance` | `() => Promise<number>` |

#### :gear: transfer

Sends currency from this computer to a recipient computer.

| Method | Type |
| ---------- | ---------- |
| `transfer` | `(toClientId: string, amount: number, note?: string) => Promise<CurrencyActionResult>` |

#### :gear: createTransaction

Creates a currency transaction (direct transfer or payment request from another computer).

| Method | Type |
| ---------- | ---------- |
| `createTransaction` | `(toClientId: string, amount: number, note?: string, fromClientId?: string or undefined) => Promise<CurrencyActionResult>` |

#### :gear: authorizeTransaction

Authorizes a pending currency transaction where this client is the sender/payer.

| Method | Type |
| ---------- | ---------- |
| `authorizeTransaction` | `(transactionId: string) => Promise<CurrencyActionResult>` |

#### :gear: processTransaction

Processes an authorized currency transaction where this client is the recipient.

| Method | Type |
| ---------- | ---------- |
| `processTransaction` | `(transactionId: string) => Promise<CurrencyActionResult>` |

#### :gear: listAutostart

Retrieves the list of ComputerCraft computer IDs registered for autostart on your account.

| Method | Type |
| ---------- | ---------- |
| `listAutostart` | `() => Promise<AutostartListResponse>` |

#### :gear: registerAutostart

Registers a ComputerCraft computer ID (defaults to the current computer's ID) for autostart.

| Method | Type |
| ---------- | ---------- |
| `registerAutostart` | `(computerId?: number) => Promise<AutostartActionResult>` |

#### :gear: unregisterAutostart

Unregisters a ComputerCraft computer ID (defaults to the current computer's ID) from autostart.

| Method | Type |
| ---------- | ---------- |
| `unregisterAutostart` | `(computerId?: number) => Promise<AutostartActionResult>` |

## :tropical_drink: Interfaces

- [SessionEntry](#gear-sessionentry)
- [StoredClientConfig](#gear-storedclientconfig)
- [RuntimeClientConfig](#gear-runtimeclientconfig)
- [ConnectOptions](#gear-connectoptions)

### :gear: SessionEntry



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `sessionKey` | `string` |  |
| `expiresAt` | `number or undefined` |  |


### :gear: StoredClientConfig



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `clientId` | `string` |  |
| `masterKeyEncrypted` | `string` |  |
| `serverAddress` | `string` |  |
| `salt` | `string` |  |
| `iv` | `string` |  |
| `mac` | `string` |  |


### :gear: RuntimeClientConfig



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `masterKey` | `string` |  |
| `masterKeyEncrypted` | `string or undefined` |  |
| `salt` | `string or undefined` |  |
| `iv` | `string or undefined` |  |
| `mac` | `string or undefined` |  |


### :gear: ConnectOptions



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `terminal` | `any` |  |
| `password` | `string or undefined` |  |
| `serverAddress` | `string or undefined` |  |
| `allowRegister` | `boolean or undefined` |  |

