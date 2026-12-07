export type ToolCategory = 'vision' | 'hierarchy' | 'world' | 'scripts' | 'playtest' | 'cloud';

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
];
