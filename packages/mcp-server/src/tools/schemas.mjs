import { z } from 'zod';

const Vec3Schema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

const ColorSchema = z.union([
  z.string().describe('Hex color like #FF4D2E'),
  z.object({ r: z.number(), g: z.number(), b: z.number() }),
]);

export const TOOL_DEFINITIONS = [
  // ================= VISION & SPATIAL (7) =================
  {
    name: 'studio_capture_viewport',
    category: 'vision',
    description:
      'Captures a real-time PNG screenshot of the active Roblox Studio 3D viewport via StudioCaptureService (with automatic Win32 window capture fallback) and returns an MCP image block.',
    schema: z.object({
      cameraPosition: Vec3Schema.optional().describe('Optional temporary camera position'),
      cameraLookAt: Vec3Schema.optional().describe('Optional temporary camera look-at target'),
      restoreCamera: z.boolean().optional().default(true).describe('Restore original camera after capture'),
      uiMode: z.enum(['ViewportOnly', 'WithUI']).optional().default('ViewportOnly'),
      saveToPath: z.string().optional().describe('Optional local file path to save the PNG'),
    }),
  },
  {
    name: 'studio_capture_window',
    category: 'vision',
    description:
      'Captures the full Roblox Studio IDE desktop window (3D Viewport, Explorer, Properties, Output, Ribbon, RoSight widget) as a human sees it and returns an MCP image block.',
    schema: z.object({
      region: z.enum(['full', 'viewport_area', 'explorer_area', 'output_area']).optional().default('full'),
      maxWidth: z.number().int().min(320).max(3840).optional().default(1440),
      saveToPath: z.string().optional().describe('Optional local file path to save the PNG'),
    }),
  },
  {
    name: 'studio_capture_multiview',
    category: 'vision',
    description:
      'Captures up to 4 orbital angles (front, right, back, top-isometric) around a target instance or point, returning MCP image blocks and camera metadata.',
    schema: z.object({
      targetPath: z.string().optional().default('game.Workspace').describe('Instance path to orbit around'),
      radius: z.number().positive().optional().describe('Orbit distance in studs (auto-fitted from bounds if omitted)'),
      angles: z
        .array(z.enum(['front', 'right', 'back', 'left', 'top_iso']))
        .optional()
        .default(['front', 'right', 'back', 'top_iso']),
    }),
  },
  {
    name: 'studio_get_camera',
    category: 'vision',
    description: 'Returns the live Workspace.CurrentCamera CFrame, position, lookVector, fieldOfView, and viewportSize.',
    schema: z.object({}),
  },
  {
    name: 'studio_set_camera',
    category: 'vision',
    description: 'Moves Workspace.CurrentCamera to a position/lookAt or frames a target instance cleanly.',
    schema: z.object({
      position: Vec3Schema.optional(),
      lookAt: Vec3Schema.optional(),
      focusPath: z.string().optional().describe('Instance path to frame automatically'),
      angle: z.enum(['iso', 'front', 'side', 'top']).optional().default('iso'),
      distanceMultiplier: z.number().positive().optional().default(1.8),
      fieldOfView: z.number().min(10).max(120).optional(),
    }),
  },
  {
    name: 'studio_spatial_scan',
    category: 'vision',
    description:
      'Projects visible Workspace BaseParts onto screen coordinates via WorldToViewportPoint and performs viewport raycasts to report exact visible coverage, screen bounds, and surface hit normals.',
    schema: z.object({
      rootPath: z.string().optional().default('game.Workspace'),
      maxParts: z.number().int().min(1).max(200).optional().default(60),
      raycastGrid: z.number().int().min(0).max(9).optional().default(3).describe('NxN screen raycast grid (0 to skip)'),
    }),
  },
  {
    name: 'studio_get_gui_layout',
    category: 'vision',
    description:
      'Inspects ScreenGui, Frame, TextLabel, and GuiObject bounding boxes (AbsolutePosition, AbsoluteSize, Visible, ZIndex) under StarterGui or PlayerGui.',
    schema: z.object({
      rootPath: z.string().optional().default('game.StarterGui'),
      maxDepth: z.number().int().min(1).max(12).optional().default(6),
    }),
  },

  // ================= HIERARCHY & SELECTION (8) =================
  {
    name: 'studio_get_status',
    category: 'hierarchy',
    description: 'Returns RoSight bridge health, active Roblox Studio connection state, place metadata, and RTT latency.',
    schema: z.object({}),
  },
  {
    name: 'studio_list_sessions',
    category: 'hierarchy',
    description: 'Lists all connected Roblox Studio Edit and Playtest sessions registered with the bridge.',
    schema: z.object({}),
  },
  {
    name: 'studio_select_session',
    category: 'hierarchy',
    description: 'Switches the active target Roblox Studio session by sessionId.',
    schema: z.object({
      sessionId: z.string().min(1),
    }),
  },
  {
    name: 'studio_get_tree',
    category: 'hierarchy',
    description: 'Reads the live Explorer Instance hierarchy starting at rootPath down to maxDepth.',
    schema: z.object({
      rootPath: z.string().optional().default('game'),
      maxDepth: z.number().int().min(1).max(8).optional().default(3),
      maxChildren: z.number().int().min(1).max(300).optional().default(120),
    }),
  },
  {
    name: 'studio_find_instances',
    category: 'hierarchy',
    description: 'Searches descendants under rootPath by ClassName, Name substring/pattern, or CollectionService tag.',
    schema: z.object({
      rootPath: z.string().optional().default('game'),
      className: z.string().optional(),
      nameContains: z.string().optional(),
      tag: z.string().optional(),
      limit: z.number().int().min(1).max(200).optional().default(50),
    }),
  },
  {
    name: 'studio_get_properties',
    category: 'hierarchy',
    description: 'Reads detailed typed properties, attributes, and tags of a target Roblox Instance.',
    schema: z.object({
      path: z.string().min(1),
      properties: z.array(z.string()).optional().describe('Optional explicit list of property names'),
    }),
  },
  {
    name: 'studio_get_selection',
    category: 'hierarchy',
    description: 'Returns the currently selected Instances in Roblox Studio Explorer/Viewport.',
    schema: z.object({}),
  },
  {
    name: 'studio_set_selection',
    category: 'hierarchy',
    description: 'Sets the active Selection in Roblox Studio Explorer/Viewport.',
    schema: z.object({
      paths: z.array(z.string()),
    }),
  },

  // ================= 3D WORLD, TERRAIN & LIGHTING (9) =================
  {
    name: 'studio_create_instance',
    category: 'world',
    description:
      'Creates a new Roblox Instance (Part, Model, Folder, PointLight, Script, ScreenGui, etc.) with typed properties and ChangeHistoryService Undo recording.',
    schema: z.object({
      className: z.string().min(1),
      parentPath: z.string().optional().default('game.Workspace'),
      name: z.string().optional(),
      properties: z.record(z.any()).optional().default({}),
      attributes: z.record(z.any()).optional(),
      tags: z.array(z.string()).optional(),
    }),
  },
  {
    name: 'studio_set_properties',
    category: 'world',
    description:
      'Updates properties, attributes, or tags on an existing Instance with typed conversion (Vector3, CFrame, Color3, Enum, UDim2) and Undo recording.',
    schema: z.object({
      path: z.string().min(1),
      properties: z.record(z.any()).optional().default({}),
      attributes: z.record(z.any()).optional(),
      tags: z.array(z.string()).optional(),
    }),
  },
  {
    name: 'studio_transform_instance',
    category: 'world',
    description: 'Translates, rotates (Euler degrees), scales, or snaps a BasePart or Model using PivotTo/CFrame.',
    schema: z.object({
      path: z.string().min(1),
      position: Vec3Schema.optional(),
      translate: Vec3Schema.optional(),
      rotationDeg: Vec3Schema.optional(),
      scale: z.number().positive().optional(),
      size: Vec3Schema.optional(),
    }),
  },
  {
    name: 'studio_clone_reparent_delete',
    category: 'world',
    description: 'Clones, reparents, renames, or deletes one or more Instances with full ChangeHistoryService Undo support.',
    schema: z.object({
      action: z.enum(['clone', 'reparent', 'delete', 'rename']),
      paths: z.array(z.string().min(1)).min(1),
      targetParentPath: z.string().optional(),
      newName: z.string().optional(),
    }),
  },
  {
    name: 'studio_build_composite',
    category: 'world',
    description:
      'Atomically constructs a multi-part Model or architectural assembly (parts, lights, SurfaceGui, nested children) inside a single Undo recording.',
    schema: z.object({
      parentPath: z.string().optional().default('game.Workspace'),
      modelName: z.string().min(1),
      origin: Vec3Schema.optional().default({ x: 0, y: 0, z: 0 }),
      primaryPartName: z.string().optional(),
      nodes: z.array(
        z.object({
          className: z.string().min(1),
          name: z.string().min(1),
          properties: z.record(z.any()).optional().default({}),
          children: z.array(z.any()).optional(),
        })
      ).min(1),
    }),
  },
  {
    name: 'studio_edit_terrain',
    category: 'world',
    description: 'Sculpts or clears smooth Roblox Terrain blocks, balls, cylinders, or water regions.',
    schema: z.object({
      action: z.enum(['fill_block', 'fill_ball', 'fill_cylinder', 'clear_region', 'replace_material']),
      position: Vec3Schema.optional().default({ x: 0, y: 0, z: 0 }),
      size: Vec3Schema.optional().default({ x: 32, y: 8, z: 32 }),
      radius: z.number().positive().optional().default(16),
      height: z.number().positive().optional().default(12),
      material: z.string().optional().default('Grass'),
      targetMaterial: z.string().optional(),
    }),
  },
  {
    name: 'studio_configure_lighting',
    category: 'world',
    description:
      'Configures Lighting properties (ClockTime, Brightness, Ambient, GlobalShadows, Technology) and atmospheric post-processing (Atmosphere, BloomEffect, ColorCorrectionEffect, Sky).',
    schema: z.object({
      clockTime: z.number().min(0).max(24).optional(),
      brightness: z.number().min(0).max(20).optional(),
      geographicLatitude: z.number().min(-90).max(90).optional(),
      ambient: ColorSchema.optional(),
      outdoorAmbient: ColorSchema.optional(),
      colorShiftTop: ColorSchema.optional(),
      globalShadows: z.boolean().optional(),
      exposureCompensation: z.number().min(-5).max(5).optional(),
      atmosphere: z.record(z.any()).optional(),
      bloom: z.record(z.any()).optional(),
      colorCorrection: z.record(z.any()).optional(),
    }),
  },
  {
    name: 'studio_csg_operation',
    category: 'world',
    description: 'Performs real-time CSG Union, Subtract, or Separate operations on BaseParts using GeometryService.',
    schema: z.object({
      operation: z.enum(['union', 'subtract', 'separate']),
      targetPath: z.string().min(1),
      otherPaths: z.array(z.string()).optional().default([]),
      name: z.string().optional(),
    }),
  },
  {
    name: 'studio_undo_redo',
    category: 'world',
    description: 'Invokes ChangeHistoryService:Undo() or Redo() inside Roblox Studio.',
    schema: z.object({
      action: z.enum(['undo', 'redo']),
      steps: z.number().int().min(1).max(20).optional().default(1),
    }),
  },

  // ================= SCRIPT IDE & LUAU (7) =================
  {
    name: 'studio_read_script',
    category: 'scripts',
    description: 'Reads Luau source code from a Script, LocalScript, or ModuleScript via ScriptEditorService.',
    schema: z.object({
      path: z.string().min(1),
      startLine: z.number().int().min(1).optional(),
      endLine: z.number().int().min(1).optional(),
    }),
  },
  {
    name: 'studio_write_script',
    category: 'scripts',
    description:
      'Creates or overwrites a Script, LocalScript, or ModuleScript via ScriptEditorService:UpdateSourceAsync with Undo recording.',
    schema: z.object({
      path: z.string().min(1).describe('Full path e.g. game.ServerScriptService.MainServer'),
      className: z.enum(['Script', 'LocalScript', 'ModuleScript']).optional().default('Script'),
      source: z.string(),
      disabled: z.boolean().optional(),
      runContext: z.enum(['Legacy', 'Server', 'Client', 'Plugin']).optional(),
    }),
  },
  {
    name: 'studio_patch_script',
    category: 'scripts',
    description: 'Replaces an exact target snippet or line range inside an existing Luau script.',
    schema: z.object({
      path: z.string().min(1),
      find: z.string().min(1),
      replace: z.string(),
      replaceAll: z.boolean().optional().default(false),
    }),
  },
  {
    name: 'studio_grep_scripts',
    category: 'scripts',
    description: 'Searches all Script, LocalScript, and ModuleScript sources in the place for a query string.',
    schema: z.object({
      query: z.string().min(1),
      rootPath: z.string().optional().default('game'),
      caseSensitive: z.boolean().optional().default(false),
      maxMatches: z.number().int().min(1).max(200).optional().default(40),
    }),
  },
  {
    name: 'studio_open_script',
    category: 'scripts',
    description: 'Opens a Luau script tab in the Roblox Studio Script Editor and jumps to a line number.',
    schema: z.object({
      path: z.string().min(1),
      line: z.number().int().min(1).optional().default(1),
    }),
  },
  {
    name: 'studio_execute_luau',
    category: 'scripts',
    description: 'Compiles and runs arbitrary Luau code immediately inside Roblox Studio Edit/Run context, returning printed output and return values.',
    schema: z.object({
      code: z.string().min(1),
      recordUndo: z.boolean().optional().default(true),
      recordingName: z.string().optional().default('RoSightExecuteLuau'),
    }),
  },
  {
    name: 'studio_sync_filesystem',
    category: 'scripts',
    description:
      'Syncs Luau scripts bi-directionally between a local folder (.server.luau, .client.luau, .luau) and Roblox Studio DataModel.',
    schema: z.object({
      direction: z.enum(['pull_to_disk', 'push_to_studio']),
      localDir: z.string().min(1),
      studioRoot: z.string().optional().default('game.ServerScriptService'),
    }),
  },

  // ================= PLAYTEST, ASSETS & LIFECYCLE (5) =================
  {
    name: 'studio_playtest_control',
    category: 'playtest',
    description: 'Starts Run mode, pauses simulation, or stops active playtesting in Roblox Studio.',
    schema: z.object({
      action: z.enum(['run', 'pause', 'stop', 'status']),
    }),
  },
  {
    name: 'studio_get_console_output',
    category: 'playtest',
    description: 'Retrieves recent Output console messages (print, warn, error) streamed from Roblox Studio.',
    schema: z.object({
      limit: z.number().int().min(1).max(500).optional().default(60),
      level: z.enum(['all', 'Output', 'Info', 'Warning', 'Error']).optional().default('all'),
    }),
  },
  {
    name: 'studio_clear_console',
    category: 'playtest',
    description: 'Clears the buffered console log entries on the RoSight bridge.',
    schema: z.object({}),
  },
  {
    name: 'studio_insert_asset',
    category: 'playtest',
    description: 'Inserts a Roblox asset or model into Studio Workspace by numeric Asset ID.',
    schema: z.object({
      assetId: z.number().int().positive(),
      parentPath: z.string().optional().default('game.Workspace'),
      position: Vec3Schema.optional(),
      name: z.string().optional(),
    }),
  },
  {
    name: 'studio_launch_or_focus',
    category: 'playtest',
    description: 'Launches Roblox Studio on a .rbxl/.rbxlx place file or brings an open Roblox Studio window to the foreground.',
    schema: z.object({
      placePath: z.string().optional(),
      focusOnly: z.boolean().optional().default(false),
    }),
  },

  // ================= EXPORT, IMPORT & OPEN CLOUD (6) =================
  {
    name: 'studio_export_rbxmx',
    category: 'cloud',
    description: 'Exports any Roblox Studio Instance or Model hierarchy into a standard .rbxmx XML file on disk.',
    schema: z.object({
      path: z.string().min(1),
      outputPath: z.string().min(1),
    }),
  },
  {
    name: 'studio_import_rbxmx',
    category: 'cloud',
    description: 'Parses a local .rbxmx XML model file and reconstructs all Instances/Scripts inside Roblox Studio.',
    schema: z.object({
      filePath: z.string().min(1),
      parentPath: z.string().optional().default('game.Workspace'),
    }),
  },
  {
    name: 'cloud_upload_asset',
    category: 'cloud',
    description: 'Uploads a model, image, decal, mesh, or audio file to Roblox via Open Cloud Assets v1 API.',
    schema: z.object({
      filePath: z.string().min(1),
      assetType: z.enum(['Model', 'Decal', 'Image', 'Audio', 'Mesh']),
      displayName: z.string().min(1),
      description: z.string().optional().default('Uploaded via RoSight MCP'),
      creatorUserId: z.string().optional(),
      creatorGroupId: z.string().optional(),
    }),
  },
  {
    name: 'cloud_publish_place',
    category: 'cloud',
    description: 'Publishes or saves a .rbxl / .rbxlx place file directly to a live Roblox Universe via Open Cloud Place Publishing API.',
    schema: z.object({
      universeId: z.string().min(1),
      placeId: z.string().min(1),
      filePath: z.string().min(1),
      versionType: z.enum(['Published', 'Saved']).optional().default('Published'),
    }),
  },
  {
    name: 'cloud_universe_ops',
    category: 'cloud',
    description: 'Reads universe metadata, updates settings, or restarts live game servers via Open Cloud v2.',
    schema: z.object({
      action: z.enum(['get', 'update', 'restart_servers']),
      universeId: z.string().min(1),
      patch: z.record(z.any()).optional(),
    }),
  },
  {
    name: 'cloud_datastore_ops',
    category: 'cloud',
    description: 'Lists, reads, updates, or deletes Roblox Open Cloud v2 DataStore entries.',
    schema: z.object({
      action: z.enum(['list', 'get', 'set', 'delete']),
      universeId: z.string().min(1),
      datastoreName: z.string().min(1),
      scope: z.string().optional().default('global'),
      entryKey: z.string().optional(),
      value: z.any().optional(),
      maxPageSize: z.number().int().min(1).max(100).optional().default(25),
    }),
  },
];

export const TOOL_MAP = new Map(TOOL_DEFINITIONS.map((t) => [t.name, t]));
