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
["cc.src.scripts.client.session"] = function(...) 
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
-- End of Lua Library inline imports
local ____exports = {}
____exports.SessionManager = __TS__Class()
local SessionManager = ____exports.SessionManager
SessionManager.name = "SessionManager"
function SessionManager.prototype.____constructor(self)
    self.sessions = __TS__New(Map)
    self.latestTickets = __TS__New(Map)
end
function SessionManager.prototype.setSessionKey(self, peerId, sessionKey, ttlMs)
    local ____ttlMs_0
    if ttlMs then
        ____ttlMs_0 = os.epoch("utc") + ttlMs
    else
        ____ttlMs_0 = nil
    end
    local expiresAt = ____ttlMs_0
    self.sessions:set(peerId, {sessionKey = sessionKey, expiresAt = expiresAt})
end
function SessionManager.prototype.setSessionFromTicket(self, peerId, sessionKey, issuedAt, ttlMs)
    local now = os.epoch("utc")
    self.latestTickets:forEach(function(____, ticket, id)
        if now >= ticket.expiresAt then
            self.latestTickets:delete(id)
        end
    end)
    local expiresAt = issuedAt + ttlMs
    local latest = self.latestTickets:get(peerId)
    if now >= expiresAt or latest and issuedAt <= latest.issuedAt then
        return false
    end
    self.latestTickets:set(peerId, {issuedAt = issuedAt, expiresAt = expiresAt})
    self.sessions:set(peerId, {sessionKey = sessionKey, expiresAt = expiresAt})
    return true
end
function SessionManager.prototype.getSessionKey(self, peerId)
    local entry = self.sessions:get(peerId)
    if not entry then
        return nil
    end
    if entry.expiresAt and os.epoch("utc") >= entry.expiresAt then
        self.sessions:delete(peerId)
        return nil
    end
    return entry.sessionKey
end
function SessionManager.prototype.hasSession(self, peerId)
    return self:getSessionKey(peerId) ~= nil
end
function SessionManager.prototype.isExpired(self, peerId)
    local entry = self.sessions:get(peerId)
    if not entry then
        return true
    end
    return entry.expiresAt ~= nil and os.epoch("utc") >= entry.expiresAt
end
function SessionManager.prototype.removeSession(self, peerId)
    self.sessions:delete(peerId)
end
return ____exports
 end,
["common.currency"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
return ____exports
 end,
["common.autostart"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
return ____exports
 end,
["cc.src.shared.const"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
____exports.SERVER_URL = "https://5a89f6b2cd-282bf7.k.hackclub.dev/api/v1"
____exports.SERVER_ADDRESS = "SERVER"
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
["common.pairing"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
local ____exports = {}
return ____exports
 end,
["cc.src.scripts.client.config"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
-- Lua Library inline imports
local function __TS__ObjectAssign(target, ...)
    local sources = {...}
    for i = 1, #sources do
        local source = sources[i]
        for key in pairs(source) do
            target[key] = source[key]
        end
    end
    return target
end

local function __TS__StringTrim(self)
    local result = string.gsub(self, "^[%s ﻿]*(.-)[%s ﻿]*$", "%1")
    return result
end
-- End of Lua Library inline imports
local ____exports = {}
local crypto = require("crypto")
local ____const = require("cc.src.shared.const")
local SERVER_ADDRESS = ____const.SERVER_ADDRESS
local SERVER_URL = ____const.SERVER_URL
local ____term = require("cc.src.shared.term")
local write = ____term.write
local writeLine = ____term.writeLine
____exports.REGISTRATION_SITE = "https://blockchain.hackclub.com/computers"
local POLL_INTERVAL_SECONDS = 2
function ____exports.hasConfig()
    return fs.exists("/config.json")
end
function ____exports.loadConfig()
    if not fs.exists("/config.json") then
        return nil
    end
    local file, reason = fs.open("/config.json", "r")
    if not file then
        error("Failed to open config file: " .. tostring(reason))
    end
    local data = file.readAll()
    file.close()
    return textutils.unserialiseJSON(data)
end
function ____exports.saveConfig(config)
    local file, reason = fs.open("/config.json", "w")
    if not file then
        error("Failed to open config file: " .. tostring(reason))
    end
    file.write(textutils.serialiseJSON(config))
    file.close()
end
local function authenticate(terminal, mode)
    if mode == nil then
        mode = "unlock"
    end
    local target = terminal or term
    target.clear()
    target.setCursorPos(1, 1)
    if mode == "create" then
        write(nil, target, "Create Local Password\nChoose a password to encrypt your stored key on this computer.\nPassword: ")
    else
        write(nil, target, "Authentication\nA password is necessary to read your stored key.\nWarning: Only enter your password if you trust this program.\n(Enter a blank password to cancel)\nPassword: ")
    end
    return read("*")
end
function ____exports.getRuntimeConfig(terminal, password)
    local storedConfig = ____exports.loadConfig()
    if not storedConfig then
        return nil
    end
    local ____temp_0
    if password ~= nil then
        ____temp_0 = password
    else
        ____temp_0 = authenticate(terminal, "unlock")
    end
    local resolvedPassword = ____temp_0
    if password == nil and resolvedPassword == "" then
        return nil
    end
    local kek = crypto.deriveKey(resolvedPassword, storedConfig.salt)
    local expectedMac = crypto.blake2s((kek .. storedConfig.iv) .. storedConfig.masterKeyEncrypted)
    if not crypto.constantTimeCompare(expectedMac, storedConfig.mac) then
        return nil
    end
    return __TS__ObjectAssign(
        {},
        storedConfig,
        {masterKey = crypto.decryptText(storedConfig.masterKeyEncrypted, kek, storedConfig.iv)}
    )
end
function ____exports.saveRuntimeConfig(config, terminal, password)
    local salt = crypto.generateRandomHex(16)
    local iv = crypto.generateRandomHex(8)
    local ____temp_1
    if password ~= nil then
        ____temp_1 = password
    else
        ____temp_1 = authenticate(terminal, "create")
    end
    local resolvedPassword = ____temp_1
    local kek = crypto.deriveKey(resolvedPassword, salt)
    local ciphertext = crypto.encryptText(config.masterKey, kek, iv)
    local mac = crypto.blake2s((kek .. iv) .. ciphertext)
    local storedConfig = {
        clientId = config.clientId,
        masterKeyEncrypted = ciphertext,
        serverAddress = config.serverAddress,
        salt = salt,
        iv = iv,
        mac = mac
    }
    ____exports.saveConfig(storedConfig)
end
--- Prompts the user to unlock `/config.json`, retrying on an incorrect password.
-- Returns `null` if `/config.json` does not exist or the user cancels with a blank password.
function ____exports.unlockConfig(terminal)
    if not ____exports.hasConfig() then
        return nil
    end
    local target = terminal or term
    while true do
        local password = authenticate(target, "unlock")
        if password == "" then
            return nil
        end
        local config = ____exports.getRuntimeConfig(target, password)
        if config then
            return config
        end
        writeLine(nil, target, "Incorrect password. Please try again.")
        os.sleep(1.5)
    end
end
local function postJson(path, payload)
    local headers = {}
    headers["Content-Type"] = "application/json"
    local res = http.post(
        (SERVER_URL .. "/") .. path,
        textutils.serialiseJSON(payload),
        headers
    )
    if not res then
        return nil
    end
    local raw = res.readAll()
    res.close()
    do
        local function ____catch()
            return true, nil
        end
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            return true, textutils.unserialiseJSON(raw)
        end)
        if not ____try then
            ____hasReturned, ____returnValue = ____catch()
        end
        if ____hasReturned then
            return ____returnValue
        end
    end
end
local function registerManual(target)
    target.clear()
    target.setCursorPos(1, 1)
    write(nil, target, ("Manual Computer Registration\nIt is generally recommended that you register each of your computers separately.\nVisit " .. ____exports.REGISTRATION_SITE) .. " to retrieve registration details.\n(Enter a blank response to go back)\nEnter your Client ID: ")
    local clientId = __TS__StringTrim(read())
    if clientId == "" then
        return nil
    end
    write(nil, target, "Enter your Master Key: ")
    local masterKey = __TS__StringTrim(read("*"))
    if masterKey == "" then
        return nil
    end
    local config = {clientId = clientId, masterKey = masterKey, serverAddress = SERVER_ADDRESS}
    ____exports.saveRuntimeConfig(config, target)
    writeLine(nil, target, "Saved to `/config.json`.")
    return config
end
local function registerWithCode(target)
    if not http then
        writeLine(nil, target, "HTTP API is disabled on this computer. Use manual entry instead.")
        os.sleep(2)
        return nil
    end
    target.clear()
    target.setCursorPos(1, 1)
    writeLine(nil, target, "Requesting pairing code...")
    local startPayload = {
        computerId = os.computerID(),
        label = os.getComputerLabel() or nil
    }
    local startRes = postJson("pairing/start", startPayload)
    if not startRes or not startRes.code or not startRes.claimToken then
        writeLine(nil, target, "Failed to contact pairing server. Try manual entry or try again.")
        os.sleep(2)
        return nil
    end
    target.clear()
    target.setCursorPos(1, 1)
    writeLine(nil, target, "Pair this computer")
    writeLine(nil, target, "1. Visit " .. ____exports.REGISTRATION_SITE)
    writeLine(nil, target, "2. Enter pairing code: " .. startRes.code)
    writeLine(nil, target, "")
    writeLine(nil, target, "Waiting for approval... (press Q to cancel)")
    local deadline = os.clock() + (startRes.expiresInSeconds or 300)
    local timerId = os.startTimer(POLL_INTERVAL_SECONDS)
    while true do
        do
            local __continue31
            repeat
                local eventData = {os.pullEvent()}
                local eventName = eventData[1]
                if eventName == "char" then
                    local ch = eventData[2]
                    if string.lower(ch) == "q" then
                        writeLine(nil, target, "Pairing cancelled.")
                        os.sleep(1)
                        return nil
                    end
                elseif eventName == "timer" then
                    local firedId = eventData[2]
                    if firedId ~= timerId then
                        __continue31 = true
                        break
                    end
                    if os.clock() >= deadline then
                        writeLine(nil, target, "Pairing code expired. Please try again.")
                        os.sleep(2)
                        return nil
                    end
                    local pollPayload = {claimToken = startRes.claimToken}
                    local pollRes = postJson("pairing/poll", pollPayload)
                    if pollRes and pollRes.status == "approved" and pollRes.clientId ~= nil and pollRes.masterKey ~= nil then
                        local config = {clientId = pollRes.clientId, masterKey = pollRes.masterKey, serverAddress = SERVER_ADDRESS}
                        writeLine(nil, target, "Paired! Choose a local password to save your key.")
                        os.sleep(1)
                        ____exports.saveRuntimeConfig(config, target)
                        writeLine(nil, target, "Saved to `/config.json`.")
                        return config
                    end
                    if pollRes and pollRes.status == "expired" then
                        writeLine(nil, target, "Pairing code expired. Please try again.")
                        os.sleep(2)
                        return nil
                    end
                    timerId = os.startTimer(POLL_INTERVAL_SECONDS)
                end
                __continue31 = true
            until true
            if not __continue31 then
                break
            end
        end
    end
end
--- Guides the user through registering this computer (4-digit pairing code or manual entry)
-- and saving an encrypted `/config.json`. Returns `null` if the user quits.
function ____exports.registerConfig(terminal)
    local target = terminal or term
    while true do
        target.clear()
        target.setCursorPos(1, 1)
        writeLine(nil, target, "This computer is not registered yet.")
        writeLine(nil, target, "")
        writeLine(nil, target, "[1] Pair with a 4-digit code")
        writeLine(nil, target, "[2] Enter Client ID & Master Key manually")
        writeLine(nil, target, "[3] Quit")
        write(nil, target, "Select option: ")
        local choice = __TS__StringTrim(read())
        if choice == "1" then
            local config = registerWithCode(target)
            if config then
                return config
            end
        elseif choice == "2" then
            local config = registerManual(target)
            if config then
                return config
            end
        elseif choice == "3" or choice == "" then
            return nil
        end
    end
end
return ____exports
 end,
["cc.src.scripts.client.api"] = function(...) 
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

local __TS__Unpack = table.unpack or unpack

local function __TS__ArrayUnshift(self, ...)
    local items = {...}
    local numItemsToInsert = #items
    if numItemsToInsert == 0 then
        return #self
    end
    for i = #self, 1, -1 do
        self[i + numItemsToInsert] = self[i]
    end
    for i = 1, numItemsToInsert do
        self[i] = items[i]
    end
    return #self
end

local function __TS__FunctionBind(fn, ...)
    local boundArgs = {...}
    return function(____, ...)
        local args = {...}
        __TS__ArrayUnshift(
            args,
            __TS__Unpack(boundArgs)
        )
        return fn(__TS__Unpack(args))
    end
end

local __TS__Promise
do
    local function promiseDeferred(self)
        local resolve
        local reject
        local promise = __TS__New(
            __TS__Promise,
            function(____, res, rej)
                resolve = res
                reject = rej
            end
        )
        return {promise = promise, resolve = resolve, reject = reject}
    end
    local function isPromiseLike(self, thing)
        return __TS__InstanceOf(thing, __TS__Promise)
    end
    __TS__Promise = __TS__Class()
    __TS__Promise.name = "__TS__Promise"
    function __TS__Promise.prototype.____constructor(self, executor)
        self.state = 0
        self.fulfilledCallbacks = {}
        self.rejectedCallbacks = {}
        self.finallyCallbacks = {}
        do
            local function ____catch(e)
                self:reject(e)
            end
            local ____try, ____hasReturned = pcall(function()
                executor(
                    nil,
                    __TS__FunctionBind(self.resolve, self),
                    __TS__FunctionBind(self.reject, self)
                )
            end)
            if not ____try then
                ____catch(____hasReturned)
            end
        end
    end
    function __TS__Promise.resolve(data)
        local promise = __TS__New(
            __TS__Promise,
            function()
            end
        )
        promise.state = 1
        promise.value = data
        return promise
    end
    function __TS__Promise.reject(reason)
        local promise = __TS__New(
            __TS__Promise,
            function()
            end
        )
        promise.state = 2
        promise.rejectionReason = reason
        return promise
    end
    __TS__Promise.prototype["then"] = function(self, onFulfilled, onRejected)
        local ____promiseDeferred_result_0 = promiseDeferred(nil)
        local promise = ____promiseDeferred_result_0.promise
        local resolve = ____promiseDeferred_result_0.resolve
        local reject = ____promiseDeferred_result_0.reject
        local isFulfilled = self.state == 1
        local isRejected = self.state == 2
        if onFulfilled then
            local internalCallback = self:createPromiseResolvingCallback(onFulfilled, resolve, reject)
            local ____self_fulfilledCallbacks_1 = self.fulfilledCallbacks
            ____self_fulfilledCallbacks_1[#____self_fulfilledCallbacks_1 + 1] = internalCallback
            if isFulfilled then
                internalCallback(nil, self.value)
            end
        else
            local ____self_fulfilledCallbacks_2 = self.fulfilledCallbacks
            ____self_fulfilledCallbacks_2[#____self_fulfilledCallbacks_2 + 1] = function(____, v) return resolve(nil, v) end
        end
        if onRejected then
            local internalCallback = self:createPromiseResolvingCallback(onRejected, resolve, reject)
            local ____self_rejectedCallbacks_3 = self.rejectedCallbacks
            ____self_rejectedCallbacks_3[#____self_rejectedCallbacks_3 + 1] = internalCallback
            if isRejected then
                internalCallback(nil, self.rejectionReason)
            end
        else
            local ____self_rejectedCallbacks_4 = self.rejectedCallbacks
            ____self_rejectedCallbacks_4[#____self_rejectedCallbacks_4 + 1] = function(____, err) return reject(nil, err) end
        end
        if isFulfilled then
            resolve(nil, self.value)
        end
        if isRejected then
            reject(nil, self.rejectionReason)
        end
        return promise
    end
    function __TS__Promise.prototype.catch(self, onRejected)
        return self["then"](self, nil, onRejected)
    end
    function __TS__Promise.prototype.finally(self, onFinally)
        if onFinally then
            local ____self_finallyCallbacks_5 = self.finallyCallbacks
            ____self_finallyCallbacks_5[#____self_finallyCallbacks_5 + 1] = onFinally
            if self.state ~= 0 then
                onFinally(nil)
            end
        end
        return self
    end
    function __TS__Promise.prototype.resolve(self, data)
        if __TS__InstanceOf(data, __TS__Promise) then
            data["then"](
                data,
                function(____, v) return self:resolve(v) end,
                function(____, err) return self:reject(err) end
            )
            return
        end
        if self.state == 0 then
            self.state = 1
            self.value = data
            for ____, callback in ipairs(self.fulfilledCallbacks) do
                callback(nil, data)
            end
            for ____, callback in ipairs(self.finallyCallbacks) do
                callback(nil)
            end
        end
    end
    function __TS__Promise.prototype.reject(self, reason)
        if self.state == 0 then
            self.state = 2
            self.rejectionReason = reason
            for ____, callback in ipairs(self.rejectedCallbacks) do
                callback(nil, reason)
            end
            for ____, callback in ipairs(self.finallyCallbacks) do
                callback(nil)
            end
        end
    end
    function __TS__Promise.prototype.createPromiseResolvingCallback(self, f, resolve, reject)
        return function(____, value)
            do
                local function ____catch(e)
                    reject(nil, e)
                end
                local ____try, ____hasReturned = pcall(function()
                    self:handleCallbackData(
                        f(nil, value),
                        resolve,
                        reject
                    )
                end)
                if not ____try then
                    ____catch(____hasReturned)
                end
            end
        end
    end
    function __TS__Promise.prototype.handleCallbackData(self, data, resolve, reject)
        if isPromiseLike(nil, data) then
            local nextpromise = data
            if nextpromise.state == 1 then
                resolve(nil, nextpromise.value)
            elseif nextpromise.state == 2 then
                reject(nil, nextpromise.rejectionReason)
            else
                data["then"](data, resolve, reject)
            end
        else
            resolve(nil, data)
        end
    end
end

local function __TS__AsyncAwaiter(generator)
    return __TS__New(
        __TS__Promise,
        function(____, resolve, reject)
            local adopt, fulfilled, step, resolved, asyncCoroutine
            function adopt(self, value)
                return __TS__InstanceOf(value, __TS__Promise) and value or __TS__Promise.resolve(value)
            end
            function fulfilled(self, value)
                local success, resultOrError = coroutine.resume(asyncCoroutine, value)
                if success then
                    step(nil, resultOrError)
                else
                    reject(nil, resultOrError)
                end
            end
            function step(self, result)
                if resolved then
                    return
                end
                if coroutine.status(asyncCoroutine) == "dead" then
                    resolve(nil, result)
                else
                    local ____self_0 = adopt(nil, result)
                    ____self_0["then"](____self_0, fulfilled, reject)
                end
            end
            resolved = false
            asyncCoroutine = coroutine.create(generator)
            local success, resultOrError = coroutine.resume(
                asyncCoroutine,
                function(____, v)
                    resolved = true
                    local ____self_1 = adopt(nil, v)
                    ____self_1["then"](____self_1, resolve, reject)
                end
            )
            if success then
                step(nil, resultOrError)
            else
                reject(nil, resultOrError)
            end
        end
    )
end
local function __TS__Await(thing)
    return coroutine.yield(thing)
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
local ____protocol = require("protocol")
local NetworkAdapter = ____protocol.NetworkAdapter
local ProtocolEngine = ____protocol.ProtocolEngine
local PacketCategory = ____protocol.PacketCategory
local openTicket = ____protocol.openTicket
local isRPCRequestPayload = ____protocol.isRPCRequestPayload
local isDirectMessagePayload = ____protocol.isDirectMessagePayload
local ____error = require("cc.src.shared.error")
local getErrorMessage = ____error.getErrorMessage
local ____session = require("cc.src.scripts.client.session")
local SessionManager = ____session.SessionManager
do
    local ____session = require("cc.src.scripts.client.session")
    local SessionManager = ____session.SessionManager
    ____exports.SessionManager = SessionManager
end
do
    local ____config = require("cc.src.scripts.client.config")
    local REGISTRATION_SITE = ____config.REGISTRATION_SITE
    local hasConfig = ____config.hasConfig
    local loadConfig = ____config.loadConfig
    local saveConfig = ____config.saveConfig
    local getRuntimeConfig = ____config.getRuntimeConfig
    local saveRuntimeConfig = ____config.saveRuntimeConfig
    local unlockConfig = ____config.unlockConfig
    local registerConfig = ____config.registerConfig
    ____exports.REGISTRATION_SITE = REGISTRATION_SITE
    ____exports.hasConfig = hasConfig
    ____exports.loadConfig = loadConfig
    ____exports.saveConfig = saveConfig
    ____exports.getRuntimeConfig = getRuntimeConfig
    ____exports.saveRuntimeConfig = saveRuntimeConfig
    ____exports.unlockConfig = unlockConfig
    ____exports.registerConfig = registerConfig
end
____exports.ClientAPI = __TS__Class()
local ClientAPI = ____exports.ClientAPI
ClientAPI.name = "ClientAPI"
function ClientAPI.prototype.____constructor(self, clientId, masterKey, serverId)
    if serverId == nil then
        serverId = "SERVER"
    end
    self.sessionManager = __TS__New(SessionManager)
    self.network = __TS__New(NetworkAdapter, 100)
    self.protocol = __TS__New(ProtocolEngine, clientId)
    self.clientId = clientId
    self.masterKey = masterKey
    self.serverId = serverId
end
function ClientAPI.prototype.getSessionManager(self)
    return self.sessionManager
end
function ClientAPI.prototype.onP2PRequest(self, handler)
    self.p2pRequestHandler = handler
end
function ClientAPI.prototype.onP2PMessage(self, handler)
    self.p2pMessageHandler = handler
end
function ClientAPI.prototype.establishP2PSession(self, peerId)
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        local res = __TS__Await(self:request("ticket:get", {targetId = peerId}))
        if not res or not res.sessionKey or not res.ticketForTarget then
            error(
                __TS__New(Error, ("Failed to retrieve P2P ticket for peer '" .. peerId) .. "'"),
                0
            )
        end
        local isNewest = self.sessionManager:setSessionFromTicket(peerId, res.sessionKey, res.timestamp, res.ttl)
        if not isNewest then
            local currentKey = self.sessionManager:getSessionKey(peerId)
            if not currentKey then
                error(
                    __TS__New(Error, ("Received an outdated P2P ticket for peer '" .. peerId) .. "'"),
                    0
                )
            end
            return ____awaiter_resolve(nil, currentKey)
        end
        local handshakePacket = self.protocol:createHandshakePacket(peerId, res.ticketForTarget, res.ticketIv)
        self.network:sendPacket(handshakePacket)
        return ____awaiter_resolve(nil, res.sessionKey)
    end)
end
function ClientAPI.prototype.listen(self)
    while true do
        do
            local __continue13
            repeat
                local packet = self.network:receivePacket()
                if not packet then
                    __continue13 = true
                    break
                end
                if packet.header.dst ~= self.clientId and packet.header.dst ~= "BROADCAST" then
                    __continue13 = true
                    break
                end
                local src = packet.header.src
                local category = packet.header.category
                if src == self.serverId then
                    if category == PacketCategory.RESPONSE then
                        local resData = self.protocol:receivePayload(packet, self.masterKey)
                        if resData then
                            self.protocol:handleResponse(resData, src)
                        end
                    end
                else
                    if category == PacketCategory.SIGNAL then
                        do
                            pcall(function()
                                local handshake = textutils.unserialiseJSON(packet.payload.ciphertext)
                                if handshake and handshake.ticket and handshake.iv then
                                    local p2pTicket = openTicket(handshake, self.masterKey)
                                    if p2pTicket and p2pTicket.sessionKey and p2pTicket.initiatorId then
                                        self.sessionManager:setSessionFromTicket(p2pTicket.initiatorId, p2pTicket.sessionKey, p2pTicket.timestamp, p2pTicket.ttl)
                                    end
                                end
                            end)
                        end
                    elseif category == PacketCategory.RESPONSE then
                        local sessionKey = self.sessionManager:getSessionKey(src)
                        if sessionKey then
                            local resData = self.protocol:receivePayload(packet, sessionKey)
                            if resData then
                                self.protocol:handleResponse(resData, src)
                            end
                        end
                    elseif category == PacketCategory.REQUEST then
                        local sessionKey = self.sessionManager:getSessionKey(src)
                        if sessionKey then
                            local reqData = self.protocol:receivePayload(packet, sessionKey)
                            if isRPCRequestPayload(reqData) and self.p2pRequestHandler then
                                local handler = self.p2pRequestHandler
                                local replyToNonce = packet.header.nonce
                                local ____self_0 = __TS__New(
                                    __TS__Promise,
                                    function(____, resolve) return resolve(
                                        nil,
                                        handler(src, reqData.action, reqData.params or ({}))
                                    ) end
                                )
                                ____self_0["then"](
                                    ____self_0,
                                    function(____, result)
                                        local resPacket = self.protocol:createResponsePacket(
                                            src,
                                            replyToNonce,
                                            true,
                                            result,
                                            nil,
                                            sessionKey
                                        )
                                        self.network:sendPacket(resPacket)
                                    end
                                ):catch(function(____, err)
                                    local resPacket = self.protocol:createResponsePacket(
                                        src,
                                        replyToNonce,
                                        false,
                                        nil,
                                        getErrorMessage(err),
                                        sessionKey
                                    )
                                    self.network:sendPacket(resPacket)
                                end)
                            end
                        end
                    elseif category == PacketCategory.DATA then
                        local sessionKey = self.sessionManager:getSessionKey(src)
                        if sessionKey then
                            local messageData = self.protocol:receivePayload(packet, sessionKey)
                            if isDirectMessagePayload(messageData) and self.p2pMessageHandler then
                                self.p2pMessageHandler(src, messageData)
                            end
                        end
                    end
                end
                __continue13 = true
            until true
            if not __continue13 then
                break
            end
        end
    end
end
function ClientAPI.prototype.request(self, action, params)
    if params == nil then
        params = {}
    end
    local ____temp_1 = self.protocol:createRequestPacket(self.serverId, action, params, self.masterKey)
    local packet = ____temp_1.packet
    local nonce = ____temp_1.nonce
    self.network:sendPacket(packet)
    return __TS__New(
        __TS__Promise,
        function(____, resolve, reject)
            self.protocol:registerPendingRequest(
                nonce,
                function(res)
                    if res and res.success then
                        resolve(nil, res.data)
                    else
                        reject(
                            nil,
                            __TS__New(Error, res and res.error or "RPC Request failed")
                        )
                    end
                end,
                self.serverId
            )
        end
    )
end
function ClientAPI.prototype.requestP2P(self, peerId, action, params)
    if params == nil then
        params = {}
    end
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        local sessionKey = self.sessionManager:getSessionKey(peerId)
        if not sessionKey then
            sessionKey = __TS__Await(self:establishP2PSession(peerId))
        end
        local ____temp_2 = self.protocol:createRequestPacket(peerId, action, params, sessionKey)
        local packet = ____temp_2.packet
        local nonce = ____temp_2.nonce
        self.network:sendPacket(packet)
        return ____awaiter_resolve(
            nil,
            __TS__New(
                __TS__Promise,
                function(____, resolve, reject)
                    self.protocol:registerPendingRequest(
                        nonce,
                        function(res)
                            if res and res.success then
                                resolve(nil, res.data)
                            else
                                reject(
                                    nil,
                                    __TS__New(Error, res and res.error or "P2P RPC Request failed")
                                )
                            end
                        end,
                        peerId
                    )
                end
            )
        )
    end)
end
function ClientAPI.prototype.sendP2P(self, peerId, content)
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        local sessionKey = self.sessionManager:getSessionKey(peerId)
        if not sessionKey then
            sessionKey = __TS__Await(self:establishP2PSession(peerId))
        end
        local ____temp_3
        if type(content) == "string" then
            ____temp_3 = {contentType = "text", content = content}
        else
            ____temp_3 = content
        end
        local payload = ____temp_3
        local packet = self.protocol:createDataPacket(peerId, payload, sessionKey)
        self.network:sendPacket(packet)
    end)
end
function ClientAPI.prototype.listCurrency(self)
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        return ____awaiter_resolve(
            nil,
            __TS__Await(self:request("currency:list"))
        )
    end)
end
function ClientAPI.prototype.getBalance(self)
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        local res = __TS__Await(self:listCurrency())
        return ____awaiter_resolve(nil, res and res.balance or 0)
    end)
end
function ClientAPI.prototype.transfer(self, toClientId, amount, note)
    if note == nil then
        note = ""
    end
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        return ____awaiter_resolve(
            nil,
            __TS__Await(self:request("currency:new", {toClientId = toClientId, amount = amount, note = note, fromClientId = self.clientId}))
        )
    end)
end
function ClientAPI.prototype.createTransaction(self, toClientId, amount, note, fromClientId)
    if note == nil then
        note = ""
    end
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        return ____awaiter_resolve(
            nil,
            __TS__Await(self:request("currency:new", {toClientId = toClientId, amount = amount, note = note, fromClientId = fromClientId or self.clientId}))
        )
    end)
end
function ClientAPI.prototype.authorizeTransaction(self, transactionId)
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        return ____awaiter_resolve(
            nil,
            __TS__Await(self:request("currency:authorize", {transactionId = transactionId}))
        )
    end)
end
function ClientAPI.prototype.processTransaction(self, transactionId)
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        return ____awaiter_resolve(
            nil,
            __TS__Await(self:request("currency:process", {transactionId = transactionId}))
        )
    end)
end
function ClientAPI.prototype.listAutostart(self)
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        return ____awaiter_resolve(
            nil,
            __TS__Await(self:request("autostart:list"))
        )
    end)
end
function ClientAPI.prototype.registerAutostart(self, computerId)
    if computerId == nil then
        computerId = os.computerID()
    end
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        return ____awaiter_resolve(
            nil,
            __TS__Await(self:request("autostart:register", {computerId = computerId}))
        )
    end)
end
function ClientAPI.prototype.unregisterAutostart(self, computerId)
    if computerId == nil then
        computerId = os.computerID()
    end
    return __TS__AsyncAwaiter(function(____awaiter_resolve)
        return ____awaiter_resolve(
            nil,
            __TS__Await(self:request("autostart:unregister", {computerId = computerId}))
        )
    end)
end
return ____exports
 end,
["cc.src.scripts.client.main"] = function(...) 
--[[ Generated with https://github.com/TypeScriptToLua/TypeScriptToLua ]]
-- Lua Library inline imports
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
local ____api = require("cc.src.scripts.client.api")
local ClientAPI = ____api.ClientAPI
local getRuntimeConfig = ____api.getRuntimeConfig
local hasConfig = ____api.hasConfig
local registerConfig = ____api.registerConfig
local unlockConfig = ____api.unlockConfig
do
    local ____export = require("cc.src.scripts.client.api")
    for ____exportKey, ____exportValue in pairs(____export) do
        if ____exportKey ~= "default" then
            ____exports[____exportKey] = ____exportValue
        end
    end
end
--- Authenticates and returns a ready-to-use `ClientAPI` instance from `/config.json`.
-- Runs the built-in password unlock UI (or registration UI if `/config.json` does not exist)
-- unless `options.password` is provided.
function ____exports.connect(options)
    local terminal = options and options.terminal or term
    local isInteractive = (options and options.password) == nil
    local ____temp_6 = options and options.allowRegister
    if ____temp_6 == nil then
        ____temp_6 = isInteractive
    end
    local allowRegister = ____temp_6
    local config
    if not hasConfig() then
        if not allowRegister then
            error(
                __TS__New(Error, "No BlockChain config found at /config.json. Run \"blockchain\" first to register this computer."),
                0
            )
        end
        config = registerConfig(terminal)
        if not config then
            error(
                __TS__New(Error, "Registration cancelled."),
                0
            )
        end
    elseif not isInteractive then
        config = getRuntimeConfig(terminal, options.password)
        if not config then
            error(
                __TS__New(Error, "Authentication failed: invalid password or corrupted /config.json."),
                0
            )
        end
    else
        config = unlockConfig(terminal)
        if not config then
            error(
                __TS__New(Error, "Authentication cancelled."),
                0
            )
        end
    end
    return __TS__New(ClientAPI, config.clientId, config.masterKey, options and options.serverAddress or config.serverAddress)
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
["common.chat"] = function(...) 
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
return require("cc.src.scripts.client.main", ...)
