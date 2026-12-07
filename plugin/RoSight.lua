-- RoSight Companion Plugin for Roblox Studio
-- Native real-time MCP bridge, visual perception, 3D editing, script IDE, and playtest runtime.

local HttpService = game:GetService("HttpService")
local RunService = game:GetService("RunService")
local Selection = game:GetService("Selection")
local ChangeHistoryService = game:GetService("ChangeHistoryService")
local ScriptEditorService = game:GetService("ScriptEditorService")
local CollectionService = game:GetService("CollectionService")
local Lighting = game:GetService("Lighting")
local LogService = game:GetService("LogService")
local InsertService = game:GetService("InsertService")
local GeometryService = game:GetService("GeometryService")

local okCaptureSvc, StudioCaptureService = pcall(function()
	return game:GetService("StudioCaptureService")
end)

local BRIDGE_PORT = "__ROSIGHT_BRIDGE_PORT__"
local BRIDGE_TOKEN = "__ROSIGHT_BRIDGE_TOKEN__"
local BASE_URL = "http://127.0.0.1:" .. BRIDGE_PORT
local PLUGIN_VERSION = "2.2.0"

local sessionMode = if RunService:IsEdit()
	then "Edit"
	elseif RunService:IsServer() then "PlayServer"
	else "PlayClient"

-- Avoid attaching duplicate poll loops from PlayClient context
if not RunService:IsEdit() and RunService:IsClient() then
	return
end

local SESSION_ID = HttpService:GenerateGUID(false)
local active = true
local commandCount = 0
local lastLatencyMs = 0
local lastCommandName = "none"

-- ================= BASE64 ENCODER (LUAU BUFFER) =================
local B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local function bufferToBase64(buf: buffer): string
	local len = buffer.len(buf)
	if len == 0 then
		return ""
	end
	local out = table.create(math.ceil(len / 3) * 4)
	local idx = 1
	local i = 0
	while i < len do
		local b1 = buffer.readu8(buf, i)
		local hasB2 = (i + 1) < len
		local hasB3 = (i + 2) < len
		local b2 = if hasB2 then buffer.readu8(buf, i + 1) else 0
		local b3 = if hasB3 then buffer.readu8(buf, i + 2) else 0

		local triplet = bit32.bor(bit32.lshift(b1, 16), bit32.lshift(b2, 8), b3)
		local c1 = bit32.rshift(triplet, 18) + 1
		local c2 = bit32.band(bit32.rshift(triplet, 12), 63) + 1
		local c3 = bit32.band(bit32.rshift(triplet, 6), 63) + 1
		local c4 = bit32.band(triplet, 63) + 1

		out[idx] = string.sub(B64, c1, c1)
		out[idx + 1] = string.sub(B64, c2, c2)
		out[idx + 2] = if hasB2 then string.sub(B64, c3, c3) else "="
		out[idx + 3] = if hasB3 then string.sub(B64, c4, c4) else "="
		idx += 4
		i += 3
	end
	return table.concat(out)
end

-- ================= PATH RESOLUTION & CODECS =================
local function getInstancePath(inst: Instance): string
	if inst == game then
		return "game"
	end
	local parts = {}
	local curr: Instance? = inst
	while curr and curr ~= game do
		table.insert(parts, 1, curr.Name)
		curr = curr.Parent
	end
	return "game." .. table.concat(parts, ".")
end

local function resolvePath(pathStr: string?): Instance?
	if not pathStr or pathStr == "" or pathStr == "game" then
		return game
	end
	local cleaned = string.gsub(pathStr, "^game%.?", "")
	if cleaned == "" then
		return game
	end
	local curr: Instance = game
	local segments = string.split(cleaned, ".")
	for i, seg in ipairs(segments) do
		if i == 1 and curr == game then
			local okSvc, svc = pcall(function()
				return game:GetService(seg)
			end)
			if okSvc and svc then
				curr = svc
				continue
			end
		end
		local child = curr:FindFirstChild(seg)
		if not child then
			return nil
		end
		curr = child
	end
	return curr
end

local function parseColor3(val: any): Color3
	if typeof(val) == "Color3" then
		return val
	end
	if type(val) == "string" then
		local hex = string.gsub(val, "^#", "")
		if #hex == 6 then
			local r = tonumber(string.sub(hex, 1, 2), 16) or 255
			local g = tonumber(string.sub(hex, 3, 4), 16) or 255
			local b = tonumber(string.sub(hex, 5, 6), 16) or 255
			return Color3.fromRGB(r, g, b)
		end
	end
	if type(val) == "table" then
		if val.r ~= nil and val.g ~= nil and val.b ~= nil then
			if val.r > 1 or val.g > 1 or val.b > 1 then
				return Color3.fromRGB(val.r, val.g, val.b)
			end
			return Color3.new(val.r, val.g, val.b)
		end
	end
	return Color3.new(1, 1, 1)
end

local function parseVector3(val: any): Vector3
	if typeof(val) == "Vector3" then
		return val
	end
	if type(val) == "table" then
		if val.x ~= nil or val.y ~= nil or val.z ~= nil then
			return Vector3.new(tonumber(val.x) or 0, tonumber(val.y) or 0, tonumber(val.z) or 0)
		end
		if val[1] ~= nil then
			return Vector3.new(tonumber(val[1]) or 0, tonumber(val[2]) or 0, tonumber(val[3]) or 0)
		end
	end
	return Vector3.new(0, 0, 0)
end

local function parseCFrame(val: any): CFrame
	if typeof(val) == "CFrame" then
		return val
	end
	if type(val) == "table" then
		if type(val.components) == "table" and #val.components == 12 then
			local c = val.components
			return CFrame.new(c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], c[10], c[11], c[12])
		end
		local px = tonumber(val.x or (val.position and val.position.x)) or 0
		local py = tonumber(val.y or (val.position and val.position.y)) or 0
		local pz = tonumber(val.z or (val.position and val.position.z)) or 0
		local base = CFrame.new(px, py, pz)
		if val.rotationDeg then
			local rx = math.rad(tonumber(val.rotationDeg.x) or 0)
			local ry = math.rad(tonumber(val.rotationDeg.y) or 0)
			local rz = math.rad(tonumber(val.rotationDeg.z) or 0)
			return base * CFrame.Angles(rx, ry, rz)
		end
		if val.lookAt then
			return CFrame.lookAt(Vector3.new(px, py, pz), parseVector3(val.lookAt))
		end
		return base
	end
	return CFrame.new()
end

local function parseUDim2(val: any): UDim2
	if typeof(val) == "UDim2" then
		return val
	end
	if type(val) == "table" then
		return UDim2.new(
			tonumber(val.xs or val.XScale) or 0,
			tonumber(val.xo or val.XOffset) or 0,
			tonumber(val.ys or val.YScale) or 0,
			tonumber(val.yo or val.YOffset) or 0
		)
	end
	return UDim2.new(0, 0, 0, 0)
end

local function parseVector2(val: any): Vector2
	if typeof(val) == "Vector2" then
		return val
	end
	if type(val) == "table" then
		return Vector2.new(tonumber(val.x) or 0, tonumber(val.y) or 0)
	end
	return Vector2.new(0, 0)
end

local function parseEnumString(str: string): any
	if string.sub(str, 1, 5) == "Enum." then
		local parts = string.split(str, ".")
		if #parts == 3 then
			local ok, enumType = pcall(function()
				return (Enum :: any)[parts[2]]
			end)
			if ok and enumType then
				local okVal, enumItem = pcall(function()
					return enumType[parts[3]]
				end)
				if okVal then
					return enumItem
				end
			end
		end
	end
	return str
end

local function decodeTypedValue(propName: string, raw: any, existingVal: any): any
	if type(raw) == "table" and raw["$type"] then
		local t = raw["$type"]
		if t == "Vector3" then
			return parseVector3(raw)
		elseif t == "Vector2" then
			return parseVector2(raw)
		elseif t == "Color3" then
			return parseColor3(raw)
		elseif t == "CFrame" or t == "CoordinateFrame" then
			return parseCFrame(raw)
		elseif t == "UDim2" then
			return parseUDim2(raw)
		elseif t == "string" or t == "ProtectedString" or t == "Content" then
			return tostring(raw.value or "")
		elseif t == "bool" then
			return raw.value == true
		elseif t == "int" or t == "float" or t == "double" or t == "token" then
			return tonumber(raw.value) or 0
		end
	end

	if typeof(existingVal) == "Vector3" or propName == "Size" or propName == "Position" or propName == "Velocity" then
		if type(raw) == "table" and (raw.x ~= nil or raw[1] ~= nil) then
			return parseVector3(raw)
		end
	end
	if typeof(existingVal) == "CFrame" or propName == "CFrame" then
		if type(raw) == "table" then
			return parseCFrame(raw)
		end
	end
	if typeof(existingVal) == "Color3" or string.find(propName, "Color") then
		if type(raw) == "string" or type(raw) == "table" then
			return parseColor3(raw)
		end
	end
	if typeof(existingVal) == "UDim2" or propName == "Size" and typeof(existingVal) == "UDim2" then
		if type(raw) == "table" and (raw.xs ~= nil or raw.xo ~= nil) then
			return parseUDim2(raw)
		end
	end
	if typeof(existingVal) == "Vector2" then
		if type(raw) == "table" then
			return parseVector2(raw)
		end
	end
	if typeof(existingVal) == "BrickColor" and type(raw) == "string" then
		return BrickColor.new(raw)
	end
	if typeof(existingVal) == "EnumItem" then
		if type(raw) == "string" then
			if string.sub(raw, 1, 5) == "Enum." then
				return parseEnumString(raw)
			end
			local enumType = existingVal.EnumType
			local okItem, item = pcall(function()
				return (enumType :: any)[raw]
			end)
			if okItem and item then
				return item
			end
		elseif type(raw) == "number" then
			for _, item in ipairs(existingVal.EnumType:GetEnumItems()) do
				if item.Value == raw then
					return item
				end
			end
		end
	end
	if type(raw) == "string" and string.sub(raw, 1, 5) == "Enum." then
		return parseEnumString(raw)
	end
	return raw
end

local function serializeValue(val: any): any
	local t = typeof(val)
	if t == "string" or t == "number" or t == "boolean" then
		return val
	elseif t == "Vector3" then
		return { ["$type"] = "Vector3", x = val.X, y = val.Y, z = val.Z }
	elseif t == "Vector2" then
		return { ["$type"] = "Vector2", x = val.X, y = val.Y }
	elseif t == "Color3" then
		return {
			["$type"] = "Color3",
			r = val.R,
			g = val.G,
			b = val.B,
			hex = "#" .. val:ToHex(),
		}
	elseif t == "BrickColor" then
		return val.Name
	elseif t == "CFrame" then
		local c = { val:GetComponents() }
		return {
			["$type"] = "CFrame",
			x = val.Position.X,
			y = val.Position.Y,
			z = val.Position.Z,
			components = c,
		}
	elseif t == "UDim2" then
		return {
			["$type"] = "UDim2",
			xs = val.X.Scale,
			xo = val.X.Offset,
			ys = val.Y.Scale,
			yo = val.Y.Offset,
		}
	elseif t == "UDim" then
		return { ["$type"] = "UDim", scale = val.Scale, offset = val.Offset }
	elseif t == "EnumItem" then
		return tostring(val)
	elseif t == "Instance" then
		return getInstancePath(val)
	end
	return tostring(val)
end

local function applyProperties(inst: Instance, props: { [string]: any }?, attributes: { [string]: any }?, tags: { string }?)
	local applied = {}
	if props then
		for k, v in pairs(props) do
			local okRead, existing = pcall(function()
				return (inst :: any)[k]
			end)
			local converted = decodeTypedValue(k, v, if okRead then existing else nil)
			local okWrite, errWrite = pcall(function()
				(inst :: any)[k] = converted
			end)
			if okWrite then
				table.insert(applied, k)
			else
				warn("[RoSight] Failed property " .. k .. ": " .. tostring(errWrite))
			end
		end
	end
	if attributes then
		for k, v in pairs(attributes) do
			pcall(function()
				inst:SetAttribute(k, v)
			end)
		end
	end
	if tags then
		for _, tagName in ipairs(tags) do
			pcall(function()
				CollectionService:AddTag(inst, tagName)
			end)
		end
	end
	return applied
end

local function withUndoRecording(name: string, displayName: string, fn: () -> any)
	local recordingId = ChangeHistoryService:TryBeginRecording(name, displayName)
	local ok, resultOrErr = pcall(fn)
	if recordingId then
		if ok then
			ChangeHistoryService:FinishRecording(recordingId, Enum.FinishRecordingOperation.Commit)
		else
			ChangeHistoryService:FinishRecording(recordingId, Enum.FinishRecordingOperation.Cancel)
		end
	end
	if not ok then
		error(resultOrErr)
	end
	return resultOrErr
end

-- ================= COMMAND HANDLERS =================
local Handlers = {}

function Handlers.capture_viewport(args)
	if not okCaptureSvc or not StudioCaptureService then
		return { ok = false, error = "StudioCaptureService unavailable in this Studio build" }
	end

	local cam = workspace.CurrentCamera
	local prevCFrame = if cam then cam.CFrame else nil
	if cam and args.cameraPosition then
		local pos = parseVector3(args.cameraPosition)
		local look = if args.cameraLookAt then parseVector3(args.cameraLookAt) else Vector3.new(0, 0, 0)
		cam.CFrame = CFrame.lookAt(pos, look)
		task.wait(0.08)
	end

	local okPerm, canCap = pcall(function()
		return StudioCaptureService:CanCaptureScreenshot()
	end)
	if okPerm and not canCap then
		pcall(function()
			StudioCaptureService:RequestScreenshotPermissionAsync()
		end)
	end

	local uiCaptureMode = nil
	pcall(function()
		local enumObj = (Enum :: any).StudioCaptureUIMode
		if enumObj then
			uiCaptureMode = if args.uiMode == "WithUI" then enumObj.All else enumObj.None
		end
	end)

	local opts: any = {
		Format = Enum.StudioCaptureScreenshotFormat.PNG,
	}
	if uiCaptureMode then
		opts.UICaptureMode = uiCaptureMode
	end

	local captureObj = StudioCaptureService:CaptureScreenshot(opts)
	if not captureObj then
		return { ok = false, error = "StudioCaptureService permission not granted or returned nil" }
	end
	local deadline = os.clock() + 8
	while captureObj.BufferStatus == Enum.StudioCaptureBufferStatus.Pending and os.clock() < deadline do
		task.wait(0.04)
	end

	if cam and prevCFrame and args.restoreCamera ~= false and args.cameraPosition then
		cam.CFrame = prevCFrame
	end

	if captureObj.BufferStatus ~= Enum.StudioCaptureBufferStatus.Ready then
		local errs = {}
		pcall(function()
			errs = captureObj:GetErrors()
		end)
		return {
			ok = false,
			status = tostring(captureObj.BufferStatus),
			error = "Capture failed: " .. table.concat(errs, "; "),
		}
	end

	local buf = captureObj:GetBuffer()
	local b64 = bufferToBase64(buf)
	local vpSize = if cam then cam.ViewportSize else Vector2.new(1280, 720)
	return {
		ok = true,
		width = math.floor(vpSize.X),
		height = math.floor(vpSize.Y),
		byteLength = buffer.len(buf),
		base64Png = b64,
	}
end

function Handlers.capture_multiview(args)
	local target = resolvePath(args.targetPath or "game.Workspace")
	if not target then
		error("Target instance not found: " .. tostring(args.targetPath))
	end

	local center = Vector3.new(0, 4, 0)
	local size = Vector3.new(20, 12, 20)
	if target:IsA("Model") then
		local cf, sz = target:GetBoundingBox()
		center = cf.Position
		size = sz
	elseif target:IsA("BasePart") then
		center = target.Position
		size = target.Size
	end

	local radius = tonumber(args.radius) or math.max(18, size.Magnitude * 1.35)
	local cam = workspace.CurrentCamera
	if not cam then
		error("Workspace.CurrentCamera not found")
	end
	local origCFrame = cam.CFrame

	local angleOffsets = {
		front = Vector3.new(0, radius * 0.38, radius),
		right = Vector3.new(radius, radius * 0.38, 0),
		back = Vector3.new(0, radius * 0.38, -radius),
		left = Vector3.new(-radius, radius * 0.38, 0),
		top_iso = Vector3.new(radius * 0.72, radius * 0.9, radius * 0.72),
	}

	local angles = args.angles or { "front", "right", "back", "top_iso" }
	local frames = {}
	for _, angleName in ipairs(angles) do
		local offset = angleOffsets[angleName] or angleOffsets.top_iso
		cam.CFrame = CFrame.lookAt(center + offset, center)
		task.wait(0.1)
		local res = Handlers.capture_viewport({ restoreCamera = false })
		res.angle = angleName
		table.insert(frames, res)
	end

	cam.CFrame = origCFrame
	return { ok = true, center = serializeValue(center), radius = radius, frames = frames }
end

function Handlers.get_camera()
	local cam = workspace.CurrentCamera
	if not cam then
		error("CurrentCamera not found")
	end
	return {
		cframe = serializeValue(cam.CFrame),
		position = serializeValue(cam.CFrame.Position),
		lookVector = serializeValue(cam.CFrame.LookVector),
		fieldOfView = cam.FieldOfView,
		viewportSize = serializeValue(cam.ViewportSize),
	}
end

function Handlers.set_camera(args)
	local cam = workspace.CurrentCamera
	if not cam then
		error("CurrentCamera not found")
	end
	if args.fieldOfView then
		cam.FieldOfView = args.fieldOfView
	end
	if args.focusPath then
		local target = resolvePath(args.focusPath)
		if not target then
			error("focusPath not found: " .. tostring(args.focusPath))
		end
		local center = Vector3.new(0, 4, 0)
		local size = Vector3.new(16, 12, 16)
		if target:IsA("Model") then
			local cf, sz = target:GetBoundingBox()
			center = cf.Position
			size = sz
		elseif target:IsA("BasePart") then
			center = target.Position
			size = target.Size
		end
		local mult = tonumber(args.distanceMultiplier) or 1.8
		local dist = math.max(14, size.Magnitude * mult)
		local angle = args.angle or "iso"
		local offset = Vector3.new(dist * 0.72, dist * 0.55, dist * 0.72)
		if angle == "front" then
			offset = Vector3.new(0, dist * 0.25, dist)
		elseif angle == "side" then
			offset = Vector3.new(dist, dist * 0.25, 0)
		elseif angle == "top" then
			offset = Vector3.new(0, dist * 1.15, dist * 0.08)
		end
		cam.CFrame = CFrame.lookAt(center + offset, center)
	elseif args.position then
		local pos = parseVector3(args.position)
		local look = if args.lookAt then parseVector3(args.lookAt) else cam.Focus.Position
		cam.CFrame = CFrame.lookAt(pos, look)
	end
	return Handlers.get_camera()
end

function Handlers.spatial_scan(args)
	local cam = workspace.CurrentCamera
	if not cam then
		error("CurrentCamera not found")
	end
	local root = resolvePath(args.rootPath or "game.Workspace")
	if not root then
		error("rootPath not found")
	end
	local maxParts = args.maxParts or 60
	local vp = cam.ViewportSize
	local visibleParts = {}
	for _, desc in ipairs(root:GetDescendants()) do
		if desc:IsA("BasePart") and desc.Transparency < 1 then
			local pt, onScreen = cam:WorldToViewportPoint(desc.Position)
			if onScreen and pt.Z > 0 then
				table.insert(visibleParts, {
					name = desc.Name,
					path = getInstancePath(desc),
					className = desc.ClassName,
					distance = math.floor(pt.Z * 100) / 100,
					screenX = math.floor(pt.X),
					screenY = math.floor(pt.Y),
					size = serializeValue(desc.Size),
					material = tostring(desc.Material),
				})
				if #visibleParts >= maxParts then
					break
				end
			end
		end
	end

	local rayHits = {}
	local grid = tonumber(args.raycastGrid) or 3
	if grid > 0 then
		local params = RaycastParams.new()
		params.FilterType = Enum.RaycastFilterType.Exclude
		for gx = 1, grid do
			for gy = 1, grid do
				local sx = (gx / (grid + 1)) * vp.X
				local sy = (gy / (grid + 1)) * vp.Y
				local unitRay = cam:ViewportPointToRay(sx, sy)
				local hit = workspace:Raycast(unitRay.Origin, unitRay.Direction * 1000, params)
				if hit then
					table.insert(rayHits, {
						screenX = math.floor(sx),
						screenY = math.floor(sy),
						hitPath = getInstancePath(hit.Instance),
						position = serializeValue(hit.Position),
						normal = serializeValue(hit.Normal),
						distance = math.floor(hit.Distance * 100) / 100,
					})
				end
			end
		end
	end

	return {
		viewportSize = serializeValue(vp),
		visiblePartCount = #visibleParts,
		visibleParts = visibleParts,
		rayHits = rayHits,
	}
end

function Handlers.get_gui_layout(args)
	local root = resolvePath(args.rootPath or "game.StarterGui")
	if not root then
		error("rootPath not found")
	end
	local maxDepth = args.maxDepth or 6
	local function walkGui(inst: Instance, depth: number)
		local node: any = {
			name = inst.Name,
			className = inst.ClassName,
			path = getInstancePath(inst),
		}
		if inst:IsA("GuiObject") then
			node.visible = inst.Visible
			node.zIndex = inst.ZIndex
			node.absolutePosition = serializeValue(inst.AbsolutePosition)
			node.absoluteSize = serializeValue(inst.AbsoluteSize)
			pcall(function()
				if (inst :: any).Text ~= nil then
					node.text = (inst :: any).Text
				end
			end)
		elseif inst:IsA("LayerCollector") then
			node.enabled = inst.Enabled
			node.absoluteSize = serializeValue(inst.AbsoluteSize)
		end
		if depth < maxDepth then
			local children = {}
			for _, ch in ipairs(inst:GetChildren()) do
				table.insert(children, walkGui(ch, depth + 1))
			end
			node.children = children
		end
		return node
	end
	return walkGui(root, 0)
end

function Handlers.get_tree(args)
	local root = resolvePath(args.rootPath or "game")
	if not root then
		error("rootPath not found: " .. tostring(args.rootPath))
	end
	local maxDepth = args.maxDepth or 3
	local maxChildren = args.maxChildren or 120

	local function walk(inst: Instance, depth: number)
		local node: any = {
			name = inst.Name,
			className = inst.ClassName,
			path = getInstancePath(inst),
		}
		if depth < maxDepth then
			local list = inst:GetChildren()
			local children = {}
			for i = 1, math.min(#list, maxChildren) do
				table.insert(children, walk(list[i], depth + 1))
			end
			node.children = children
			if #list > maxChildren then
				node.truncatedChildren = #list - maxChildren
			end
		else
			node.childCount = #inst:GetChildren()
		end
		return node
	end
	return walk(root, 0)
end

function Handlers.find_instances(args)
	local root = resolvePath(args.rootPath or "game")
	if not root then
		error("rootPath not found")
	end
	local limit = args.limit or 50
	local needle = if args.nameContains then string.lower(args.nameContains) else nil
	local results = {}
	for _, desc in ipairs(root:GetDescendants()) do
		local ok = true
		if args.className and not desc:IsA(args.className) then
			ok = false
		end
		if ok and needle and not string.find(string.lower(desc.Name), needle, 1, true) then
			ok = false
		end
		if ok and args.tag and not CollectionService:HasTag(desc, args.tag) then
			ok = false
		end
		if ok then
			table.insert(results, {
				name = desc.Name,
				className = desc.ClassName,
				path = getInstancePath(desc),
			})
			if #results >= limit then
				break
			end
		end
	end
	return { count = #results, instances = results }
end

local COMMON_PROPS = {
	"Name", "ClassName", "Archivable", "Anchored", "CanCollide", "CastShadow",
	"Color", "Material", "Transparency", "Reflectance", "Size", "Position",
	"Orientation", "CFrame", "Shape", "Text", "TextColor3", "BackgroundColor3",
	"BackgroundTransparency", "Visible", "Enabled", "Disabled", "ClockTime",
	"Brightness", "Range", "Shadows", "StudsPerTileU", "StudsPerTileV",
}

function Handlers.get_properties(args)
	local inst = resolvePath(args.path)
	if not inst then
		error("Instance not found: " .. tostring(args.path))
	end
	local propList = args.properties or COMMON_PROPS
	local props = {}
	for _, propName in ipairs(propList) do
		local ok, val = pcall(function()
			return (inst :: any)[propName]
		end)
		if ok and val ~= nil and typeof(val) ~= "function" then
			props[propName] = serializeValue(val)
		end
	end
	return {
		path = getInstancePath(inst),
		className = inst.ClassName,
		properties = props,
		attributes = inst:GetAttributes(),
		tags = CollectionService:GetTags(inst),
	}
end

function Handlers.get_selection()
	local sel = Selection:Get()
	local items = {}
	for _, inst in ipairs(sel) do
		table.insert(items, {
			name = inst.Name,
			className = inst.ClassName,
			path = getInstancePath(inst),
		})
	end
	return { count = #items, selection = items }
end

function Handlers.set_selection(args)
	local targets = {}
	for _, p in ipairs(args.paths or {}) do
		local inst = resolvePath(p)
		if inst then
			table.insert(targets, inst)
		end
	end
	Selection:Set(targets)
	return { selected = #targets }
end

function Handlers.create_instance(args)
	return withUndoRecording("RoSightCreate", "RoSight Create " .. tostring(args.className), function()
		local parent = resolvePath(args.parentPath or "game.Workspace")
		if not parent then
			error("Parent not found: " .. tostring(args.parentPath))
		end
		local inst = Instance.new(args.className)
		if args.name then
			inst.Name = args.name
		end
		if inst:IsA("BasePart") and (not args.properties or args.properties.Anchored == nil) then
			inst.Anchored = true
		end
		applyProperties(inst, args.properties, args.attributes, args.tags)
		inst.Parent = parent
		return {
			ok = true,
			name = inst.Name,
			className = inst.ClassName,
			path = getInstancePath(inst),
		}
	end)
end

function Handlers.set_properties(args)
	return withUndoRecording("RoSightSetProps", "RoSight Set Properties", function()
		local inst = resolvePath(args.path)
		if not inst then
			error("Instance not found: " .. tostring(args.path))
		end
		local applied = applyProperties(inst, args.properties, args.attributes, args.tags)
		return {
			ok = true,
			path = getInstancePath(inst),
			appliedProperties = applied,
		}
	end)
end

function Handlers.transform_instance(args)
	return withUndoRecording("RoSightTransform", "RoSight Transform", function()
		local inst = resolvePath(args.path)
		if not inst then
			error("Instance not found: " .. tostring(args.path))
		end
		if inst:IsA("BasePart") then
			if args.size then
				inst.Size = parseVector3(args.size)
			elseif args.scale then
				inst.Size = inst.Size * args.scale
			end
			local cf = inst.CFrame
			if args.position then
				cf = CFrame.new(parseVector3(args.position)) * (cf - cf.Position)
			elseif args.translate then
				cf = cf + parseVector3(args.translate)
			end
			if args.rotationDeg then
				local rx = math.rad(args.rotationDeg.x or 0)
				local ry = math.rad(args.rotationDeg.y or 0)
				local rz = math.rad(args.rotationDeg.z or 0)
				cf = CFrame.new(cf.Position) * CFrame.Angles(rx, ry, rz)
			end
			inst.CFrame = cf
			return { ok = true, path = getInstancePath(inst), cframe = serializeValue(inst.CFrame), size = serializeValue(inst.Size) }
		elseif inst:IsA("Model") then
			if args.scale then
				inst:ScaleTo(inst:GetScale() * args.scale)
			end
			local cf = inst:GetPivot()
			if args.position then
				cf = CFrame.new(parseVector3(args.position)) * (cf - cf.Position)
			elseif args.translate then
				cf = cf + parseVector3(args.translate)
			end
			if args.rotationDeg then
				local rx = math.rad(args.rotationDeg.x or 0)
				local ry = math.rad(args.rotationDeg.y or 0)
				local rz = math.rad(args.rotationDeg.z or 0)
				cf = CFrame.new(cf.Position) * CFrame.Angles(rx, ry, rz)
			end
			inst:PivotTo(cf)
			return { ok = true, path = getInstancePath(inst), pivot = serializeValue(inst:GetPivot()) }
		end
		error("Instance must be a BasePart or Model")
	end)
end

function Handlers.clone_reparent_delete(args)
	return withUndoRecording("RoSightBatchOp", "RoSight " .. tostring(args.action), function()
		local affected = {}
		local targetParent = if args.targetParentPath then resolvePath(args.targetParentPath) else nil
		for _, p in ipairs(args.paths or {}) do
			local inst = resolvePath(p)
			if inst then
				if args.action == "delete" then
					table.insert(affected, p)
					inst:Destroy()
				elseif args.action == "rename" and args.newName then
					inst.Name = args.newName
					table.insert(affected, getInstancePath(inst))
				elseif args.action == "reparent" and targetParent then
					inst.Parent = targetParent
					table.insert(affected, getInstancePath(inst))
				elseif args.action == "clone" then
					local copy = inst:Clone()
					if copy then
						if args.newName then
							copy.Name = args.newName
						end
						copy.Parent = targetParent or inst.Parent
						table.insert(affected, getInstancePath(copy))
					end
				end
			end
		end
		return { ok = true, action = args.action, affected = affected }
	end)
end

function Handlers.build_composite(args)
	return withUndoRecording("RoSightComposite", "RoSight Build " .. tostring(args.modelName), function()
		local parent = resolvePath(args.parentPath or "game.Workspace")
		if not parent then
			error("parentPath not found")
		end
		local existing = parent:FindFirstChild(args.modelName)
		if existing then
			existing:Destroy()
		end
		local model = Instance.new("Model")
		model.Name = args.modelName
		local origin = parseVector3(args.origin or { x = 0, y = 0, z = 0 })

		local createdCount = 0
		local function buildNode(nodeSpec: any, nodeParent: Instance, isTopLevel: boolean)
			local inst = Instance.new(nodeSpec.className)
			inst.Name = nodeSpec.name
			if inst:IsA("BasePart") then
				inst.Anchored = true
			end
			local props = nodeSpec.properties or {}
			applyProperties(inst, props, nodeSpec.attributes, nodeSpec.tags)
			if isTopLevel and inst:IsA("BasePart") and (origin.X ~= 0 or origin.Y ~= 0 or origin.Z ~= 0) then
				if props.Position and not props.CFrame then
					inst.Position = inst.Position + origin
				elseif props.CFrame then
					inst.CFrame = inst.CFrame + origin
				end
			end
			inst.Parent = nodeParent
			createdCount += 1
			if args.primaryPartName and inst:IsA("BasePart") and inst.Name == args.primaryPartName then
				model.PrimaryPart = inst
			end
			if type(nodeSpec.children) == "table" then
				for _, ch in ipairs(nodeSpec.children) do
					buildNode(ch, inst, false)
				end
			end
		end

		for _, n in ipairs(args.nodes or {}) do
			buildNode(n, model, true)
		end
		model.Parent = parent
		return {
			ok = true,
			path = getInstancePath(model),
			createdCount = createdCount,
		}
	end)
end

function Handlers.edit_terrain(args)
	return withUndoRecording("RoSightTerrain", "RoSight Edit Terrain", function()
		local terrain = workspace.Terrain
		local pos = parseVector3(args.position or { x = 0, y = 0, z = 0 })
		local matName = args.material or "Grass"
		local mat = (Enum.Material :: any)[matName] or Enum.Material.Grass
		local cf = CFrame.new(pos)
		if args.action == "fill_block" then
			local sz = parseVector3(args.size or { x = 32, y = 8, z = 32 })
			terrain:FillBlock(cf, sz, mat)
		elseif args.action == "fill_ball" then
			terrain:FillBall(pos, tonumber(args.radius) or 16, mat)
		elseif args.action == "fill_cylinder" then
			terrain:FillCylinder(cf, tonumber(args.height) or 12, tonumber(args.radius) or 16, mat)
		elseif args.action == "clear_region" then
			local sz = parseVector3(args.size or { x = 32, y = 16, z = 32 })
			local region = Region3.new(pos - sz * 0.5, pos + sz * 0.5):ExpandToGrid(4)
			terrain:FillRegion(region, 4, Enum.Material.Air)
		elseif args.action == "replace_material" then
			local sz = parseVector3(args.size or { x = 64, y = 32, z = 64 })
			local targetMat = (Enum.Material :: any)[args.targetMaterial or "Snow"] or Enum.Material.Snow
			local region = Region3.new(pos - sz * 0.5, pos + sz * 0.5):ExpandToGrid(4)
			terrain:ReplaceMaterial(region, 4, mat, targetMat)
		end
		return { ok = true, action = args.action, material = tostring(mat) }
	end)
end

function Handlers.configure_lighting(args)
	return withUndoRecording("RoSightLighting", "RoSight Configure Lighting", function()
		if args.clockTime ~= nil then
			Lighting.ClockTime = args.clockTime
		end
		if args.brightness ~= nil then
			Lighting.Brightness = args.brightness
		end
		if args.geographicLatitude ~= nil then
			Lighting.GeographicLatitude = args.geographicLatitude
		end
		if args.ambient ~= nil then
			Lighting.Ambient = parseColor3(args.ambient)
		end
		if args.outdoorAmbient ~= nil then
			Lighting.OutdoorAmbient = parseColor3(args.outdoorAmbient)
		end
		if args.colorShiftTop ~= nil then
			Lighting.ColorShift_Top = parseColor3(args.colorShiftTop)
		end
		if args.globalShadows ~= nil then
			Lighting.GlobalShadows = args.globalShadows
		end
		if args.exposureCompensation ~= nil then
			Lighting.ExposureCompensation = args.exposureCompensation
		end

		local function upsertEffect(clsName: string, defaultName: string, cfg: { [string]: any }?)
			if not cfg then
				return
			end
			local fx = Lighting:FindFirstChildOfClass(clsName)
			if not fx then
				fx = Instance.new(clsName)
				fx.Name = defaultName
				fx.Parent = Lighting
			end
			applyProperties(fx, cfg, nil, nil)
		end

		upsertEffect("Atmosphere", "RoSightAtmosphere", args.atmosphere)
		upsertEffect("BloomEffect", "RoSightBloom", args.bloom)
		upsertEffect("ColorCorrectionEffect", "RoSightColorCorrection", args.colorCorrection)

		return {
			ok = true,
			clockTime = Lighting.ClockTime,
			brightness = Lighting.Brightness,
			globalShadows = Lighting.GlobalShadows,
		}
	end)
end

function Handlers.csg_operation(args)
	return withUndoRecording("RoSightCSG", "RoSight CSG " .. tostring(args.operation), function()
		local target = resolvePath(args.targetPath)
		if not target or not target:IsA("BasePart") then
			error("targetPath must resolve to a BasePart")
		end
		if args.operation == "separate" then
			local parts = GeometryService:SeparateAsync(target)
			local paths = {}
			for _, p in ipairs(parts) do
				p.Parent = target.Parent
				table.insert(paths, getInstancePath(p))
			end
			target:Destroy()
			return { ok = true, operation = "separate", parts = paths }
		end

		local others = {}
		for _, op in ipairs(args.otherPaths or {}) do
			local inst = resolvePath(op)
			if inst and inst:IsA("BasePart") then
				table.insert(others, inst)
			end
		end
		local resultParts = if args.operation == "union"
			then GeometryService:UnionAsync(target, others)
			else GeometryService:SubtractAsync(target, others)

		local createdPaths = {}
		for _, resPart in ipairs(resultParts) do
			if args.name then
				resPart.Name = args.name
			end
			resPart.Parent = target.Parent
			table.insert(createdPaths, getInstancePath(resPart))
		end
		target:Destroy()
		for _, o in ipairs(others) do
			o:Destroy()
		end
		return { ok = true, operation = args.operation, results = createdPaths }
	end)
end

function Handlers.undo_redo(args)
	local steps = args.steps or 1
	for _ = 1, steps do
		if args.action == "undo" then
			ChangeHistoryService:Undo()
		else
			ChangeHistoryService:Redo()
		end
	end
	return { ok = true, action = args.action, steps = steps }
end

local function readSourceSafe(sc: LuaSourceContainer): string
	local okEd, src = pcall(function()
		return ScriptEditorService:GetEditorSource(sc)
	end)
	if okEd and type(src) == "string" then
		return src
	end
	return (sc :: any).Source
end

local function writeSourceSafe(sc: LuaSourceContainer, newSource: string)
	local okEd = pcall(function()
		ScriptEditorService:UpdateSourceAsync(sc, function()
			return newSource
		end)
	end)
	if not okEd then
		(sc :: any).Source = newSource
	end
end

function Handlers.read_script(args)
	local inst = resolvePath(args.path)
	if not inst or not inst:IsA("LuaSourceContainer") then
		error("LuaSourceContainer not found at: " .. tostring(args.path))
	end
	local src = readSourceSafe(inst)
	local lines = string.split(src, "\n")
	if args.startLine or args.endLine then
		local s = math.max(1, args.startLine or 1)
		local e = math.min(#lines, args.endLine or #lines)
		local slice = {}
		for i = s, e do
			table.insert(slice, lines[i])
		end
		src = table.concat(slice, "\n")
	end
	return {
		path = getInstancePath(inst),
		className = inst.ClassName,
		lineCount = #lines,
		source = src,
	}
end

function Handlers.write_script(args)
	return withUndoRecording("RoSightWriteScript", "RoSight Write Script", function()
		local inst = resolvePath(args.path)
		local created = false
		if not inst then
			local segments = string.split(string.gsub(args.path, "^game%.?", ""), ".")
			local leafName = segments[#segments]
			table.remove(segments, #segments)
			local parentPath = if #segments > 0 then "game." .. table.concat(segments, ".") else "game.ServerScriptService"
			local parent = resolvePath(parentPath)
			if not parent then
				error("Parent path not found: " .. parentPath)
			end
			local sc = Instance.new(args.className or "Script")
			sc.Name = leafName
			sc.Parent = parent
			inst = sc
			created = true
		end
		if not inst or not inst:IsA("LuaSourceContainer") then
			error("Target is not a LuaSourceContainer")
		end
		writeSourceSafe(inst, args.source)
		if args.disabled ~= nil and (inst:IsA("Script") or inst:IsA("LocalScript")) then
			(inst :: any).Disabled = args.disabled
		end
		if args.runContext and inst:IsA("Script") then
			pcall(function()
				inst.RunContext = (Enum.RunContext :: any)[args.runContext]
			end)
		end
		return {
			ok = true,
			created = created,
			path = getInstancePath(inst),
			className = inst.ClassName,
			bytes = #args.source,
		}
	end)
end

function Handlers.patch_script(args)
	return withUndoRecording("RoSightPatchScript", "RoSight Patch Script", function()
		local inst = resolvePath(args.path)
		if not inst or not inst:IsA("LuaSourceContainer") then
			error("LuaSourceContainer not found at: " .. tostring(args.path))
		end
		local src = readSourceSafe(inst)
		local startIdx, endIdx = string.find(src, args.find, 1, true)
		if not startIdx then
			error("Target snippet not found in script")
		end
		local updated = src
		local replacements = 0
		if args.replaceAll then
			while true do
				local s, e = string.find(updated, args.find, 1, true)
				if not s then
					break
				end
				updated = string.sub(updated, 1, s - 1) .. args.replace .. string.sub(updated, e + 1)
				replacements += 1
			end
		else
			updated = string.sub(src, 1, startIdx - 1) .. args.replace .. string.sub(src, endIdx + 1)
			replacements = 1
		end
		writeSourceSafe(inst, updated)
		return { ok = true, path = getInstancePath(inst), replacements = replacements }
	end)
end

function Handlers.grep_scripts(args)
	local root = resolvePath(args.rootPath or "game")
	if not root then
		error("rootPath not found")
	end
	local query = if args.caseSensitive then args.query else string.lower(args.query)
	local maxMatches = args.maxMatches or 40
	local matches = {}
	for _, desc in ipairs(root:GetDescendants()) do
		if desc:IsA("LuaSourceContainer") then
			local src = readSourceSafe(desc)
			local lines = string.split(src, "\n")
			for lineNo, lineText in ipairs(lines) do
				local hay = if args.caseSensitive then lineText else string.lower(lineText)
				if string.find(hay, query, 1, true) then
					table.insert(matches, {
						path = getInstancePath(desc),
						line = lineNo,
						text = string.sub(lineText, 1, 180),
					})
					if #matches >= maxMatches then
						return { count = #matches, matches = matches }
					end
				end
			end
		end
	end
	return { count = #matches, matches = matches }
end

function Handlers.open_script(args)
	local inst = resolvePath(args.path)
	if not inst or not inst:IsA("LuaSourceContainer") then
		error("LuaSourceContainer not found at: " .. tostring(args.path))
	end
	local ok, err = pcall(function()
		ScriptEditorService:OpenScriptDocumentAsync(inst, { Line = args.line or 1 })
	end)
	if not ok then
		ok, err = pcall(function()
			ScriptEditorService:OpenScriptDocumentAsync(inst)
		end)
	end
	if not ok then
		error("OpenScriptDocumentAsync failed: " .. tostring(err))
	end
	return { ok = true, path = getInstancePath(inst), line = args.line or 1 }
end

function Handlers.execute_luau(args)
	local runFn = function()
		local fn, compileErr = loadstring(args.code, "@RoSightEval")
		if not fn then
			error("Luau compile error: " .. tostring(compileErr))
		end
		local logs = {}
		local env = setmetatable({
			print = function(...)
				local parts = {}
				for i = 1, select("#", ...) do
					table.insert(parts, tostring(select(i, ...)))
				end
				table.insert(logs, table.concat(parts, "\t"))
			end,
			warn = function(...)
				local parts = {}
				for i = 1, select("#", ...) do
					table.insert(parts, tostring(select(i, ...)))
				end
				table.insert(logs, "[WARN] " .. table.concat(parts, "\t"))
			end,
		}, { __index = getfenv() })
		setfenv(fn, env)
		local results = table.pack(xpcall(fn, debug.traceback))
		local okExec = results[1]
		if not okExec then
			error(tostring(results[2]))
		end
		local returns = {}
		for i = 2, results.n do
			table.insert(returns, serializeValue(results[i]))
		end
		return { ok = true, output = logs, returns = returns }
	end

	if args.recordUndo == false then
		return runFn()
	end
	return withUndoRecording(args.recordingName or "RoSightExecuteLuau", "RoSight Execute Luau", runFn)
end

function Handlers.dump_scripts(args)
	local root = resolvePath(args.rootPath or "game.ServerScriptService")
	if not root then
		error("rootPath not found")
	end
	local rootPrefix = getInstancePath(root) .. "."
	local scripts = {}
	for _, desc in ipairs(root:GetDescendants()) do
		if desc:IsA("LuaSourceContainer") then
			local full = getInstancePath(desc)
			local rel = string.gsub(full, "^" .. string.gsub(rootPrefix, "([%.%+%-%*%?%[%]%^%$%(%)%%])", "%%%1"), "")
			rel = string.gsub(rel, "%.", "/")
			table.insert(scripts, {
				name = desc.Name,
				className = desc.ClassName,
				path = full,
				relativePath = rel,
				source = readSourceSafe(desc),
			})
		end
	end
	return { count = #scripts, scripts = scripts }
end

function Handlers.playtest_control(args)
	local action = args.action or "status"
	if action == "run" then
		pcall(function()
			RunService:Run()
		end)
	elseif action == "pause" then
		pcall(function()
			RunService:Pause()
		end)
	elseif action == "stop" then
		pcall(function()
			RunService:Stop()
		end)
	end
	return {
		ok = true,
		action = action,
		isEdit = RunService:IsEdit(),
		isRunning = RunService:IsRunning(),
		isRunMode = RunService:IsRunMode(),
	}
end

function Handlers.get_console_output(args)
	local hist = LogService:GetLogHistory()
	local limit = args.limit or 60
	local out = {}
	local startIdx = math.max(1, #hist - limit + 1)
	for i = startIdx, #hist do
		local item = hist[i]
		local level = tostring(item.messageType):gsub("Enum%.MessageType%.Message", "")
		if not args.level or args.level == "all" or args.level == level then
			table.insert(out, {
				timestamp = item.timestamp,
				level = level,
				message = item.message,
			})
		end
	end
	return { logs = out }
end

function Handlers.insert_asset(args)
	return withUndoRecording("RoSightInsertAsset", "RoSight Insert Asset", function()
		local parent = resolvePath(args.parentPath or "game.Workspace")
		if not parent then
			error("parentPath not found")
		end
		local loaded: any = nil
		local okGet, objs = pcall(function()
			return game:GetObjects("rbxassetid://" .. tostring(args.assetId))
		end)
		if okGet and type(objs) == "table" and #objs > 0 then
			loaded = objs
		else
			local model = InsertService:LoadAsset(args.assetId)
			loaded = model:GetChildren()
			model:Destroy()
		end

		local inserted = {}
		for _, item in ipairs(loaded) do
			if args.name and #loaded == 1 then
				item.Name = args.name
			end
			if args.position then
				local pos = parseVector3(args.position)
				if item:IsA("Model") then
					item:PivotTo(CFrame.new(pos))
				elseif item:IsA("BasePart") then
					item.Position = pos
				end
			end
			item.Parent = parent
			table.insert(inserted, getInstancePath(item))
		end
		return { ok = true, assetId = args.assetId, inserted = inserted }
	end)
end

local EXPORT_PROPS = {
	"Name", "Anchored", "CanCollide", "CastShadow", "Color", "Material",
	"Transparency", "Reflectance", "Size", "CFrame", "Shape", "Source",
	"Disabled", "Text", "TextColor3", "BackgroundColor3", "BackgroundTransparency",
	"SizeConstraint", "Visible", "Enabled", "Range", "Brightness", "Face",
	"LightInfluence", "CanvasSize", "TextScaled", "Font",
}

function Handlers.export_tree_json(args)
	local inst = resolvePath(args.path)
	if not inst then
		error("Instance not found: " .. tostring(args.path))
	end
	local function serializeNode(node: Instance): any
		local props = {}
		for _, propName in ipairs(EXPORT_PROPS) do
			local ok, val = pcall(function()
				return (node :: any)[propName]
			end)
			if ok and val ~= nil and typeof(val) ~= "function" then
				if propName == "Source" then
					props[propName] = { ["$type"] = "ProtectedString", value = tostring(val) }
				else
					props[propName] = serializeValue(val)
				end
			end
		end
		local children = {}
		for _, ch in ipairs(node:GetChildren()) do
			table.insert(children, serializeNode(ch))
		end
		return {
			className = node.ClassName,
			properties = props,
			children = children,
		}
	end
	return { tree = { serializeNode(inst) } }
end

function Handlers.import_tree_json(args)
	return withUndoRecording("RoSightImportRbxmx", "RoSight Import RBXMX", function()
		local parent = resolvePath(args.parentPath or "game.Workspace")
		if not parent then
			error("parentPath not found")
		end
		local roots = {}
		local function createNode(nodeSpec: any, nodeParent: Instance)
			local okNew, inst = pcall(function()
				return Instance.new(nodeSpec.className)
			end)
			if not okNew or not inst then
				return nil
			end
			applyProperties(inst, nodeSpec.properties, nil, nil)
			inst.Parent = nodeParent
			for _, ch in ipairs(nodeSpec.children or {}) do
				createNode(ch, inst)
			end
			return inst
		end
		for _, nodeSpec in ipairs(args.tree or {}) do
			local created = createNode(nodeSpec, parent)
			if created then
				table.insert(roots, getInstancePath(created))
			end
		end
		return { imported = roots }
	end)
end

function Handlers.align_and_arrange(args)
	return withUndoRecording("RoSightAlignArrange", "RoSight Align & Arrange", function()
		local targets = {}
		if type(args.paths) == "table" and #args.paths > 0 then
			for _, p in ipairs(args.paths) do
				local inst = resolvePath(p)
				if inst then
					table.insert(targets, inst)
				end
			end
		else
			targets = Selection:Get()
		end
		if #targets == 0 then
			error("No target instances provided or selected in Studio")
		end

		local function getPivotPos(inst: Instance): Vector3
			if inst:IsA("Model") then
				return inst:GetPivot().Position
			elseif inst:IsA("BasePart") then
				return inst.Position
			end
			return Vector3.new(0, 0, 0)
		end

		local function setPivotPos(inst: Instance, pos: Vector3)
			if inst:IsA("Model") then
				local p = inst:GetPivot()
				inst:PivotTo(CFrame.new(pos) * p.Rotation)
			elseif inst:IsA("BasePart") then
				inst.CFrame = CFrame.new(pos) * inst.CFrame.Rotation
			end
		end

		local action = tostring(args.action or "align")
		local axis = string.lower(tostring(args.axis or "x"))
		local updated = 0

		if action == "anchor_all" or action == "unanchor_all" then
			local anchored = (action == "anchor_all")
			for _, inst in ipairs(targets) do
				if inst:IsA("BasePart") then
					inst.Anchored = anchored
					updated += 1
				end
				for _, d in ipairs(inst:GetDescendants()) do
					if d:IsA("BasePart") then
						d.Anchored = anchored
						updated += 1
					end
				end
			end
			return { action = action, updated = updated }
		end

		if action == "weld_all" then
			local parts = {}
			for _, inst in ipairs(targets) do
				if inst:IsA("BasePart") then
					table.insert(parts, inst)
				end
				for _, d in ipairs(inst:GetDescendants()) do
					if d:IsA("BasePart") then
						table.insert(parts, d)
					end
				end
			end
			if #parts < 2 then
				return { action = "weld_all", created = 0 }
			end
			local root = parts[1]
			for i = 2, #parts do
				local w = Instance.new("WeldConstraint")
				w.Part0 = root
				w.Part1 = parts[i]
				w.Parent = root
				updated += 1
			end
			return { action = "weld_all", root = getInstancePath(root), created = updated }
		end

		if action == "snap_grid" then
			local g = math.max(0.05, tonumber(args.gridSize) or 1)
			for _, inst in ipairs(targets) do
				local p = getPivotPos(inst)
				local snapped = Vector3.new(
					math.round(p.X / g) * g,
					math.round(p.Y / g) * g,
					math.round(p.Z / g) * g
				)
				setPivotPos(inst, snapped)
				updated += 1
			end
			return { action = "snap_grid", gridSize = g, updated = updated }
		end

		if action == "drop_to_floor" then
			local params = RaycastParams.new()
			params.FilterType = Enum.RaycastFilterType.Exclude
			params.FilterDescendantsInstances = targets
			for _, inst in ipairs(targets) do
				local p = getPivotPos(inst)
				local hit = workspace:Raycast(p + Vector3.new(0, 2, 0), Vector3.new(0, -500, 0), params)
				if hit then
					local halfY = 0
					if inst:IsA("BasePart") then
						halfY = inst.Size.Y * 0.5
					elseif inst:IsA("Model") then
						local _, sz = inst:GetBoundingBox()
						halfY = sz.Y * 0.5
					end
					setPivotPos(inst, Vector3.new(p.X, hit.Position.Y + halfY, p.Z))
					updated += 1
				end
			end
			return { action = "drop_to_floor", updated = updated }
		end

		if action == "align" or action == "distribute" then
			local coords = {}
			for _, inst in ipairs(targets) do
				local p = getPivotPos(inst)
				local v = if axis == "y" then p.Y elseif axis == "z" then p.Z else p.X
				table.insert(coords, { inst = inst, pos = p, val = v })
			end
			table.sort(coords, function(a, b)
				return a.val < b.val
			end)
			if action == "align" and #coords > 0 then
				local mode = tostring(args.mode or "center")
				local targetVal = coords[1].val
				if mode == "max" then
					targetVal = coords[#coords].val
				elseif mode == "center" then
					targetVal = (coords[1].val + coords[#coords].val) * 0.5
				end
				for _, item in ipairs(coords) do
					local p = item.pos
					local np = if axis == "y"
						then Vector3.new(p.X, targetVal, p.Z)
						elseif axis == "z" then Vector3.new(p.X, p.Y, targetVal)
						else Vector3.new(targetVal, p.Y, p.Z)
					setPivotPos(item.inst, np)
					updated += 1
				end
			elseif action == "distribute" and #coords >= 3 then
				local minV = coords[1].val
				local maxV = coords[#coords].val
				local step = (maxV - minV) / (#coords - 1)
				for i, item in ipairs(coords) do
					local v = minV + step * (i - 1)
					local p = item.pos
					local np = if axis == "y"
						then Vector3.new(p.X, v, p.Z)
						elseif axis == "z" then Vector3.new(p.X, p.Y, v)
						else Vector3.new(v, p.Y, p.Z)
					setPivotPos(item.inst, np)
					updated += 1
				end
			end
			return { action = action, axis = axis, updated = updated }
		end

		if action == "mirror" then
			local created = {}
			for _, inst in ipairs(targets) do
				local clone = inst:Clone()
				local p = getPivotPos(inst)
				local np = if axis == "y"
					then Vector3.new(p.X, -p.Y, p.Z)
					elseif axis == "z" then Vector3.new(p.X, p.Y, -p.Z)
					else Vector3.new(-p.X, p.Y, p.Z)
				clone.Parent = inst.Parent
				setPivotPos(clone, np)
				table.insert(created, getInstancePath(clone))
			end
			return { action = "mirror", axis = axis, created = created }
		end

		local source = targets[1]
		local basePos = getPivotPos(source)
		local count = math.clamp(tonumber(args.count) or 4, 1, 50)
		local spacing = tonumber(args.spacing) or 6
		local radius = tonumber(args.radius) or 14
		local created = {}

		if action == "array_linear" then
			local dir = if axis == "y"
				then Vector3.new(0, 1, 0)
				elseif axis == "z" then Vector3.new(0, 0, 1)
				else Vector3.new(1, 0, 0)
			for i = 1, count do
				local clone = source:Clone()
				clone.Name = source.Name .. "_" .. tostring(i)
				clone.Parent = source.Parent
				setPivotPos(clone, basePos + dir * (spacing * i))
				table.insert(created, getInstancePath(clone))
			end
		elseif action == "array_radial" then
			for i = 1, count do
				local theta = ((i - 1) / count) * math.pi * 2
				local offset = Vector3.new(math.cos(theta) * radius, 0, math.sin(theta) * radius)
				local clone = source:Clone()
				clone.Name = source.Name .. "_Ring" .. tostring(i)
				clone.Parent = source.Parent
				local cf = CFrame.lookAt(basePos + offset, basePos)
				if clone:IsA("Model") then
					clone:PivotTo(cf)
				elseif clone:IsA("BasePart") then
					clone.CFrame = cf
				end
				table.insert(created, getInstancePath(clone))
			end
		elseif action == "array_grid" then
			for ix = 0, count - 1 do
				for iz = 0, count - 1 do
					if ix ~= 0 or iz ~= 0 then
						local clone = source:Clone()
						clone.Name = string.format("%s_%d_%d", source.Name, ix, iz)
						clone.Parent = source.Parent
						setPivotPos(clone, basePos + Vector3.new(ix * spacing, 0, iz * spacing))
						table.insert(created, getInstancePath(clone))
					end
				end
			end
		end

		return { action = action, createdCount = #created, created = created }
	end)
end

function Handlers.ui_builder(args)
	return withUndoRecording("RoSightUiBuilder", "RoSight UI Builder", function()
		local preset = tostring(args.preset or "hud_topbar")
		local accent = parseColor3(args.accentColor or "#FF4D2E")
		local titleText = tostring(args.title or ("RoSight // " .. preset))

		if preset == "surface_monitor" or preset == "billboard_tag" then
			local parent = resolvePath(args.parentPath or "game.Workspace")
			if not parent then
				error("parentPath not found")
			end
			local hostPart = parent
			if not parent:IsA("BasePart") then
				local p = Instance.new("Part")
				p.Name = (args.name or ("RoSight_" .. preset)) .. "_Host"
				p.Anchored = true
				p.Size = if preset == "surface_monitor" then Vector3.new(10, 5, 0.6) else Vector3.new(2, 2, 2)
				p.Position = Vector3.new(0, 6, 8)
				p.Color = Color3.fromRGB(14, 17, 24)
				p.Material = Enum.Material.SmoothPlastic
				p.Parent = parent
				hostPart = p
			end

			local gui: LayerCollector
			if preset == "surface_monitor" then
				local sg = Instance.new("SurfaceGui")
				sg.Face = Enum.NormalId.Front
				sg.LightInfluence = 0
				gui = sg
			else
				local bg = Instance.new("BillboardGui")
				bg.Size = UDim2.fromOffset(220, 64)
				bg.StudsOffset = Vector3.new(0, 3, 0)
				bg.AlwaysOnTop = true
				gui = bg
			end
			gui.Name = args.name or ("RoSight_" .. preset)
			gui.Parent = hostPart

			local frame = Instance.new("Frame")
			frame.Size = UDim2.fromScale(1, 1)
			frame.BackgroundColor3 = Color3.fromRGB(12, 15, 22)
			frame.BorderSizePixel = 0
			frame.Parent = gui

			local stroke = Instance.new("UIStroke")
			stroke.Color = accent
			stroke.Thickness = 2
			stroke.Parent = frame

			local lbl = Instance.new("TextLabel")
			lbl.Size = UDim2.fromScale(0.92, 0.8)
			lbl.Position = UDim2.fromScale(0.04, 0.1)
			lbl.BackgroundTransparency = 1
			lbl.Font = Enum.Font.Code
			lbl.TextColor3 = Color3.fromRGB(244, 245, 247)
			lbl.TextScaled = true
			lbl.Text = titleText
			lbl.Parent = frame

			return { ok = true, preset = preset, path = getInstancePath(gui), hostPath = getInstancePath(hostPart) }
		end

		local parent = resolvePath(args.parentPath or "game.StarterGui")
		if not parent then
			error("parentPath not found")
		end

		local sg = Instance.new("ScreenGui")
		sg.Name = args.name or ("RoSight_" .. preset)
		sg.ResetOnSpawn = false
		sg.Parent = parent

		local card = Instance.new("Frame")
		card.Name = "Container"
		card.BackgroundColor3 = Color3.fromRGB(16, 19, 27)
		card.BorderSizePixel = 0
		card.Parent = sg

		if preset == "hud_topbar" then
			card.Position = UDim2.new(0.5, -240, 0, 16)
			card.Size = UDim2.fromOffset(480, 48)
		elseif preset == "health_bar" then
			card.Position = UDim2.new(0, 24, 1, -68)
			card.Size = UDim2.fromOffset(280, 36)
		elseif preset == "notification_toast" then
			card.Position = UDim2.new(1, -320, 1, -92)
			card.Size = UDim2.fromOffset(296, 68)
		elseif preset == "modal_dialog" then
			card.Position = UDim2.new(0.5, -190, 0.5, -120)
			card.Size = UDim2.fromOffset(380, 240)
		elseif preset == "inventory_grid" then
			card.Position = UDim2.new(0.5, -210, 0.5, -140)
			card.Size = UDim2.fromOffset(420, 280)
		else
			card.Position = UDim2.fromOffset(24, 24)
			card.Size = UDim2.fromOffset(300, 110)
		end

		local corner = Instance.new("UICorner")
		corner.CornerRadius = UDim.new(0, 10)
		corner.Parent = card

		local stroke = Instance.new("UIStroke")
		stroke.Color = accent
		stroke.Thickness = 1.5
		stroke.Parent = card

		local pad = Instance.new("UIPadding")
		pad.PaddingLeft = UDim.new(0, 14)
		pad.PaddingRight = UDim.new(0, 14)
		pad.PaddingTop = UDim.new(0, 10)
		pad.PaddingBottom = UDim.new(0, 10)
		pad.Parent = card

		local titleLbl = Instance.new("TextLabel")
		titleLbl.Name = "Title"
		titleLbl.Size = UDim2.new(1, 0, 0, 24)
		titleLbl.BackgroundTransparency = 1
		titleLbl.Font = Enum.Font.GothamBold
		titleLbl.TextSize = 15
		titleLbl.TextXAlignment = Enum.TextXAlignment.Left
		titleLbl.TextColor3 = Color3.fromRGB(244, 245, 247)
		titleLbl.Text = titleText
		titleLbl.Parent = card

		if preset == "health_bar" then
			local fill = Instance.new("Frame")
			fill.Name = "Fill"
			fill.Position = UDim2.fromOffset(0, 20)
			fill.Size = UDim2.new(0.82, 0, 0, 8)
			fill.BackgroundColor3 = accent
			fill.BorderSizePixel = 0
			fill.Parent = card
			local fc = Instance.new("UICorner")
			fc.CornerRadius = UDim.new(0, 4)
			fc.Parent = fill
		elseif preset == "inventory_grid" then
			local gridHolder = Instance.new("Frame")
			gridHolder.Name = "GridHolder"
			gridHolder.Position = UDim2.fromOffset(0, 32)
			gridHolder.Size = UDim2.new(1, 0, 1, -32)
			gridHolder.BackgroundTransparency = 1
			gridHolder.Parent = card

			local grid = Instance.new("UIGridLayout")
			grid.CellSize = UDim2.fromOffset(72, 72)
			grid.CellPadding = UDim2.fromOffset(8, 8)
			grid.Parent = gridHolder

			for slot = 1, 8 do
				local cell = Instance.new("Frame")
				cell.Name = "Slot_" .. tostring(slot)
				cell.BackgroundColor3 = Color3.fromRGB(26, 31, 44)
				cell.BorderSizePixel = 0
				cell.Parent = gridHolder
				local cc = Instance.new("UICorner")
				cc.CornerRadius = UDim.new(0, 6)
				cc.Parent = cell
			end
		end

		return { ok = true, preset = preset, path = getInstancePath(sg) }
	end)
end

local telemetryWidget: DockWidgetPluginGui? = nil

local SETTINGS_KEYS = {
	Studio = {
		"Theme", "Font", "Tab Width", "Auto-Indent Rule", "Show Grid",
		"Grid Size", "Rotate Increment", "Camera Speed", "Camera Mouse Wheel Speed",
		"Camera Shift Speed", "Script Editor Color Preset", "Text Wrapping",
		"Highlight Current Line", "Enable Autocomplete", "Format On Type",
		"Show Diagnostics Bar", "Show Whitespace", "Basic Objects Display Mode",
	},
	Rendering = {
		"QualityLevel", "EditQualityLevel", "GraphicsMode", "MeshPartDetailLevel",
		"ReloadAssets", "EnableFRM", "FramerateManagerMode",
	},
	Physics = {
		"AreRegionsShown", "AreContactPointsShown", "AreAwakePartsHighlighted",
		"AreAssembliesShown", "AreAnchorsShown", "AreOwnersShown", "ShowDecompositionGeometry",
		"PhysicsEnvironmentalThrottle", "ThrottleAdjustTime",
	},
	Network = {
		"HttpProxyEnabled", "HttpProxyURL", "IncomingReplicationLag",
		"PrintJoinSizeBreakdown", "PrintPhysicsErrors", "RenderStreamedRegions",
	},
	Diagnostics = {
		"ReportSoundWarnings", "IsScriptStackTracingEnabled",
	},
	["Task Scheduler"] = {
		"SchedulerDutyCycle", "SchedulerRate", "ThreadPoolSize",
	},
	["Game Options"] = {
		"VideoQuality",
	},
	Lua = {
		"DefaultWaitTime", "AreScriptStartsReported",
	},
}

local function resolveSettingsGroup(groupName: string): any
	if groupName == "StudioService" then
		return game:GetService("StudioService")
	elseif groupName == "DraggerService" then
		return game:GetService("DraggerService")
	elseif groupName == "UserGameSettings" then
		return UserSettings():GetService("UserGameSettings")
	end
	local s = settings()
	return (s :: any)[groupName]
end

function Handlers.settings_control(args)
	local action = tostring(args.action or "get_all")

	if action == "set_theme" then
		local targetName = string.lower(tostring(args.theme or "Dark"))
		local studio = settings().Studio
		if not args.forceUnsafe then
			return {
				ok = false,
				theme = studio.Theme.Name,
				reason = "Studio.Theme write requires UIContext main thread in Studio 0.749+; pass forceUnsafe=true only when synchronized, or use Studio Settings UI.",
			}
		end
		local themes = studio:GetAvailableThemes()
		local chosen = nil
		for _, t in ipairs(themes) do
			if string.lower(t.Name) == targetName then
				chosen = t
				break
			end
		end
		if not chosen then
			error("Theme not found: " .. tostring(args.theme))
		end
		studio.Theme = chosen
		return { ok = true, theme = studio.Theme.Name }
	end

	if action == "set_setting" then
		local groupName = tostring(args.group or "Studio")
		local propName = tostring(args.property or "")
		if propName == "" then
			error("property is required")
		end
		local targetObj = resolveSettingsGroup(groupName)
		if not targetObj then
			error("Settings group not found: " .. groupName)
		end
		local okPrev, prevVal = pcall(function()
			return (targetObj :: any)[propName]
		end)
		local converted = decodeTypedValue(propName, args.value, if okPrev then prevVal else nil)
		local okSet, errSet = pcall(function()
			(targetObj :: any)[propName] = converted
		end)
		if not okSet then
			error("Failed to set " .. groupName .. "." .. propName .. ": " .. tostring(errSet))
		end
		local okNow, nowVal = pcall(function()
			return (targetObj :: any)[propName]
		end)
		return {
			ok = true,
			group = groupName,
			property = propName,
			previous = if okPrev then serializeValue(prevVal) else nil,
			current = if okNow then serializeValue(nowVal) else nil,
		}
	end

	local out: any = {
		groups = {},
		availableThemes = {},
		draggerService = {},
		studioService = {},
		userGameSettings = {},
	}
	local okS, s = pcall(function()
		return settings()
	end)
	if okS and s then
		for gName, keyList in pairs(SETTINGS_KEYS) do
			local okG, grp = pcall(function()
				return (s :: any)[gName]
			end)
			if okG and grp then
				local vals = {}
				for _, k in ipairs(keyList) do
					local okP, v = pcall(function()
						return (grp :: any)[k]
					end)
					if okP then
						vals[k] = serializeValue(v)
					end
				end
				out.groups[gName] = vals
			end
		end
		pcall(function()
			for _, t in ipairs(s.Studio:GetAvailableThemes()) do
				table.insert(out.availableThemes, t.Name)
			end
		end)
	end

	local ds = game:GetService("DraggerService")
	for _, k in ipairs({
		"LinearSnapEnabled", "LinearSnapIncrement", "AngleSnapEnabled", "AngleSnapIncrement",
		"CollisionsEnabled", "JointsEnabled", "ShowPivotIndicator",
		"DraggerCoordinateSpace", "DraggerMovementMode",
	}) do
		local okP, v = pcall(function()
			return (ds :: any)[k]
		end)
		if okP then
			out.draggerService[k] = serializeValue(v)
		end
	end

	local ss = game:GetService("StudioService")
	for _, k in ipairs({
		"GridSize", "RotateIncrement", "UseLocalSpace", "StudioLocaleId",
		"DraggerSolveConstraints", "DrawConstraintsOnTop", "ShowConstraintDetails",
	}) do
		local okP, v = pcall(function()
			return (ss :: any)[k]
		end)
		if okP then
			out.studioService[k] = serializeValue(v)
		end
	end

	local okUgs, ugs = pcall(function()
		return UserSettings():GetService("UserGameSettings")
	end)
	if okUgs and ugs then
		for _, k in ipairs({
			"ControlMode", "RotationType", "ComputerCameraMovementMode",
			"MouseSensitivity", "SavedQualityLevel", "VREnabled", "VignetteEnabled",
		}) do
			local okP, v = pcall(function()
				return (ugs :: any)[k]
			end)
			if okP then
				out.userGameSettings[k] = serializeValue(v)
			end
		end
	end

	return out
end

function Handlers.visualization_modes(args)
	local vms = game:GetService("VisualizationModeService")
	local action = tostring(args.action or "list")

	if action == "set" then
		local catNeedle = if args.category then string.lower(tostring(args.category)) else nil
		local modeNeedle = if args.mode then string.lower(tostring(args.mode)) else nil
		local enabledVal = args.enabled == true
		local updated = {}
		for _, cat in ipairs(vms:GetChildren()) do
			local catMatch = (not catNeedle) or (string.lower(cat.Name) == catNeedle)
			if catMatch then
				if not modeNeedle then
					local okCat = pcall(function()
						(cat :: any).Enabled = enabledVal
					end)
					if okCat then
						table.insert(updated, cat.Name)
					end
				else
					for _, m in ipairs(cat:GetChildren()) do
						if string.lower(m.Name) == modeNeedle then
							local okM = pcall(function()
								(m :: any).Enabled = enabledVal
							end)
							if okM then
								table.insert(updated, cat.Name .. "." .. m.Name)
							end
						end
					end
				end
			end
		end
		return { ok = true, enabled = enabledVal, updated = updated }
	end

	local categories = {}
	for _, cat in ipairs(vms:GetChildren()) do
		local okCatEn, catEn = pcall(function()
			return (cat :: any).Enabled
		end)
		local modes = {}
		for _, m in ipairs(cat:GetChildren()) do
			local okMEn, mEn = pcall(function()
				return (m :: any).Enabled
			end)
			table.insert(modes, {
				name = m.Name,
				className = m.ClassName,
				enabled = if okMEn then mEn else nil,
			})
		end
		table.insert(categories, {
			name = cat.Name,
			className = cat.ClassName,
			enabled = if okCatEn then catEn else nil,
			modes = modes,
		})
	end
	return { categoryCount = #categories, categories = categories }
end

function Handlers.deep_inspect(args)
	if args.showRoSightWidget ~= nil and telemetryWidget then
		telemetryWidget.Enabled = (args.showRoSightWidget == true)
	end

	local services = {}
	for _, c in ipairs(game:GetChildren()) do
		table.insert(services, {
			name = c.Name,
			className = c.ClassName,
			childCount = #c:GetChildren(),
		})
	end

	local coreGuiChildren = {}
	pcall(function()
		for _, c in ipairs(game:GetService("CoreGui"):GetChildren()) do
			table.insert(coreGuiChildren, { name = c.Name, className = c.ClassName })
		end
	end)

	local pluginGuiChildren = {}
	pcall(function()
		for _, c in ipairs(game:GetService("PluginGuiService"):GetChildren()) do
			table.insert(pluginGuiChildren, { name = c.Name, className = c.ClassName })
		end
	end)

	local reflInfo: any = { available = false, classCount = 0 }
	pcall(function()
		local refl = game:GetService("ReflectionService")
		if refl then
			reflInfo.available = true
			local classes = (refl :: any):GetClasses()
			if type(classes) == "table" then
				reflInfo.classCount = #classes
			end
			if args.className then
				local props = (refl :: any):GetPropertiesOfClass(tostring(args.className))
				if type(props) == "table" then
					local pNames = {}
					for _, p in ipairs(props) do
						table.insert(pNames, p.Name)
					end
					reflInfo.inspectedClass = tostring(args.className)
					reflInfo.properties = pNames
				end
			end
		end
	end)

	local stats = game:GetService("Stats")
	local soundSvc = game:GetService("SoundService")
	local physSvc = game:GetService("PhysicsService")
	local cGroups = {}
	pcall(function()
		cGroups = physSvc:GetRegisteredCollisionGroups()
	end)

	return {
		serviceCount = #services,
		services = services,
		reflection = reflInfo,
		coreGuiCount = #coreGuiChildren,
		coreGuiChildren = coreGuiChildren,
		pluginGuiChildren = pluginGuiChildren,
		stats = {
			totalMemoryMb = math.floor(stats:GetTotalMemoryUsageMb() * 100) / 100,
			instanceCount = stats.InstanceCount,
			primitivesCount = stats.PrimitivesCount,
			movingPrimitivesCount = stats.MovingPrimitivesCount,
			heartbeatTimeMs = math.floor(stats.HeartbeatTimeMs * 1000) / 1000,
			physicsStepTimeMs = math.floor(stats.PhysicsStepTimeMs * 1000) / 1000,
		},
		environment = {
			workspace = {
				Gravity = workspace.Gravity,
				GlobalWind = serializeValue(workspace.GlobalWind),
				AirDensity = workspace.AirDensity,
				FallenPartsDestroyHeight = workspace.FallenPartsDestroyHeight,
				StreamingEnabled = workspace.StreamingEnabled,
			},
			lighting = {
				ClockTime = Lighting.ClockTime,
				Brightness = Lighting.Brightness,
				GlobalShadows = Lighting.GlobalShadows,
			},
			soundService = {
				AmbientReverb = tostring(soundSvc.AmbientReverb),
				DopplerScale = soundSvc.DopplerScale,
				DistanceFactor = soundSvc.DistanceFactor,
				RolloffScale = soundSvc.RolloffScale,
			},
			collisionGroups = cGroups,
		},
		roSightWidgetVisible = if telemetryWidget then telemetryWidget.Enabled else nil,
	}
end

function Handlers.physics_collision_groups(args)
	local ps = game:GetService("PhysicsService")
	local action = tostring(args.action or "list")

	if action == "register" then
		local name = tostring(args.groupName or "")
		if name == "" then error("groupName is required") end
		ps:RegisterCollisionGroup(name)
		return { ok = true, action = "register", groupName = name, groups = ps:GetRegisteredCollisionGroups() }
	elseif action == "unregister" then
		local name = tostring(args.groupName or "")
		if name == "" then error("groupName is required") end
		ps:UnregisterCollisionGroup(name)
		return { ok = true, action = "unregister", groupName = name, groups = ps:GetRegisteredCollisionGroups() }
	elseif action == "set_collidable" then
		local gA = tostring(args.groupName or "")
		local gB = tostring(args.otherGroupName or "Default")
		local col = args.collidable == true
		ps:CollisionGroupSetCollidable(gA, gB, col)
		return { ok = true, action = "set_collidable", groupA = gA, groupB = gB, collidable = col }
	elseif action == "assign_part" then
		return withUndoRecording("RoSightAssignCollisionGroup", "Assign CollisionGroup", function()
			local inst = resolvePath(args.partPath)
			if not inst then error("partPath not found") end
			local groupName = tostring(args.groupName or "Default")
			local updated = 0
			if inst:IsA("BasePart") then
				inst.CollisionGroup = groupName
				updated += 1
			end
			for _, d in ipairs(inst:GetDescendants()) do
				if d:IsA("BasePart") then
					d.CollisionGroup = groupName
					updated += 1
				end
			end
			return { ok = true, action = "assign_part", groupName = groupName, updatedParts = updated }
		end)
	end

	return { groups = ps:GetRegisteredCollisionGroups() }
end

function Handlers.dismiss_overlays(args)
	local CoreGui = game:GetService("CoreGui")
	local okVim, vim = pcall(function()
		return game:GetService("VirtualInputManager")
	end)
	local targets = { "dismiss", "ignore", "close", "not now", "skip", "got it" }
	if type(args.preferredButtons) == "table" and #args.preferredButtons > 0 then
		targets = {}
		for _, b in ipairs(args.preferredButtons) do
			table.insert(targets, string.lower(tostring(b)))
		end
	end

	local protectedRoots = {
		RobloxGui = true,
		ViewSelectorScreenGui = true,
		ImageLoader = true,
	}

	local dismissed = {}
	for _, gui in ipairs(CoreGui:GetChildren()) do
		if gui:IsA("ScreenGui") and gui.Enabled and not protectedRoots[gui.Name] then
			local clickedButton = false
			for _, desc in ipairs(gui:GetDescendants()) do
				local okTxt, txt = pcall(function()
					return (desc :: any).Text
				end)
				if okTxt and type(txt) == "string" and #txt > 0 then
					local low = string.lower(txt)
					for _, needle in ipairs(targets) do
						if low == needle then
							local btn: Instance? = if desc:IsA("GuiButton") then desc else desc.Parent
							if btn and btn:IsA("GuiObject") and btn.Visible then
								local cx = btn.AbsolutePosition.X + btn.AbsoluteSize.X * 0.5
								local cy = btn.AbsolutePosition.Y + btn.AbsoluteSize.Y * 0.5
								if okVim and vim then
									pcall(function()
										vim:SendMouseButtonEvent(cx, cy, 0, true, game, 1)
										task.wait(0.05)
										vim:SendMouseButtonEvent(cx, cy, 0, false, game, 1)
									end)
								end
								clickedButton = true
								table.insert(dismissed, {
									gui = gui.Name,
									buttonText = txt,
									clickedAt = { x = math.floor(cx), y = math.floor(cy) },
								})
								break
							end
						end
					end
				end
			end
			if clickedButton or string.find(string.lower(gui.Name), "notif", 1, true) then
				gui.Enabled = false
				if not clickedButton then
					table.insert(dismissed, { gui = gui.Name, action = "disabled_screen_gui" })
				end
			end
		end
	end

	return {
		ok = true,
		dismissedCount = #dismissed,
		dismissed = dismissed,
	}
end

local ICON_MATRICES = {
	crown = {
		"Y...Y...Y",
		"Y..YYY..Y",
		"YY.YGY.YY",
		"YYYYGYYYY",
		"YYYYYYYYY",
		".BBBBBBB.",
	},
	star = {
		"....Y....",
		"...YYY...",
		"YYYYYYYYY",
		".YYYYYYY.",
		"..YYYYY..",
		".YYY.YYY.",
		"YY.....YY",
	},
	heart = {
		".RR...RR.",
		"RRRR.RRRR",
		"RRRRWRRRR",
		"RRRRRRRRR",
		".RRRRRRR.",
		"..RRRRR..",
		"...RRR...",
		"....R....",
	},
	sword = {
		"......CC.",
		".....CCC.",
		"....CCC..",
		"...CCC...",
		".GGCC....",
		"..BG.....",
		".BB.G....",
		"WW.......",
	},
	shield = {
		".BBBBBBB.",
		"BBCCCCCBB",
		"BBCWWWCBB",
		"BBCWWWCBB",
		".BCWWWCb.",
		"..BCCCB..",
		"...BBB...",
	},
	coin = {
		"..YYYYY..",
		".YYGGGYY.",
		"YYGGWGGYY",
		"YYGGWGGYY",
		"YYGGWGGYY",
		".YYGGGYY.",
		"..YYYYY..",
	},
	gem = {
		"..CCCCC..",
		".CCWWWCC.",
		"CCWWCWWCC",
		"CCCCCCCCC",
		".CCCCCCC.",
		"..CCCCC..",
		"...CCC...",
	},
	bolt = {
		"....YYYY.",
		"...YYYY..",
		"..YYYY...",
		".YYYYYYY.",
		"...YYYY..",
		"..YYYY...",
		".YYY.....",
	},
	trophy = {
		"YYYYYYYYY",
		"Y.YYYYY.Y",
		".YYYYYYY.",
		"..YYYYY..",
		"....Y....",
		"...YYY...",
		"..GGGGG..",
	},
	key = {
		".YYYYY...",
		"YY...YY..",
		"YY...YY..",
		".YYYYY...",
		"...Y.....",
		"...YYY...",
		"...Y.....",
		"...YYY...",
	},
	skull = {
		"..WWWWW..",
		".WWWWWWW.",
		"WW.WWW.WW",
		"WWWWWWWWW",
		".WW.W.WW.",
		"..WWWWW..",
	},
	arrow = {
		"....G....",
		"...GGG...",
		"..GGGGG..",
		".GGGGGGG.",
		"...GGG...",
		"...GGG...",
		"...GGG...",
	},
}

local ICON_CHAR_COLORS = {
	Y = Color3.fromRGB(255, 208, 56),
	G = Color3.fromRGB(48, 224, 140),
	B = Color3.fromRGB(56, 152, 255),
	b = Color3.fromRGB(36, 108, 210),
	R = Color3.fromRGB(245, 72, 92),
	W = Color3.fromRGB(242, 248, 255),
	C = Color3.fromRGB(64, 232, 255),
}

function Handlers.inject_icon_block(args)
	local preset = string.lower(tostring(args.preset or "crown"))
	local matrix = args.matrix
	if type(matrix) ~= "table" or #matrix == 0 then
		matrix = ICON_MATRICES[preset] or ICON_MATRICES.crown
	end

	local parentInst = resolvePath(args.parent or "game.Workspace") or workspace
	local modelName = tostring(args.name or ("RoSightIcon_" .. preset))
	local voxelSize = tonumber(args.voxelSize) or 0.9
	local basePos = parseVector3(args.position) or Vector3.new(0, 6, 0)
	local primaryOverride = args.color and parseColor3(args.color) or nil
	local secondaryOverride = args.secondaryColor and parseColor3(args.secondaryColor) or nil
	local animateSpin = args.animateSpin ~= false
	local addPedestal = args.pedestal ~= false
	local labelText = args.label ~= nil and tostring(args.label) or string.upper(preset)

	local existing = parentInst:FindFirstChild(modelName)
	if existing and args.replace ~= false then
		existing:Destroy()
	end

	local voxelCount = 0
	local createdModel = nil

	withUndoRecording("RoSightInjectIconBlock", "RoSight Inject Icon Block", function()
		local model = Instance.new("Model")
		model.Name = modelName
		model.Parent = parentInst
		createdModel = model

		local rows = #matrix
		local cols = 1
		for _, rowStr in ipairs(matrix) do
			cols = math.max(cols, #tostring(rowStr))
		end

		local centerPart = Instance.new("Part")
		centerPart.Name = "CorePivot"
		centerPart.Size = Vector3.new(voxelSize, voxelSize, voxelSize)
		centerPart.Transparency = 1
		centerPart.CanCollide = false
		centerPart.Anchored = true
		centerPart.CFrame = CFrame.new(basePos + Vector3.new(0, (rows * voxelSize) * 0.5 + 1.2, 0))
		centerPart.Parent = model
		model.PrimaryPart = centerPart

		local halfX = (cols + 1) * 0.5
		local halfY = (rows + 1) * 0.5

		for r = 1, rows do
			local rowStr = tostring(matrix[r])
			for c = 1, #rowStr do
				local ch = string.sub(rowStr, c, c)
				if ch ~= "." and ch ~= " " and ch ~= "_" then
					voxelCount += 1
					local voxel = Instance.new("Part")
					voxel.Name = string.format("Voxel_%d_%d", r, c)
					voxel.Size = Vector3.new(voxelSize * 0.96, voxelSize * 0.96, voxelSize * 1.15)
					voxel.Anchored = true
					voxel.CanCollide = false
					voxel.TopSurface = Enum.SurfaceType.Smooth
					voxel.BottomSurface = Enum.SurfaceType.Smooth

					local useCol = ICON_CHAR_COLORS[ch] or Color3.fromRGB(255, 208, 56)
					if primaryOverride and (ch == "Y" or ch == "R" or ch == "B" or ch == "C" or ch == "G") then
						useCol = primaryOverride
					elseif secondaryOverride and ch == "W" then
						useCol = secondaryOverride
					end
					voxel.Color = useCol
					voxel.Material = (ch == "W" or ch == "C" or ch == "G") and Enum.Material.Neon or Enum.Material.SmoothPlastic

					local ox = (c - halfX) * voxelSize
					local oy = (halfY - r) * voxelSize
					voxel.CFrame = centerPart.CFrame * CFrame.new(ox, oy, 0)
					voxel.Parent = model
				end
			end
		end

		local glow = Instance.new("PointLight")
		glow.Name = "IconGlow"
		glow.Color = primaryOverride or Color3.fromRGB(255, 214, 92)
		glow.Brightness = 2.2
		glow.Range = math.max(12, cols * voxelSize * 2)
		glow.Parent = centerPart

		if addPedestal then
			local pedestal = Instance.new("Part")
			pedestal.Name = "BasePedestal"
			pedestal.Shape = Enum.PartType.Cylinder
			pedestal.Size = Vector3.new(1.2, cols * voxelSize + 2.4, cols * voxelSize + 2.4)
			pedestal.Anchored = true
			pedestal.Material = Enum.Material.Slate
			pedestal.Color = Color3.fromRGB(28, 34, 46)
			pedestal.CFrame = CFrame.new(basePos + Vector3.new(0, 0.6, 0)) * CFrame.Angles(0, 0, math.rad(90))
			pedestal.Parent = model
		end

		if labelText ~= "" then
			local bb = Instance.new("BillboardGui")
			bb.Name = "IconTag"
			bb.Size = UDim2.new(0, 140, 0, 34)
			bb.StudsOffset = Vector3.new(0, (rows * voxelSize) * 0.5 + 2.2, 0)
			bb.AlwaysOnTop = true
			bb.Parent = centerPart

			local tl = Instance.new("TextLabel")
			tl.Name = "Title"
			tl.Size = UDim2.new(1, 0, 1, 0)
			tl.BackgroundColor3 = Color3.fromRGB(15, 21, 31)
			tl.BackgroundTransparency = 0.2
			tl.TextColor3 = Color3.fromRGB(240, 246, 252)
			tl.Font = Enum.Font.GothamBold
			tl.TextScaled = true
			tl.Text = labelText
			tl.Parent = bb

			local corner = Instance.new("UICorner")
			corner.CornerRadius = UDim.new(0, 6)
			corner.Parent = tl
		end

		model:SetAttribute("RoSightPreset", preset)
		model:SetAttribute("RoSightVoxelCount", voxelCount)
		CollectionService:AddTag(model, "RoSightIconBlock")

		if animateSpin then
			local spinScript = Instance.new("Script")
			spinScript.Name = "IconSpinController"
			spinScript.Source = [[
local RunService = game:GetService("RunService")
local model = script.Parent
local pivot = model:WaitForChild("CorePivot")
local baseCf = pivot.CFrame
local elapsed = 0

RunService.Heartbeat:Connect(function(dt)
	elapsed += dt
	local targetCf = baseCf * CFrame.new(0, math.sin(elapsed * 2.4) * 0.55, 0) * CFrame.Angles(0, elapsed * 1.4, 0)
	local delta = targetCf * pivot.CFrame:Inverse()
	for _, obj in ipairs(model:GetChildren()) do
		if obj:IsA("BasePart") and obj.Name ~= "BasePedestal" then
			obj.CFrame = delta * obj.CFrame
		end
	end
end)
]]
			spinScript.Parent = model
		end
	end)

	return {
		ok = true,
		path = getInstancePath(createdModel),
		preset = preset,
		voxelCount = voxelCount,
		animateSpin = animateSpin,
	}
end

local ANIMATION_PRESETS = {
	hero_victory = {
		priority = Enum.AnimationPriority.Action,
		loop = true,
		keyframes = {
			{ time = 0.0, rootY = 0, rArm = { 10, 0, 15 }, lArm = { 10, 0, -15 }, torso = { 0, 0, 0 } },
			{ time = 0.35, rootY = 1.6, rArm = { 165, 0, 18 }, lArm = { 165, 0, -18 }, torso = { -8, 15, 0 } },
			{ time = 0.7, rootY = 0.8, rArm = { 150, 10, 25 }, lArm = { 150, -10, -25 }, torso = { -4, -15, 0 } },
			{ time = 1.1, rootY = 0, rArm = { 10, 0, 15 }, lArm = { 10, 0, -15 }, torso = { 0, 0, 0 } },
		},
	},
	collect_burst = {
		priority = Enum.AnimationPriority.Action2,
		loop = false,
		keyframes = {
			{ time = 0.0, rootY = 0, rArm = { 30, 0, 20 }, lArm = { 30, 0, -20 }, torso = { 5, 0, 0 } },
			{ time = 0.2, rootY = 2.0, rArm = { 175, 0, 10 }, lArm = { 175, 0, -10 }, torso = { -12, 180, 0 } },
			{ time = 0.5, rootY = 0, rArm = { 0, 0, 5 }, lArm = { 0, 0, -5 }, torso = { 0, 360, 0 } },
		},
	},
	walk_cycle = {
		priority = Enum.AnimationPriority.Movement,
		loop = true,
		keyframes = {
			{ time = 0.0, rootY = 0, rArm = { 35, 0, 0 }, lArm = { -35, 0, 0 }, torso = { 4, 8, 0 } },
			{ time = 0.3, rootY = 0.25, rArm = { -35, 0, 0 }, lArm = { 35, 0, 0 }, torso = { 4, -8, 0 } },
			{ time = 0.6, rootY = 0, rArm = { 35, 0, 0 }, lArm = { -35, 0, 0 }, torso = { 4, 8, 0 } },
		},
	},
	sword_slash = {
		priority = Enum.AnimationPriority.Action3,
		loop = false,
		keyframes = {
			{ time = 0.0, rootY = 0, rArm = { 140, -35, 25 }, lArm = { 35, 10, -20 }, torso = { 0, -30, 0 } },
			{ time = 0.18, rootY = 0.2, rArm = { 25, 65, -20 }, lArm = { -20, -15, -35 }, torso = { 14, 45, 0 } },
			{ time = 0.45, rootY = 0, rArm = { 0, 0, 10 }, lArm = { 0, 0, -10 }, torso = { 0, 0, 0 } },
		},
	},
}

local function makePose(name, degX, degY, degZ, posVec)
	local pose = Instance.new("Pose")
	pose.Name = name
	pose.Weight = 1
	pose.CFrame = CFrame.new(posVec or Vector3.new(0, 0, 0))
		* CFrame.Angles(math.rad(degX or 0), math.rad(degY or 0), math.rad(degZ or 0))
	return pose
end

function Handlers.inject_animation(args)
	local mode = string.lower(tostring(args.mode or "keyframe_sequence"))
	local presetName = string.lower(tostring(args.preset or "hero_victory"))
	local animName = tostring(args.name or ("RoSightAnim_" .. presetName))

	if mode == "tween_loop" or mode == "cframe_procedural" then
		local target = resolvePath(args.target or "")
		if not target then
			error("inject_animation procedural mode requires valid target path")
		end
		local scriptName = animName
		local existing = target:FindFirstChild(scriptName)
		if existing then
			existing:Destroy()
		end
		local src
		if mode == "tween_loop" then
			src = [[
local TweenService = game:GetService("TweenService")
local part = script.Parent
if not part:IsA("BasePart") then return end
local startPos = part.Position
local info = TweenInfo.new(1.2, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true)
local tween = TweenService:Create(part, info, { Position = startPos + Vector3.new(0, 3, 0) })
tween:Play()
]]
		else
			src = [[
local RunService = game:GetService("RunService")
local part = script.Parent
if not part:IsA("BasePart") then return end
local baseCf = part.CFrame
local t = 0
RunService.Heartbeat:Connect(function(dt)
	t += dt
	part.CFrame = baseCf * CFrame.new(0, math.sin(t * 2.5) * 0.8, 0) * CFrame.Angles(0, t * 1.8, 0)
end)
]]
		end
		local scr = Instance.new("Script")
		withUndoRecording("RoSightInjectProceduralAnim", "RoSight Inject Procedural Animation", function()
			scr.Name = scriptName
			scr.Source = src
			scr.Parent = target
		end)
		return {
			ok = true,
			mode = mode,
			path = getInstancePath(scr),
			target = getInstancePath(target),
		}
	end

	local animFolder = resolvePath(args.parent or "game.ReplicatedStorage.RoSightAnimations")
	if not animFolder then
		local rs = game:GetService("ReplicatedStorage")
		animFolder = rs:FindFirstChild("RoSightAnimations")
		if not animFolder then
			animFolder = Instance.new("Folder")
			animFolder.Name = "RoSightAnimations"
			animFolder.Parent = rs
		end
	end

	local existing = animFolder:FindFirstChild(animName)
	if existing and args.replace ~= false then
		existing:Destroy()
	end

	local spec = ANIMATION_PRESETS[presetName] or ANIMATION_PRESETS.hero_victory
	local frames = (type(args.keyframes) == "table" and #args.keyframes > 0) and args.keyframes or spec.keyframes
	local seq = nil
	local keyframeCount = 0

	withUndoRecording("RoSightInjectKeyframeAnim", "RoSight Inject KeyframeSequence", function()
		seq = Instance.new("KeyframeSequence")
		seq.Name = animName
		seq.Loop = args.loop ~= nil and (args.loop == true) or spec.loop
		seq.Priority = spec.priority
		seq:SetAttribute("RoSightPreset", presetName)

		for idx, kfSpec in ipairs(frames) do
			keyframeCount += 1
			local kf = Instance.new("Keyframe")
			kf.Name = tostring(kfSpec.name or ("Keyframe_" .. tostring(idx)))
			kf.Time = tonumber(kfSpec.time) or ((idx - 1) * 0.35)

			local hrp = makePose("HumanoidRootPart", 0, 0, 0, Vector3.new(0, tonumber(kfSpec.rootY) or 0, 0))
			local torsoAngles = kfSpec.torso or { 0, 0, 0 }
			local torso = makePose("UpperTorso", torsoAngles[1], torsoAngles[2], torsoAngles[3])
			local rArmAngles = kfSpec.rArm or { 0, 0, 0 }
			local lArmAngles = kfSpec.lArm or { 0, 0, 0 }
			local rArm = makePose("RightUpperArm", rArmAngles[1], rArmAngles[2], rArmAngles[3])
			local lArm = makePose("LeftUpperArm", lArmAngles[1], lArmAngles[2], lArmAngles[3])

			rArm.Parent = torso
			lArm.Parent = torso
			torso.Parent = hrp
			hrp.Parent = kf
			kf.Parent = seq
		end

		seq.Parent = animFolder
	end)

	return {
		ok = true,
		mode = "keyframe_sequence",
		preset = presetName,
		path = getInstancePath(seq),
		keyframeCount = keyframeCount,
		loop = seq.Loop,
	}
end

function Handlers.inject_game_system(args)
	local blueprint = string.lower(tostring(args.blueprint or "coin_arena"))
	local systemName = tostring(args.name or "RoSightCoinArena")
	local origin = parseVector3(args.position) or Vector3.new(48, 2, 0)
	local targetScore = math.max(1, tonumber(args.targetScore) or 50)

	local existingArena = workspace:FindFirstChild(systemName)
	if existingArena and args.replace ~= false then
		existingArena:Destroy()
	end

	local arenaModel = nil
	local spawnedIcons = {}

	withUndoRecording("RoSightInjectGameSystem", "RoSight Inject Complete Game System", function()
		arenaModel = Instance.new("Model")
		arenaModel.Name = systemName
		arenaModel:SetAttribute("RoSightBlueprint", blueprint)
		arenaModel:SetAttribute("TargetScore", targetScore)
		arenaModel.Parent = workspace

		local floor = Instance.new("Part")
		floor.Name = "ArenaPlatform"
		floor.Size = Vector3.new(44, 2, 44)
		floor.Anchored = true
		floor.Material = Enum.Material.Slate
		floor.Color = Color3.fromRGB(22, 28, 40)
		floor.CFrame = CFrame.new(origin)
		floor.Parent = arenaModel
		arenaModel.PrimaryPart = floor

		local trimColors = {
			Vector3.new(-20, 4, -20),
			Vector3.new(20, 4, -20),
			Vector3.new(-20, 4, 20),
			Vector3.new(20, 4, 20),
		}
		for i, offset in ipairs(trimColors) do
			local pylon = Instance.new("Part")
			pylon.Name = "ArenaBeacon_" .. tostring(i)
			pylon.Size = Vector3.new(2, 8, 2)
			pylon.Anchored = true
			pylon.Material = Enum.Material.Neon
			pylon.Color = Color3.fromRGB(0, 212, 255)
			pylon.CFrame = CFrame.new(origin + offset)
			pylon.Parent = arenaModel
		end

		local rs = game:GetService("ReplicatedStorage")
		local eventsFolder = rs:FindFirstChild("RoSightEvents")
		if not eventsFolder then
			eventsFolder = Instance.new("Folder")
			eventsFolder.Name = "RoSightEvents"
			eventsFolder.Parent = rs
		end
		local scoreEvent = eventsFolder:FindFirstChild("ScoreUpdated")
		if not scoreEvent then
			scoreEvent = Instance.new("RemoteEvent")
			scoreEvent.Name = "ScoreUpdated"
			scoreEvent.Parent = eventsFolder
		end
		local ruleEvent = eventsFolder:FindFirstChild("RuleEvent")
		if not ruleEvent then
			ruleEvent = Instance.new("RemoteEvent")
			ruleEvent.Name = "RuleEvent"
			ruleEvent.Parent = eventsFolder
		end

		local sss = game:GetService("ServerScriptService")
		local rulesName = systemName .. "_RulesEngine"
		local oldRules = sss:FindFirstChild(rulesName)
		if oldRules then
			oldRules:Destroy()
		end
		local rulesScript = Instance.new("Script")
		rulesScript.Name = rulesName
		rulesScript.Source = string.format([[
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CollectionService = game:GetService("CollectionService")

local TARGET_SCORE = %d
local eventsFolder = ReplicatedStorage:WaitForChild("RoSightEvents")
local scoreEvent = eventsFolder:WaitForChild("ScoreUpdated")
local ruleEvent = eventsFolder:WaitForChild("RuleEvent")
local cooldowns = {}

local function setupPlayer(player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	leaderstats.Parent = player

	local score = Instance.new("IntValue")
	score.Name = "Score"
	score.Value = 0
	score.Parent = leaderstats

	local wins = Instance.new("IntValue")
	wins.Name = "Wins"
	wins.Value = 0
	wins.Parent = leaderstats
end

Players.PlayerAdded:Connect(setupPlayer)
for _, p in ipairs(Players:GetPlayers()) do
	if not p:FindFirstChild("leaderstats") then
		setupPlayer(p)
	end
end

local function bindIconModel(model)
	local pivot = model:FindFirstChild("CorePivot")
	if not pivot or not pivot:IsA("BasePart") then
		return
	end
	pivot.Touched:Connect(function(hit)
		local character = hit and hit.Parent
		local player = character and Players:GetPlayerFromCharacter(character)
		if not player then return end
		local now = os.clock()
		local key = player.UserId .. ":" .. model.Name
		if cooldowns[key] and (now - cooldowns[key]) < 1.2 then return end
		cooldowns[key] = now

		local stats = player:FindFirstChild("leaderstats")
		local scoreVal = stats and stats:FindFirstChild("Score")
		local winsVal = stats and stats:FindFirstChild("Wins")
		if not scoreVal then return end

		local points = model:GetAttribute("PointValue") or 10
		scoreVal.Value += points
		scoreEvent:FireClient(player, scoreVal.Value, TARGET_SCORE, model.Name)

		if scoreVal.Value >= TARGET_SCORE and winsVal then
			winsVal.Value += 1
			scoreVal.Value = 0
			ruleEvent:FireAllClients(player.Name .. " reached " .. tostring(TARGET_SCORE) .. " points!")
		end
	end)
end

for _, tagged in ipairs(CollectionService:GetTagged("RoSightIconBlock")) do
	bindIconModel(tagged)
end
CollectionService:GetInstanceAddedSignal("RoSightIconBlock"):Connect(bindIconModel)
]], targetScore)
		rulesScript.Parent = sss

		local sg = game:GetService("StarterGui")
		local hudName = systemName .. "_HUD"
		local oldHud = sg:FindFirstChild(hudName)
		if oldHud then
			oldHud:Destroy()
		end
		local gui = Instance.new("ScreenGui")
		gui.Name = hudName
		gui.ResetOnSpawn = false
		gui.Parent = sg

		local card = Instance.new("Frame")
		card.Name = "ArenaScoreCard"
		card.Size = UDim2.new(0, 260, 0, 74)
		card.Position = UDim2.new(0, 20, 0, 20)
		card.BackgroundColor3 = Color3.fromRGB(16, 22, 34)
		card.BackgroundTransparency = 0.12
		card.Parent = gui

		local corner = Instance.new("UICorner")
		corner.CornerRadius = UDim.new(0, 10)
		corner.Parent = card

		local title = Instance.new("TextLabel")
		title.Name = "TitleLabel"
		title.Size = UDim2.new(1, -20, 0, 24)
		title.Position = UDim2.new(0, 10, 0, 8)
		title.BackgroundTransparency = 1
		title.TextXAlignment = Enum.TextXAlignment.Left
		title.Font = Enum.Font.GothamBold
		title.TextSize = 14
		title.TextColor3 = Color3.fromRGB(130, 214, 255)
		title.Text = "ROSIGHT ARENA RULES"
		title.Parent = card

		local scoreLbl = Instance.new("TextLabel")
		scoreLbl.Name = "ScoreLabel"
		scoreLbl.Size = UDim2.new(1, -20, 0, 28)
		scoreLbl.Position = UDim2.new(0, 10, 0, 36)
		scoreLbl.BackgroundTransparency = 1
		scoreLbl.TextXAlignment = Enum.TextXAlignment.Left
		scoreLbl.Font = Enum.Font.Code
		scoreLbl.TextSize = 18
		scoreLbl.TextColor3 = Color3.fromRGB(245, 250, 255)
		scoreLbl.Text = string.format("Score: 0 / %d", targetScore)
		scoreLbl.Parent = card

		local sp = game:GetService("StarterPlayer"):WaitForChild("StarterPlayerScripts")
		local clientName = systemName .. "_ClientHUD"
		local oldClient = sp:FindFirstChild(clientName)
		if oldClient then
			oldClient:Destroy()
		end
		local clientScript = Instance.new("LocalScript")
		clientScript.Name = clientName
		clientScript.Source = string.format([[
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local hud = playerGui:WaitForChild("%s")
local scoreLabel = hud:WaitForChild("ArenaScoreCard"):WaitForChild("ScoreLabel")

local eventsFolder = ReplicatedStorage:WaitForChild("RoSightEvents")
eventsFolder:WaitForChild("ScoreUpdated").OnClientEvent:Connect(function(score, goal, sourceName)
	scoreLabel.Text = string.format("Score: %%d / %%d (+%%s)", score, goal, tostring(sourceName))
end)
eventsFolder:WaitForChild("RuleEvent").OnClientEvent:Connect(function(msg)
	scoreLabel.Text = tostring(msg)
end)
]], hudName)
		clientScript.Parent = sp
	end)

	local arenaPath = getInstancePath(arenaModel)
	local placements = {
		{ preset = "crown", name = "GoalCrownBlock", pos = origin + Vector3.new(0, 1, 0), pts = 25, label = "CROWN +25" },
		{ preset = "star", name = "StarCollectBlock", pos = origin + Vector3.new(-13, 1, -13), pts = 10, label = "STAR +10" },
		{ preset = "bolt", name = "SpeedBoltBlock", pos = origin + Vector3.new(13, 1, -13), pts = 15, label = "BOOST +15" },
		{ preset = "shield", name = "CheckpointShieldBlock", pos = origin + Vector3.new(0, 1, 14), pts = 10, label = "SHIELD +10" },
	}
	for _, spec in ipairs(placements) do
		local iconRes = Handlers.inject_icon_block({
			preset = spec.preset,
			name = spec.name,
			parent = arenaPath,
			position = { spec.pos.X, spec.pos.Y, spec.pos.Z },
			voxelSize = 0.72,
			animateSpin = true,
			label = spec.label,
		})
		local iconInst = resolvePath(iconRes.path)
		if iconInst then
			iconInst:SetAttribute("PointValue", spec.pts)
		end
		table.insert(spawnedIcons, iconRes.path)
	end

	local animRes = Handlers.inject_animation({
		mode = "keyframe_sequence",
		preset = "hero_victory",
		name = "HeroVictoryAnim",
	})

	return {
		ok = true,
		blueprint = blueprint,
		arenaPath = arenaPath,
		iconBlocks = spawnedIcons,
		animationPath = animRes.path,
		rulesScriptPath = "game.ServerScriptService." .. systemName .. "_RulesEngine",
		hudPath = "game.StarterGui." .. systemName .. "_HUD",
		clientScriptPath = "game.StarterPlayer.StarterPlayerScripts." .. systemName .. "_ClientHUD",
		targetScore = targetScore,
	}
end

-- ================= HTTP BRIDGE CLIENT & UI WIDGET =================
local function httpJson(method: string, route: string, bodyObj: any?): (boolean, any)
	local reqOpts: any = {
		Url = BASE_URL .. route,
		Method = method,
		Headers = {
			["Content-Type"] = "application/json",
			["X-RoSight-Token"] = BRIDGE_TOKEN,
		},
	}
	if bodyObj ~= nil then
		reqOpts.Body = HttpService:JSONEncode(bodyObj)
	end
	local ok, resp = pcall(function()
		return HttpService:RequestAsync(reqOpts)
	end)
	if not ok or not resp or not resp.Success then
		return false, resp
	end
	local okDec, decoded = pcall(function()
		return HttpService:JSONDecode(resp.Body)
	end)
	return okDec, decoded
end

local statusLabel: TextLabel? = nil
local statsLabel: TextLabel? = nil
local toggleBtn: TextButton? = nil
local connectedState = false

local function updateWidgetUi()
	if statusLabel then
		statusLabel.Text = if not active
			then "PAUSED"
			elseif connectedState then "CONNECTED (" .. sessionMode .. ")"
			else "WAITING FOR BRIDGE"
		statusLabel.TextColor3 = if not active
			then Color3.fromRGB(245, 158, 11)
			elseif connectedState then Color3.fromRGB(16, 185, 129)
			else Color3.fromRGB(255, 77, 46)
	end
	if statsLabel then
		statsLabel.Text = string.format(
			"Port %s | Calls: %d | RTT: %dms | Last: %s",
			BRIDGE_PORT,
			commandCount,
			lastLatencyMs,
			lastCommandName
		)
	end
	if toggleBtn then
		toggleBtn.Text = if active then "Pause Bridge" else "Resume Bridge"
	end
end

if RunService:IsEdit() then
	local toolbar = plugin:CreateToolbar("RoSight MCP")
	local toolbarBtn = toolbar:CreateButton(
		"RoSightToggle",
		"Toggle RoSight Live MCP Telemetry Panel",
		"rbxassetid://4458901886"
	)

	local widgetInfo = DockWidgetPluginGuiInfo.new(
		Enum.InitialDockState.Left,
		false,
		false,
		300,
		190,
		260,
		160
	)
	local widget = plugin:CreateDockWidgetPluginGui("RoSightTelemetryWidget", widgetInfo)
	widget.Title = "RoSight MCP Bridge"
	telemetryWidget = widget

	local rootFrame = Instance.new("Frame")
	rootFrame.Size = UDim2.fromScale(1, 1)
	rootFrame.BackgroundColor3 = Color3.fromRGB(14, 16, 22)
	rootFrame.BorderSizePixel = 0
	rootFrame.Parent = widget

	local pad = Instance.new("UIPadding")
	pad.PaddingTop = UDim.new(0, 12)
	pad.PaddingLeft = UDim.new(0, 12)
	pad.PaddingRight = UDim.new(0, 12)
	pad.PaddingBottom = UDim.new(0, 12)
	pad.Parent = rootFrame

	local title = Instance.new("TextLabel")
	title.Size = UDim2.new(1, 0, 0, 22)
	title.BackgroundTransparency = 1
	title.Font = Enum.Font.GothamBold
	title.TextSize = 15
	title.TextXAlignment = Enum.TextXAlignment.Left
	title.TextColor3 = Color3.fromRGB(244, 245, 247)
	title.Text = "RoSight Studio MCP v" .. PLUGIN_VERSION
	title.Parent = rootFrame

	statusLabel = Instance.new("TextLabel")
	statusLabel.Position = UDim2.fromOffset(0, 28)
	statusLabel.Size = UDim2.new(1, 0, 0, 20)
	statusLabel.BackgroundTransparency = 1
	statusLabel.Font = Enum.Font.Code
	statusLabel.TextSize = 13
	statusLabel.TextXAlignment = Enum.TextXAlignment.Left
	statusLabel.Parent = rootFrame

	statsLabel = Instance.new("TextLabel")
	statsLabel.Position = UDim2.fromOffset(0, 52)
	statsLabel.Size = UDim2.new(1, 0, 0, 36)
	statsLabel.BackgroundTransparency = 1
	statsLabel.Font = Enum.Font.Code
	statsLabel.TextSize = 12
	statsLabel.TextWrapped = true
	statsLabel.TextXAlignment = Enum.TextXAlignment.Left
	statsLabel.TextYAlignment = Enum.TextYAlignment.Top
	statsLabel.TextColor3 = Color3.fromRGB(148, 155, 168)
	statsLabel.Parent = rootFrame

	toggleBtn = Instance.new("TextButton")
	toggleBtn.Position = UDim2.fromOffset(0, 102)
	toggleBtn.Size = UDim2.new(0.48, 0, 0, 32)
	toggleBtn.BackgroundColor3 = Color3.fromRGB(255, 77, 46)
	toggleBtn.BorderSizePixel = 0
	toggleBtn.Font = Enum.Font.GothamSemibold
	toggleBtn.TextSize = 12
	toggleBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	toggleBtn.Parent = rootFrame

	local capBtn = Instance.new("TextButton")
	capBtn.Position = UDim2.new(0.52, 0, 0, 102)
	capBtn.Size = UDim2.new(0.48, 0, 0, 32)
	capBtn.BackgroundColor3 = Color3.fromRGB(28, 32, 44)
	capBtn.BorderSizePixel = 0
	capBtn.Font = Enum.Font.GothamSemibold
	capBtn.TextSize = 12
	capBtn.TextColor3 = Color3.fromRGB(244, 245, 247)
	capBtn.Text = "Test Capture"
	capBtn.Parent = rootFrame

	toolbarBtn.Click:Connect(function()
		widget.Enabled = not widget.Enabled
	end)

	toggleBtn.MouseButton1Click:Connect(function()
		active = not active
		updateWidgetUi()
	end)

	capBtn.MouseButton1Click:Connect(function()
		task.spawn(function()
			local ok, res = pcall(Handlers.capture_viewport, {})
			if ok and res and res.ok then
				print("[RoSight] Viewport capture OK: " .. tostring(res.byteLength) .. " bytes PNG")
			else
				warn("[RoSight] Viewport capture check: " .. tostring(res and res.error or res))
			end
		end)
	end)

	updateWidgetUi()
end

local function registerSession(): boolean
	local ok, res = httpJson("POST", "/plugin/register", {
		sessionId = SESSION_ID,
		placeName = game.Name,
		placeId = game.PlaceId,
		gameId = game.GameId,
		mode = sessionMode,
		studioVersion = version(),
		pluginVersion = PLUGIN_VERSION,
		selectionCount = #Selection:Get(),
		capabilities = {
			studioCaptureService = okCaptureSvc and StudioCaptureService ~= nil,
			scriptEditorService = true,
			changeHistoryService = true,
			loadstringAvailable = type(loadstring) == "function",
		},
	})
	connectedState = ok and type(res) == "table" and res.ok == true
	updateWidgetUi()
	return connectedState
end

local logBatch = {}
local logConn = LogService.MessageOut:Connect(function(message, messageType)
	if not active or not connectedState then
		return
	end
	if string.find(message, "^%[RoSight%]") then
		return
	end
	local lvl = tostring(messageType):gsub("Enum%.MessageType%.Message", "")
	table.insert(logBatch, {
		sessionId = SESSION_ID,
		level = lvl,
		message = string.sub(message, 1, 2000),
		timestamp = os.time() * 1000,
	})
end)

task.spawn(function()
	while true do
		if #logBatch > 0 and connectedState then
			local copy = logBatch
			logBatch = {}
			httpJson("POST", "/plugin/log", { entries = copy })
		end
		task.wait(0.8)
	end
end)

task.spawn(function()
	while true do
		if active then
			if not connectedState then
				registerSession()
			else
				local okHb = httpJson("POST", "/plugin/heartbeat", {
					sessionId = SESSION_ID,
					placeName = game.Name,
					mode = sessionMode,
					selectionCount = #Selection:Get(),
					lastLatencyMs = lastLatencyMs,
				})
				if not okHb then
					connectedState = false
					updateWidgetUi()
				end
			end
		end
		task.wait(5)
	end
end)

task.spawn(function()
	while true do
		if active then
			if not connectedState then
				registerSession()
				if not connectedState then
					task.wait(2)
					continue
				end
			end

			local okPoll, payload = httpJson(
				"GET",
				"/plugin/poll?sessionId=" .. HttpService:UrlEncode(SESSION_ID) .. "&timeout=15000",
				nil
			)
			if not okPoll or type(payload) ~= "table" then
				connectedState = false
				updateWidgetUi()
				task.wait(1.5)
				continue
			end

			local commands = payload.commands
			if type(commands) == "table" then
				for _, cmd in ipairs(commands) do
					local t0 = os.clock()
					local fn = Handlers[cmd.command]
					local okExec, resOrErr
					if not fn then
						okExec = false
						resOrErr = "Unsupported Studio command: " .. tostring(cmd.command)
					else
						okExec, resOrErr = pcall(fn, cmd.args or {})
					end
					lastLatencyMs = math.max(1, math.round((os.clock() - t0) * 1000))
					commandCount += 1
					lastCommandName = tostring(cmd.command)
					updateWidgetUi()

					if okExec then
						httpJson("POST", "/plugin/result", {
							id = cmd.id,
							ok = true,
							result = resOrErr,
						})
					else
						httpJson("POST", "/plugin/result", {
							id = cmd.id,
							ok = false,
							error = tostring(resOrErr),
						})
					end
				end
			end
		else
			task.wait(0.5)
		end
	end
end)

plugin.Unloading:Connect(function()
	active = false
	if logConn then
		logConn:Disconnect()
	end
end)
