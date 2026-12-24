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
["cc.src.scripts.crypto.main"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
-- Lua Library inline imports
local function __TS__StringCharCodeAt(self, index)
    if index ~= index then
        index = 0
    end
    if index < 0 then
        return 0 / 0
    end
    return string.byte(self, index + 1) or 0 / 0
end

local function __TS__ArrayPush(self, ...)
    local items = {...}
    local len = #self
    for i = 1, #items do
        len = len + 1
        self[len] = items[i]
    end
    return len
end

local function __TS__StringAccess(self, index)
    if index >= 0 and index < #self then
        return string.sub(self, index + 1, index + 1)
    end
end

local __TS__MathModf = math.modf

local __TS__NumberToString
do
    local radixChars = "0123456789abcdefghijklmnopqrstuvwxyz"
    function __TS__NumberToString(self, radix)
        if radix == nil or radix == 10 or self == math.huge or self == -math.huge or self ~= self then
            return tostring(self)
        end
        radix = math.floor(radix)
        if radix < 2 or radix > 36 then
            error("toString() radix argument must be between 2 and 36", 0)
        end
        local integer, fraction = __TS__MathModf(math.abs(self))
        local result = ""
        if radix == 8 then
            result = string.format("%o", integer)
        elseif radix == 16 then
            result = string.format("%x", integer)
        else
            repeat
                do
                    result = __TS__StringAccess(radixChars, integer % radix) .. result
                    integer = math.floor(integer / radix)
                end
            until not (integer ~= 0)
        end
        if fraction ~= 0 then
            result = result .. "."
            local delta = 1e-16
            repeat
                do
                    fraction = fraction * radix
                    delta = delta * radix
                    local digit = math.floor(fraction)
                    result = result .. __TS__StringAccess(radixChars, digit)
                    fraction = fraction - digit
                end
            until not (fraction >= delta)
        end
        if self < 0 then
            result = "-" .. result
        end
        return result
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

local __TS__Match = string.match

local __TS__ParseInt
do
    local parseIntBasePattern = "0123456789aAbBcCdDeEfFgGhHiIjJkKlLmMnNoOpPqQrRsStTvVwWxXyYzZ"
    function __TS__ParseInt(numberString, base)
        if base == nil then
            base = 10
            local hexMatch = __TS__Match(numberString, "^%s*-?0[xX]")
            if hexMatch ~= nil then
                base = 16
                numberString = (__TS__Match(hexMatch, "-")) and "-" .. __TS__StringSubstring(numberString, #hexMatch) or __TS__StringSubstring(numberString, #hexMatch)
            end
        end
        if base < 2 or base > 36 then
            return 0 / 0
        end
        local allowedDigits = base <= 10 and __TS__StringSubstring(parseIntBasePattern, 0, base) or __TS__StringSubstring(parseIntBasePattern, 0, 10 + 2 * (base - 10))
        local pattern = ("^%s*(-?[" .. allowedDigits) .. "]*)"
        local number = tonumber((__TS__Match(numberString, pattern)), base)
        if number == nil then
            return 0 / 0
        end
        if number >= 0 then
            return math.floor(number)
        else
            return math.ceil(number)
        end
    end
end

local function __TS__Number(value)
    local valueType = type(value)
    if valueType == "number" then
        return value
    elseif valueType == "string" then
        local numberValue = tonumber(value)
        if numberValue then
            return numberValue
        end
        if value == "Infinity" then
            return math.huge
        end
        if value == "-Infinity" then
            return -math.huge
        end
        local stringWithoutSpaces = string.gsub(value, "%s", "")
        if stringWithoutSpaces == "" then
            return 0
        end
        return 0 / 0
    elseif valueType == "boolean" then
        return value and 1 or 0
    else
        return 0 / 0
    end
end

local function __TS__NumberIsNaN(value)
    return value ~= value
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

local function __TS__Class(self)
    local c = {prototype = {}}
    c.prototype.__index = c.prototype
    c.prototype.constructor = c
    return c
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
local compress, BLAKE2S_IV, SIGMA
--- Rotate right (32-bit unsigned)
function ____exports.rotr32(x, n)
    return bit32.rshift(
        bit32.bor(
            bit32.rshift(x, n),
            bit32.lshift(x, 32 - n)
        ),
        0
    )
end
function compress(ctx, block, counter, isLast)
    local v = {}
    local m = {}
    do
        local i = 0
        while i < 8 do
            v[i + 1] = ctx[i + 1]
            i = i + 1
        end
    end
    do
        local i = 0
        while i < 8 do
            v[i + 8 + 1] = BLAKE2S_IV[i + 1]
            i = i + 1
        end
    end
    v[13] = bit32.bxor(
        v[13],
        bit32.band(counter, 4294967295)
    )
    v[14] = bit32.bxor(
        v[14],
        bit32.band(counter / 4294967296, 4294967295)
    )
    if isLast then
        v[15] = bit32.bxor(v[15], 4294967295)
    end
    do
        local i = 0
        while i < 16 do
            m[i + 1] = bit32.rshift(
                bit32.bor(
                    bit32.bor(
                        bit32.bor(
                            block[i * 4 + 1],
                            bit32.lshift(block[i * 4 + 1 + 1], 8)
                        ),
                        bit32.lshift(block[i * 4 + 2 + 1], 16)
                    ),
                    bit32.lshift(block[i * 4 + 3 + 1], 24)
                ),
                0
            )
            i = i + 1
        end
    end
    local function g(a, b, c, d, x, y)
        v[a + 1] = bit32.rshift(v[a + 1] + v[b + 1] + x, 0)
        v[d + 1] = ____exports.rotr32(
            bit32.bxor(v[d + 1], v[a + 1]),
            16
        )
        v[c + 1] = bit32.rshift(v[c + 1] + v[d + 1], 0)
        v[b + 1] = ____exports.rotr32(
            bit32.bxor(v[b + 1], v[c + 1]),
            12
        )
        v[a + 1] = bit32.rshift(v[a + 1] + v[b + 1] + y, 0)
        v[d + 1] = ____exports.rotr32(
            bit32.bxor(v[d + 1], v[a + 1]),
            8
        )
        v[c + 1] = bit32.rshift(v[c + 1] + v[d + 1], 0)
        v[b + 1] = ____exports.rotr32(
            bit32.bxor(v[b + 1], v[c + 1]),
            7
        )
    end
    do
        local i = 0
        while i < 10 do
            local s = SIGMA[i + 1]
            g(
                0,
                4,
                8,
                12,
                m[s[1] + 1],
                m[s[2] + 1]
            )
            g(
                1,
                5,
                9,
                13,
                m[s[3] + 1],
                m[s[4] + 1]
            )
            g(
                2,
                6,
                10,
                14,
                m[s[5] + 1],
                m[s[6] + 1]
            )
            g(
                3,
                7,
                11,
                15,
                m[s[7] + 1],
                m[s[8] + 1]
            )
            g(
                0,
                5,
                10,
                15,
                m[s[9] + 1],
                m[s[10] + 1]
            )
            g(
                1,
                6,
                11,
                12,
                m[s[11] + 1],
                m[s[12] + 1]
            )
            g(
                2,
                7,
                8,
                13,
                m[s[13] + 1],
                m[s[14] + 1]
            )
            g(
                3,
                4,
                9,
                14,
                m[s[15] + 1],
                m[s[16] + 1]
            )
            i = i + 1
        end
    end
    do
        local i = 0
        while i < 8 do
            ctx[i + 1] = bit32.rshift(
                bit32.bxor(
                    bit32.bxor(ctx[i + 1], v[i + 1]),
                    v[i + 8 + 1]
                ),
                0
            )
            i = i + 1
        end
    end
end
--- Standard key, IV, salt, and digest byte lengths
____exports.SPECK_KEY_BYTES = 16
____exports.SPECK_IV_BYTES = 8
____exports.SALT_BYTES = 16
____exports.BLAKE2S_DIGEST_BYTES = 32
____exports.DEFAULT_KEY_DERIVATION_ROUNDS = 500
--- Rotate left (32-bit unsigned)
function ____exports.rotl32(x, n)
    return bit32.rshift(
        bit32.bor(
            bit32.lshift(x, n),
            bit32.rshift(x, 32 - n)
        ),
        0
    )
end
--- Converts a UTF-8 string into an array of byte values (0-255)
function ____exports.stringToBytes(str)
    local bytes = {}
    do
        local i = 0
        while i < #str do
            local code = __TS__StringCharCodeAt(str, i)
            if code < 128 then
                bytes[#bytes + 1] = code
            elseif code < 2048 then
                __TS__ArrayPush(
                    bytes,
                    bit32.bor(
                        192,
                        bit32.arshift(code, 6)
                    ),
                    bit32.bor(
                        128,
                        bit32.band(code, 63)
                    )
                )
            else
                __TS__ArrayPush(
                    bytes,
                    bit32.bor(
                        224,
                        bit32.arshift(code, 12)
                    ),
                    bit32.bor(
                        128,
                        bit32.band(
                            bit32.arshift(code, 6),
                            63
                        )
                    ),
                    bit32.bor(
                        128,
                        bit32.band(code, 63)
                    )
                )
            end
            i = i + 1
        end
    end
    return bytes
end
--- Converts an array of byte values (0-255) into a UTF-8 string
function ____exports.bytesToString(bytes)
    local str = ""
    local i = 0
    while i < #bytes do
        local ____bytes_1 = bytes
        local ____i_0 = i
        i = ____i_0 + 1
        local b = ____bytes_1[____i_0 + 1]
        if b < 128 then
            str = str .. string.char(b)
        elseif b < 224 then
            local ____bit32_lshift_result_4 = bit32.lshift(
                bit32.band(b, 31),
                6
            )
            local ____bytes_3 = bytes
            local ____i_2 = i
            i = ____i_2 + 1
            str = str .. string.char(bit32.bor(
                ____bit32_lshift_result_4,
                bit32.band(____bytes_3[____i_2 + 1], 63)
            ))
        else
            local ____bit32_lshift_result_7 = bit32.lshift(
                bit32.band(b, 15),
                12
            )
            local ____bytes_6 = bytes
            local ____i_5 = i
            i = ____i_5 + 1
            local ____bit32_bor_result_10 = bit32.bor(
                ____bit32_lshift_result_7,
                bit32.lshift(
                    bit32.band(____bytes_6[____i_5 + 1], 63),
                    6
                )
            )
            local ____bytes_9 = bytes
            local ____i_8 = i
            i = ____i_8 + 1
            str = str .. string.char(bit32.bor(
                ____bit32_bor_result_10,
                bit32.band(____bytes_9[____i_8 + 1], 63)
            ))
        end
    end
    return str
end
--- Converts byte array to Hex string
function ____exports.bytesToHex(bytes)
    local hex = ""
    do
        local i = 0
        while i < #bytes do
            local h = __TS__NumberToString(bytes[i + 1], 16)
            local ____temp_11
            if #h == 1 then
                ____temp_11 = "0" .. h
            else
                ____temp_11 = h
            end
            hex = hex .. ____temp_11
            i = i + 1
        end
    end
    return hex
end
--- Converts Hex string to byte array
function ____exports.hexToBytes(hex)
    local bytes = {}
    do
        local i = 0
        while i < #hex do
            local val = __TS__ParseInt(
                __TS__StringSubstring(hex, i, i + 2),
                16
            )
            bytes[#bytes + 1] = __TS__NumberIsNaN(__TS__Number(val)) and 0 or val
            i = i + 2
        end
    end
    return bytes
end
--- Compares two strings in constant time to prevent timing attacks
function ____exports.constantTimeCompare(a, b)
    if #a ~= #b then
        return false
    end
    local result = 0
    do
        local i = 0
        while i < #a do
            result = bit32.bor(
                result,
                bit32.bxor(
                    __TS__StringCharCodeAt(a, i),
                    __TS__StringCharCodeAt(b, i)
                )
            )
            i = i + 1
        end
    end
    return result == 0
end
--- Generates pseudo-random hex string of specified byte length.
-- The output is predictable. Use it for nonces, IVs and salts, but never for keys.
function ____exports.generateRandomHex(byteCount)
    local bytes = {}
    do
        local i = 0
        while i < byteCount do
            bytes[#bytes + 1] = math.floor(math.random() * 256)
            i = i + 1
        end
    end
    return ____exports.bytesToHex(bytes)
end
--- Generates a 128-bit (16-byte) hex key in the format used by SPECK-64/128.
-- This key is not secure, because it comes from a predictable generator.
function ____exports.generateKey()
    return ____exports.generateRandomHex(____exports.SPECK_KEY_BYTES)
end
--- Generates a 64-bit (8-byte) random hex IV suitable for SPECK-64/128 CTR
function ____exports.generateIV()
    return ____exports.generateRandomHex(____exports.SPECK_IV_BYTES)
end
--- Generates a 128-bit (16-byte) random hex salt
function ____exports.generateSalt()
    return ____exports.generateRandomHex(____exports.SALT_BYTES)
end
--- SPECK-64/128 key expansion algorithm.
-- Takes 128-bit key (4 x 32-bit words) and yields 27 round keys.
function ____exports.speckExpandKey(k)
    local roundKeys = {}
    local l0 = k[2]
    local l1 = k[3]
    local l2 = k[4]
    roundKeys[1] = k[1]
    do
        local i = 0
        while i < 26 do
            local lNext = bit32.bxor(
                bit32.rshift(
                    ____exports.rotr32(l0, 8) + roundKeys[i + 1],
                    0
                ),
                i
            )
            roundKeys[i + 1 + 1] = bit32.rshift(
                bit32.bxor(
                    ____exports.rotl32(roundKeys[i + 1], 3),
                    lNext
                ),
                0
            )
            l0 = l1
            l1 = l2
            l2 = lNext
            i = i + 1
        end
    end
    return roundKeys
end
--- Encrypts a single 64-bit block (two 32-bit words x, y) using SPECK-64/128
function ____exports.speckEncryptBlock(x, y, rk)
    do
        local i = 0
        while i < 27 do
            x = bit32.bxor(
                bit32.rshift(
                    ____exports.rotr32(x, 8) + y,
                    0
                ),
                rk[i + 1]
            )
            y = bit32.bxor(
                ____exports.rotl32(y, 3),
                x
            )
            i = i + 1
        end
    end
    return {
        bit32.rshift(x, 0),
        bit32.rshift(y, 0)
    }
end
--- SPECK-64/128 Counter (CTR) Mode Cipher.
-- Encrypts/Decrypts arbitrary data using 128-bit key and 64-bit IV.
function ____exports.speckCTR(dataBytes, keyHex, ivHex)
    local keyBytes = ____exports.hexToBytes(keyHex)
    local ivBytes = ____exports.hexToBytes(ivHex)
    if #keyBytes ~= ____exports.SPECK_KEY_BYTES then
        error(
            __TS__New(Error, "SPECK-64/128 requires a 128-bit (16 byte) key."),
            0
        )
    end
    if #ivBytes ~= ____exports.SPECK_IV_BYTES then
        error(
            __TS__New(Error, "SPECK-64/128 CTR requires an 8-byte IV."),
            0
        )
    end
    local k = {
        bit32.rshift(
            bit32.bor(
                bit32.bor(
                    bit32.bor(
                        keyBytes[1],
                        bit32.lshift(keyBytes[2], 8)
                    ),
                    bit32.lshift(keyBytes[3], 16)
                ),
                bit32.lshift(keyBytes[4], 24)
            ),
            0
        ),
        bit32.rshift(
            bit32.bor(
                bit32.bor(
                    bit32.bor(
                        keyBytes[5],
                        bit32.lshift(keyBytes[6], 8)
                    ),
                    bit32.lshift(keyBytes[7], 16)
                ),
                bit32.lshift(keyBytes[8], 24)
            ),
            0
        ),
        bit32.rshift(
            bit32.bor(
                bit32.bor(
                    bit32.bor(
                        keyBytes[9],
                        bit32.lshift(keyBytes[10], 8)
                    ),
                    bit32.lshift(keyBytes[11], 16)
                ),
                bit32.lshift(keyBytes[12], 24)
            ),
            0
        ),
        bit32.rshift(
            bit32.bor(
                bit32.bor(
                    bit32.bor(
                        keyBytes[13],
                        bit32.lshift(keyBytes[14], 8)
                    ),
                    bit32.lshift(keyBytes[15], 16)
                ),
                bit32.lshift(keyBytes[16], 24)
            ),
            0
        )
    }
    local roundKeys = ____exports.speckExpandKey(k)
    local counterHi = bit32.rshift(
        bit32.bor(
            bit32.bor(
                bit32.bor(
                    ivBytes[1],
                    bit32.lshift(ivBytes[2], 8)
                ),
                bit32.lshift(ivBytes[3], 16)
            ),
            bit32.lshift(ivBytes[4], 24)
        ),
        0
    )
    local counterLo = bit32.rshift(
        bit32.bor(
            bit32.bor(
                bit32.bor(
                    ivBytes[5],
                    bit32.lshift(ivBytes[6], 8)
                ),
                bit32.lshift(ivBytes[7], 16)
            ),
            bit32.lshift(ivBytes[8], 24)
        ),
        0
    )
    local result = {}
    do
        local i = 0
        while i < #dataBytes do
            local ksHi, ksLo = table.unpack(____exports.speckEncryptBlock(counterHi, counterLo, roundKeys))
            local keystream = {
                bit32.band(ksHi, 255),
                bit32.band(
                    bit32.arshift(ksHi, 8),
                    255
                ),
                bit32.band(
                    bit32.arshift(ksHi, 16),
                    255
                ),
                bit32.band(
                    bit32.arshift(ksHi, 24),
                    255
                ),
                bit32.band(ksLo, 255),
                bit32.band(
                    bit32.arshift(ksLo, 8),
                    255
                ),
                bit32.band(
                    bit32.arshift(ksLo, 16),
                    255
                ),
                bit32.band(
                    bit32.arshift(ksLo, 24),
                    255
                )
            }
            do
                local j = 0
                while j < 8 and i + j < #dataBytes do
                    result[i + j + 1] = bit32.bxor(dataBytes[i + j + 1], keystream[j + 1])
                    j = j + 1
                end
            end
            counterLo = bit32.rshift(counterLo + 1, 0)
            if counterLo == 0 then
                counterHi = bit32.rshift(counterHi + 1, 0)
            end
            i = i + 8
        end
    end
    return result
end
BLAKE2S_IV = {
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
}
SIGMA = {
    {
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15
    },
    {
        14,
        10,
        4,
        8,
        9,
        15,
        13,
        6,
        1,
        12,
        0,
        2,
        11,
        7,
        5,
        3
    },
    {
        11,
        8,
        12,
        0,
        5,
        2,
        15,
        13,
        10,
        14,
        3,
        6,
        7,
        1,
        9,
        4
    },
    {
        7,
        9,
        3,
        1,
        13,
        12,
        11,
        14,
        2,
        6,
        5,
        10,
        4,
        0,
        15,
        8
    },
    {
        9,
        0,
        5,
        7,
        2,
        4,
        10,
        15,
        14,
        1,
        11,
        12,
        6,
        8,
        3,
        13
    },
    {
        2,
        12,
        6,
        10,
        0,
        11,
        8,
        3,
        4,
        13,
        7,
        5,
        15,
        14,
        1,
        9
    },
    {
        12,
        5,
        1,
        15,
        14,
        13,
        4,
        10,
        0,
        7,
        6,
        3,
        9,
        2,
        8,
        11
    },
    {
        13,
        11,
        7,
        14,
        12,
        1,
        3,
        9,
        5,
        0,
        15,
        4,
        8,
        6,
        2,
        10
    },
    {
        6,
        15,
        14,
        9,
        11,
        3,
        0,
        8,
        12,
        2,
        13,
        7,
        1,
        4,
        10,
        5
    },
    {
        10,
        2,
        8,
        4,
        7,
        6,
        1,
        5,
        15,
        11,
        9,
        14,
        3,
        12,
        13,
        0
    }
}
local function createZeroArray(length)
    local arr = {}
    do
        local i = 0
        while i < length do
            arr[i + 1] = 0
            i = i + 1
        end
    end
    return arr
end
--- Computes BLAKE2s-256 hash or keyed MAC over arbitrary input
function ____exports.blake2s(inputStrOrBytes, keyHex)
    local ____temp_12
    if type(inputStrOrBytes) == "string" then
        ____temp_12 = ____exports.stringToBytes(inputStrOrBytes)
    else
        ____temp_12 = inputStrOrBytes
    end
    local bytes = ____temp_12
    local ____keyHex_13
    if keyHex then
        ____keyHex_13 = ____exports.hexToBytes(keyHex)
    else
        ____keyHex_13 = {}
    end
    local keyBytes = ____keyHex_13
    local h = {table.unpack(BLAKE2S_IV)}
    h[1] = bit32.bxor(
        h[1],
        bit32.bxor(
            bit32.bxor(
                16842752,
                bit32.lshift(#keyBytes, 8)
            ),
            32
        )
    )
    local block = createZeroArray(64)
    local offset = 0
    local byteCount = 0
    if #keyBytes > 0 then
        do
            local i = 0
            while i < #keyBytes do
                block[i + 1] = keyBytes[i + 1]
                i = i + 1
            end
        end
        byteCount = byteCount + 64
        compress(h, block, byteCount, false)
    end
    while offset < #bytes do
        local chunkLen = math.min(64, #bytes - offset)
        block = createZeroArray(64)
        do
            local i = 0
            while i < chunkLen do
                block[i + 1] = bytes[offset + i + 1]
                i = i + 1
            end
        end
        offset = offset + chunkLen
        byteCount = byteCount + chunkLen
        local isLast = offset >= #bytes
        compress(h, block, byteCount, isLast)
    end
    local outBytes = {}
    do
        local i = 0
        while i < 8 do
            __TS__ArrayPush(
                outBytes,
                bit32.band(h[i + 1], 255),
                bit32.band(
                    bit32.arshift(h[i + 1], 8),
                    255
                ),
                bit32.band(
                    bit32.arshift(h[i + 1], 16),
                    255
                ),
                bit32.band(
                    bit32.arshift(h[i + 1], 24),
                    255
                )
            )
            i = i + 1
        end
    end
    return ____exports.bytesToHex(outBytes)
end
--- Derives a 128-bit Key Encryption Key (KEK) from a passphrase and salt.
-- Performs iterated BLAKE2s passes to slow down offline password cracking attempts.
function ____exports.deriveKey(passphrase, saltHex, rounds)
    if rounds == nil then
        rounds = ____exports.DEFAULT_KEY_DERIVATION_ROUNDS
    end
    local hash = ____exports.blake2s(passphrase .. saltHex)
    do
        local i = 0
        while i < rounds do
            hash = ____exports.blake2s(hash .. saltHex)
            i = i + 1
        end
    end
    return __TS__StringSubstring(hash, 0, 32)
end
--- Encrypts a text string with SPECK-64/128 CTR and returns a Hex string
function ____exports.encryptText(plaintext, keyHex, ivHex)
    local plainBytes = ____exports.stringToBytes(plaintext)
    local cipherBytes = ____exports.speckCTR(plainBytes, keyHex, ivHex)
    return ____exports.bytesToHex(cipherBytes)
end
--- Decrypts a Hex ciphertext string with SPECK-64/128 CTR and returns text
function ____exports.decryptText(ciphertextHex, keyHex, ivHex)
    local cipherBytes = ____exports.hexToBytes(ciphertextHex)
    local plainBytes = ____exports.speckCTR(cipherBytes, keyHex, ivHex)
    return ____exports.bytesToString(plainBytes)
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
return require("cc.src.scripts.crypto.main", ...)
