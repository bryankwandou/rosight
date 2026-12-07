export type ToolCategory =
  | 'vision'
  | 'hierarchy'
  | 'world'
  | 'scripts'
  | 'playtest'
  | 'cloud'
  | 'input'
  | 'catalog';

export interface ToolParamDoc {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

export interface ToolCatalogEntry {
  name: string;
  category: ToolCategory;
  description: string;
  params: ToolParamDoc[];
  sampleArgs: Record<string, unknown>;
}

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  vision: 'Vision & Spatial',
  hierarchy: 'Hierarchy & Selection',
  world: '3D World & Terrain',
  scripts: 'Script IDE & Luau',
  playtest: 'Playtest & Lifecycle',
  cloud: 'Export & Open Cloud',
  input: 'Keyboard, Mouse & Desktop',
  catalog: '1,288+ Command Matrix',
};

export const TOOL_CATALOG: ToolCatalogEntry[] = [
  // VISION (7)
  {
    name: 'studio_capture_viewport',
    category: 'vision',
    description: 'Captures a real-time PNG screenshot of the Roblox Studio 3D viewport via StudioCaptureService with Win32 fallback.',
    params: [
      { name: 'cameraPosition', type: 'Vector3', required: false, description: 'Temporary camera position override' },
      { name: 'cameraLookAt', type: 'Vector3', required: false, description: 'Temporary camera target' },
      { name: 'restoreCamera', type: 'boolean', required: false, description: 'Restore original camera after capture' },
      { name: 'uiMode', type: '"ViewportOnly" | "WithUI"', required: false, description: 'Include Core/Plugin UI overlay' },
      { name: 'saveToPath', type: 'string', required: false, description: 'Optional disk path to write PNG' },
    ],
    sampleArgs: { uiMode: 'ViewportOnly', restoreCamera: true },
  },
  {
    name: 'studio_capture_window',
    category: 'vision',
    description: 'Captures the full Roblox Studio IDE window (Viewport, Explorer, Properties, Output, Ribbon) literally as seen on screen.',
    params: [
      { name: 'region', type: '"full" | "viewport_area" | "explorer_area" | "output_area"', required: false, description: 'Crop region preset' },
      { name: 'maxWidth', type: 'number', required: false, description: 'Optional downscale width (320-3840)' },
      { name: 'saveToPath', type: 'string', required: false, description: 'Optional PNG file output path' },
    ],
    sampleArgs: { region: 'full', maxWidth: 1440 },
  },
  {
    name: 'studio_capture_multiview',
    category: 'vision',
    description: 'Orbits around a target instance and captures up to 4 angles (front, right, back, top_iso) in a single MCP call.',
    params: [
      { name: 'targetPath', type: 'string', required: false, description: 'Target Model or BasePart path' },
      { name: 'radius', type: 'number', required: false, description: 'Orbit distance in studs' },
      { name: 'angles', type: 'string[]', required: false, description: 'Orbit angle presets' },
    ],
    sampleArgs: { targetPath: 'game.Workspace.RoSightObservatory', angles: ['front', 'right', 'top_iso'] },
  },
  {
    name: 'studio_get_camera',
    category: 'vision',
    description: 'Reads live Workspace.CurrentCamera CFrame, position, lookVector, FieldOfView, and ViewportSize.',
    params: [],
    sampleArgs: {},
  },
  {
    name: 'studio_set_camera',
    category: 'vision',
    description: 'Moves Workspace.CurrentCamera to explicit coordinates or auto-frames any Model/Part.',
    params: [
      { name: 'position', type: 'Vector3', required: false, description: 'Camera world position' },
      { name: 'lookAt', type: 'Vector3', required: false, description: 'World look-at point' },
      { name: 'focusPath', type: 'string', required: false, description: 'Instance path to frame' },
      { name: 'angle', type: '"iso" | "front" | "side" | "top"', required: false, description: 'Framing angle preset' },
      { name: 'fieldOfView', type: 'number', required: false, description: 'Camera FOV (10-120)' },
    ],
    sampleArgs: { focusPath: 'game.Workspace.RoSightObservatory', angle: 'iso', distanceMultiplier: 1.6 },
  },
  {
    name: 'studio_spatial_scan',
    category: 'vision',
    description: 'Projects BaseParts via WorldToViewportPoint and casts an NxN raycast grid to verify surface hits and coverage.',
    params: [
      { name: 'rootPath', type: 'string', required: false, description: 'Root container path' },
      { name: 'maxParts', type: 'number', required: false, description: 'Maximum projected parts' },
      { name: 'raycastGrid', type: 'number', required: false, description: 'Grid dimension NxN (0-9)' },
    ],
    sampleArgs: { rootPath: 'game.Workspace.RoSightObservatory', raycastGrid: 3 },
  },
  {
    name: 'studio_get_gui_layout',
    category: 'vision',
    description: 'Inspects StarterGui / PlayerGui bounding boxes (AbsolutePosition, AbsoluteSize, Visible, ZIndex).',
    params: [
      { name: 'rootPath', type: 'string', required: false, description: 'GUI container path' },
      { name: 'maxDepth', type: 'number', required: false, description: 'Traversal depth' },
    ],
    sampleArgs: { rootPath: 'game.StarterGui', maxDepth: 5 },
  },

  // HIERARCHY (8)
  {
    name: 'studio_get_status',
    category: 'hierarchy',
    description: 'Returns RoSight bridge health, active Roblox Studio session metadata, and measured RTT latency.',
    params: [],
    sampleArgs: {},
  },
  {
    name: 'studio_list_sessions',
    category: 'hierarchy',
    description: 'Lists all connected Roblox Studio Edit and Playtest sessions registered with the broker.',
    params: [],
    sampleArgs: {},
  },
  {
    name: 'studio_select_session',
    category: 'hierarchy',
    description: 'Switches the active target Roblox Studio session by sessionId.',
    params: [{ name: 'sessionId', type: 'string', required: true, description: 'Target session GUID' }],
    sampleArgs: { sessionId: 'active-edit-session' },
  },
  {
    name: 'studio_get_tree',
    category: 'hierarchy',
    description: 'Reads the live Explorer Instance hierarchy starting from rootPath.',
    params: [
      { name: 'rootPath', type: 'string', required: false, description: 'Starting path (default game)' },
      { name: 'maxDepth', type: 'number', required: false, description: 'Maximum traversal depth' },
      { name: 'maxChildren', type: 'number', required: false, description: 'Child cap per node' },
    ],
    sampleArgs: { rootPath: 'game.Workspace', maxDepth: 3 },
  },
  {
    name: 'studio_find_instances',
    category: 'hierarchy',
    description: 'Finds instances matching ClassName, Name substring, or CollectionService tag.',
    params: [
      { name: 'rootPath', type: 'string', required: false, description: 'Search root' },
      { name: 'className', type: 'string', required: false, description: 'Roblox ClassName filter' },
      { name: 'nameContains', type: 'string', required: false, description: 'Case-insensitive substring' },
      { name: 'tag', type: 'string', required: false, description: 'CollectionService tag' },
    ],
    sampleArgs: { rootPath: 'game.Workspace', className: 'Part' },
  },
  {
    name: 'studio_get_properties',
    category: 'hierarchy',
    description: 'Reads typed properties, Attributes, and Tags on a target Instance.',
    params: [
      { name: 'path', type: 'string', required: true, description: 'Target Instance path' },
      { name: 'properties', type: 'string[]', required: false, description: 'Optional property allowlist' },
    ],
    sampleArgs: { path: 'game.Workspace.RoSightObservatory.BeaconCore' },
  },
  {
    name: 'studio_get_selection',
    category: 'hierarchy',
    description: 'Returns the currently selected Instances inside Roblox Studio.',
    params: [],
    sampleArgs: {},
  },
  {
    name: 'studio_set_selection',
    category: 'hierarchy',
    description: 'Updates Selection:Set() in Roblox Studio Explorer and Viewport.',
    params: [{ name: 'paths', type: 'string[]', required: true, description: 'Array of Instance paths' }],
    sampleArgs: { paths: ['game.Workspace.RoSightObservatory'] },
  },

  // 3D WORLD & TERRAIN (9)
  {
    name: 'studio_create_instance',
    category: 'world',
    description: 'Creates a new Instance with typed properties, attributes, tags, and ChangeHistoryService Undo recording.',
    params: [
      { name: 'className', type: 'string', required: true, description: 'Roblox ClassName' },
      { name: 'parentPath', type: 'string', required: false, description: 'Parent Instance path' },
      { name: 'name', type: 'string', required: false, description: 'Instance Name' },
      { name: 'properties', type: 'Record<string, any>', required: false, description: 'Initial properties' },
    ],
    sampleArgs: {
      className: 'Part',
      parentPath: 'game.Workspace',
      name: 'SignalMarker',
      properties: { Size: { x: 3, y: 3, z: 3 }, Position: { x: 10, y: 3.5, z: 0 }, Color: '#FF4D2E', Material: 'Enum.Material.Neon' },
    },
  },
  {
    name: 'studio_set_properties',
    category: 'world',
    description: 'Updates typed properties, attributes, or tags on an existing Instance inside an Undo recording.',
    params: [
      { name: 'path', type: 'string', required: true, description: 'Target Instance path' },
      { name: 'properties', type: 'Record<string, any>', required: false, description: 'Property map' },
    ],
    sampleArgs: { path: 'game.Workspace.RoSightObservatory.BeaconCore', properties: { Color: '#10B981' } },
  },
  {
    name: 'studio_transform_instance',
    category: 'world',
    description: 'Translates, rotates in degrees, or scales a BasePart or Model using PivotTo/CFrame.',
    params: [
      { name: 'path', type: 'string', required: true, description: 'BasePart or Model path' },
      { name: 'position', type: 'Vector3', required: false, description: 'Target world position' },
      { name: 'rotationDeg', type: 'Vector3', required: false, description: 'Euler rotation in degrees' },
      { name: 'scale', type: 'number', required: false, description: 'Uniform scale multiplier' },
    ],
    sampleArgs: { path: 'game.Workspace.RoSightObservatory.BeaconCore', rotationDeg: { x: 25, y: 60, z: 0 } },
  },
  {
    name: 'studio_clone_reparent_delete',
    category: 'world',
    description: 'Clones, reparents, renames, or deletes Instances with full Undo history.',
    params: [
      { name: 'action', type: '"clone" | "reparent" | "delete" | "rename"', required: true, description: 'Batch action' },
      { name: 'paths', type: 'string[]', required: true, description: 'Target paths' },
      { name: 'targetParentPath', type: 'string', required: false, description: 'New parent for clone/reparent' },
      { name: 'newName', type: 'string', required: false, description: 'New Name' },
    ],
    sampleArgs: { action: 'clone', paths: ['game.Workspace.RoSightObservatory.BeaconCore'], newName: 'BeaconClone' },
  },
  {
    name: 'studio_build_composite',
    category: 'world',
    description: 'Atomically creates a multi-part Model hierarchy (parts, lights, SurfaceGuis) inside one Undo recording.',
    params: [
      { name: 'modelName', type: 'string', required: true, description: 'Model name' },
      { name: 'parentPath', type: 'string', required: false, description: 'Parent path' },
      { name: 'origin', type: 'Vector3', required: false, description: 'World origin offset' },
      { name: 'nodes', type: 'NodeSpec[]', required: true, description: 'Nested node descriptors' },
    ],
    sampleArgs: {
      modelName: 'CalibrationGate',
      origin: { x: 0, y: 0, z: -18 },
      nodes: [
        { className: 'Part', name: 'ArchLeft', properties: { Size: { x: 2, y: 10, z: 2 }, Position: { x: -5, y: 5, z: 0 }, Color: '#E2E5EC' } },
        { className: 'Part', name: 'ArchRight', properties: { Size: { x: 2, y: 10, z: 2 }, Position: { x: 5, y: 5, z: 0 }, Color: '#E2E5EC' } },
      ],
    },
  },
  {
    name: 'studio_edit_terrain',
    category: 'world',
    description: 'Sculpts or clears smooth Terrain voxels (block, ball, cylinder, water, material replacement).',
    params: [
      { name: 'action', type: '"fill_block" | "fill_ball" | "fill_cylinder" | "clear_region" | "replace_material"', required: true, description: 'Terrain operation' },
      { name: 'position', type: 'Vector3', required: false, description: 'Center position' },
      { name: 'material', type: 'string', required: false, description: 'Terrain Enum.Material name' },
    ],
    sampleArgs: { action: 'fill_cylinder', position: { x: 0, y: -1, z: 0 }, radius: 22, height: 4, material: 'Basalt' },
  },
  {
    name: 'studio_configure_lighting',
    category: 'world',
    description: 'Configures Lighting ClockTime, Brightness, GlobalShadows, Atmosphere, BloomEffect, and ColorCorrection.',
    params: [
      { name: 'clockTime', type: 'number', required: false, description: 'Time of day (0-24)' },
      { name: 'brightness', type: 'number', required: false, description: 'Lighting brightness' },
      { name: 'globalShadows', type: 'boolean', required: false, description: 'Enable global shadows' },
      { name: 'atmosphere', type: 'object', required: false, description: 'Atmosphere properties' },
      { name: 'bloom', type: 'object', required: false, description: 'BloomEffect properties' },
    ],
    sampleArgs: { clockTime: 16.5, brightness: 2.6, globalShadows: true },
  },
  {
    name: 'studio_csg_operation',
    category: 'world',
    description: 'Executes GeometryService UnionAsync, SubtractAsync, or SeparateAsync on BaseParts.',
    params: [
      { name: 'operation', type: '"union" | "subtract" | "separate"', required: true, description: 'CSG operation' },
      { name: 'targetPath', type: 'string', required: true, description: 'Primary BasePart' },
      { name: 'otherPaths', type: 'string[]', required: false, description: 'Operand parts' },
    ],
    sampleArgs: { operation: 'union', targetPath: 'game.Workspace.PartA', otherPaths: ['game.Workspace.PartB'] },
  },
  {
    name: 'studio_undo_redo',
    category: 'world',
    description: 'Triggers ChangeHistoryService:Undo() or Redo() for a specified number of steps.',
    params: [
      { name: 'action', type: '"undo" | "redo"', required: true, description: 'History direction' },
      { name: 'steps', type: 'number', required: false, description: 'Step count (1-20)' },
    ],
    sampleArgs: { action: 'undo', steps: 1 },
  },

  // SCRIPTS (7)
  {
    name: 'studio_read_script',
    category: 'scripts',
    description: 'Reads Luau source code from any Script, LocalScript, or ModuleScript via ScriptEditorService.',
    params: [
      { name: 'path', type: 'string', required: true, description: 'Script path' },
      { name: 'startLine', type: 'number', required: false, description: 'Optional start line' },
      { name: 'endLine', type: 'number', required: false, description: 'Optional end line' },
    ],
    sampleArgs: { path: 'game.ServerScriptService.RoSightBeaconSpin' },
  },
  {
    name: 'studio_write_script',
    category: 'scripts',
    description: 'Creates or updates a Luau script via ScriptEditorService:UpdateSourceAsync inside an Undo block.',
    params: [
      { name: 'path', type: 'string', required: true, description: 'Target script path' },
      { name: 'className', type: '"Script" | "LocalScript" | "ModuleScript"', required: false, description: 'Class when creating' },
      { name: 'source', type: 'string', required: true, description: 'Full Luau source code' },
    ],
    sampleArgs: {
      path: 'game.ServerScriptService.RoSightBeaconSpin',
      className: 'Script',
      source: 'print("RoSight live script updated")',
    },
  },
  {
    name: 'studio_patch_script',
    category: 'scripts',
    description: 'Performs targeted find-and-replace edits inside an existing Luau script.',
    params: [
      { name: 'path', type: 'string', required: true, description: 'Script path' },
      { name: 'find', type: 'string', required: true, description: 'Exact text to match' },
      { name: 'replace', type: 'string', required: true, description: 'Replacement text' },
    ],
    sampleArgs: { path: 'game.ServerScriptService.RoSightBeaconSpin', find: 'dt * 0.9', replace: 'dt * 1.4' },
  },
  {
    name: 'studio_grep_scripts',
    category: 'scripts',
    description: 'Searches all scripts in the open place for a substring or identifier.',
    params: [
      { name: 'query', type: 'string', required: true, description: 'Text to search' },
      { name: 'rootPath', type: 'string', required: false, description: 'Root scope' },
    ],
    sampleArgs: { query: 'RunService', rootPath: 'game' },
  },
  {
    name: 'studio_open_script',
    category: 'scripts',
    description: 'Opens a script tab inside Roblox Studio Script Editor at a specific line number.',
    params: [
      { name: 'path', type: 'string', required: true, description: 'Script path' },
      { name: 'line', type: 'number', required: false, description: 'Line to focus' },
    ],
    sampleArgs: { path: 'game.ServerScriptService.RoSightBeaconSpin', line: 1 },
  },
  {
    name: 'studio_execute_luau',
    category: 'scripts',
    description: 'Compiles and executes Luau code in Studio context and returns captured print/warn output + return values.',
    params: [
      { name: 'code', type: 'string', required: true, description: 'Luau snippet to run' },
      { name: 'recordUndo', type: 'boolean', required: false, description: 'Wrap in ChangeHistoryService' },
    ],
    sampleArgs: { code: 'return #workspace:GetDescendants()' },
  },
  {
    name: 'studio_sync_filesystem',
    category: 'scripts',
    description: 'Syncs .server.luau, .client.luau, and .luau files bi-directionally between disk and Studio.',
    params: [
      { name: 'direction', type: '"pull_to_disk" | "push_to_studio"', required: true, description: 'Sync direction' },
      { name: 'localDir', type: 'string', required: true, description: 'Local folder path' },
      { name: 'studioRoot', type: 'string', required: false, description: 'Studio root container' },
    ],
    sampleArgs: { direction: 'pull_to_disk', localDir: './src/server', studioRoot: 'game.ServerScriptService' },
  },

  // PLAYTEST & LIFECYCLE (5)
  {
    name: 'studio_playtest_control',
    category: 'playtest',
    description: 'Starts Run simulation, pauses, stops, or reports current Studio run state.',
    params: [{ name: 'action', type: '"run" | "pause" | "stop" | "status"', required: true, description: 'Playtest control action' }],
    sampleArgs: { action: 'status' },
  },
  {
    name: 'studio_get_console_output',
    category: 'playtest',
    description: 'Returns streamed Output console entries (print, warn, error) from Roblox Studio.',
    params: [
      { name: 'limit', type: 'number', required: false, description: 'Max entries' },
      { name: 'level', type: '"all" | "Output" | "Info" | "Warning" | "Error"', required: false, description: 'Message level filter' },
    ],
    sampleArgs: { limit: 40, level: 'all' },
  },
  {
    name: 'studio_clear_console',
    category: 'playtest',
    description: 'Clears the RoSight bridge console output ring buffer.',
    params: [],
    sampleArgs: {},
  },
  {
    name: 'studio_insert_asset',
    category: 'playtest',
    description: 'Loads and inserts a Roblox asset or model into Workspace by numeric Asset ID.',
    params: [
      { name: 'assetId', type: 'number', required: true, description: 'Numeric Roblox Asset ID' },
      { name: 'parentPath', type: 'string', required: false, description: 'Parent Instance path' },
      { name: 'position', type: 'Vector3', required: false, description: 'Placement position' },
    ],
    sampleArgs: { assetId: 123456789, parentPath: 'game.Workspace' },
  },
  {
    name: 'studio_launch_or_focus',
    category: 'playtest',
    description: 'Launches RobloxStudioBeta.exe with a .rbxl/.rbxlx file or focuses an open Studio window.',
    params: [
      { name: 'placePath', type: 'string', required: false, description: 'Optional place file path' },
      { name: 'focusOnly', type: 'boolean', required: false, description: 'Bring existing window to front' },
    ],
    sampleArgs: { focusOnly: true },
  },

  // EXPORT & OPEN CLOUD (6)
  {
    name: 'studio_export_rbxmx',
    category: 'cloud',
    description: 'Serializes any Roblox Studio Instance/Model subtree into a valid .rbxmx XML file.',
    params: [
      { name: 'path', type: 'string', required: true, description: 'Instance path to export' },
      { name: 'outputPath', type: 'string', required: true, description: 'Destination .rbxmx path' },
    ],
    sampleArgs: { path: 'game.Workspace.RoSightObservatory', outputPath: './examples/exported-observatory.rbxmx' },
  },
  {
    name: 'studio_import_rbxmx',
    category: 'cloud',
    description: 'Parses a local .rbxmx XML file and reconstructs all Instances inside Roblox Studio.',
    params: [
      { name: 'filePath', type: 'string', required: true, description: 'Source .rbxmx file path' },
      { name: 'parentPath', type: 'string', required: false, description: 'Target parent path' },
    ],
    sampleArgs: { filePath: './examples/exported-observatory.rbxmx', parentPath: 'game.Workspace' },
  },
  {
    name: 'cloud_upload_asset',
    category: 'cloud',
    description: 'Uploads a Model, Image, Decal, Mesh, or Audio file to Roblox Open Cloud Assets v1 and polls completion.',
    params: [
      { name: 'filePath', type: 'string', required: true, description: 'Local file path' },
      { name: 'assetType', type: '"Model" | "Decal" | "Image" | "Audio" | "Mesh"', required: true, description: 'Open Cloud asset type' },
      { name: 'displayName', type: 'string', required: true, description: 'Asset display name' },
      { name: 'creatorUserId', type: 'string', required: false, description: 'Creator Roblox user ID' },
    ],
    sampleArgs: { filePath: './examples/exported-observatory.rbxmx', assetType: 'Model', displayName: 'RoSightObservatory' },
  },
  {
    name: 'cloud_publish_place',
    category: 'cloud',
    description: 'Publishes or saves a .rbxl / .rbxlx place file directly to a Roblox Universe via Open Cloud API.',
    params: [
      { name: 'universeId', type: 'string', required: true, description: 'Universe ID' },
      { name: 'placeId', type: 'string', required: true, description: 'Place ID' },
      { name: 'filePath', type: 'string', required: true, description: 'Place file path' },
      { name: 'versionType', type: '"Published" | "Saved"', required: false, description: 'Publish or save version' },
    ],
    sampleArgs: { universeId: '12345678', placeId: '98765432', filePath: './examples/rosight-sandbox.rbxlx', versionType: 'Published' },
  },
  {
    name: 'cloud_universe_ops',
    category: 'cloud',
    description: 'Gets or updates Universe settings or triggers Restart All Servers via Open Cloud v2.',
    params: [
      { name: 'action', type: '"get" | "update" | "restart_servers"', required: true, description: 'Universe operation' },
      { name: 'universeId', type: 'string', required: true, description: 'Universe ID' },
      { name: 'patch', type: 'Record<string, any>', required: false, description: 'Fields to update' },
    ],
    sampleArgs: { action: 'get', universeId: '12345678' },
  },
  {
    name: 'cloud_datastore_ops',
    category: 'cloud',
    description: 'Lists, reads, sets, or deletes entries in Roblox Open Cloud v2 DataStores.',
    params: [
      { name: 'action', type: '"list" | "get" | "set" | "delete"', required: true, description: 'DataStore action' },
      { name: 'universeId', type: 'string', required: true, description: 'Universe ID' },
      { name: 'datastoreName', type: 'string', required: true, description: 'DataStore name' },
      { name: 'entryKey', type: 'string', required: false, description: 'Entry key' },
    ],
    sampleArgs: { action: 'list', universeId: '12345678', datastoreName: 'PlayerProfiles' },
  },

  // KEYBOARD, MOUSE & VIRTUAL DESKTOP (5)
  {
    name: 'studio_send_shortcut',
    category: 'input',
    description: 'Sends any Win32 keyboard shortcut or Ctrl/Shift/Alt/Win combo directly to the Roblox Studio window via SendInput.',
    params: [
      { name: 'shortcut', type: 'string', required: true, description: 'Shortcut string e.g. Ctrl+Shift+V or Shift+F5' },
      { name: 'holdMs', type: 'number', required: false, description: 'Key hold duration in ms (0-5000)' },
      { name: 'repeat', type: 'number', required: false, description: 'Repeat count (1-50)' },
      { name: 'focusStudio', type: 'boolean', required: false, description: 'Focus Roblox Studio window first' },
      { name: 'dryRun', type: 'boolean', required: false, description: 'Validate shortcut without firing OS input' },
    ],
    sampleArgs: { shortcut: 'Ctrl+Shift+V', holdMs: 35, dryRun: true },
  },
  {
    name: 'studio_send_key_sequence',
    category: 'input',
    description: 'Executes an ordered sequence of shortcuts, Unicode text typing, and timed waits inside Roblox Studio.',
    params: [
      { name: 'steps', type: 'SequenceStep[]', required: true, description: 'Array of shortcut, text, or wait steps' },
      { name: 'focusStudio', type: 'boolean', required: false, description: 'Focus Studio window first' },
      { name: 'dryRun', type: 'boolean', required: false, description: 'Validate sequence without firing OS input' },
    ],
    sampleArgs: {
      steps: [
        { type: 'shortcut', shortcut: 'Ctrl+2' },
        { type: 'wait', ms: 120 },
        { type: 'shortcut', shortcut: 'F' },
      ],
      dryRun: true,
    },
  },
  {
    name: 'studio_mouse_action',
    category: 'input',
    description: 'Performs human-equivalent Win32 mouse clicks, right/middle drags (3D orbit/pan), or scroll wheel inside Studio with Ctrl/Shift/Alt modifiers.',
    params: [
      { name: 'action', type: '"move" | "click" | "double_click" | "right_click" | "middle_click" | "drag" | "scroll"', required: true, description: 'Mouse action type' },
      { name: 'nx', type: 'number', required: false, description: 'Normalized start X (0..1)' },
      { name: 'ny', type: 'number', required: false, description: 'Normalized start Y (0..1)' },
      { name: 'modifiers', type: 'string[]', required: false, description: 'Optional modifiers: ctrl, shift, alt' },
    ],
    sampleArgs: { action: 'drag', button: 'right', nx: 0.45, ny: 0.45, toNx: 0.58, toNy: 0.42, steps: 14, dryRun: true },
  },
  {
    name: 'studio_virtual_desktop',
    category: 'input',
    description: 'Inspects Windows Virtual Desktops, switches to Desktop 2, launches Roblox Studio on Desktop 2, or moves Studio via IVirtualDesktopManager.',
    params: [
      { name: 'action', type: '"status" | "ensure_desktop" | "switch" | "launch_studio_on_desktop" | "move_studio_to_desktop"', required: true, description: 'Virtual desktop action' },
      { name: 'desktopIndex', type: 'number', required: false, description: 'Target 1-based desktop index (e.g. 2)' },
      { name: 'placePath', type: 'string', required: false, description: 'Optional .rbxl/.rbxlx place path' },
    ],
    sampleArgs: { action: 'launch_studio_on_desktop', desktopIndex: 2 },
  },
  {
    name: 'studio_list_shortcuts',
    category: 'input',
    description: 'Lists and filters all 315 supported Roblox Studio keyboard shortcuts and Ctrl/Shift/Alt/Function combinations.',
    params: [
      { name: 'query', type: 'string', required: false, description: 'Filter by name or key' },
      { name: 'modifier', type: '"all" | "ctrl" | "shift" | "alt" | "ctrl_shift" | "ctrl_alt" | "shift_alt"', required: false, description: 'Modifier filter' },
      { name: 'limit', type: 'number', required: false, description: 'Max entries (1-400)' },
    ],
    sampleArgs: { modifier: 'ctrl_shift', limit: 25 },
  },

  // 1,288+ COMMAND MATRIX & ADVANCED STUDIO (5)
  {
    name: 'studio_catalog_search',
    category: 'catalog',
    description: 'Searches all 1,288+ executable Roblox Studio actions across 10 domains (shortcuts, classes, materials, prefabs, lighting, Luau, UI, physics, cloud).',
    params: [
      { name: 'query', type: 'string', required: false, description: 'Keyword search' },
      { name: 'category', type: 'string', required: false, description: 'Domain category filter' },
      { name: 'modifier', type: 'string', required: false, description: 'Shortcut modifier filter' },
      { name: 'limit', type: 'number', required: false, description: 'Page size (1-250)' },
    ],
    sampleArgs: { category: 'prefabs', query: 'observatory', limit: 20 },
  },
  {
    name: 'studio_catalog_execute',
    category: 'catalog',
    description: 'Executes any toolId from the 1,288+ RoSight extended Studio catalog against live Roblox Studio or Win32 input.',
    params: [
      { name: 'toolId', type: 'string', required: true, description: 'Extended catalog toolId' },
      { name: 'params', type: 'Record<string, any>', required: false, description: 'Optional parameter overrides' },
    ],
    sampleArgs: { toolId: 'prefab_observatory_beacon_standard' },
  },
  {
    name: 'studio_batch_execute',
    category: 'catalog',
    description: 'Runs an ordered multi-tool MCP pipeline in one turn with optional stopOnError and viewport capture.',
    params: [
      { name: 'steps', type: 'BatchStep[]', required: true, description: 'Ordered array of { tool, args }' },
      { name: 'stopOnError', type: 'boolean', required: false, description: 'Abort pipeline on first failure' },
      { name: 'captureAfterEach', type: 'boolean', required: false, description: 'Capture PNG after each step' },
    ],
    sampleArgs: {
      steps: [
        { tool: 'studio_get_status', args: {} },
        { tool: 'studio_configure_lighting', args: { clockTime: 16.5 } },
      ],
      stopOnError: true,
    },
  },
  {
    name: 'studio_align_and_arrange',
    category: 'catalog',
    description: 'Aligns, distributes, snaps to grid, drops to floor via raycast, mirrors, welds, anchors, or builds linear/radial/grid arrays.',
    params: [
      { name: 'action', type: '"align" | "distribute" | "snap_grid" | "drop_to_floor" | "mirror" | "array_linear" | "array_radial" | "array_grid" | "weld_all" | "anchor_all" | "unanchor_all"', required: true, description: 'Spatial arrangement action' },
      { name: 'paths', type: 'string[]', required: false, description: 'Target paths (defaults to Selection)' },
      { name: 'axis', type: '"x" | "y" | "z"', required: false, description: 'Target axis' },
      { name: 'count', type: 'number', required: false, description: 'Array clone count' },
    ],
    sampleArgs: { action: 'array_radial', count: 8, radius: 16 },
  },
  {
    name: 'studio_ui_builder',
    category: 'catalog',
    description: 'Constructs styled ScreenGui, SurfaceGui, or BillboardGui components (HUD, health bar, toast, modal, inventory grid, monitor) with Undo.',
    params: [
      { name: 'preset', type: '"hud_topbar" | "health_bar" | "notification_toast" | "modal_dialog" | "inventory_grid" | "telemetry_overlay" | "surface_monitor" | "billboard_tag"', required: true, description: 'UI component preset' },
      { name: 'parentPath', type: 'string', required: false, description: 'Parent container path' },
      { name: 'accentColor', type: 'string', required: false, description: 'Hex accent color' },
    ],
    sampleArgs: { preset: 'telemetry_overlay', parentPath: 'game.StarterGui', accentColor: '#FF4D2E' },
  },
  {
    name: 'studio_settings_control',
    category: 'catalog',
    description: 'Reads or writes Studio IDE groups (Studio, Rendering, Physics, Diagnostics, Network), DraggerService snap increments, and UserGameSettings XML.',
    params: [
      { name: 'action', type: '"list_groups" | "get" | "set" | "get_dragger" | "set_dragger" | "get_user_game_settings"', required: true, description: 'Settings action' },
      { name: 'group', type: 'string', required: false, description: 'Settings group name' },
    ],
    sampleArgs: { action: 'list_groups' },
  },
  {
    name: 'studio_visualization_modes',
    category: 'catalog',
    description: 'Lists or toggles Roblox Studio VisualizationModeService viewport overlays and debug visualization categories.',
    params: [
      { name: 'action', type: '"list" | "set"', required: true, description: 'Visualization action' },
      { name: 'categoryName', type: 'string', required: false, description: 'Category identifier' },
      { name: 'enabled', type: 'boolean', required: false, description: 'Enable or disable category' },
    ],
    sampleArgs: { action: 'list' },
  },
  {
    name: 'studio_deep_inspect',
    category: 'catalog',
    description: 'Deep-inspects all DataModel services, ReflectionService class definitions, CoreGui overlays, and active PluginGui panels.',
    params: [
      { name: 'action', type: '"all_services" | "reflect_class" | "core_gui" | "plugin_guis" | "selection_details"', required: true, description: 'Deep inspection target' },
      { name: 'className', type: 'string', required: false, description: 'Class name for ReflectionService lookup' },
    ],
    sampleArgs: { action: 'all_services' },
  },
  {
    name: 'studio_physics_collision_groups',
    category: 'catalog',
    description: 'Manages PhysicsService CollisionGroups: list groups, register, unregister, configure collidability matrix, and assign BaseParts.',
    params: [
      { name: 'action', type: '"list" | "register" | "unregister" | "set_collidable" | "assign_part"', required: true, description: 'CollisionGroup action' },
      { name: 'groupName', type: 'string', required: false, description: 'Collision group name' },
    ],
    sampleArgs: { action: 'list' },
  },
  {
    name: 'studio_dismiss_overlays',
    category: 'catalog',
    description: 'Autonomously dismisses Roblox Studio top modals (Auto Recovery) and CoreGui notification banners via Win32 UIAutomation + GuiObject visibility.',
    params: [
      { name: 'preferredButtons', type: 'string[]', required: false, description: 'Preferred dialog button labels' },
      { name: 'dryRun', type: 'boolean', required: false, description: 'Inspect overlays without closing' },
    ],
    sampleArgs: { preferredButtons: ['Ignore', 'Dismiss', 'Cancel', 'Close'], dryRun: true },
  },
  {
    name: 'studio_inject_icon_block',
    category: 'catalog',
    description: 'Injects a real 3D voxel Icon Block Model (crown, star, heart, sword, shield, bolt, or custom matrix) with Neon parts, PointLight, BillboardGui, and spin controller.',
    params: [
      { name: 'preset', type: '"crown" | "star" | "heart" | "sword" | "shield" | "coin" | "gem" | "bolt" | "trophy" | "key" | "skull" | "arrow"', required: false, description: 'Voxel icon preset' },
      { name: 'position', type: 'Vector3', required: false, description: 'World spawn coordinates' },
      { name: 'animateSpin', type: 'boolean', required: false, description: 'Attach live rotation script' },
    ],
    sampleArgs: { preset: 'crown', position: { x: 0, y: 6, z: 0 }, animateSpin: true },
  },
  {
    name: 'studio_inject_animation',
    category: 'catalog',
    description: 'Injects real KeyframeSequence assets (Keyframe + Pose tree) into ReplicatedStorage.RoSightAnimations or attaches procedural CFrame/Tween scripts.',
    params: [
      { name: 'mode', type: '"keyframe_sequence" | "tween_loop" | "cframe_procedural"', required: false, description: 'Animation injection mode' },
      { name: 'preset', type: '"hero_victory" | "collect_burst" | "walk_cycle" | "sword_slash"', required: false, description: 'Keyframe preset' },
    ],
    sampleArgs: { mode: 'keyframe_sequence', preset: 'hero_victory', name: 'HeroVictoryAnim' },
  },
  {
    name: 'studio_inject_game_system',
    category: 'catalog',
    description: 'Injects a complete playable Roblox game blueprint (map geometry, 3D Icon Blocks, KeyframeSequence, RemoteEvents, Server rules engine, HUD & client controller).',
    params: [
      { name: 'blueprint', type: '"paintball_city" | "coin_arena" | "obby_course" | "checkpoint_race" | "battle_ring"', required: false, description: 'Playable game blueprint' },
      { name: 'targetScore', type: 'number', required: false, description: 'Victory score target' },
      { name: 'botCount', type: 'number', required: false, description: 'Autonomous AI bots count' },
    ],
    sampleArgs: { blueprint: 'paintball_city', targetScore: 100, botCount: 12 },
  },
  {
    name: 'studio_import_real_city_osm',
    category: 'catalog',
    description: 'Scrapes real-world building footprints, heights/levels, and road networks from OpenStreetMap API v0.6 for any GPS bbox or preset district (Los Angeles, Jakarta, Tokyo, NYC, etc.).',
    params: [
      { name: 'preset', type: '"los_angeles_pershing" | "jakarta_sudirman" | "tokyo_shibuya" | "nyc_midtown" | "miami_southbeach" | "london_soho" | "paris_louvre" | "singapore_marina"', required: false, description: 'Real-world city district preset' },
      { name: 'scaleStudsPerMeter', type: 'number', required: false, description: 'Meters-to-studs scale factor' },
      { name: 'maxBuildings', type: 'number', required: false, description: 'Maximum buildings to import' },
      { name: 'dryRun', type: 'boolean', required: false, description: 'Inspect OSM stats without writing scene' },
    ],
    sampleArgs: { preset: 'los_angeles_pershing', scaleStudsPerMeter: 2.2, maxBuildings: 56, dryRun: true },
  },
];

export interface ExtendedDomainSummary {
  id: string;
  label: string;
  count: number;
  sampleToolId: string;
  description: string;
}

export const EXTENDED_CATALOG_TOTAL = 1375;
export const SHORTCUTS_TOTAL = 315;

export const EXTENDED_CATALOG_DOMAINS: ExtendedDomainSummary[] = [
  { id: 'shortcuts', label: 'Keyboard Shortcuts & Combos', count: 315, sampleToolId: 'shortcut_paste_into', description: 'Ctrl, Shift, Alt, Ctrl+Shift, Ctrl+Alt, Shift+Alt, F1-F12, and Camera WASD+QE bindings.' },
  { id: 'instances', label: 'Creatable Roblox Classes', count: 188, sampleToolId: 'create_part', description: 'Parts, Constraints, Lights, GUIs, Audio API nodes, TerrainDetails, and Controllers.' },
  { id: 'materials_terrain', label: 'Materials, PBR Swatches & Terrain', count: 163, sampleToolId: 'terrain_cylinder_basalt', description: '44 Enum.Material appliers, 93 Terrain voxel sculptors, and 26 PBR material swatches.' },
  { id: 'workflow_cloud', label: 'OSM Real Cities, Injectors & Cloud', count: 146, sampleToolId: 'osm_city_los_angeles_pershing', description: 'Live OpenStreetMap Scraper, Desktop 2, Game/Icon/Anim Injectors, Modal Dismiss & Cloud.' },
  { id: 'luau_scripts', label: 'Luau Templates & Audits', count: 122, sampleToolId: 'script_create_leaderstats_currency', description: 'Modular Server/Client/Module scripts, live DataModel audits, and global script grep.' },
  { id: 'prefabs', label: '3D Architectural Prefabs', count: 120, sampleToolId: 'prefab_observatory_beacon_standard', description: 'Multi-part beacons, portals, towers, bridges, stairs, trees, and obby mechanics.' },
  { id: 'ui_hud', label: 'UI, HUD & SurfaceGui Builders', count: 88, sampleToolId: 'ui_telemetry_overlay_orange', description: 'ScreenGui, SurfaceGui, and BillboardGui layouts across 11 curated color palettes.' },
  { id: 'lighting_vfx', label: 'Lighting & VFX Rigs', count: 87, sampleToolId: 'lighting_golden_hour', description: 'Atmosphere, Bloom, 24-hour ClockTime presets, ParticleEmitters, Fires, and Highlights.' },
  { id: 'physics_transform', label: 'Alignment, Arrays & Physics', count: 84, sampleToolId: 'array_radial_8', description: 'Align, distribute, grid snap, raycast drop-to-floor, mirror, weld, rotate, and scale.' },
  { id: 'camera_vision', label: 'Camera & Dual-Layer Vision', count: 62, sampleToolId: 'vision_window_full_1440', description: 'Ortho/hero camera presets, FOV 20-120, 1x1..9x9 raycast scans, and Win32 captures.' },
];

export interface FeaturedShortcut {
  id: string;
  name: string;
  shortcut: string;
  modifiers: string[];
  key: string;
  group: 'ctrl' | 'shift' | 'alt' | 'ctrl_shift' | 'ctrl_alt' | 'shift_alt' | 'function' | 'camera';
  description: string;
}

export const FEATURED_SHORTCUTS: FeaturedShortcut[] = [
  { id: 'shortcut_select_tool', name: 'Select Tool', shortcut: 'Ctrl+1', modifiers: ['Ctrl'], key: '1', group: 'ctrl', description: 'Switch active Studio tool to Select' },
  { id: 'shortcut_move_tool', name: 'Move Tool', shortcut: 'Ctrl+2', modifiers: ['Ctrl'], key: '2', group: 'ctrl', description: 'Switch active Studio tool to Move' },
  { id: 'shortcut_scale_tool', name: 'Scale Tool', shortcut: 'Ctrl+3', modifiers: ['Ctrl'], key: '3', group: 'ctrl', description: 'Switch active Studio tool to Scale' },
  { id: 'shortcut_rotate_tool', name: 'Rotate Tool', shortcut: 'Ctrl+4', modifiers: ['Ctrl'], key: '4', group: 'ctrl', description: 'Switch active Studio tool to Rotate' },
  { id: 'shortcut_transform_tool', name: 'Transform Tool', shortcut: 'Ctrl+5', modifiers: ['Ctrl'], key: '5', group: 'ctrl', description: 'Switch active Studio tool to Transform' },
  { id: 'shortcut_toggle_local_space', name: 'Local / World Space', shortcut: 'Ctrl+L', modifiers: ['Ctrl'], key: 'L', group: 'ctrl', description: 'Toggle transform handles between World and Local space' },
  { id: 'shortcut_duplicate', name: 'Duplicate Selection', shortcut: 'Ctrl+D', modifiers: ['Ctrl'], key: 'D', group: 'ctrl', description: 'Duplicate selected Instances in place' },
  { id: 'shortcut_group_model', name: 'Group as Model', shortcut: 'Ctrl+G', modifiers: ['Ctrl'], key: 'G', group: 'ctrl', description: 'Group selected Instances into a Model' },
  { id: 'shortcut_ungroup_model', name: 'Ungroup Model', shortcut: 'Ctrl+U', modifiers: ['Ctrl'], key: 'U', group: 'ctrl', description: 'Ungroup selected Model' },
  { id: 'shortcut_undo', name: 'Undo Edit', shortcut: 'Ctrl+Z', modifiers: ['Ctrl'], key: 'Z', group: 'ctrl', description: 'Undo last recorded Studio edit' },
  { id: 'shortcut_redo_y', name: 'Redo Edit', shortcut: 'Ctrl+Y', modifiers: ['Ctrl'], key: 'Y', group: 'ctrl', description: 'Redo last undone Studio edit' },
  { id: 'shortcut_save_place', name: 'Save Place', shortcut: 'Ctrl+S', modifiers: ['Ctrl'], key: 'S', group: 'ctrl', description: 'Save current place to Roblox or disk' },
  { id: 'shortcut_paste_into', name: 'Paste Into Parent', shortcut: 'Ctrl+Shift+V', modifiers: ['Ctrl', 'Shift'], key: 'V', group: 'ctrl_shift', description: 'Paste copied Instances directly inside selected parent' },
  { id: 'shortcut_csg_union', name: 'CSG Union', shortcut: 'Ctrl+Shift+G', modifiers: ['Ctrl', 'Shift'], key: 'G', group: 'ctrl_shift', description: 'Union selected BaseParts into UnionOperation' },
  { id: 'shortcut_csg_negate', name: 'CSG Negate', shortcut: 'Ctrl+Shift+N', modifiers: ['Ctrl', 'Shift'], key: 'N', group: 'ctrl_shift', description: 'Convert selected BaseParts to NegateOperation' },
  { id: 'shortcut_csg_separate', name: 'CSG Separate', shortcut: 'Ctrl+Shift+U', modifiers: ['Ctrl', 'Shift'], key: 'U', group: 'ctrl_shift', description: 'Separate UnionOperation back into parts' },
  { id: 'shortcut_find_all', name: 'Find in All Scripts', shortcut: 'Ctrl+Shift+F', modifiers: ['Ctrl', 'Shift'], key: 'F', group: 'ctrl_shift', description: 'Open global Find in All Scripts pane' },
  { id: 'shortcut_command_palette', name: 'Quick Action Palette', shortcut: 'Ctrl+Shift+P', modifiers: ['Ctrl', 'Shift'], key: 'P', group: 'ctrl_shift', description: 'Open Studio Quick Action Palette' },
  { id: 'shortcut_collisions_toggle', name: 'Toggle Collisions', shortcut: 'Ctrl+Shift+C', modifiers: ['Ctrl', 'Shift'], key: 'C', group: 'ctrl_shift', description: 'Toggle Dragger Collisions constraint' },
  { id: 'shortcut_toggle_explorer', name: 'Focus Explorer', shortcut: 'Ctrl+Shift+E', modifiers: ['Ctrl', 'Shift'], key: 'E', group: 'ctrl_shift', description: 'Focus or toggle Explorer pane' },
  { id: 'shortcut_group_folder', name: 'Group as Folder', shortcut: 'Ctrl+Alt+G', modifiers: ['Ctrl', 'Alt'], key: 'G', group: 'ctrl_alt', description: 'Group selected Instances into a Folder' },
  { id: 'key_ctrl_alt_s', name: 'Ctrl+Alt+S Combo', shortcut: 'Ctrl+Alt+S', modifiers: ['Ctrl', 'Alt'], key: 'S', group: 'ctrl_alt', description: 'Execute Ctrl+Alt+S custom binding in Studio' },
  { id: 'shortcut_publish_roblox', name: 'Publish to Roblox', shortcut: 'Alt+P', modifiers: ['Alt'], key: 'P', group: 'alt', description: 'Open Publish to Roblox modal' },
  { id: 'shortcut_studio_settings', name: 'Studio Settings', shortcut: 'Alt+S', modifiers: ['Alt'], key: 'S', group: 'alt', description: 'Open Roblox Studio Settings' },
  { id: 'shortcut_anchor_toggle', name: 'Toggle Anchored', shortcut: 'Alt+A', modifiers: ['Alt'], key: 'A', group: 'alt', description: 'Toggle Anchored state on selected parts' },
  { id: 'shortcut_dup_line_down', name: 'Duplicate Line Down', shortcut: 'Shift+Alt+Down', modifiers: ['Shift', 'Alt'], key: 'Down', group: 'shift_alt', description: 'Duplicate current Luau script line below' },
  { id: 'key_shift_alt_a', name: 'Shift+Alt+A Combo', shortcut: 'Shift+Alt+A', modifiers: ['Shift', 'Alt'], key: 'A', group: 'shift_alt', description: 'Execute Shift+Alt+A combination in Studio' },
  { id: 'shortcut_playtest_play_here', name: 'Stop / Play Here', shortcut: 'Shift+F5', modifiers: ['Shift'], key: 'F5', group: 'shift', description: 'Stop running playtest or start Play Here' },
  { id: 'shortcut_follow_selection', name: 'Lock Camera Follow', shortcut: 'Shift+F', modifiers: ['Shift'], key: 'F', group: 'shift', description: 'Lock 3D viewport camera onto moving selection' },
  { id: 'shortcut_cam_slow_forward', name: 'Precision Forward', shortcut: 'Shift+W', modifiers: ['Shift'], key: 'W', group: 'shift', description: 'Glide Studio camera forward at slow precision speed' },
  { id: 'shortcut_playtest_play', name: 'Start Play Solo', shortcut: 'F5', modifiers: [], key: 'F5', group: 'function', description: 'Start Play Solo simulation with character' },
  { id: 'shortcut_playtest_run', name: 'Run Server Sim', shortcut: 'F8', modifiers: [], key: 'F8', group: 'function', description: 'Start Run mode server simulation' },
  { id: 'shortcut_toggle_breakpoint', name: 'Toggle Breakpoint', shortcut: 'F9', modifiers: [], key: 'F9', group: 'function', description: 'Toggle debugger breakpoint on active line' },
  { id: 'shortcut_focus_selection', name: 'Focus Selection', shortcut: 'F', modifiers: [], key: 'F', group: 'camera', description: 'Frame current Selection in 3D viewport' },
  { id: 'shortcut_cam_forward', name: 'Camera Fly Forward', shortcut: 'W', modifiers: [], key: 'W', group: 'camera', description: 'Fly Studio viewport camera forward' },
  { id: 'shortcut_cam_up', name: 'Camera Elevate Up', shortcut: 'E', modifiers: [], key: 'E', group: 'camera', description: 'Elevate Studio viewport camera upward' },
];
