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
["cc.src.scripts.blockchain.main"] = function(...) 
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

local Set
do
    Set = __TS__Class()
    Set.name = "Set"
    function Set.prototype.____constructor(self, values)
        self[Symbol.toStringTag] = "Set"
        self.size = 0
        self.nextKey = {}
        self.previousKey = {}
        if values == nil then
            return
        end
        local iterable = values
        if iterable[Symbol.iterator] then
            local iterator = iterable[Symbol.iterator](iterable)
            while true do
                local result = iterator:next()
                if result.done then
                    break
                end
                self:add(result.value)
            end
        else
            local array = values
            for ____, value in ipairs(array) do
                self:add(value)
            end
        end
    end
    function Set.prototype.add(self, value)
        local isNewValue = not self:has(value)
        if isNewValue then
            self.size = self.size + 1
        end
        if self.firstKey == nil then
            self.firstKey = value
            self.lastKey = value
        elseif isNewValue then
            self.nextKey[self.lastKey] = value
            self.previousKey[value] = self.lastKey
            self.lastKey = value
        end
        return self
    end
    function Set.prototype.clear(self)
        self.nextKey = {}
        self.previousKey = {}
        self.firstKey = nil
        self.lastKey = nil
        self.size = 0
    end
    function Set.prototype.delete(self, value)
        local contains = self:has(value)
        if contains then
            self.size = self.size - 1
            local next = self.nextKey[value]
            local previous = self.previousKey[value]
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
            self.nextKey[value] = nil
            self.previousKey[value] = nil
        end
        return contains
    end
    function Set.prototype.forEach(self, callback)
        for ____, key in __TS__Iterator(self:keys()) do
            callback(nil, key, key, self)
        end
    end
    function Set.prototype.has(self, value)
        return self.nextKey[value] ~= nil or self.lastKey == value
    end
    Set.prototype[Symbol.iterator] = function(self)
        return self:values()
    end
    function Set.prototype.entries(self)
        local nextKey = self.nextKey
        local key = self.firstKey
        return {
            [Symbol.iterator] = function(self)
                return self
            end,
            next = function(self)
                local result = {done = not key, value = {key, key}}
                key = nextKey[key]
                return result
            end
        }
    end
    function Set.prototype.keys(self)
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
    function Set.prototype.values(self)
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
    Set[Symbol.species] = Set
end

local function __TS__New(target, ...)
    local instance = setmetatable({}, target.prototype)
    instance:____constructor(...)
    return instance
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

local function __TS__ArrayIncludes(self, searchElement, fromIndex)
    if fromIndex == nil then
        fromIndex = 0
    end
    local len = #self
    local k = fromIndex
    if fromIndex < 0 then
        k = len + fromIndex
    end
    if k < 0 then
        k = 0
    end
    for i = k + 1, len do
        if self[i] == searchElement then
            return true
        end
    end
    return false
end

local function __TS__NumberIsFinite(value)
    return type(value) == "number" and value == value and value ~= math.huge and value ~= -math.huge
end

local function __TS__StringStartsWith(self, searchString, position)
    if position == nil or position < 0 then
        position = 0
    end
    return string.sub(self, position + 1, #searchString + position) == searchString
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
-- End of Lua Library inline imports
local ____exports = {}
local ____error = require("cc.src.shared.error")
local getErrorMessage = ____error.getErrorMessage
local ____term = require("cc.src.shared.term")
local write = ____term.write
local writeLine = ____term.writeLine
local ____motd = require("cc.src.shared.motd")
local displayMOTD = ____motd.displayMOTD
local ____client = require("client")
local connect = ____client.connect
local rawArgs = {...}
local ____temp_0
if #rawArgs == 1 and rawArgs[1] == "cc.src.scripts.blockchain.main" then
    ____temp_0 = {}
else
    ____temp_0 = rawArgs
end
local cliArgs = ____temp_0
local STRING_PARAM_KEYS = __TS__New(Set, {
    "toClientId",
    "fromClientId",
    "transactionId",
    "clientId",
    "note"
})
local function waitForPromise(self, promise, timeoutSeconds)
    if timeoutSeconds == nil then
        timeoutSeconds = 10
    end
    local done = false
    local outcome = {ok = false, error = "Request timed out"}
    promise["then"](
        promise,
        function(____, value)
            outcome = {ok = true, value = value}
            done = true
        end
    ):catch(function(____, err)
        outcome = {
            ok = false,
            error = getErrorMessage(err)
        }
        done = true
    end)
    local deadline = os.clock() + timeoutSeconds
    while not done and os.clock() < deadline do
        os.sleep(0.05)
    end
    return outcome
end
local function runApp(self)
    local client
    do
        local function ____catch(err)
            writeLine(
                nil,
                term,
                getErrorMessage(err)
            )
            return true
        end
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            client = connect()
        end)
        if not ____try then
            ____hasReturned, ____returnValue = ____catch(____hasReturned)
        end
        if ____hasReturned then
            return ____returnValue
        end
    end
    local computerId = os.computerID()
    local motd = nil
    local motdLoaded = false
    local autostartIds = nil
    local maxAutostart = 25
    local autostartLoaded = false
    local function refreshInitialData(self)
        local ____self_1 = client:request("motd:get")
        ____self_1["then"](
            ____self_1,
            function(____, res)
                local data = res
                motd = data.motd or nil
                motdLoaded = true
            end
        ):catch(function()
            motdLoaded = true
        end)
        local ____self_2 = client:listAutostart()
        ____self_2["then"](
            ____self_2,
            function(____, res)
                autostartIds = res.computerIds or ({})
                maxAutostart = res.maxComputers or 25
                autostartLoaded = true
            end
        ):catch(function()
            autostartLoaded = true
        end)
        local deadline = os.clock() + 10
        while (not motdLoaded or not autostartLoaded) and os.clock() < deadline do
            os.sleep(0.05)
        end
    end
    local function isCurrentComputerRegistered(self)
        return autostartIds ~= nil and __TS__ArrayIncludes(autostartIds, computerId)
    end
    local function toggleAutostart(self)
        local currentlyRegistered = isCurrentComputerRegistered(nil)
        local ____writeLine_5 = writeLine
        local ____term_4 = term
        local ____currentlyRegistered_3
        if currentlyRegistered then
            ____currentlyRegistered_3 = ("Unregistering computer #" .. tostring(computerId)) .. " from autostart..."
        else
            ____currentlyRegistered_3 = ("Registering computer #" .. tostring(computerId)) .. " for autostart..."
        end
        ____writeLine_5(nil, ____term_4, ____currentlyRegistered_3)
        local ____waitForPromise_7 = waitForPromise
        local ____currentlyRegistered_6
        if currentlyRegistered then
            ____currentlyRegistered_6 = client:unregisterAutostart(computerId)
        else
            ____currentlyRegistered_6 = client:registerAutostart(computerId)
        end
        local result = ____waitForPromise_7(nil, ____currentlyRegistered_6)
        if result.ok and result.value.success then
            autostartIds = result.value.computerIds
            maxAutostart = result.value.maxComputers
            local ____writeLine_10 = writeLine
            local ____term_9 = term
            local ____currentlyRegistered_8
            if currentlyRegistered then
                ____currentlyRegistered_8 = ("Unregistered computer #" .. tostring(computerId)) .. " from autostart."
            else
                ____currentlyRegistered_8 = ("Registered computer #" .. tostring(computerId)) .. " for autostart."
            end
            ____writeLine_10(nil, ____term_9, ____currentlyRegistered_8)
        else
            local ____temp_12
            if result.error ~= nil then
                ____temp_12 = result.error
            else
                local ____temp_11
                if result.value.error ~= nil then
                    ____temp_11 = result.value.error
                else
                    ____temp_11 = "Request failed"
                end
                ____temp_12 = ____temp_11
            end
            local errorMsg = ____temp_12
            writeLine(nil, term, "Error: " .. errorMsg)
        end
        os.sleep(1.5)
    end
    local function menu(self)
        while true do
            term.clear()
            term.setCursorPos(1, 1)
            if motd then
                displayMOTD(nil, term, motd)
            end
            writeLine(
                nil,
                term,
                "Computer ID: #" .. tostring(computerId)
            )
            if autostartIds ~= nil then
                local registered = isCurrentComputerRegistered(nil)
                writeLine(
                    nil,
                    term,
                    ((((("Autostart: " .. (registered and "Registered" or "Not registered")) .. " (") .. tostring(#autostartIds)) .. "/") .. tostring(maxAutostart)) .. ")"
                )
            else
                writeLine(nil, term, "Autostart: Unavailable (could not reach server)")
            end
            writeLine(nil, term, "")
            local registered = isCurrentComputerRegistered(nil)
            writeLine(nil, term, registered and "[1] Unregister this computer from autostart" or "[1] Register this computer for autostart")
            writeLine(nil, term, "[2] Exit")
            write(nil, term, "Select option: ")
            local selection = read()
            if selection == "1" then
                toggleAutostart(nil)
            elseif selection == "2" then
                term.clear()
                term.setCursorPos(1, 1)
                return
            end
        end
    end
    local function mainUI(self)
        refreshInitialData(nil)
        menu(nil)
    end
    parallel.waitForAny(
        function() return client:listen() end,
        mainUI
    )
end
local function printUsage(self)
    writeLine(nil, term, "Usage:")
    writeLine(nil, term, "  blockchain                    Open registration & autostart UI")
    writeLine(nil, term, "  blockchain curl [opts] <action> [key=val ...]")
    writeLine(nil, term, "  blockchain help               Show this help")
end
local function printCurlUsage(self)
    writeLine(nil, term, "Usage: blockchain curl [options] <action> [key=val ...]")
    writeLine(nil, term, "Options:")
    writeLine(nil, term, "  -p, --p2p <peerId>    Send P2P RPC to peerId instead of SERVER")
    writeLine(nil, term, "  -d, --data <json>     JSON object payload for params")
    writeLine(nil, term, "  -w, --password <pw>   Unlock password (skips prompt)")
    writeLine(nil, term, "  -t, --timeout <sec>   Response timeout in seconds (default: 10)")
    writeLine(nil, term, "  -j, --json            Print compact JSON output")
    writeLine(nil, term, "  -h, --help            Show this help")
    writeLine(nil, term, "Params:")
    writeLine(nil, term, "  key=val               String/number/boolean param")
    writeLine(nil, term, "  key:=jsonVal          JSON-parsed param")
    writeLine(nil, term, "  {...}                 Inline JSON object merged into params")
end
local function parseJsonObject(self, raw)
    local parsed = textutils.unserialiseJSON(raw)
    if type(parsed) ~= "table" or parsed == nil then
        return nil
    end
    return parsed
end
local function mergeParams(self, target, source)
    for key in pairs(source) do
        target[key] = source[key]
    end
end
local function parsePlainValue(self, key, val)
    if STRING_PARAM_KEYS:has(key) then
        return val
    end
    if val == "true" then
        return true
    end
    if val == "false" then
        return false
    end
    if val ~= "" then
        local num = tonumber(val)
        if num ~= nil then
            return num
        end
    end
    return val
end
local function parseCurlArgs(self, args)
    local parsed = {timeoutSeconds = 10, asJson = false, params = {}}
    local i = 0
    while i < #args do
        local arg = args[i + 1]
        if arg == "-h" or arg == "--help" then
            parsed.help = true
            return parsed
        elseif arg == "-j" or arg == "--json" then
            parsed.asJson = true
        elseif arg == "-p" or arg == "--p2p" then
            local val = args[i + 1 + 1]
            if val == nil then
                printError("Missing value for " .. arg)
                return nil
            end
            parsed.peerId = val
            i = i + 1
        elseif arg == "-d" or arg == "--data" then
            local val = args[i + 1 + 1]
            if val == nil then
                printError("Missing value for " .. arg)
                return nil
            end
            local obj = parseJsonObject(nil, val)
            if not obj then
                printError("Invalid JSON object for " .. arg)
                return nil
            end
            mergeParams(nil, parsed.params, obj)
            i = i + 1
        elseif arg == "-w" or arg == "--password" then
            local val = args[i + 1 + 1]
            if val == nil then
                printError("Missing value for " .. arg)
                return nil
            end
            parsed.password = val
            i = i + 1
        elseif arg == "-t" or arg == "--timeout" then
            local val = args[i + 1 + 1]
            if val == nil then
                printError("Missing value for " .. arg)
                return nil
            end
            local num = tonumber(val)
            if num == nil or num <= 0 or not __TS__NumberIsFinite(num) then
                printError("Invalid timeout value: " .. val)
                return nil
            end
            parsed.timeoutSeconds = num
            i = i + 1
        elseif __TS__StringStartsWith(arg, "-") then
            printError("Unknown option: " .. arg)
            return nil
        elseif parsed.action == nil then
            parsed.action = arg
        elseif __TS__StringStartsWith(arg, "{") then
            local obj = parseJsonObject(nil, arg)
            if not obj then
                printError("Invalid JSON object param: " .. arg)
                return nil
            end
            mergeParams(nil, parsed.params, obj)
        else
            local jsonSepIndex = (string.find(arg, ":=", nil, true) or 0) - 1
            local plainSepIndex = (string.find(arg, "=", nil, true) or 0) - 1
            if jsonSepIndex > 0 and (plainSepIndex == -1 or jsonSepIndex < plainSepIndex) then
                local key = __TS__StringSubstring(arg, 0, jsonSepIndex)
                local jsonVal = __TS__StringSubstring(arg, jsonSepIndex + 2)
                local value = textutils.unserialiseJSON(jsonVal)
                if value == nil and jsonVal ~= "null" then
                    printError((("Invalid JSON value for param \"" .. key) .. "\": ") .. jsonVal)
                    return nil
                end
                parsed.params[key] = value
            elseif plainSepIndex > 0 then
                local key = __TS__StringSubstring(arg, 0, plainSepIndex)
                local val = __TS__StringSubstring(arg, plainSepIndex + 1)
                parsed.params[key] = parsePlainValue(nil, key, val)
            else
                printError("Unexpected argument: " .. arg)
                return nil
            end
        end
        i = i + 1
    end
    return parsed
end
local function runCurl(self, args)
    local parsed = parseCurlArgs(nil, args)
    if not parsed then
        printCurlUsage(nil)
        return
    end
    if parsed.help then
        printCurlUsage(nil)
        return
    end
    if not parsed.action then
        printError("Missing action.")
        printCurlUsage(nil)
        return
    end
    local client
    do
        local function ____catch(err)
            printError(getErrorMessage(err))
            return true
        end
        local ____try, ____hasReturned, ____returnValue = pcall(function()
            local ____connect_14 = connect
            local ____temp_13
            if parsed.password ~= nil then
                ____temp_13 = {password = parsed.password, allowRegister = false}
            else
                ____temp_13 = nil
            end
            client = ____connect_14(____temp_13)
        end)
        if not ____try then
            ____hasReturned, ____returnValue = ____catch(____hasReturned)
        end
        if ____hasReturned then
            return ____returnValue
        end
    end
    local action = parsed.action
    local peerId = parsed.peerId
    local params = parsed.params
    local timeoutSeconds = parsed.timeoutSeconds
    local outcome = {ok = false, error = "Request timed out"}
    parallel.waitForAny(
        function() return client:listen() end,
        function()
            local ____peerId_15
            if peerId then
                ____peerId_15 = client:requestP2P(peerId, action, params)
            else
                ____peerId_15 = client:request(action, params)
            end
            local promise = ____peerId_15
            outcome = waitForPromise(nil, promise, timeoutSeconds)
        end
    )
    local finalOutcome = outcome
    if finalOutcome.error ~= nil then
        printError("Error: " .. finalOutcome.error)
        return
    end
    local ____parsed_asJson_17
    if parsed.asJson then
        ____parsed_asJson_17 = textutils.serialiseJSON(finalOutcome.value)
    else
        local ____temp_16
        if type(finalOutcome.value) == "string" then
            ____temp_16 = finalOutcome.value
        else
            ____temp_16 = textutils.serialise(finalOutcome.value)
        end
        ____parsed_asJson_17 = ____temp_16
    end
    local output = ____parsed_asJson_17
    textutils.pagedPrint(output)
end
if #cliArgs == 0 then
    runApp(nil)
elseif cliArgs[1] == "curl" then
    runCurl(
        nil,
        __TS__ArraySlice(cliArgs, 1)
    )
elseif cliArgs[1] == "help" or cliArgs[1] == "--help" or cliArgs[1] == "-h" then
    printUsage(nil)
else
    printError("Unknown command: " .. cliArgs[1])
    printUsage(nil)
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
return require("cc.src.scripts.blockchain.main", ...)
