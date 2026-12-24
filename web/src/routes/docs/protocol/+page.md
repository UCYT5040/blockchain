## :toolbox: Functions

- [isWirePacket](#gear-iswirepacket)
- [deriveSessionKey](#gear-derivesessionkey)
- [sealTicket](#gear-sealticket)
- [openTicket](#gear-openticket)
- [isRPCRequestPayload](#gear-isrpcrequestpayload)
- [isDirectMessagePayload](#gear-isdirectmessagepayload)

### :gear: isWirePacket

Checks whether a decoded modem message has the shape of a WirePacket.

| Function | Type |
| ---------- | ---------- |
| `isWirePacket` | `(this: void, value: unknown) => value is WirePacket` |

### :gear: deriveSessionKey

Derives the key of a P2P session from the target's master key. Session keys must not come from
`generateRandomHex`, because its output is predictable and also used for public nonces and IVs.
`timestamp` has to be different for every session.

| Function | Type |
| ---------- | ---------- |
| `deriveSessionKey` | `(targetKeyHex: string, initiatorId: string, targetId: string, timestamp: number) => string` |

### :gear: sealTicket

Encrypts and authenticates a P2P ticket with the target's master key.

| Function | Type |
| ---------- | ---------- |
| `sealTicket` | `(ticket: P2PTicket, targetKeyHex: string) => P2PHandshakePayload` |

### :gear: openTicket

Verifies and decrypts a P2P ticket. Returns null if it was modified or has expired.

| Function | Type |
| ---------- | ---------- |
| `openTicket` | `(handshake: P2PHandshakePayload, keyHex: string) => P2PTicket or null` |

### :gear: isRPCRequestPayload

Checks whether a decrypted payload is a usable RPC request

| Function | Type |
| ---------- | ---------- |
| `isRPCRequestPayload` | `(value: unknown) => value is RPCRequestPayload` |

### :gear: isDirectMessagePayload

Checks whether a decrypted payload is a usable direct message

| Function | Type |
| ---------- | ---------- |
| `isDirectMessagePayload` | `(value: unknown) => value is DirectMessagePayload` |


## :wrench: Constants

- [MAX_TTL](#gear-max_ttl)

### :gear: MAX_TTL

Number of hops a packet can travel. Relays also lower larger values to this limit.

| Constant | Type |
| ---------- | ---------- |
| `MAX_TTL` | `5` |


## :factory: NetworkAdapter

### Methods

- [sendPacket](#gear-sendpacket)
- [receivePacket](#gear-receivepacket)

#### :gear: sendPacket

Transmit a raw wire packet across the modem channel

| Method | Type |
| ---------- | ---------- |
| `sendPacket` | `(packet: WirePacket) => void` |

#### :gear: receivePacket

Listens for the next valid WirePacket on the modem event queue.
Yields execution using os.pullEvent("modem_message").

| Method | Type |
| ---------- | ---------- |
| `receivePacket` | `() => WirePacket or null` |

## :factory: ReplayFilter

### Methods

- [isAcceptable](#gear-isacceptable)
- [remember](#gear-remember)
- [isReplayOrExpired](#gear-isreplayorexpired)
- [cleanup](#gear-cleanup)

#### :gear: isAcceptable

Checks if a packet is new and recent, without recording it.
Packets from before this filter was created are rejected, because it can't know whether they
were already processed before a restart.

| Method | Type |
| ---------- | ---------- |
| `isAcceptable` | `(packet: WirePacket, now?: number) => boolean` |

#### :gear: remember

Records a packet so that it is rejected from now on. Only call this once the packet has been
authenticated. Otherwise, forged packets could be used to block genuine ones.

| Method | Type |
| ---------- | ---------- |
| `remember` | `(packet: WirePacket, now?: number) => void` |

#### :gear: isReplayOrExpired

Checks if a packet is a replay or has an expired timestamp.
Returns true if packet is invalid (replay or expired).
If valid, records the nonce and returns false.
This doesn't authenticate the packet. Use `ProtocolEngine.receivePayload` for encrypted packets.

| Method | Type |
| ---------- | ---------- |
| `isReplayOrExpired` | `(packet: WirePacket, now?: number) => boolean` |

#### :gear: cleanup

Purges nonces whose expiration timestamp has passed

| Method | Type |
| ---------- | ---------- |
| `cleanup` | `(now?: number) => void` |

## :factory: ProtocolEngine

### Methods

- [isReplayOrExpired](#gear-isreplayorexpired)
- [getReplayFilter](#gear-getreplayfilter)
- [createRequestPacket](#gear-createrequestpacket)
- [isAcceptable](#gear-isacceptable)
- [receivePayload](#gear-receivepayload)
- [unpackPayload](#gear-unpackpayload)
- [registerPendingRequest](#gear-registerpendingrequest)
- [handleResponse](#gear-handleresponse)
- [createResponsePacket](#gear-createresponsepacket)
- [createDataPacket](#gear-createdatapacket)
- [createHandshakePacket](#gear-createhandshakepacket)
- [createTestPacket](#gear-createtestpacket)
- [createTestResponsePacket](#gear-createtestresponsepacket)

#### :gear: isReplayOrExpired

Checks if an incoming packet is a duplicate replay or expired

| Method | Type |
| ---------- | ---------- |
| `isReplayOrExpired` | `(packet: WirePacket) => boolean` |

#### :gear: getReplayFilter

Returns the internal ReplayFilter instance

| Method | Type |
| ---------- | ---------- |
| `getReplayFilter` | `() => ReplayFilter` |

#### :gear: createRequestPacket

Packs an RPC Request into an Encrypted WirePacket envelope.

| Method | Type |
| ---------- | ---------- |
| `createRequestPacket` | `(targetId: string, action: string, params: Record<string, unknown>, keyHex: string) => { packet: WirePacket; nonce: string; }` |

#### :gear: isAcceptable

Checks if a packet is new and recent, without recording it

| Method | Type |
| ---------- | ---------- |
| `isAcceptable` | `(packet: WirePacket) => boolean` |

#### :gear: receivePayload

Verifies and decrypts an incoming packet, and makes sure that it is only accepted once.
Returns null if the packet is a replay, has expired or can't be verified.

| Method | Type |
| ---------- | ---------- |
| `receivePayload` | `<T>(packet: WirePacket, keyHex: string) => T or null` |

#### :gear: unpackPayload

Verifies and decrypts an incoming packet's inner payload.
Returns null if the packet was not created with this key, was modified in transit (except for
its TTL) or doesn't contain an object. This doesn't detect replays, see `receivePayload`.

| Method | Type |
| ---------- | ---------- |
| `unpackPayload` | `<T>(packet: WirePacket, keyHex: string) => T or null` |

#### :gear: registerPendingRequest

Registers a callback listener for a specific request nonce.
If `responderId` is set, responses from anyone else are ignored.

| Method | Type |
| ---------- | ---------- |
| `registerPendingRequest` | `(nonce: string, callback: (this: void, res: RPCResponsePayload) => void, responderId?: string or undefined) => void` |

#### :gear: handleResponse

Resolves a pending RPC promise when a matching response arrives from `src`

| Method | Type |
| ---------- | ---------- |
| `handleResponse` | `(responsePayload: RPCResponsePayload, src?: string or undefined) => void` |

#### :gear: createResponsePacket

Constructs an encrypted Response WirePacket.

| Method | Type |
| ---------- | ---------- |
| `createResponsePacket` | `(targetId: string, replyToNonce: string, success: boolean, data?: unknown, error?: string or undefined, keyHex?: string or undefined) => WirePacket` |

#### :gear: createDataPacket

Constructs an encrypted Data WirePacket (direct message / chat).

| Method | Type |
| ---------- | ---------- |
| `createDataPacket` | `(targetId: string, payload: DirectMessagePayload, keyHex: string) => WirePacket` |

#### :gear: createHandshakePacket

Constructs a P2P Ticket Handshake Signal WirePacket.
Delivered to target peer so target can decrypt the ticket using their master key.

| Method | Type |
| ---------- | ---------- |
| `createHandshakePacket` | `(targetId: string, ticket: string, ticketIv: string) => WirePacket` |

#### :gear: createTestPacket

Constructs an unencrypted SIGNAL Test Request WirePacket.

| Method | Type |
| ---------- | ---------- |
| `createTestPacket` | `(targetId: string, seq?: number, data?: string) => WirePacket` |

#### :gear: createTestResponsePacket

Constructs an unencrypted SIGNAL Test Response WirePacket with constant "pong" payload data.

| Method | Type |
| ---------- | ---------- |
| `createTestResponsePacket` | `(requestPacket: WirePacket, seq?: number) => WirePacket` |

## :nut_and_bolt: Enum

- [PacketCategory](#gear-packetcategory)

### :gear: PacketCategory



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `DATA` | `0x01` |  |
| `REQUEST` | `0x02` |  |
| `RESPONSE` | `0x03` |  |
| `SIGNAL` | `0x04` |  |


## :tropical_drink: Interfaces

- [PacketHeader](#gear-packetheader)
- [EncryptedPayload](#gear-encryptedpayload)
- [WirePacket](#gear-wirepacket)
- [RPCRequestPayload](#gear-rpcrequestpayload)
- [RPCResponsePayload](#gear-rpcresponsepayload)
- [DirectMessagePayload](#gear-directmessagepayload)
- [P2PTicket](#gear-p2pticket)
- [TicketResponseBody](#gear-ticketresponsebody)
- [P2PHandshakePayload](#gear-p2phandshakepayload)
- [TestPacketPayload](#gear-testpacketpayload)

### :gear: PacketHeader



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `v` | `number` |  |
| `category` | `PacketCategory` |  |
| `src` | `string` |  |
| `dst` | `string` |  |
| `nonce` | `string` |  |
| `ts` | `number` |  |
| `ttl` | `number` |  |
| `enc` | `boolean` |  |


### :gear: EncryptedPayload



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `ciphertext` | `string` |  |
| `iv` | `string` |  |
| `mac` | `string or undefined` |  |


### :gear: WirePacket



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `header` | `PacketHeader` |  |
| `payload` | `EncryptedPayload` |  |


### :gear: RPCRequestPayload



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `action` | `string` |  |
| `params` | `Record<string, unknown> or undefined` |  |


### :gear: RPCResponsePayload



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `replyToNonce` | `string` |  |
| `success` | `boolean` |  |
| `data` | `unknown` |  |
| `error` | `string or undefined` |  |


### :gear: DirectMessagePayload



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `contentType` | `"text" or "json" or "binary"` |  |
| `content` | `string` |  |


### :gear: P2PTicket



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `sessionKey` | `string` |  |
| `initiatorId` | `string` |  |
| `timestamp` | `number` |  |
| `ttl` | `number` |  |


### :gear: TicketResponseBody



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `targetId` | `string` |  |
| `sessionKey` | `string` |  |
| `ticketForTarget` | `string` |  |
| `ticketIv` | `string` |  |
| `timestamp` | `number` |  |
| `ttl` | `number` |  |


### :gear: P2PHandshakePayload



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `ticket` | `string` |  |
| `iv` | `string` |  |


### :gear: TestPacketPayload



| Property | Type | Description |
| ---------- | ---------- | ---------- |
| `seq` | `number` |  |
| `data` | `string` |  |
| `ts` | `number` |  |

