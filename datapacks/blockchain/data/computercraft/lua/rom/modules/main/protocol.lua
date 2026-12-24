--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]

local ____modules = {}
local ____moduleCache = {}
local ____originalRequire = require
local function require(file, ...)
    if ____moduleCache[file] then
        return ____moduleCache[file].value
    end
    if ____modules[file] then
        local module = ____modules[file]
        ____moduleCache[file] = { value = (select("#", ...) > 0) and module(...) or module(file) }
        return ____moduleCache[file].value
    else
        if ____originalRequire then
            return ____originalRequire(file)
        else
            error("module '" .. file .. "' not found")
        end
    end
end
____modules = {
["cc.src.scripts.protocol.network"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
-- Lua Library inline imports
local function __TS__Class(self)
    local c = {prototype = {}}
    c.prototype.__index = c.prototype
    c.prototype.constructor = c
    return c
end

local function __TS__StringIncludes(self, searchString, position)
    if not position then
        position = 1
    else
        position = position + 1
    end
    local index = string.find(self, searchString, position, true)
    return index ~= nil
end

local function __TS__New(target, ...)
    local instance = setmetatable({}, target.prototype)
    instance:____constructor(...)
    return instance
end

local function __TS__ClassExtends(target, base)
    target.____super = base
    local staticMetatable = setmetatable({__index = base}, base)
    setmetatable(target, staticMetatable)
    local baseMetatable = getmetatable(base)
    if baseMetatable then
        if type(baseMetatable.__index) == "function" then
            staticMetatable.__index = baseMetatable.__index
        end
        if type(baseMetatable.__newindex) == "function" then
            staticMetatable.__newindex = baseMetatable.__newindex
        end
    end
    setmetatable(target.prototype, base.prototype)
    if type(base.prototype.__index) == "function" then
        target.prototype.__index = base.prototype.__index
    end
    if type(base.prototype.__newindex) == "function" then
        target.prototype.__newindex = base.prototype.__newindex
    end
    if type(base.prototype.__tostring) == "function" then
        target.prototype.__tostring = base.prototype.__tostring
    end
end

local Error, RangeError, ReferenceError, SyntaxError, TypeError, URIError
do
    local function getErrorStack(self, constructor)
        if debug == nil then
            return nil
        end
        local level = 1
        while true do
            local info = debug.getinfo(level, "f")
            level = level + 1
            if not info then
                level = 1
                break
            elseif info.func == constructor then
                break
            end
        end
        if __TS__StringIncludes(_VERSION, "Lua 5.0") then
            return debug.traceback(("[Level " .. tostring(level)) .. "]")
        else
            return debug.traceback(nil, level)
        end
    end
    local function wrapErrorToString(self, getDescription)
        return function(self)
            local description = getDescription(self)
            local caller = debug.getinfo(3, "f")
            local isClassicLua = __TS__StringIncludes(_VERSION, "Lua 5.0") or _VERSION == "Lua 5.1"
            if isClassicLua or caller and caller.func ~= error then
                return description
            else
                return (description .. "\n") .. tostring(self.stack)
            end
        end
    end
    local function initErrorClass(self, Type, name)
        Type.name = name
        return setmetatable(
            Type,
            {__call = function(____, _self, message) return __TS__New(Type, message) end}
        )
    end
    local ____initErrorClass_1 = initErrorClass
    local ____class_0 = __TS__Class()
    ____class_0.name = ""
    function ____class_0.prototype.____constructor(self, message)
        if message == nil then
            message = ""
        end
        self.message = message
        self.name = "Error"
        self.stack = getErrorStack(nil, self.constructor.new)
        local metatable = getmetatable(self)
        if metatable and not metatable.__errorToStringPatched then
            metatable.__errorToStringPatched = true
            metatable.__tostring = wrapErrorToString(nil, metatable.__tostring)
        end
    end
    function ____class_0.prototype.__tostring(self)
        return self.message ~= "" and (self.name .. ": ") .. self.message or self.name
    end
    Error = ____initErrorClass_1(nil, ____class_0, "Error")
    local function createErrorClass(self, name)
        local ____initErrorClass_3 = initErrorClass
        local ____class_2 = __TS__Class()
        ____class_2.name = ____class_2.name
        __TS__ClassExtends(____class_2, Error)
        function ____class_2.prototype.____constructor(self, ...)
            ____class_2.____super.prototype.____constructor(self, ...)
            self.name = name
        end
        return ____initErrorClass_3(nil, ____class_2, name)
    end
    RangeError = createErrorClass(nil, "RangeError")
    ReferenceError = createErrorClass(nil, "ReferenceError")
    SyntaxError = createErrorClass(nil, "SyntaxError")
    TypeError = createErrorClass(nil, "TypeError")
    URIError = createErrorClass(nil, "URIError")
end
-- End of Lua Library inline imports
local ____exports = {}
____exports.PacketCategory = PacketCategory or ({})
____exports.PacketCategory.DATA = 1
____exports.PacketCategory[____exports.PacketCategory.DATA] = "DATA"
____exports.PacketCategory.REQUEST = 2
____exports.PacketCategory[____exports.PacketCategory.REQUEST] = "REQUEST"
____exports.PacketCategory.RESPONSE = 3
____exports.PacketCategory[____exports.PacketCategory.RESPONSE] = "RESPONSE"
____exports.PacketCategory.SIGNAL = 4
____exports.PacketCategory[____exports.PacketCategory.SIGNAL] = "SIGNAL"
--- Number of hops a packet can travel. Relays also lower larger values to this limit.
____exports.MAX_TTL = 5
--- Checks whether a decoded modem message has the shape of a WirePacket.
function ____exports.isWirePacket(value)
    if not value or type(value) ~= "table" then
        return false
    end
    local ____value_0 = value
    local header = ____value_0.header
    local payload = ____value_0.payload
    if not header or type(header) ~= "table" or not payload or type(payload) ~= "table" then
        return false
    end
    return header.v == 1 and type(header.category) == "number" and type(header.src) == "string" and type(header.dst) == "string" and type(header.nonce) == "string" and type(header.ts) == "number" and type(header.ttl) == "number" and type(payload.ciphertext) == "string" and type(payload.iv) == "string"
end
____exports.NetworkAdapter = __TS__Class()
local NetworkAdapter = ____exports.NetworkAdapter
NetworkAdapter.name = "NetworkAdapter"
function NetworkAdapter.prototype.____constructor(self, channel)
    if channel == nil then
        channel = 100
    end
    self.channel = channel
    local peripherals = {peripheral.find("modem")}
    if not peripherals or #peripherals == 0 then
        error(
            __TS__New(Error, "No modem peripheral attached to computer."),
            0
        )
    end
    self.modem = peripherals[1]
    self.modem.open(self.channel)
end
function NetworkAdapter.prototype.sendPacket(self, packet)
    local jsonString = textutils.serialiseJSON(packet)
    self.modem.transmit(self.channel, self.channel, jsonString)
end
function NetworkAdapter.prototype.receivePacket(self)
    local event, side, senderChannel, replyChannel, message = os.pullEvent("modem_message")
    if senderChannel ~= self.channel then
        return nil
    end
    do
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local packet = textutils.unserialiseJSON(message, {parse_null = true})
            if ____exports.isWirePacket(packet) then
                return true, packet
            end
        end)
        if ____try and ____hasReturned then
            return ____returnValue
        end
    end
    return nil
end
return ____exports
 end,
["cc.src.scripts.protocol.main"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
-- Lua Library inline imports
local function __TS__Class(self)
    local c = {prototype = {}}
    c.prototype.__index = c.prototype
    c.prototype.constructor = c
    return c
end

local __TS__Symbol, Symbol
do
    local symbolMetatable = {__tostring = function(self)
        return ("Symbol(" .. (self.description or "")) .. ")"
    end}
    function __TS__Symbol(description)
        return setmetatable({description = description}, symbolMetatable)
    end
    Symbol = {
        asyncDispose = __TS__Symbol("Symbol.asyncDispose"),
        dispose = __TS__Symbol("Symbol.dispose"),
        iterator = __TS__Symbol("Symbol.iterator"),
        hasInstance = __TS__Symbol("Symbol.hasInstance"),
        species = __TS__Symbol("Symbol.species"),
        toStringTag = __TS__Symbol("Symbol.toStringTag")
    }
end

local __TS__Iterator
do
    local function iteratorGeneratorStep(self)
        local co = self.____coroutine
        local status, value = coroutine.resume(co)
        if not status then
            error(value, 0)
        end
        if coroutine.status(co) == "dead" then
            return
        end
        return true, value
    end
    local function iteratorIteratorStep(self)
        local result = self:next()
        if result.done then
            return
        end
        return true, result.value
    end
    local function iteratorStringStep(self, index)
        index = index + 1
        if index > #self then
            return
        end
        return index, string.sub(self, index, index)
    end
    function __TS__Iterator(iterable)
        if type(iterable) == "string" then
            return iteratorStringStep, iterable, 0
        elseif iterable.____coroutine ~= nil then
            return iteratorGeneratorStep, iterable
        elseif iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            return iteratorIteratorStep, iterator
        else
            return ipairs(iterable)
        end
    end
end

local Map
do
    Map = __TS__Class()
    Map.name = "Map"
    function Map.prototype.____constructor(self, entries)
        self[Symbol.toStringTag] = "Map"
        self.items = {}
        self.size = 0
        self.nextKey = {}
        self.previousKey = {}
        if entries == nil then
            return
        end
        local iterable = entries
        if iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            while true do
                local result = iterator:next()
                if result.done then
                    break
                end
                local value = result.value
                self:set(value[1], value[2])
            end
        else
            local array = entries
            for ____, kvp in ipairs(array) do
                self:set(kvp[1], kvp[2])
            end
        end
    end
    function Map.prototype.clear(self)
        self.items = {}
        self.nextKey = {}
        self.previousKey = {}
        self.firstKey = nil
        self.lastKey = nil
        self.size = 0
    end
    function Map.prototype.delete(self, key)
        local contains = self:has(key)
        if contains then
            self.size = self.size - 1
            local next = self.nextKey[key]
            local previous = self.previousKey[key]
            if next ~= nil and previous ~= nil then
                self.nextKey[previous] = next
                self.previousKey[next] = previous
            elseif next ~= nil then
                self.firstKey = next
                self.previousKey[next] = nil
            elseif previous ~= nil then
                self.lastKey = previous
                self.nextKey[previous] = nil
            else
                self.firstKey = nil
                self.lastKey = nil
            end
            self.nextKey[key] = nil
            self.previousKey[key] = nil
        end
        self.items[key] = nil
        return contains
    end
    function Map.prototype.forEach(self, callback)
        for ____, key in __TS__Iterator(self:keys()) do
            callback(nil, self.items[key], key, self)
        end
    end
    function Map.prototype.get(self, key)
        return self.items[key]
    end
    function Map.prototype.has(self, key)
        return self.nextKey[key] ~= nil or self.lastKey == key
    end
    function Map.prototype.set(self, key, value)
        local isNewValue = not self:has(key)
        if isNewValue then
            self.size = self.size + 1
        end
        self.items[key] = value
        if self.firstKey == nil then
            self.firstKey = key
            self.lastKey = key
        elseif isNewValue then
            self.nextKey[self.lastKey] = key
            self.previousKey[key] = self.lastKey
            self.lastKey = key
        end
        return self
    end
    Map.prototype[Symbol.iterator] = function(self)
        return self:entries()
    end
    function Map.prototype.entries(self)
        local items = self.items
        local nextKey = self.nextKey
        local key = self.firstKey
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                local result = {done = not key, value = {key, items[key]}}
                key = nextKey[key]
                return result
            end
        }
    end
    function Map.prototype.keys(self)
        local nextKey = self.nextKey
        local key = self.firstKey
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                local result = {done = not key, value = key}
                key = nextKey[key]
                return result
            end
        }
    end
    function Map.prototype.values(self)
        local items = self.items
        local nextKey = self.nextKey
        local key = self.firstKey
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                local result = {done = not key, value = items[key]}
                key = nextKey[key]
                return result
            end
        }
    end
    Map[Symbol.species] = Map
end

local function __TS__New(target, ...)
    local instance = setmetatable({}, target.prototype)
    instance:____constructor(...)
    return instance
end

local function __TS__StringSubstring(self, start, ____end)
    if ____end ~= ____end then
        ____end = 0
    end
    if ____end ~= nil and start > ____end then
        start, ____end = ____end, start
    end
    if start >= 0 then
        start = start + 1
    else
        start = 1
    end
    if ____end ~= nil and ____end < 0 then
        ____end = 0
    end
    return string.sub(self, start, ____end)
end

local function __TS__StringIncludes(self, searchString, position)
    if not position then
        position = 1
    else
        position = position + 1
    end
    local index = string.find(self, searchString, position, true)
    return index ~= nil
end

local function __TS__ClassExtends(target, base)
    target.____super = base
    local staticMetatable = setmetatable({__index = base}, base)
    setmetatable(target, staticMetatable)
    local baseMetatable = getmetatable(base)
    if baseMetatable then
        if type(baseMetatable.__index) == "function" then
            staticMetatable.__index = baseMetatable.__index
        end
        if type(baseMetatable.__newindex) == "function" then
            staticMetatable.__newindex = baseMetatable.__newindex
        end
    end
    setmetatable(target.prototype, base.prototype)
    if type(base.prototype.__index) == "function" then
        target.prototype.__index = base.prototype.__index
    end
    if type(base.prototype.__newindex) == "function" then
        target.prototype.__newindex = base.prototype.__newindex
    end
    if type(base.prototype.__tostring) == "function" then
        target.prototype.__tostring = base.prototype.__tostring
    end
end

local Error, RangeError, ReferenceError, SyntaxError, TypeError, URIError
do
    local function getErrorStack(self, constructor)
        if debug == nil then
            return nil
        end
        local level = 1
        while true do
            local info = debug.getinfo(level, "f")
            level = level + 1
            if not info then
                level = 1
                break
            elseif info.func == constructor then
                break
            end
        end
        if __TS__StringIncludes(_VERSION, "Lua 5.0") then
            return debug.traceback(("[Level " .. tostring(level)) .. "]")
        else
            return debug.traceback(nil, level)
        end
    end
    local function wrapErrorToString(self, getDescription)
        return function(self)
            local description = getDescription(self)
            local caller = debug.getinfo(3, "f")
            local isClassicLua = __TS__StringIncludes(_VERSION, "Lua 5.0") or _VERSION == "Lua 5.1"
            if isClassicLua or caller and caller.func ~= error then
                return description
            else
                return (description .. "\n") .. tostring(self.stack)
            end
        end
    end
    local function initErrorClass(self, Type, name)
        Type.name = name
        return setmetatable(
            Type,
            {__call = function(____, _self, message) return __TS__New(Type, message) end}
        )
    end
    local ____initErrorClass_1 = initErrorClass
    local ____class_0 = __TS__Class()
    ____class_0.name = ""
    function ____class_0.prototype.____constructor(self, message)
        if message == nil then
            message = ""
        end
        self.message = message
        self.name = "Error"
        self.stack = getErrorStack(nil, self.constructor.new)
        local metatable = getmetatable(self)
        if metatable and not metatable.__errorToStringPatched then
            metatable.__errorToStringPatched = true
            metatable.__tostring = wrapErrorToString(nil, metatable.__tostring)
        end
    end
    function ____class_0.prototype.__tostring(self)
        return self.message ~= "" and (self.name .. ": ") .. self.message or self.name
    end
    Error = ____initErrorClass_1(nil, ____class_0, "Error")
    local function createErrorClass(self, name)
        local ____initErrorClass_3 = initErrorClass
        local ____class_2 = __TS__Class()
        ____class_2.name = ____class_2.name
        __TS__ClassExtends(____class_2, Error)
        function ____class_2.prototype.____constructor(self, ...)
            ____class_2.____super.prototype.____constructor(self, ...)
            self.name = name
        end
        return ____initErrorClass_3(nil, ____class_2, name)
    end
    RangeError = createErrorClass(nil, "RangeError")
    ReferenceError = createErrorClass(nil, "ReferenceError")
    SyntaxError = createErrorClass(nil, "SyntaxError")
    TypeError = createErrorClass(nil, "TypeError")
    URIError = createErrorClass(nil, "URIError")
end
-- End of Lua Library inline imports
local ____exports = {}
local ____network = require("cc.src.scripts.protocol.network")
local PacketCategory = ____network.PacketCategory
local NetworkAdapter = ____network.NetworkAdapter
local MAX_TTL = ____network.MAX_TTL
local isWirePacket = ____network.isWirePacket
local ____crypto = require("crypto")
local encryptText = ____crypto.encryptText
local decryptText = ____crypto.decryptText
local blake2s = ____crypto.blake2s
local generateRandomHex = ____crypto.generateRandomHex
local constantTimeCompare = ____crypto.constantTimeCompare
--- How often expired nonces are purged
local CLEANUP_INTERVAL_MS = 1000
____exports.ReplayFilter = __TS__Class()
local ReplayFilter = ____exports.ReplayFilter
ReplayFilter.name = "ReplayFilter"
function ReplayFilter.prototype.____constructor(self, maxAgeMs)
    if maxAgeMs == nil then
        maxAgeMs = 60000
    end
    self.seenNonces = __TS__New(Map)
    self.startedAt = os.epoch("utc")
    self.nextCleanup = 0
    self.maxAgeMs = maxAgeMs
end
function ReplayFilter.prototype.isAcceptable(self, packet, now)
    if now == nil then
        now = os.epoch("utc")
    end
    if not packet or not packet.header then
        return false
    end
    local ____packet_header_0 = packet.header
    local ts = ____packet_header_0.ts
    if ts < self.startedAt or math.abs(now - ts) > self.maxAgeMs then
        return false
    end
    return not self.seenNonces:has(self:getKey(packet))
end
function ReplayFilter.prototype.remember(self, packet, now)
    if now == nil then
        now = os.epoch("utc")
    end
    self:cleanup(now)
    self.seenNonces:set(
        self:getKey(packet),
        packet.header.ts + self.maxAgeMs
    )
end
function ReplayFilter.prototype.isReplayOrExpired(self, packet, now)
    if now == nil then
        now = os.epoch("utc")
    end
    if not self:isAcceptable(packet, now) then
        return true
    end
    self:remember(packet, now)
    return false
end
function ReplayFilter.prototype.cleanup(self, now)
    if now == nil then
        now = os.epoch("utc")
    end
    if now < self.nextCleanup then
        return
    end
    self.nextCleanup = now + CLEANUP_INTERVAL_MS
    self.seenNonces:forEach(function(____, expiresAt, nonce)
        if now > expiresAt then
            self.seenNonces:delete(nonce)
        end
    end)
end
function ReplayFilter.prototype.getKey(self, packet)
    local ____packet_header_1 = packet.header
    local src = ____packet_header_1.src
    local nonce = ____packet_header_1.nonce
    return ((tostring(#src) .. ":") .. src) .. nonce
end
____exports.NetworkAdapter = NetworkAdapter
____exports.PacketCategory = PacketCategory
____exports.MAX_TTL = MAX_TTL
____exports.isWirePacket = isWirePacket
--- Length of a hex-encoded BLAKE2s-256 MAC
local MAC_HEX_LENGTH = 64
--- Length of a hex-encoded 128-bit SPECK key
local SESSION_KEY_HEX_LENGTH = 32
--- Computes a MAC over a list of fields. Fields are length-prefixed so that moving characters between
-- them changes the result. `purpose` keeps MACs from being reused in a different context.
local function computeMac(purpose, fields, keyHex)
    local input = ""
    for ____, field in ipairs({
        purpose,
        table.unpack(fields)
    }) do
        local text = tostring(field)
        input = input .. (tostring(#text) .. ":") .. text
    end
    return blake2s(input, keyHex)
end
--- Computes the MAC of a packet. The TTL is the only field left out, because relays change it.
local function computePacketMac(header, payload, keyHex)
    return computeMac("packet", {
        header.v,
        header.category,
        header.src,
        header.dst,
        header.nonce,
        header.ts,
        header.enc,
        payload.iv,
        payload.ciphertext
    }, keyHex)
end
--- Derives the key of a P2P session from the target's master key. Session keys must not come from
-- `generateRandomHex`, because its output is predictable and also used for public nonces and IVs.
-- `timestamp` has to be different for every session.
function ____exports.deriveSessionKey(targetKeyHex, initiatorId, targetId, timestamp)
    local mac = computeMac("session-key", {initiatorId, targetId, timestamp}, targetKeyHex)
    return __TS__StringSubstring(mac, 0, SESSION_KEY_HEX_LENGTH)
end
--- Encrypts and authenticates a P2P ticket with the target's master key.
function ____exports.sealTicket(ticket, targetKeyHex)
    local iv = generateRandomHex(8)
    local ciphertext = encryptText(
        textutils.serialiseJSON(ticket),
        targetKeyHex,
        iv
    )
    return {
        ticket = ciphertext .. computeMac("ticket", {iv, ciphertext}, targetKeyHex),
        iv = iv
    }
end
--- Verifies and decrypts a P2P ticket. Returns null if it was modified or has expired.
function ____exports.openTicket(handshake, keyHex)
    local ____handshake_2 = handshake
    local sealed = ____handshake_2.ticket
    local iv = ____handshake_2.iv
    if type(sealed) ~= "string" or type(iv) ~= "string" or #sealed <= MAC_HEX_LENGTH then
        return nil
    end
    local ciphertext = __TS__StringSubstring(sealed, 0, #sealed - MAC_HEX_LENGTH)
    local mac = __TS__StringSubstring(sealed, #sealed - MAC_HEX_LENGTH)
    if not constantTimeCompare(
        mac,
        computeMac("ticket", {iv, ciphertext}, keyHex)
    ) then
        return nil
    end
    local ticket = textutils.unserialiseJSON(decryptText(ciphertext, keyHex, iv))
    if not ticket or ticket.timestamp + ticket.ttl <= os.epoch("utc") then
        return nil
    end
    return ticket
end
--- Checks whether a decrypted payload is a usable RPC request
function ____exports.isRPCRequestPayload(value)
    if not value or type(value) ~= "table" then
        return false
    end
    local ____value_3 = value
    local action = ____value_3.action
    local params = ____value_3.params
    return type(action) == "string" and (params == nil or type(params) == "table")
end
--- Checks whether a decrypted payload is a usable direct message
function ____exports.isDirectMessagePayload(value)
    if not value or type(value) ~= "table" then
        return false
    end
    local ____value_4 = value
    local contentType = ____value_4.contentType
    local content = ____value_4.content
    return type(contentType) == "string" and type(content) == "string"
end
____exports.ProtocolEngine = __TS__Class()
local ProtocolEngine = ____exports.ProtocolEngine
ProtocolEngine.name = "ProtocolEngine"
function ProtocolEngine.prototype.____constructor(self, myId, maxAgeMs)
    if maxAgeMs == nil then
        maxAgeMs = 60000
    end
    self.pendingRequests = __TS__New(Map)
    self.myId = myId
    self.replayFilter = __TS__New(____exports.ReplayFilter, maxAgeMs)
end
function ProtocolEngine.prototype.isReplayOrExpired(self, packet)
    return self.replayFilter:isReplayOrExpired(packet)
end
function ProtocolEngine.prototype.getReplayFilter(self)
    return self.replayFilter
end
function ProtocolEngine.prototype.createEncryptedPacket(self, category, targetId, content, keyHex)
    local header = {
        v = 1,
        category = category,
        src = self.myId,
        dst = targetId,
        nonce = generateRandomHex(8),
        ts = os.epoch("utc"),
        ttl = MAX_TTL,
        enc = true
    }
    local iv = generateRandomHex(8)
    local payload = {
        ciphertext = encryptText(
            textutils.serialiseJSON(content),
            keyHex,
            iv
        ),
        iv = iv
    }
    payload.mac = computePacketMac(header, payload, keyHex)
    return {header = header, payload = payload}
end
function ProtocolEngine.prototype.createRequestPacket(self, targetId, action, params, keyHex)
    if not keyHex then
        error(
            __TS__New(Error, "Encryption key required for packet creation."),
            0
        )
    end
    local innerPayload = {action = action, params = params}
    local packet = self:createEncryptedPacket(PacketCategory.REQUEST, targetId, innerPayload, keyHex)
    return {packet = packet, nonce = packet.header.nonce}
end
function ProtocolEngine.prototype.isAcceptable(self, packet)
    return self.replayFilter:isAcceptable(packet)
end
function ProtocolEngine.prototype.receivePayload(self, packet, keyHex)
    if not self.replayFilter:isAcceptable(packet) then
        return nil
    end
    local payload = self:unpackPayload(packet, keyHex)
    if payload ~= nil then
        self.replayFilter:remember(packet)
    end
    return payload
end
function ProtocolEngine.prototype.unpackPayload(self, packet, keyHex)
    do
        local function ____catch()
            return true, nil
        end
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            if not keyHex then
                return true, nil
            end
            local encPayload = packet.payload
            if not encPayload or not encPayload.ciphertext or not encPayload.iv then
                return true, nil
            end
            if type(encPayload.mac) ~= "string" then
                return true, nil
            end
            local expectedMac = computePacketMac(packet.header, encPayload, keyHex)
            if not constantTimeCompare(encPayload.mac, expectedMac) then
                return true, nil
            end
            local rawJson = decryptText(encPayload.ciphertext, keyHex, encPayload.iv)
            local content = textutils.unserialiseJSON(rawJson)
            local ____temp_5
            if content and type(content) == "table" then
                ____temp_5 = content
            else
                ____temp_5 = nil
            end
            return true, ____temp_5
        end)
        if not ____try then
            ____hasReturned, ____returnValue = ____catch()
        end
        if ____hasReturned then
            return ____returnValue
        end
    end
end
function ProtocolEngine.prototype.registerPendingRequest(self, nonce, callback, responderId)
    self.pendingRequests:set(nonce, {callback = callback, responderId = responderId})
end
function ProtocolEngine.prototype.handleResponse(self, responsePayload, src)
    if not responsePayload or type(responsePayload.replyToNonce) ~= "string" then
        return
    end
    local pending = self.pendingRequests:get(responsePayload.replyToNonce)
    if not pending then
        return
    end
    if pending.responderId ~= nil and pending.responderId ~= src then
        return
    end
    local callback = pending.callback
    self.pendingRequests:delete(responsePayload.replyToNonce)
    callback(responsePayload)
end
function ProtocolEngine.prototype.createResponsePacket(self, targetId, replyToNonce, success, data, ____error, keyHex)
    if not keyHex then
        error(
            __TS__New(Error, "Encryption key required for response creation."),
            0
        )
    end
    local responsePayload = {replyToNonce = replyToNonce, success = success, data = data, error = ____error}
    return self:createEncryptedPacket(PacketCategory.RESPONSE, targetId, responsePayload, keyHex)
end
function ProtocolEngine.prototype.createDataPacket(self, targetId, payload, keyHex)
    if not keyHex then
        error(
            __TS__New(Error, "Encryption key required for data packet creation."),
            0
        )
    end
    return self:createEncryptedPacket(PacketCategory.DATA, targetId, payload, keyHex)
end
function ProtocolEngine.prototype.createHandshakePacket(self, targetId, ticket, ticketIv)
    local handshakePayload = {ticket = ticket, iv = ticketIv}
    local rawJson = textutils.serialiseJSON(handshakePayload)
    local payloadEnvelope = {ciphertext = rawJson, iv = ticketIv}
    return {
        header = {
            v = 1,
            category = PacketCategory.SIGNAL,
            src = self.myId,
            dst = targetId,
            nonce = generateRandomHex(8),
            ts = os.epoch("utc"),
            ttl = MAX_TTL,
            enc = false
        },
        payload = payloadEnvelope
    }
end
function ProtocolEngine.prototype.createTestPacket(self, targetId, seq, data)
    if seq == nil then
        seq = 1
    end
    if data == nil then
        data = "ping"
    end
    local testPayload = {
        seq = seq,
        data = data,
        ts = os.epoch("utc")
    }
    local rawJson = textutils.serialiseJSON(testPayload)
    return {
        header = {
            v = 1,
            category = PacketCategory.SIGNAL,
            src = self.myId,
            dst = targetId,
            nonce = generateRandomHex(8),
            ts = os.epoch("utc"),
            ttl = MAX_TTL,
            enc = false
        },
        payload = {ciphertext = rawJson, iv = ""}
    }
end
function ProtocolEngine.prototype.createTestResponsePacket(self, requestPacket, seq)
    if seq == nil then
        seq = 1
    end
    local testPayload = {
        seq = seq,
        data = "pong",
        ts = os.epoch("utc")
    }
    local rawJson = textutils.serialiseJSON(testPayload)
    return {
        header = {
            v = 1,
            category = PacketCategory.SIGNAL,
            src = self.myId,
            dst = requestPacket.header.src,
            nonce = generateRandomHex(8),
            ts = os.epoch("utc"),
            ttl = MAX_TTL,
            enc = false
        },
        payload = {ciphertext = rawJson, iv = ""}
    }
end
return ____exports
 end,
["cc.src.shared.const"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
____exports.SERVER_URL = "https://5a89f6b2cd-282bf7.k.hackclub.dev/api/v1"
____exports.SERVER_ADDRESS = "SERVER"
return ____exports
 end,
["cc.src.shared.error"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
---
-- @noSelfInFile
function ____exports.getErrorMessage(err)
    if type(err) == "string" then
        return err
    end
    if err and type(err) == "table" and err.message ~= nil then
        local msg = err.message
        if type(msg) == "string" then
            return msg
        end
    end
    return tostring(err)
end
return ____exports
 end,
["cc.src.shared.event"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
-- Lua Library inline imports
local function __TS__Class(self)
    local c = {prototype = {}}
    c.prototype.__index = c.prototype
    c.prototype.constructor = c
    return c
end

local function __TS__New(target, ...)
    local instance = setmetatable({}, target.prototype)
    instance:____constructor(...)
    return instance
end

local function __TS__ArrayIsArray(value)
    return type(value) == "table" and (value[1] ~= nil or next(value) == nil)
end

local function __TS__ArrayConcat(self, ...)
    local items = {...}
    local result = {}
    local len = 0
    for i = 1, #self do
        len = len + 1
        result[len] = self[i]
    end
    for i = 1, #items do
        local item = items[i]
        if __TS__ArrayIsArray(item) then
            for j = 1, #item do
                len = len + 1
                result[len] = item[j]
            end
        else
            len = len + 1
            result[len] = item
        end
    end
    return result
end

local function __TS__ArraySlice(self, first, last)
    local len = #self
    first = first or 0
    if first < 0 then
        first = len + first
        if first < 0 then
            first = 0
        end
    else
        if first > len then
            first = len
        end
    end
    last = last or len
    if last < 0 then
        last = len + last
        if last < 0 then
            last = 0
        end
    else
        if last > len then
            last = len
        end
    end
    local out = {}
    first = first + 1
    last = last + 1
    local n = 1
    while first < last do
        out[n] = self[first]
        first = first + 1
        n = n + 1
    end
    return out
end

local __TS__Symbol, Symbol
do
    local symbolMetatable = {__tostring = function(self)
        return ("Symbol(" .. (self.description or "")) .. ")"
    end}
    function __TS__Symbol(description)
        return setmetatable({description = description}, symbolMetatable)
    end
    Symbol = {
        asyncDispose = __TS__Symbol("Symbol.asyncDispose"),
        dispose = __TS__Symbol("Symbol.dispose"),
        iterator = __TS__Symbol("Symbol.iterator"),
        hasInstance = __TS__Symbol("Symbol.hasInstance"),
        species = __TS__Symbol("Symbol.species"),
        toStringTag = __TS__Symbol("Symbol.toStringTag")
    }
end

local function __TS__InstanceOf(obj, classTbl)
    if type(classTbl) ~= "table" then
        error("Right-hand side of 'instanceof' is not an object", 0)
    end
    if classTbl[Symbol.hasInstance] ~= nil then
        return not not classTbl[Symbol.hasInstance](classTbl, obj)
    end
    if type(obj) == "table" then
        local luaClass = obj.constructor
        while luaClass ~= nil do
            if luaClass == classTbl then
                return true
            end
            luaClass = luaClass.____super
        end
    end
    return false
end
-- End of Lua Library inline imports
local ____exports = {}
____exports.CharEvent = __TS__Class()
local CharEvent = ____exports.CharEvent
CharEvent.name = "CharEvent"
function CharEvent.prototype.____constructor(self)
    self.character = ""
end
function CharEvent.prototype.get_name(self)
    return "char"
end
function CharEvent.prototype.get_args(self)
    return {self.character}
end
function CharEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "char" then
        return nil
    end
    local ev = __TS__New(____exports.CharEvent)
    ev.character = args[2]
    return ev
end
____exports.KeyEvent = __TS__Class()
local KeyEvent = ____exports.KeyEvent
KeyEvent.name = "KeyEvent"
function KeyEvent.prototype.____constructor(self)
    self.key = 0
    self.isHeld = false
    self.isUp = false
end
function KeyEvent.prototype.get_name(self)
    return self.isUp and "key_up" or "key"
end
function KeyEvent.prototype.get_args(self)
    local ____self_key_1 = self.key
    local ____table_isUp_0
    if self.isUp then
        ____table_isUp_0 = nil
    else
        ____table_isUp_0 = self.isHeld
    end
    return {____self_key_1, ____table_isUp_0}
end
function KeyEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "key" and args[1] ~= "key_up" then
        return nil
    end
    local ev = __TS__New(____exports.KeyEvent)
    ev.key = args[2]
    ev.isUp = args[1] == "key_up"
    local ____ev_3 = ev
    local ____ev_isUp_2
    if ev.isUp then
        ____ev_isUp_2 = false
    else
        ____ev_isUp_2 = args[3]
    end
    ____ev_3.isHeld = ____ev_isUp_2
    return ev
end
____exports.PasteEvent = __TS__Class()
local PasteEvent = ____exports.PasteEvent
PasteEvent.name = "PasteEvent"
function PasteEvent.prototype.____constructor(self)
    self.text = ""
end
function PasteEvent.prototype.get_name(self)
    return "paste"
end
function PasteEvent.prototype.get_args(self)
    return {self.text}
end
function PasteEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "paste" then
        return nil
    end
    local ev = __TS__New(____exports.PasteEvent)
    ev.text = args[2]
    return ev
end
____exports.TimerEvent = __TS__Class()
local TimerEvent = ____exports.TimerEvent
TimerEvent.name = "TimerEvent"
function TimerEvent.prototype.____constructor(self)
    self.id = 0
    self.isAlarm = false
end
function TimerEvent.prototype.get_name(self)
    return self.isAlarm and "alarm" or "timer"
end
function TimerEvent.prototype.get_args(self)
    return {self.id}
end
function TimerEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "timer" and args[1] ~= "alarm" then
        return nil
    end
    local ev = __TS__New(____exports.TimerEvent)
    ev.id = args[2]
    ev.isAlarm = args[1] == "alarm"
    return ev
end
____exports.TaskCompleteEvent = __TS__Class()
local TaskCompleteEvent = ____exports.TaskCompleteEvent
TaskCompleteEvent.name = "TaskCompleteEvent"
function TaskCompleteEvent.prototype.____constructor(self)
    self.id = 0
    self.success = false
    self.error = nil
    self.params = {}
end
function TaskCompleteEvent.prototype.get_name(self)
    return "task_complete"
end
function TaskCompleteEvent.prototype.get_args(self)
    if self.success then
        return __TS__ArrayConcat({self.id, self.success}, self.params)
    else
        return {self.id, self.success, self.error}
    end
end
function TaskCompleteEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "task_complete" then
        return nil
    end
    local ev = __TS__New(____exports.TaskCompleteEvent)
    ev.id = args[2]
    ev.success = args[3]
    if ev.success then
        ev.error = nil
        ev.params = __TS__ArraySlice(args, 3)
    else
        ev.error = args[4]
        ev.params = {}
    end
    return ev
end
____exports.RedstoneEvent = __TS__Class()
local RedstoneEvent = ____exports.RedstoneEvent
RedstoneEvent.name = "RedstoneEvent"
function RedstoneEvent.prototype.____constructor(self)
end
function RedstoneEvent.prototype.get_name(self)
    return "redstone"
end
function RedstoneEvent.prototype.get_args(self)
    return {}
end
function RedstoneEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "redstone" then
        return nil
    end
    local ev = __TS__New(____exports.RedstoneEvent)
    return ev
end
____exports.TerminateEvent = __TS__Class()
local TerminateEvent = ____exports.TerminateEvent
TerminateEvent.name = "TerminateEvent"
function TerminateEvent.prototype.____constructor(self)
end
function TerminateEvent.prototype.get_name(self)
    return "terminate"
end
function TerminateEvent.prototype.get_args(self)
    return {}
end
function TerminateEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "terminate" then
        return nil
    end
    local ev = __TS__New(____exports.TerminateEvent)
    return ev
end
____exports.DiskEvent = __TS__Class()
local DiskEvent = ____exports.DiskEvent
DiskEvent.name = "DiskEvent"
function DiskEvent.prototype.____constructor(self)
    self.side = ""
    self.eject = false
end
function DiskEvent.prototype.get_name(self)
    return self.eject and "disk_eject" or "disk"
end
function DiskEvent.prototype.get_args(self)
    return {self.side}
end
function DiskEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "disk" and args[1] ~= "disk_eject" then
        return nil
    end
    local ev = __TS__New(____exports.DiskEvent)
    ev.side = args[2]
    ev.eject = args[1] == "disk_eject"
    return ev
end
____exports.PeripheralEvent = __TS__Class()
local PeripheralEvent = ____exports.PeripheralEvent
PeripheralEvent.name = "PeripheralEvent"
function PeripheralEvent.prototype.____constructor(self)
    self.side = ""
    self.detach = false
end
function PeripheralEvent.prototype.get_name(self)
    return self.detach and "peripheral_detach" or "peripheral"
end
function PeripheralEvent.prototype.get_args(self)
    return {self.side}
end
function PeripheralEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "peripheral" and args[1] ~= "peripheral_detach" then
        return nil
    end
    local ev = __TS__New(____exports.PeripheralEvent)
    ev.side = args[2]
    ev.detach = args[1] == "peripheral_detach"
    return ev
end
____exports.RednetMessageEvent = __TS__Class()
local RednetMessageEvent = ____exports.RednetMessageEvent
RednetMessageEvent.name = "RednetMessageEvent"
function RednetMessageEvent.prototype.____constructor(self)
    self.sender = 0
    self.protocol = nil
end
function RednetMessageEvent.prototype.get_name(self)
    return "rednet_message"
end
function RednetMessageEvent.prototype.get_args(self)
    return {self.sender, self.message, self.protocol}
end
function RednetMessageEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "rednet_message" then
        return nil
    end
    local ev = __TS__New(____exports.RednetMessageEvent)
    ev.sender = args[2]
    ev.message = args[3]
    ev.protocol = args[4]
    return ev
end
____exports.ModemMessageEvent = __TS__Class()
local ModemMessageEvent = ____exports.ModemMessageEvent
ModemMessageEvent.name = "ModemMessageEvent"
function ModemMessageEvent.prototype.____constructor(self)
    self.side = ""
    self.channel = 0
    self.replyChannel = 0
    self.distance = 0
end
function ModemMessageEvent.prototype.get_name(self)
    return "modem_message"
end
function ModemMessageEvent.prototype.get_args(self)
    return {
        self.side,
        self.channel,
        self.replyChannel,
        self.message,
        self.distance
    }
end
function ModemMessageEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "modem_message" then
        return nil
    end
    local ev = __TS__New(____exports.ModemMessageEvent)
    ev.side = args[2]
    ev.channel = args[3]
    ev.replyChannel = args[4]
    ev.message = args[5]
    ev.distance = args[6]
    return ev
end
____exports.HTTPEvent = __TS__Class()
local HTTPEvent = ____exports.HTTPEvent
HTTPEvent.name = "HTTPEvent"
function HTTPEvent.prototype.____constructor(self)
    self.url = ""
    self.handle = nil
    self.error = nil
end
function HTTPEvent.prototype.get_name(self)
    return self.error == nil and "http_success" or "http_failure"
end
function HTTPEvent.prototype.get_args(self)
    local ____self_url_6 = self.url
    local ____temp_4
    if self.error == nil then
        ____temp_4 = self.handle
    else
        ____temp_4 = self.error
    end
    local ____temp_5
    if self.error ~= nil then
        ____temp_5 = self.handle
    else
        ____temp_5 = nil
    end
    return {____self_url_6, ____temp_4, ____temp_5}
end
function HTTPEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "http_success" and args[1] ~= "http_failure" then
        return nil
    end
    local ev = __TS__New(____exports.HTTPEvent)
    ev.url = args[2]
    if args[1] == "http_success" then
        ev.error = nil
        ev.handle = args[3]
    else
        ev.error = args[3]
        if ev.error == nil then
            ev.error = ""
        end
        ev.handle = args[4]
    end
    return ev
end
____exports.WebSocketEvent = __TS__Class()
local WebSocketEvent = ____exports.WebSocketEvent
WebSocketEvent.name = "WebSocketEvent"
function WebSocketEvent.prototype.____constructor(self)
    self.handle = nil
    self.error = nil
end
function WebSocketEvent.prototype.get_name(self)
    return self.error == nil and "websocket_success" or "websocket_failure"
end
function WebSocketEvent.prototype.get_args(self)
    local ____temp_7
    if self.handle == nil then
        ____temp_7 = self.error
    else
        ____temp_7 = self.handle
    end
    return {____temp_7}
end
function WebSocketEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "websocket_success" and args[1] ~= "websocket_failure" then
        return nil
    end
    local ev = __TS__New(____exports.WebSocketEvent)
    if args[1] == "websocket_success" then
        ev.handle = args[2]
        ev.error = nil
    else
        ev.error = args[2]
        ev.handle = nil
    end
    return ev
end
____exports.MouseEventType = MouseEventType or ({})
____exports.MouseEventType.Click = 0
____exports.MouseEventType[____exports.MouseEventType.Click] = "Click"
____exports.MouseEventType.Up = 1
____exports.MouseEventType[____exports.MouseEventType.Up] = "Up"
____exports.MouseEventType.Scroll = 2
____exports.MouseEventType[____exports.MouseEventType.Scroll] = "Scroll"
____exports.MouseEventType.Drag = 3
____exports.MouseEventType[____exports.MouseEventType.Drag] = "Drag"
____exports.MouseEventType.Touch = 4
____exports.MouseEventType[____exports.MouseEventType.Touch] = "Touch"
____exports.MouseEventType.Move = 5
____exports.MouseEventType[____exports.MouseEventType.Move] = "Move"
____exports.MouseEvent = __TS__Class()
local MouseEvent = ____exports.MouseEvent
MouseEvent.name = "MouseEvent"
function MouseEvent.prototype.____constructor(self)
    self.button = 0
    self.x = 0
    self.y = 0
    self.side = nil
    self.type = ____exports.MouseEventType.Click
end
function MouseEvent.prototype.get_name(self)
    return ({
        [____exports.MouseEventType.Click] = "mouse_click",
        [____exports.MouseEventType.Up] = "mouse_up",
        [____exports.MouseEventType.Scroll] = "mouse_scroll",
        [____exports.MouseEventType.Drag] = "mouse_drag",
        [____exports.MouseEventType.Touch] = "monitor_touch",
        [____exports.MouseEventType.Move] = "mouse_move"
    })[self.type]
end
function MouseEvent.prototype.get_args(self)
    local ____temp_8
    if self.type == ____exports.MouseEventType.Touch then
        ____temp_8 = self.side
    else
        ____temp_8 = self.button
    end
    return {____temp_8, self.x, self.y}
end
function MouseEvent.init(self, args)
    if not (type(args[1]) == "string") then
        return nil
    end
    local ev = __TS__New(____exports.MouseEvent)
    local ____type = args[1]
    if ____type == "mouse_click" then
        ev.type = ____exports.MouseEventType.Click
        ev.button = args[2]
        ev.side = nil
    elseif ____type == "mouse_up" then
        ev.type = ____exports.MouseEventType.Up
        ev.button = args[2]
        ev.side = nil
    elseif ____type == "mouse_scroll" then
        ev.type = ____exports.MouseEventType.Scroll
        ev.button = args[2]
        ev.side = nil
    elseif ____type == "mouse_drag" then
        ev.type = ____exports.MouseEventType.Drag
        ev.button = args[2]
        ev.side = nil
    elseif ____type == "monitor_touch" then
        ev.type = ____exports.MouseEventType.Touch
        ev.button = 0
        ev.side = args[2]
    elseif ____type == "mouse_move" then
        ev.type = ____exports.MouseEventType.Move
        ev.button = args[2]
        ev.side = nil
    else
        return nil
    end
    ev.x = args[3]
    ev.y = args[4]
    return ev
end
____exports.ResizeEvent = __TS__Class()
local ResizeEvent = ____exports.ResizeEvent
ResizeEvent.name = "ResizeEvent"
function ResizeEvent.prototype.____constructor(self)
    self.side = nil
end
function ResizeEvent.prototype.get_name(self)
    return self.side == nil and "term_resize" or "monitor_resize"
end
function ResizeEvent.prototype.get_args(self)
    return {self.side}
end
function ResizeEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "term_resize" and args[1] ~= "monitor_resize" then
        return nil
    end
    local ev = __TS__New(____exports.ResizeEvent)
    if args[1] == "monitor_resize" then
        ev.side = args[2]
    else
        ev.side = nil
    end
    return ev
end
____exports.TurtleInventoryEvent = __TS__Class()
local TurtleInventoryEvent = ____exports.TurtleInventoryEvent
TurtleInventoryEvent.name = "TurtleInventoryEvent"
function TurtleInventoryEvent.prototype.____constructor(self)
end
function TurtleInventoryEvent.prototype.get_name(self)
    return "turtle_inventory"
end
function TurtleInventoryEvent.prototype.get_args(self)
    return {}
end
function TurtleInventoryEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "turtle_inventory" then
        return nil
    end
    local ev = __TS__New(____exports.TurtleInventoryEvent)
    return ev
end
local SpeakerAudioEmptyEvent = __TS__Class()
SpeakerAudioEmptyEvent.name = "SpeakerAudioEmptyEvent"
function SpeakerAudioEmptyEvent.prototype.____constructor(self)
    self.side = ""
end
function SpeakerAudioEmptyEvent.prototype.get_name(self)
    return "speaker_audio_empty"
end
function SpeakerAudioEmptyEvent.prototype.get_args(self)
    return {self.side}
end
function SpeakerAudioEmptyEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "speaker_audio_empty" then
        return nil
    end
    local ev
    ev.side = args[2]
    return ev
end
local ComputerCommandEvent = __TS__Class()
ComputerCommandEvent.name = "ComputerCommandEvent"
function ComputerCommandEvent.prototype.____constructor(self)
    self.args = {}
end
function ComputerCommandEvent.prototype.get_name(self)
    return "computer_command"
end
function ComputerCommandEvent.prototype.get_args(self)
    return self.args
end
function ComputerCommandEvent.init(self, args)
    if not (type(args[1]) == "string") or args[1] ~= "computer_command" then
        return nil
    end
    local ev
    ev.args = __TS__ArraySlice(args, 1)
    return ev
end
____exports.GenericEvent = __TS__Class()
local GenericEvent = ____exports.GenericEvent
GenericEvent.name = "GenericEvent"
function GenericEvent.prototype.____constructor(self)
    self.args = {}
end
function GenericEvent.prototype.get_name(self)
    return self.args[1]
end
function GenericEvent.prototype.get_args(self)
    return __TS__ArraySlice(self.args, 1)
end
function GenericEvent.init(self, args)
    local ev = __TS__New(____exports.GenericEvent)
    ev.args = args
    return ev
end
local eventInitializers = {
    ____exports.CharEvent.init,
    ____exports.KeyEvent.init,
    ____exports.PasteEvent.init,
    ____exports.TimerEvent.init,
    ____exports.TaskCompleteEvent.init,
    ____exports.RedstoneEvent.init,
    ____exports.TerminateEvent.init,
    ____exports.DiskEvent.init,
    ____exports.PeripheralEvent.init,
    ____exports.RednetMessageEvent.init,
    ____exports.ModemMessageEvent.init,
    ____exports.HTTPEvent.init,
    ____exports.WebSocketEvent.init,
    ____exports.MouseEvent.init,
    ____exports.ResizeEvent.init,
    ____exports.TurtleInventoryEvent.init,
    SpeakerAudioEmptyEvent.init,
    ComputerCommandEvent.init,
    ____exports.GenericEvent.init
}
function ____exports.pullEventRaw(self, filter)
    local args = table.pack(coroutine.yield(filter))
    for ____, init in ipairs(eventInitializers) do
        local ev = init(nil, args)
        if ev ~= nil then
            return ev
        end
    end
    return ____exports.GenericEvent:init(args)
end
function ____exports.pullEvent(self, filter)
    local ev = ____exports.pullEventRaw(nil, filter)
    if __TS__InstanceOf(ev, ____exports.TerminateEvent) then
        error("Terminated", 0)
    end
    return ev
end
function ____exports.pullEventRawAs(self, ____type, filter)
    local ev = ____exports.pullEventRaw(nil, filter)
    if __TS__InstanceOf(ev, ____type) then
        return ev
    else
        return nil
    end
end
function ____exports.pullEventAs(self, ____type, filter)
    local ev = ____exports.pullEvent(nil, filter)
    if __TS__InstanceOf(ev, ____type) then
        return ev
    else
        return nil
    end
end
return ____exports
 end,
["common.colors"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
____exports.ColorBlits = {
    white = "0",
    orange = "1",
    magenta = "2",
    lightBlue = "3",
    yellow = "4",
    lime = "5",
    pink = "6",
    gray = "7",
    lightGray = "8",
    cyan = "9",
    purple = "a",
    blue = "b",
    brown = "c",
    green = "d",
    red = "e",
    black = "f"
}
return ____exports
 end,
["common.prettyText"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
-- Lua Library inline imports
local __TS__Symbol, Symbol
do
    local symbolMetatable = {__tostring = function(self)
        return ("Symbol(" .. (self.description or "")) .. ")"
    end}
    function __TS__Symbol(description)
        return setmetatable({description = description}, symbolMetatable)
    end
    Symbol = {
        asyncDispose = __TS__Symbol("Symbol.asyncDispose"),
        dispose = __TS__Symbol("Symbol.dispose"),
        iterator = __TS__Symbol("Symbol.iterator"),
        hasInstance = __TS__Symbol("Symbol.hasInstance"),
        species = __TS__Symbol("Symbol.species"),
        toStringTag = __TS__Symbol("Symbol.toStringTag")
    }
end

local __TS__Iterator
do
    local function iteratorGeneratorStep(self)
        local co = self.____coroutine
        local status, value = coroutine.resume(co)
        if not status then
            error(value, 0)
        end
        if coroutine.status(co) == "dead" then
            return
        end
        return true, value
    end
    local function iteratorIteratorStep(self)
        local result = self:next()
        if result.done then
            return
        end
        return true, result.value
    end
    local function iteratorStringStep(self, index)
        index = index + 1
        if index > #self then
            return
        end
        return index, string.sub(self, index, index)
    end
    function __TS__Iterator(iterable)
        if type(iterable) == "string" then
            return iteratorStringStep, iterable, 0
        elseif iterable.____coroutine ~= nil then
            return iteratorGeneratorStep, iterable
        elseif iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            return iteratorIteratorStep, iterator
        else
            return ipairs(iterable)
        end
    end
end
-- End of Lua Library inline imports
local ____exports = {}
local ____colors = require("common.colors")
local ColorBlits = ____colors.ColorBlits
function ____exports.createBlitData(self, components, maxWidth)
    if maxWidth == nil then
        maxWidth = -1
    end
    local lines = {}
    local currentText = ""
    local currentTextColor = ""
    local currentBackgroundColor = ""
    local function pushLine()
        lines[#lines + 1] = {text = currentText, textColor = currentTextColor, backgroundColor = currentBackgroundColor}
        currentText = ""
        currentTextColor = ""
        currentBackgroundColor = ""
    end
    for ____, component in ipairs(components) do
        local textColorChar = component.textColor or ColorBlits.white
        local backgroundColorChar = component.backgroundColor or ColorBlits.black
        for ____, char in __TS__Iterator(component.text) do
            if char == "\n" then
                pushLine(nil)
            else
                if maxWidth > 0 and #currentText >= maxWidth then
                    pushLine(nil)
                end
                currentText = currentText .. char
                currentTextColor = currentTextColor .. textColorChar
                currentBackgroundColor = currentBackgroundColor .. backgroundColorChar
            end
        end
    end
    if #currentText > 0 or #lines > 0 then
        pushLine(nil)
    end
    return lines
end
return ____exports
 end,
["cc.src.shared.motd"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
function ____exports.displayMOTD(self, terminal, motdData)
    terminal.clear()
    local cursorY = 1
    for ____, line in ipairs(motdData) do
        terminal.setCursorPos(1, cursorY)
        terminal.blit(line.text, line.textColor, line.backgroundColor)
        cursorY = cursorY + 1
    end
end
return ____exports
 end,
["cc.src.shared.term"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
-- Lua Library inline imports
local function __TS__StringAccess(self, index)
    if index >= 0 and index < #self then
        return string.sub(self, index + 1, index + 1)
    end
end

local function __TS__StringSubstring(self, start, ____end)
    if ____end ~= ____end then
        ____end = 0
    end
    if ____end ~= nil and start > ____end then
        start, ____end = ____end, start
    end
    if start >= 0 then
        start = start + 1
    else
        start = 1
    end
    if ____end ~= nil and ____end < 0 then
        ____end = 0
    end
    return string.sub(self, start, ____end)
end
-- End of Lua Library inline imports
local ____exports = {}
local function splitLines(self, text)
    local lines = {}
    local currentLine = ""
    do
        local i = 0
        while i < #text do
            do
                local __continue3
                repeat
                    local char = __TS__StringAccess(text, i)
                    if char == "\r" then
                        __continue3 = true
                        break
                    end
                    if char == "\n" then
                        lines[#lines + 1] = currentLine
                        currentLine = ""
                    else
                        currentLine = currentLine .. char
                    end
                    __continue3 = true
                until true
                if not __continue3 then
                    break
                end
            end
            i = i + 1
        end
    end
    lines[#lines + 1] = currentLine
    return lines
end
local function findLastSpace(self, text, maxIndex)
    local limit = math.min(maxIndex, #text - 1)
    do
        local i = limit
        while i >= 0 do
            if __TS__StringAccess(text, i) == " " then
                return i
            end
            i = i - 1
        end
    end
    return -1
end
--- Writes text to a terminal, supporting newlines ('\n'), automatic line wrapping,
-- and automatic terminal scrolling as needed.
-- 
-- @param termOrText Terminal instance or text string if using default terminal.
-- @param textOrOptions Text string or options if using default terminal.
-- @param options Optional configuration for wrapping.
function ____exports.write(self, termOrText, textOrOptions, options)
    local terminal
    local text
    local opts
    if type(termOrText) == "string" then
        terminal = term
        text = termOrText
        opts = textOrOptions
    else
        terminal = termOrText or term
        local ____temp_0
        if type(textOrOptions) == "string" then
            ____temp_0 = textOrOptions
        else
            ____temp_0 = ""
        end
        text = ____temp_0
        opts = options
    end
    if not terminal or not text then
        return
    end
    local ____temp_3 = opts and opts.wordWrap
    if ____temp_3 == nil then
        ____temp_3 = true
    end
    local wordWrap = ____temp_3
    local width, height = terminal.getSize()
    local x, y = terminal.getCursorPos()
    local paragraphs = splitLines(nil, text)
    do
        local pIndex = 0
        while pIndex < #paragraphs do
            if pIndex > 0 then
                x = 1
                y = y + 1
                if y > height then
                    terminal.scroll(1)
                    y = height
                end
                terminal.setCursorPos(x, y)
            end
            local paragraph = paragraphs[pIndex + 1]
            while #paragraph > 0 do
                if x > width then
                    x = 1
                    y = y + 1
                    if y > height then
                        terminal.scroll(1)
                        y = height
                    end
                    terminal.setCursorPos(x, y)
                end
                local spaceRemaining = width - x + 1
                if #paragraph <= spaceRemaining then
                    terminal.setCursorPos(x, y)
                    terminal.write(paragraph)
                    x = x + #paragraph
                    paragraph = ""
                else
                    local chunkLength = spaceRemaining
                    if wordWrap and spaceRemaining < width then
                        local lastSpace = findLastSpace(nil, paragraph, spaceRemaining)
                        if lastSpace > 0 then
                            chunkLength = lastSpace
                        end
                    end
                    local chunk = __TS__StringSubstring(paragraph, 0, chunkLength)
                    terminal.setCursorPos(x, y)
                    terminal.write(chunk)
                    if wordWrap and chunkLength < #paragraph and __TS__StringAccess(paragraph, chunkLength) == " " then
                        paragraph = __TS__StringSubstring(paragraph, chunkLength + 1)
                    else
                        paragraph = __TS__StringSubstring(paragraph, chunkLength)
                    end
                    x = 1
                    y = y + 1
                    if y > height then
                        terminal.scroll(1)
                        y = height
                    end
                    terminal.setCursorPos(x, y)
                end
            end
            pIndex = pIndex + 1
        end
    end
    terminal.setCursorPos(x, y)
end
--- Writes text to a terminal followed by a newline, supporting automatic wrapping and scrolling.
function ____exports.writeLine(self, termOrText, textOrOptions, options)
    if type(termOrText) == "string" then
        ____exports.write(nil, term, termOrText .. "\n", textOrOptions)
    else
        local ____exports_write_6 = ____exports.write
        local ____termOrText_5 = termOrText
        local ____temp_4
        if type(textOrOptions) == "string" then
            ____temp_4 = textOrOptions
        else
            ____temp_4 = ""
        end
        ____exports_write_6(nil, ____termOrText_5, ____temp_4 .. "\n", options)
    end
end
return ____exports
 end,
["common.autostart"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
return ____exports
 end,
["common.chat"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
return ____exports
 end,
["common.currency"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
return ____exports
 end,
["common.pairing"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
return ____exports
 end,
["common.sync"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
return ____exports
 end,
}
return require("cc.src.scripts.protocol.main", ...)
