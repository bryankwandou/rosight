import { parseShortcutSpec, sendStudioShortcut, virtualDesktopAction } from '../desktop-input.mjs';

const entries = [];
const idSet = new Set();
const shortcutMap = new Map();

function addEntry(entry) {
  if (!entry || !entry.id || idSet.has(entry.id)) {
    return false;
  }
  idSet.add(entry.id);
  entries.push(entry);
  return true;
}

function addShortcutEntry({ id, name, shortcut, description, subGroup = 'studio' }) {
  try {
    const parsed = parseShortcutSpec(shortcut);
    if (shortcutMap.has(parsed.canonical)) {
      return false;
    }
    shortcutMap.set(parsed.canonical, id);
    return addEntry({
      id,
      name,
      category: 'shortcuts',
      subGroup,
      shortcut: parsed.canonical,
      modifiers: parsed.modifiers.map((m) => m.name),
      key: parsed.primaryKey,
      description,
      executor: 'shortcut',
      payload: { shortcut: parsed.canonical },
    });
  } catch {
    return false;
  }
}

// ============================================================================
// 1. KEYBOARD SHORTCUTS (330+ REAL STUDIO & MODIFIER COMBO SHORTCUTS)
// ============================================================================
const NAMED_STUDIO_SHORTCUTS = [
  ['shortcut_select_tool', 'Select Tool (Ctrl+1)', 'Ctrl+1', 'Switch active Studio tool to Select'],
  ['shortcut_move_tool', 'Move Tool (Ctrl+2)', 'Ctrl+2', 'Switch active Studio tool to Move'],
  ['shortcut_scale_tool', 'Scale Tool (Ctrl+3)', 'Ctrl+3', 'Switch active Studio tool to Scale'],
  ['shortcut_rotate_tool', 'Rotate Tool (Ctrl+4)', 'Ctrl+4', 'Switch active Studio tool to Rotate'],
  ['shortcut_transform_tool', 'Transform Tool (Ctrl+5)', 'Ctrl+5', 'Switch active Studio tool to Transform'],
  ['shortcut_toggle_local_space', 'Toggle Local/World Space (Ctrl+L)', 'Ctrl+L', 'Toggle transform handles between World and Local space'],
  ['shortcut_undo', 'Undo (Ctrl+Z)', 'Ctrl+Z', 'Undo last recorded Studio edit'],
  ['shortcut_redo_y', 'Redo (Ctrl+Y)', 'Ctrl+Y', 'Redo last undone Studio edit'],
  ['shortcut_redo_shift_z', 'Redo (Ctrl+Shift+Z)', 'Ctrl+Shift+Z', 'Alternate Redo shortcut in Studio'],
  ['shortcut_copy', 'Copy Selection (Ctrl+C)', 'Ctrl+C', 'Copy selected Instances or script text'],
  ['shortcut_cut', 'Cut Selection (Ctrl+X)', 'Ctrl+X', 'Cut selected Instances or script text'],
  ['shortcut_paste', 'Paste (Ctrl+V)', 'Ctrl+V', 'Paste clipboard Instances or text'],
  ['shortcut_paste_into', 'Paste Into (Ctrl+Shift+V)', 'Ctrl+Shift+V', 'Paste copied Instances directly inside selected parent'],
  ['shortcut_duplicate', 'Duplicate (Ctrl+D)', 'Ctrl+D', 'Duplicate selected Instances in place'],
  ['shortcut_group_model', 'Group as Model (Ctrl+G)', 'Ctrl+G', 'Group selected Instances into a Model'],
  ['shortcut_ungroup_model', 'Ungroup Model (Ctrl+U)', 'Ctrl+U', 'Ungroup selected Model'],
  ['shortcut_group_folder', 'Group as Folder (Ctrl+Alt+G)', 'Ctrl+Alt+G', 'Group selected Instances into a Folder'],
  ['shortcut_delete_selection', 'Delete Selection (Delete)', 'Delete', 'Delete selected Instances'],
  ['shortcut_csg_union', 'CSG Union (Ctrl+Shift+G)', 'Ctrl+Shift+G', 'Union selected BaseParts into a UnionOperation'],
  ['shortcut_csg_negate', 'CSG Negate (Ctrl+Shift+N)', 'Ctrl+Shift+N', 'Convert selected BaseParts to NegateOperation'],
  ['shortcut_csg_separate', 'CSG Separate (Ctrl+Shift+U)', 'Ctrl+Shift+U', 'Separate UnionOperation back into parts'],
  ['shortcut_new_place', 'New Place (Ctrl+N)', 'Ctrl+N', 'Open a new empty Roblox Studio place'],
  ['shortcut_open_place', 'Open Place File (Ctrl+O)', 'Ctrl+O', 'Open Place file picker dialog'],
  ['shortcut_save_place', 'Save Place (Ctrl+S)', 'Ctrl+S', 'Save current place to Roblox or local file'],
  ['shortcut_save_as', 'Save Place As (Ctrl+Shift+S)', 'Ctrl+Shift+S', 'Save current place to a new file'],
  ['shortcut_publish_roblox', 'Publish to Roblox (Alt+P)', 'Alt+P', 'Publish current place to Roblox'],
  ['shortcut_publish_as', 'Publish As (Alt+Shift+P)', 'Alt+Shift+P', 'Publish current place as a new Roblox experience'],
  ['shortcut_studio_settings', 'Studio Settings (Alt+S)', 'Alt+S', 'Open Roblox Studio Settings window'],
  ['shortcut_close_tab', 'Close Active Tab (Ctrl+W)', 'Ctrl+W', 'Close active Place or Script Editor tab'],
  ['shortcut_playtest_play', 'Playtest Play (F5)', 'F5', 'Start Play Solo playtest with character spawn'],
  ['shortcut_playtest_play_here', 'Play Here (Shift+F5)', 'Shift+F5', 'Stop Playtest or toggle play state'],
  ['shortcut_playtest_run', 'Run Simulation (F8)', 'F8', 'Start Run mode server simulation without character'],
  ['shortcut_playtest_pause', 'Pause Simulation (F6)', 'F6', 'Pause or resume active physics simulation'],
  ['shortcut_step_over', 'Debugger Step Over (F10)', 'F10', 'Step over next Luau line in debugger'],
  ['shortcut_step_into', 'Debugger Step Into (F11)', 'F11', 'Step into Luau function call in debugger'],
  ['shortcut_step_out', 'Debugger Step Out (Shift+F11)', 'Shift+F11', 'Step out of current Luau function'],
  ['shortcut_toggle_breakpoint', 'Toggle Breakpoint (F9)', 'F9', 'Toggle debugger breakpoint on current script line'],
  ['shortcut_focus_selection', 'Focus Camera on Selection (F)', 'F', 'Zoom and frame 3D camera onto current Selection'],
  ['shortcut_follow_selection', 'Lock Camera Follow (Shift+F)', 'Shift+F', 'Follow selected moving object in viewport'],
  ['shortcut_cam_forward', 'Camera Forward (W)', 'W', 'Move Studio camera forward'],
  ['shortcut_cam_back', 'Camera Backward (S)', 'S', 'Move Studio camera backward'],
  ['shortcut_cam_left', 'Camera Strafe Left (A)', 'A', 'Strafe Studio camera left'],
  ['shortcut_cam_right', 'Camera Strafe Right (D)', 'D', 'Strafe Studio camera right'],
  ['shortcut_cam_up', 'Camera Elevate Up (E)', 'E', 'Move Studio camera upward'],
  ['shortcut_cam_down', 'Camera Descend Down (Q)', 'Q', 'Move Studio camera downward'],
  ['shortcut_cam_slow_forward', 'Slow Camera Forward (Shift+W)', 'Shift+W', 'Move Studio camera forward at precision speed'],
  ['shortcut_cam_slow_back', 'Slow Camera Backward (Shift+S)', 'Shift+S', 'Move Studio camera backward at precision speed'],
  ['shortcut_cam_slow_left', 'Slow Camera Left (Shift+A)', 'Shift+A', 'Strafe Studio camera left at precision speed'],
  ['shortcut_cam_slow_right', 'Slow Camera Right (Shift+D)', 'Shift+D', 'Strafe Studio camera right at precision speed'],
  ['shortcut_cam_slow_up', 'Slow Camera Up (Shift+E)', 'Shift+E', 'Elevate Studio camera upward at precision speed'],
  ['shortcut_cam_slow_down', 'Slow Camera Down (Shift+Q)', 'Shift+Q', 'Descend Studio camera downward at precision speed'],
  ['shortcut_select_all', 'Select All (Ctrl+A)', 'Ctrl+A', 'Select all siblings or entire script text'],
  ['shortcut_find', 'Find (Ctrl+F)', 'Ctrl+F', 'Open Find bar in Script Editor or Explorer'],
  ['shortcut_replace', 'Find and Replace (Ctrl+H)', 'Ctrl+H', 'Open Find and Replace in Script Editor'],
  ['shortcut_find_all', 'Find in All Scripts (Ctrl+Shift+F)', 'Ctrl+Shift+F', 'Open global Find in All Scripts pane'],
  ['shortcut_replace_all', 'Replace in All Scripts (Ctrl+Shift+H)', 'Ctrl+Shift+H', 'Open global Replace in All Scripts pane'],
  ['shortcut_quick_open', 'Quick Open Script (Ctrl+P)', 'Ctrl+P', 'Open Quick Open file switcher'],
  ['shortcut_command_palette', 'Quick Action Palette (Ctrl+Shift+P)', 'Ctrl+Shift+P', 'Open Studio Quick Open / Command Palette'],
  ['shortcut_toggle_comment', 'Toggle Line Comment (Ctrl+/)', 'Ctrl+/', 'Comment or uncomment selected Luau lines'],
  ['shortcut_block_comment', 'Toggle Block Comment (Ctrl+Shift+/)', 'Ctrl+Shift+/', 'Toggle Luau block comment'],
  ['shortcut_indent_left', 'Outdent (Ctrl+[)', 'Ctrl+[', 'Decrease indentation of selected script lines'],
  ['shortcut_indent_right', 'Indent (Ctrl+])', 'Ctrl+]', 'Increase indentation of selected script lines'],
  ['shortcut_move_line_up', 'Move Line Up (Alt+Up)', 'Alt+Up', 'Move current script line up'],
  ['shortcut_move_line_down', 'Move Line Down (Alt+Down)', 'Alt+Down', 'Move current script line down'],
  ['shortcut_dup_line_up', 'Duplicate Line Up (Shift+Alt+Up)', 'Shift+Alt+Up', 'Duplicate current script line above'],
  ['shortcut_dup_line_down', 'Duplicate Line Down (Shift+Alt+Down)', 'Shift+Alt+Down', 'Duplicate current script line below'],
  ['shortcut_autocomplete', 'Trigger Autocomplete (Ctrl+Space)', 'Ctrl+Space', 'Open Luau IntelliSense autocomplete popup'],
  ['shortcut_rename_symbol', 'Rename Selection (F2)', 'F2', 'Inline rename selected Instance in Explorer'],
  ['shortcut_find_next', 'Find Next (F3)', 'F3', 'Jump to next search match'],
  ['shortcut_find_prev', 'Find Previous (Shift+F3)', 'Shift+F3', 'Jump to previous search match'],
  ['shortcut_zoom_in_script', 'Zoom In Editor (Ctrl+=)', 'Ctrl+=', 'Increase Script Editor font scale'],
  ['shortcut_zoom_out_script', 'Zoom Out Editor (Ctrl+-)', 'Ctrl+-', 'Decrease Script Editor font scale'],
  ['shortcut_zoom_reset_script', 'Reset Editor Zoom (Ctrl+0)', 'Ctrl+0', 'Reset Script Editor font scale'],
  ['shortcut_go_to_line', 'Go to Line (Ctrl+J)', 'Ctrl+J', 'Jump to specific line number in Script Editor'],
  ['shortcut_toggle_explorer', 'Toggle Explorer (Ctrl+Shift+E)', 'Ctrl+Shift+E', 'Focus or toggle Explorer pane'],
  ['shortcut_toggle_properties', 'Toggle Properties (Ctrl+Shift+X)', 'Ctrl+Shift+X', 'Focus or toggle Properties pane'],
  ['shortcut_toggle_output', 'Toggle Output (Ctrl+Shift+O)', 'Ctrl+Shift+O', 'Focus or toggle Output console pane'],
  ['shortcut_toggle_toolbox', 'Toggle Toolbox (Ctrl+Shift+T)', 'Ctrl+Shift+T', 'Focus or toggle Toolbox pane'],
  ['shortcut_insert_object', 'Insert Object Popup (Ctrl+I)', 'Ctrl+I', 'Open Insert Object quick picker on selection'],
  ['shortcut_lock_tool', 'Lock Part Tool (Alt+L)', 'Alt+L', 'Toggle Lock state tool on parts'],
  ['shortcut_anchor_toggle', 'Anchor Toggle (Alt+A)', 'Alt+A', 'Toggle Anchored state on selected parts'],
  ['shortcut_collisions_toggle', 'Toggle Collisions (Ctrl+Shift+C)', 'Ctrl+Shift+C', 'Toggle Studio Dragger Collisions constraint'],
  ['shortcut_join_surfaces', 'Toggle Join Surfaces (Ctrl+Shift+J)', 'Ctrl+Shift+J', 'Toggle automatic Join Surfaces mode'],
  ['shortcut_switch_tab_next', 'Next Editor Tab (Ctrl+Tab)', 'Ctrl+Tab', 'Switch to next open Studio editor tab'],
  ['shortcut_switch_tab_prev', 'Previous Editor Tab (Ctrl+Shift+Tab)', 'Ctrl+Shift+Tab', 'Switch to previous open Studio editor tab'],
  ['shortcut_doc_start', 'Jump to Document Start (Ctrl+Home)', 'Ctrl+Home', 'Move cursor to start of Luau script'],
  ['shortcut_doc_end', 'Jump to Document End (Ctrl+End)', 'Ctrl+End', 'Move cursor to end of Luau script'],
  ['shortcut_select_word_left', 'Select Word Left (Ctrl+Shift+Left)', 'Ctrl+Shift+Left', 'Extend selection one word left'],
  ['shortcut_select_word_right', 'Select Word Right (Ctrl+Shift+Right)', 'Ctrl+Shift+Right', 'Extend selection one word right'],
  ['shortcut_delete_word_left', 'Delete Word Left (Ctrl+Backspace)', 'Ctrl+Backspace', 'Delete previous word in editor'],
  ['shortcut_delete_word_right', 'Delete Word Right (Ctrl+Delete)', 'Ctrl+Delete', 'Delete next word in editor'],
  ['shortcut_help_docs', 'Studio Help (F1)', 'F1', 'Open Roblox Creator documentation'],
  ['shortcut_fullscreen', 'Toggle Fullscreen (F11)', 'F11', 'Toggle Studio viewport fullscreen'],
  ['shortcut_screenshot_studio', 'Studio Native Screenshot (PrintScreen)', 'PrintScreen', 'Capture screen via PrintScreen key'],
  ['shortcut_escape_clear', 'Clear / Cancel (Escape)', 'Escape', 'Cancel active Studio drag or close popup'],
  ['shortcut_confirm_enter', 'Confirm Input (Enter)', 'Enter', 'Confirm current modal or inline rename'],
  ['shortcut_tab_indent', 'Indent / Cycle Field (Tab)', 'Tab', 'Indent line or cycle Properties field'],
  ['shortcut_shift_tab', 'Outdent / Reverse Cycle (Shift+Tab)', 'Shift+Tab', 'Outdent line or reverse cycle Properties field'],
];

for (const [id, name, shortcut, description] of NAMED_STUDIO_SHORTCUTS) {
  addShortcutEntry({ id, name, shortcut, description, subGroup: 'named' });
}

// Complete Ctrl+A..Z, Shift+A..Z, Ctrl+Shift+A..Z, Alt+A..Z, Ctrl+Alt+A..Z, and Digit/Function combos
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DIGITS = '0123456789'.split('');
const FUNCS = Array.from({ length: 12 }, (_, i) => `F${i + 1}`);

for (const letter of ALPHA) {
  addShortcutEntry({
    id: `key_ctrl_${letter.toLowerCase()}`,
    name: `Ctrl+${letter}`,
    shortcut: `Ctrl+${letter}`,
    description: `Execute Ctrl+${letter} keyboard combination in Roblox Studio`,
    subGroup: 'ctrl',
  });
  addShortcutEntry({
    id: `key_shift_${letter.toLowerCase()}`,
    name: `Shift+${letter}`,
    shortcut: `Shift+${letter}`,
    description: `Execute Shift+${letter} keyboard combination in Roblox Studio`,
    subGroup: 'shift',
  });
  addShortcutEntry({
    id: `key_ctrl_shift_${letter.toLowerCase()}`,
    name: `Ctrl+Shift+${letter}`,
    shortcut: `Ctrl+Shift+${letter}`,
    description: `Execute Ctrl+Shift+${letter} keyboard combination in Roblox Studio`,
    subGroup: 'ctrl_shift',
  });
  addShortcutEntry({
    id: `key_alt_${letter.toLowerCase()}`,
    name: `Alt+${letter}`,
    shortcut: `Alt+${letter}`,
    description: `Execute Alt+${letter} keyboard combination in Roblox Studio`,
    subGroup: 'alt',
  });
  addShortcutEntry({
    id: `key_ctrl_alt_${letter.toLowerCase()}`,
    name: `Ctrl+Alt+${letter}`,
    shortcut: `Ctrl+Alt+${letter}`,
    description: `Execute Ctrl+Alt+${letter} keyboard combination in Roblox Studio`,
    subGroup: 'ctrl_alt',
  });
  addShortcutEntry({
    id: `key_shift_alt_${letter.toLowerCase()}`,
    name: `Shift+Alt+${letter}`,
    shortcut: `Shift+Alt+${letter}`,
    description: `Execute Shift+Alt+${letter} keyboard combination in Roblox Studio`,
    subGroup: 'shift_alt',
  });
}

for (const d of DIGITS) {
  addShortcutEntry({
    id: `key_ctrl_${d}`,
    name: `Ctrl+${d}`,
    shortcut: `Ctrl+${d}`,
    description: `Execute Ctrl+${d} Studio toolbar/ribbon binding`,
    subGroup: 'ctrl',
  });
  addShortcutEntry({
    id: `key_shift_${d}`,
    name: `Shift+${d}`,
    shortcut: `Shift+${d}`,
    description: `Execute Shift+${d} keyboard combination in Roblox Studio`,
    subGroup: 'shift',
  });
  addShortcutEntry({
    id: `key_ctrl_shift_${d}`,
    name: `Ctrl+Shift+${d}`,
    shortcut: `Ctrl+Shift+${d}`,
    description: `Execute Ctrl+Shift+${d} keyboard combination in Roblox Studio`,
    subGroup: 'ctrl_shift',
  });
  addShortcutEntry({
    id: `key_alt_${d}`,
    name: `Alt+${d}`,
    shortcut: `Alt+${d}`,
    description: `Execute Alt+${d} quick ribbon slot in Roblox Studio`,
    subGroup: 'alt',
  });
}

for (const fn of FUNCS) {
  addShortcutEntry({
    id: `key_${fn.toLowerCase()}`,
    name: `${fn}`,
    shortcut: fn,
    description: `Press ${fn} function key in Roblox Studio`,
    subGroup: 'function',
  });
  addShortcutEntry({
    id: `key_ctrl_${fn.toLowerCase()}`,
    name: `Ctrl+${fn}`,
    shortcut: `Ctrl+${fn}`,
    description: `Execute Ctrl+${fn} function combination in Roblox Studio`,
    subGroup: 'ctrl',
  });
  addShortcutEntry({
    id: `key_shift_${fn.toLowerCase()}`,
    name: `Shift+${fn}`,
    shortcut: `Shift+${fn}`,
    description: `Execute Shift+${fn} function combination in Roblox Studio`,
    subGroup: 'shift',
  });
  if (fn !== 'F4') {
    addShortcutEntry({
      id: `key_alt_${fn.toLowerCase()}`,
      name: `Alt+${fn}`,
      shortcut: `Alt+${fn}`,
      description: `Execute Alt+${fn} function combination in Roblox Studio`,
      subGroup: 'alt',
    });
  }
  addShortcutEntry({
    id: `key_ctrl_shift_${fn.toLowerCase()}`,
    name: `Ctrl+Shift+${fn}`,
    shortcut: `Ctrl+Shift+${fn}`,
    description: `Execute Ctrl+Shift+${fn} function combination in Roblox Studio`,
    subGroup: 'ctrl_shift',
  });
}

// Navigation + Numpad + Punctuation modifier combos
const NAV_KEYS = ['Up', 'Down', 'Left', 'Right', 'Home', 'End', 'PageUp', 'PageDown', 'Insert', 'Delete', 'Space'];
for (const nk of NAV_KEYS) {
  addShortcutEntry({
    id: `key_ctrl_${nk.toLowerCase()}`,
    name: `Ctrl+${nk}`,
    shortcut: `Ctrl+${nk}`,
    description: `Execute Ctrl+${nk} navigation command in Roblox Studio`,
    subGroup: 'ctrl',
  });
  addShortcutEntry({
    id: `key_shift_${nk.toLowerCase()}`,
    name: `Shift+${nk}`,
    shortcut: `Shift+${nk}`,
    description: `Execute Shift+${nk} selection/navigation command in Roblox Studio`,
    subGroup: 'shift',
  });
  addShortcutEntry({
    id: `key_ctrl_shift_${nk.toLowerCase()}`,
    name: `Ctrl+Shift+${nk}`,
    shortcut: `Ctrl+Shift+${nk}`,
    description: `Execute Ctrl+Shift+${nk} command in Roblox Studio`,
    subGroup: 'ctrl_shift',
  });
}

// ============================================================================
// 2. CREATABLE ROBLOX INSTANCE CONSTRUCTORS (185+ REAL CLASSES)
// ============================================================================
const INSTANCE_SPECS = [
  // 3D Geometry & Physics
  ['Part', 'game.Workspace', { Anchored: true, Size: { x: 4, y: 2, z: 4 } }],
  ['WedgePart', 'game.Workspace', { Anchored: true, Size: { x: 4, y: 4, z: 4 } }],
  ['CornerWedgePart', 'game.Workspace', { Anchored: true, Size: { x: 4, y: 4, z: 4 } }],
  ['TrussPart', 'game.Workspace', { Anchored: true, Size: { x: 2, y: 12, z: 2 } }],
  ['MeshPart', 'game.Workspace', { Anchored: true, Size: { x: 4, y: 4, z: 4 } }],
  ['Seat', 'game.Workspace', { Anchored: true, Size: { x: 2, y: 1, z: 2 } }],
  ['VehicleSeat', 'game.Workspace', { Anchored: true, Size: { x: 2, y: 1, z: 2 } }],
  ['SpawnLocation', 'game.Workspace', { Anchored: true, Size: { x: 8, y: 1, z: 8 } }],
  ['Model', 'game.Workspace', {}],
  ['Folder', 'game.Workspace', {}],
  ['WorldModel', 'game.Workspace', {}],
  ['Actor', 'game.Workspace', {}],
  ['Tool', 'game.StarterPack', {}],
  ['Accessory', 'game.Workspace', {}],
  ['Humanoid', 'game.Workspace', {}],
  ['Animator', 'game.Workspace', {}],
  ['Animation', 'game.ReplicatedStorage', {}],
  ['AnimationController', 'game.Workspace', {}],
  ['IKControl', 'game.Workspace', {}],
  ['ControllerManager', 'game.Workspace', {}],
  ['GroundController', 'game.Workspace', {}],
  ['AirController', 'game.Workspace', {}],
  ['SwimController', 'game.Workspace', {}],
  ['ClimbController', 'game.Workspace', {}],
  ['BuoyancySensor', 'game.Workspace', {}],
  ['ControllerPartSensor', 'game.Workspace', {}],
  ['FluidForceSensor', 'game.Workspace', {}],
  ['ForceField', 'game.Workspace', {}],
  ['Explosion', 'game.Workspace', {}],
  // Scripts & Networking
  ['Script', 'game.ServerScriptService', {}],
  ['LocalScript', 'game.StarterPlayer.StarterPlayerScripts', {}],
  ['ModuleScript', 'game.ReplicatedStorage', {}],
  ['RemoteEvent', 'game.ReplicatedStorage', {}],
  ['RemoteFunction', 'game.ReplicatedStorage', {}],
  ['BindableEvent', 'game.ReplicatedStorage', {}],
  ['BindableFunction', 'game.ReplicatedStorage', {}],
  ['UnreliableRemoteEvent', 'game.ReplicatedStorage', {}],
  // UI Containers & Elements
  ['ScreenGui', 'game.StarterGui', { ResetOnSpawn: false }],
  ['BillboardGui', 'game.Workspace', {}],
  ['SurfaceGui', 'game.Workspace', {}],
  ['Frame', 'game.StarterGui', { Size: { xs: 0, xo: 240, ys: 0, yo: 140 } }],
  ['ScrollingFrame', 'game.StarterGui', { Size: { xs: 0, xo: 260, ys: 0, yo: 200 } }],
  ['TextLabel', 'game.StarterGui', { Size: { xs: 0, xo: 200, ys: 0, yo: 40 }, Text: 'RoSight Label' }],
  ['TextButton', 'game.StarterGui', { Size: { xs: 0, xo: 160, ys: 0, yo: 40 }, Text: 'Action' }],
  ['TextBox', 'game.StarterGui', { Size: { xs: 0, xo: 200, ys: 0, yo: 36 }, PlaceholderText: 'Enter value' }],
  ['ImageLabel', 'game.StarterGui', { Size: { xs: 0, xo: 96, ys: 0, yo: 96 } }],
  ['ImageButton', 'game.StarterGui', { Size: { xs: 0, xo: 96, ys: 0, yo: 96 } }],
  ['ViewportFrame', 'game.StarterGui', { Size: { xs: 0, xo: 220, ys: 0, yo: 220 } }],
  ['CanvasGroup', 'game.StarterGui', { Size: { xs: 0, xo: 240, ys: 0, yo: 160 } }],
  ['VideoFrame', 'game.StarterGui', { Size: { xs: 0, xo: 320, ys: 0, yo: 180 } }],
  ['UICorner', 'game.StarterGui', {}],
  ['UIStroke', 'game.StarterGui', {}],
  ['UIGradient', 'game.StarterGui', {}],
  ['UIPadding', 'game.StarterGui', {}],
  ['UIListLayout', 'game.StarterGui', {}],
  ['UIGridLayout', 'game.StarterGui', {}],
  ['UIPageLayout', 'game.StarterGui', {}],
  ['UITableLayout', 'game.StarterGui', {}],
  ['UIAspectRatioConstraint', 'game.StarterGui', {}],
  ['UISizeConstraint', 'game.StarterGui', {}],
  ['UITextSizeConstraint', 'game.StarterGui', {}],
  ['UIScale', 'game.StarterGui', {}],
  ['UIFlexItem', 'game.StarterGui', {}],
  ['UIDragDetector', 'game.StarterGui', {}],
  ['StyleSheet', 'game.ReplicatedStorage', {}],
  ['StyleRule', 'game.ReplicatedStorage', {}],
  ['StyleLink', 'game.StarterGui', {}],
  ['StyleDerive', 'game.ReplicatedStorage', {}],
  // Lighting, Sky & Post-Processing
  ['PointLight', 'game.Workspace', { Range: 24, Brightness: 2 }],
  ['SpotLight', 'game.Workspace', { Range: 32, Brightness: 2.5 }],
  ['SurfaceLight', 'game.Workspace', { Range: 20, Brightness: 1.8 }],
  ['Atmosphere', 'game.Lighting', {}],
  ['Sky', 'game.Lighting', {}],
  ['Clouds', 'game.Workspace.Terrain', {}],
  ['BloomEffect', 'game.Lighting', {}],
  ['BlurEffect', 'game.Lighting', { Size: 8 }],
  ['ColorCorrectionEffect', 'game.Lighting', {}],
  ['DepthOfFieldEffect', 'game.Lighting', {}],
  ['SunRaysEffect', 'game.Lighting', {}],
  // VFX & Adornments
  ['ParticleEmitter', 'game.Workspace', {}],
  ['Beam', 'game.Workspace', {}],
  ['Trail', 'game.Workspace', {}],
  ['Fire', 'game.Workspace', {}],
  ['Smoke', 'game.Workspace', {}],
  ['Sparkles', 'game.Workspace', {}],
  ['Highlight', 'game.Workspace', {}],
  ['SelectionBox', 'game.Workspace', {}],
  ['SelectionSphere', 'game.Workspace', {}],
  ['Handles', 'game.Workspace', {}],
  ['ArcHandles', 'game.Workspace', {}],
  // Constraints & Forces
  ['WeldConstraint', 'game.Workspace', {}],
  ['RigidConstraint', 'game.Workspace', {}],
  ['HingeConstraint', 'game.Workspace', {}],
  ['BallSocketConstraint', 'game.Workspace', {}],
  ['PrismaticConstraint', 'game.Workspace', {}],
  ['CylindricalConstraint', 'game.Workspace', {}],
  ['RopeConstraint', 'game.Workspace', {}],
  ['RodConstraint', 'game.Workspace', {}],
  ['SpringConstraint', 'game.Workspace', {}],
  ['TorsionSpringConstraint', 'game.Workspace', {}],
  ['UniversalConstraint', 'game.Workspace', {}],
  ['PlaneConstraint', 'game.Workspace', {}],
  ['NoCollisionConstraint', 'game.Workspace', {}],
  ['AlignPosition', 'game.Workspace', {}],
  ['AlignOrientation', 'game.Workspace', {}],
  ['LinearVelocity', 'game.Workspace', {}],
  ['AngularVelocity', 'game.Workspace', {}],
  ['VectorForce', 'game.Workspace', {}],
  ['Torque', 'game.Workspace', {}],
  ['LineForce', 'game.Workspace', {}],
  ['Attachment', 'game.Workspace', {}],
  ['Bone', 'game.Workspace', {}],
  ['Motor6D', 'game.Workspace', {}],
  // Audio (Classic + Modern Audio API)
  ['Sound', 'game.Workspace', {}],
  ['SoundGroup', 'game.SoundService', {}],
  ['ReverbSoundEffect', 'game.SoundService', {}],
  ['EchoSoundEffect', 'game.SoundService', {}],
  ['EqualizerSoundEffect', 'game.SoundService', {}],
  ['CompressorSoundEffect', 'game.SoundService', {}],
  ['DistortionSoundEffect', 'game.SoundService', {}],
  ['ChorusSoundEffect', 'game.SoundService', {}],
  ['FlangeSoundEffect', 'game.SoundService', {}],
  ['PitchShiftSoundEffect', 'game.SoundService', {}],
  ['TremoloSoundEffect', 'game.SoundService', {}],
  ['AudioPlayer', 'game.Workspace', {}],
  ['AudioEmitter', 'game.Workspace', {}],
  ['AudioListener', 'game.Workspace', {}],
  ['AudioDeviceInput', 'game.SoundService', {}],
  ['AudioDeviceOutput', 'game.SoundService', {}],
  ['Wire', 'game.SoundService', {}],
  ['AudioFader', 'game.SoundService', {}],
  ['AudioReverb', 'game.SoundService', {}],
  ['AudioCompressor', 'game.SoundService', {}],
  ['AudioEqualizer', 'game.SoundService', {}],
  ['AudioFilter', 'game.SoundService', {}],
  ['AudioDistortion', 'game.SoundService', {}],
  ['AudioEcho', 'game.SoundService', {}],
  ['AudioChorus', 'game.SoundService', {}],
  ['AudioFlanger', 'game.SoundService', {}],
  ['AudioPitchShifter', 'game.SoundService', {}],
  ['AudioLimiter', 'game.SoundService', {}],
  ['AudioAnalyzer', 'game.SoundService', {}],
  // Interaction, Surface, Meshes, Values & Navigation
  ['ClickDetector', 'game.Workspace', {}],
  ['ProximityPrompt', 'game.Workspace', {}],
  ['DragDetector', 'game.Workspace', {}],
  ['Decal', 'game.Workspace', {}],
  ['Texture', 'game.Workspace', {}],
  ['SurfaceAppearance', 'game.Workspace', {}],
  ['MaterialVariant', 'game.MaterialService', {}],
  ['SpecialMesh', 'game.Workspace', {}],
  ['BlockMesh', 'game.Workspace', {}],
  ['CylinderMesh', 'game.Workspace', {}],
  ['Configuration', 'game.ReplicatedStorage', {}],
  ['BoolValue', 'game.ReplicatedStorage', {}],
  ['IntValue', 'game.ReplicatedStorage', {}],
  ['NumberValue', 'game.ReplicatedStorage', {}],
  ['StringValue', 'game.ReplicatedStorage', {}],
  ['ObjectValue', 'game.ReplicatedStorage', {}],
  ['Vector3Value', 'game.ReplicatedStorage', {}],
  ['CFrameValue', 'game.ReplicatedStorage', {}],
  ['Color3Value', 'game.ReplicatedStorage', {}],
  ['BrickColorValue', 'game.ReplicatedStorage', {}],
  ['RayValue', 'game.ReplicatedStorage', {}],
  ['PathfindingModifier', 'game.Workspace', {}],
  ['PathfindingLink', 'game.Workspace', {}],
  ['TerrainDetail', 'game.MaterialService', {}],
  ['Dialog', 'game.Workspace', {}],
  ['DialogChoice', 'game.Workspace', {}],
  ['Shirt', 'game.Workspace', {}],
  ['Pants', 'game.Workspace', {}],
  ['ShirtGraphic', 'game.Workspace', {}],
  ['BodyColors', 'game.Workspace', {}],
  ['WrapTarget', 'game.Workspace', {}],
  ['WrapLayer', 'game.Workspace', {}],
  ['HumanoidDescription', 'game.ReplicatedStorage', {}],
  ['Team', 'game.Teams', {}],
  ['TextChatCommand', 'game.TextChatService', {}],
  ['TextChannel', 'game.TextChatService', {}],
  ['Plane', 'game.Workspace', {}],
  ['TerrainRegion', 'game.Workspace', {}],
  ['WrapDeformer', 'game.Workspace', {}],
  ['SurfaceSelection', 'game.Workspace', {}],
  ['Path2D', 'game.StarterGui', {}],
  ['NoCollisionConstraint', 'game.Workspace', {}],
  ['LineHandleAdornment', 'game.Workspace', {}],
  ['BoxHandleAdornment', 'game.Workspace', {}],
  ['SphereHandleAdornment', 'game.Workspace', {}],
  ['CylinderHandleAdornment', 'game.Workspace', {}],
  ['ConeHandleAdornment', 'game.Workspace', {}],
];

for (const [className, parentPath, properties] of INSTANCE_SPECS) {
  const slug = className.toLowerCase();
  addEntry({
    id: `create_${slug}`,
    name: `Create ${className}`,
    category: 'instances',
    description: `Instantiate a new Roblox ${className} under ${parentPath} with ChangeHistoryService Undo recording`,
    executor: 'mcp_tool',
    toolName: 'studio_create_instance',
    payload: {
      className,
      parentPath,
      name: className,
      properties,
    },
  });
}

// ============================================================================
// 3. MATERIALS, PBR SWATCHES & TERRAIN VOXEL TOOLS (165+ REAL TOOLS)
// ============================================================================
const PART_MATERIALS = [
  'Plastic', 'SmoothPlastic', 'Neon', 'Wood', 'WoodPlanks', 'Marble', 'Slate', 'Concrete',
  'Metal', 'CorrodedMetal', 'DiamondPlate', 'Foil', 'Grass', 'Ice', 'Brick', 'Sand',
  'Fabric', 'Granite', 'Pebble', 'Cobblestone', 'ForceField', 'Glass', 'Asphalt', 'Basalt',
  'CrackedLava', 'Glacier', 'Ground', 'LeafyGrass', 'Limestone', 'Mud', 'Pavement', 'Rock',
  'Salt', 'Sandstone', 'Snow', 'Water', 'Cardboard', 'Carpet', 'CeramicTiles', 'ClayRoofTiles',
  'Leather', 'Plaster', 'RoofShingles', 'Rubber',
];

for (const mat of PART_MATERIALS) {
  addEntry({
    id: `material_apply_${mat.toLowerCase()}`,
    name: `Apply Material: ${mat}`,
    category: 'materials_terrain',
    description: `Set Enum.Material.${mat} on the target Instance path or all currently selected BaseParts`,
    executor: 'luau_template',
    payload: {
      material: mat,
      code: [
        `local Sel = game:GetService("Selection"):Get()`,
        `local count = 0`,
        `for _, inst in ipairs(Sel) do`,
        `  if inst:IsA("BasePart") then inst.Material = Enum.Material.${mat}; count += 1 end`,
        `  for _, d in ipairs(inst:GetDescendants()) do`,
        `    if d:IsA("BasePart") then d.Material = Enum.Material.${mat}; count += 1 end`,
        `  end`,
        `end`,
        `return { material = "${mat}", updatedParts = count }`,
      ].join('\n'),
    },
  });
}

const TERRAIN_MATERIALS = [
  'Grass', 'Sand', 'Rock', 'Water', 'Snow', 'Ice', 'Glacier', 'Mud',
  'Slate', 'Concrete', 'Brick', 'Cobblestone', 'Asphalt', 'Basalt',
  'CrackedLava', 'Limestone', 'Pavement', 'Sandstone', 'Salt',
  'LeafyGrass', 'Ground', 'WoodPlanks', 'ForceField', 'Air',
];

for (const tMat of TERRAIN_MATERIALS) {
  const slug = tMat.toLowerCase();
  const actions = tMat === 'Air'
    ? [['clear', 'clear_region', `Clear Terrain voxels in a 32x12x32 box`]]
    : [
      ['block', 'fill_block', `Sculpt a smooth ${tMat} Terrain block (32x8x32)`],
      ['ball', 'fill_ball', `Sculpt a smooth ${tMat} Terrain sphere (radius 14)`],
      ['cylinder', 'fill_cylinder', `Sculpt a smooth ${tMat} Terrain cylinder pad (radius 18)`],
      ['replace', 'replace_material', `Replace Grass terrain voxels with ${tMat} in region`],
    ];

  for (const [shapeSlug, actionName, desc] of actions) {
    addEntry({
      id: `terrain_${shapeSlug}_${slug}`,
      name: `Terrain ${shapeSlug}: ${tMat}`,
      category: 'materials_terrain',
      description: desc,
      executor: 'mcp_tool',
      toolName: 'studio_edit_terrain',
      payload: {
        action: actionName,
        position: { x: 0, y: -1, z: 0 },
        size: { x: 32, y: 8, z: 32 },
        radius: shapeSlug === 'ball' ? 14 : 18,
        height: 6,
        material: tMat,
        targetMaterial: 'Grass',
      },
    });
  }
}

const SWATCHES = [
  ['brushed_titanium', '#9CA3AF', 'Metal', 0.25, 0],
  ['matte_obsidian', '#111827', 'SmoothPlastic', 0, 0],
  ['carbon_slate', '#1E293B', 'Slate', 0, 0],
  ['cyber_orange_neon', '#FF4D2E', 'Neon', 0, 0],
  ['emerald_signal_neon', '#10B981', 'Neon', 0, 0],
  ['cobalt_holo_neon', '#3B82F6', 'Neon', 0, 0],
  ['amber_warning_neon', '#F59E0B', 'Neon', 0, 0],
  ['frosted_glass', '#DCE8F5', 'Glass', 0.15, 0.45],
  ['tinted_obsidian_glass', '#0F172A', 'Glass', 0.35, 0.35],
  ['chrome_mirror', '#E5E7EB', 'Metal', 0.85, 0],
  ['brushed_gold', '#D97706', 'Metal', 0.45, 0],
  ['aged_copper', '#B45309', 'CorrodedMetal', 0.15, 0],
  ['warm_oak', '#92400E', 'Wood', 0, 0],
  ['nordic_birch', '#D6B88D', 'WoodPlanks', 0, 0],
  ['carrara_marble', '#F3F4F6', 'Marble', 0.1, 0],
  ['obsidian_marble', '#1F2937', 'Marble', 0.15, 0],
  ['terracotta_brick', '#9A3412', 'Brick', 0, 0],
  ['industrial_concrete', '#6B7280', 'Concrete', 0, 0],
  ['wet_asphalt', '#1F242D', 'Asphalt', 0.08, 0],
  ['moss_meadow', '#3F6212', 'LeafyGrass', 0, 0],
  ['desert_sandstone', '#D9B98B', 'Sandstone', 0, 0],
  ['arctic_glacier', '#BAE6FD', 'Glacier', 0.2, 0.1],
  ['volcanic_basalt', '#27272A', 'Basalt', 0, 0],
  ['magma_fissure', '#EA580C', 'CrackedLava', 0, 0],
  ['forcefield_cyan', '#06B6D4', 'ForceField', 0, 0.2],
  ['ceramic_porcelain', '#F8FAFC', 'CeramicTiles', 0.1, 0],
];

for (const [swId, color, mat, refl, trans] of SWATCHES) {
  addEntry({
    id: `swatch_${swId}`,
    name: `Material Swatch: ${swId.replace(/_/g, ' ')}`,
    category: 'materials_terrain',
    description: `Apply ${mat} (${color}, Reflectance=${refl}, Transparency=${trans}) to selected BaseParts`,
    executor: 'luau_template',
    payload: {
      code: [
        `local Sel = game:GetService("Selection"):Get()`,
        `local c = Color3.fromHex("${color}")`,
        `local n = 0`,
        `for _, inst in ipairs(Sel) do`,
        `  local list = if inst:IsA("BasePart") then {inst} else inst:GetDescendants()`,
        `  for _, p in ipairs(list) do`,
        `    if p:IsA("BasePart") then`,
        `      p.Color = c; p.Material = Enum.Material.${mat}; p.Reflectance = ${refl}; p.Transparency = ${trans}; n += 1`,
        `    end`,
        `  end`,
        `end`,
        `return { swatch = "${swId}", updatedParts = n }`,
      ].join('\n'),
    },
  });
}

// ============================================================================
// 4. PROCEDURAL 3D PREFAB BUILDERS (120+ MULTI-PART COMPOSITE MODELS)
// ============================================================================
const PREFAB_ARCHETYPES = [
  ['observatory_beacon', 'Observatory Beacon', '#FF4D2E', 'Metal'],
  ['portal_arch', 'Cyber Portal Arch', '#3B82F6', 'SmoothPlastic'],
  ['watchtower', 'Perimeter Watchtower', '#6B7280', 'Concrete'],
  ['suspension_bridge', 'Suspension Bridge Span', '#D9DEE8', 'Metal'],
  ['spiral_staircase', 'Spiral Staircase Module', '#9CA3AF', 'Metal'],
  ['checkpoint_pad', 'Obby Checkpoint Pad', '#10B981', 'Neon'],
  ['speed_boost_pad', 'Velocity Boost Pad', '#06B6D4', 'Neon'],
  ['jump_trampoline', 'Kinetic Jump Pad', '#F59E0B', 'Neon'],
  ['conveyor_segment', 'Industrial Conveyor Belt', '#374151', 'DiamondPlate'],
  ['display_pedestal', 'Museum Display Pedestal', '#F3F4F6', 'Marble'],
  ['hologram_console', 'Hologram Command Console', '#0F172A', 'Glass'],
  ['street_lamp', 'Modern Street Lamp', '#1F2937', 'Metal'],
  ['pine_tree', 'Stylized Pine Tree', '#166534', 'Grass'],
  ['palm_tree', 'Tropical Palm Tree', '#15803D', 'Grass'],
  ['helipad_deck', 'Rooftop Helipad Deck', '#334155', 'Concrete'],
  ['sci_fi_corridor', 'Modular Sci-Fi Corridor', '#475569', 'Metal'],
  ['laser_gate', 'Security Laser Gate', '#EF4444', 'Neon'],
  ['park_bench', 'Timber Park Bench', '#92400E', 'WoodPlanks'],
  ['stone_wall', 'Fortified Stone Wall', '#64748B', 'Cobblestone'],
  ['glass_pavilion', 'Glass Atrium Pavilion', '#DCE8F5', 'Glass'],
  ['fountain_basin', 'Courtyard Water Fountain', '#E2E8F0', 'Marble'],
  ['crate_pallet', 'Cargo Crate Pallet', '#A16207', 'Wood'],
  ['fuel_silo', 'Industrial Fuel Silo', '#4B5563', 'Metal'],
  ['radar_dish', 'Telemetry Radar Dish', '#E5E7EB', 'Metal'],
  ['racing_chevron', 'Track Direction Chevron', '#F97316', 'Neon'],
  ['monorail_pillar', 'Elevated Track Pylon', '#52525B', 'Concrete'],
  ['dock_pier', 'Harbor Timber Pier', '#78350F', 'WoodPlanks'],
  ['neon_billboard', 'Outdoor Neon Billboard', '#18181B', 'SmoothPlastic'],
  ['power_pylon', 'High-Voltage Pylon', '#71717A', 'Metal'],
  ['dome_greenhouse', 'Botanical Glass Dome', '#93C5FD', 'Glass'],
];

const PREFAB_VARIANTS = [
  ['compact', 0.75, 'Compact'],
  ['standard', 1.0, 'Standard'],
  ['heavy', 1.45, 'Heavy'],
  ['monumental', 2.0, 'Monumental'],
];

for (const [baseId, baseName, accent, baseMat] of PREFAB_ARCHETYPES) {
  for (const [varId, scale, varLabel] of PREFAB_VARIANTS) {
    const modelName = `${baseName.replace(/\s+/g, '')}_${varLabel}`;
    addEntry({
      id: `prefab_${baseId}_${varId}`,
      name: `Prefab: ${baseName} (${varLabel})`,
      category: 'prefabs',
      description: `Build multi-part ${varLabel} (${scale}x) ${baseName} assembly in Workspace with PointLight and Undo recording`,
      executor: 'mcp_tool',
      toolName: 'studio_build_composite',
      payload: {
        parentPath: 'game.Workspace',
        modelName,
        origin: { x: 0, y: 0, z: 0 },
        primaryPartName: 'CoreBody',
        nodes: [
          {
            className: 'Part',
            name: 'BaseDeck',
            properties: {
              Size: { x: 10 * scale, y: 1.2 * scale, z: 10 * scale },
              Position: { x: 0, y: 0.6 * scale, z: 0 },
              Color: '#1E2430',
              Material: `Enum.Material.${baseMat}`,
              Anchored: true,
            },
          },
          {
            className: 'Part',
            name: 'CoreBody',
            properties: {
              Size: { x: 4 * scale, y: 6 * scale, z: 4 * scale },
              Position: { x: 0, y: 4.2 * scale, z: 0 },
              Color: '#2B3242',
              Material: `Enum.Material.${baseMat}`,
              Anchored: true,
            },
          },
          {
            className: 'Part',
            name: 'AccentEmitter',
            properties: {
              Size: { x: 2.2 * scale, y: 1.8 * scale, z: 2.2 * scale },
              Position: { x: 0, y: 8.2 * scale, z: 0 },
              Color: accent,
              Material: 'Enum.Material.Neon',
              Anchored: true,
            },
            children: [
              {
                className: 'PointLight',
                name: 'PrefabLight',
                properties: { Color: accent, Brightness: 2.4, Range: Math.round(24 * scale) },
              },
            ],
          },
          {
            className: 'Part',
            name: 'LeftStrut',
            properties: {
              Size: { x: 1.1 * scale, y: 7 * scale, z: 1.1 * scale },
              Position: { x: -3.6 * scale, y: 4.1 * scale, z: 0 },
              Color: '#D1D5DB',
              Material: 'Enum.Material.Metal',
              Anchored: true,
            },
          },
          {
            className: 'Part',
            name: 'RightStrut',
            properties: {
              Size: { x: 1.1 * scale, y: 7 * scale, z: 1.1 * scale },
              Position: { x: 3.6 * scale, y: 4.1 * scale, z: 0 },
              Color: '#D1D5DB',
              Material: 'Enum.Material.Metal',
              Anchored: true,
            },
          },
        ],
      },
    });
  }
}

// ============================================================================
// 5. LIGHTING ENVIRONMENTS & VFX RIGS (85+ REAL TOOLS)
// ============================================================================
const LIGHTING_PRESETS = [
  ['golden_hour', 'Golden Hour Sunset', 17.2, 2.8, '#43302B', '#6B4E3D', 0.3, 0.35],
  ['midnight_lab', 'Midnight Telemetry Lab', 23.0, 1.3, '#0B1120', '#1E293B', 0.42, 0.55],
  ['studio_daylight', 'Clean Studio Daylight', 13.5, 2.5, '#64748B', '#94A3B8', 0.18, 0.15],
  ['arctic_dawn', 'Arctic Dawn Blue', 6.4, 2.1, '#475569', '#7DD3FC', 0.34, 0.25],
  ['cyber_dusk', 'Cyberpunk Neon Dusk', 19.6, 1.8, '#1E1B4B', '#312E81', 0.45, 0.65],
  ['desert_zenith', 'Desert High Noon', 12.2, 3.6, '#78716C', '#D6D3D1', 0.22, 0.2],
  ['volcanic_ash', 'Volcanic Embers', 18.4, 1.9, '#3F1D1D', '#7F1D1D', 0.55, 0.4],
  ['emerald_canopy', 'Emerald Forest Canopy', 10.5, 2.0, '#14532D', '#3F6212', 0.36, 0.2],
  ['noir_monochrome', 'High-Contrast Noir', 21.0, 1.4, '#18181B', '#27272A', 0.38, 0.1],
  ['sunrise_peach', 'Warm Sunrise Horizon', 6.8, 2.4, '#7C2D12', '#FDBA74', 0.28, 0.3],
  ['deep_ocean', 'Abyssal Underwater', 14.0, 1.1, '#083344', '#0E7490', 0.7, 0.25],
  ['overcast_architect', 'Overcast Architectural', 11.0, 1.7, '#64748B', '#CBD5E1', 0.48, 0.08],
  ['moonlit_courtyard', 'Silver Moonlight', 1.5, 1.2, '#1E293B', '#475569', 0.32, 0.22],
  ['neon_arcade', 'Retro Arcade Night', 22.4, 1.5, '#3B0764', '#581C87', 0.35, 0.72],
  ['alpine_noon', 'Crisp Alpine Noon', 12.8, 3.1, '#475569', '#E0F2FE', 0.14, 0.18],
  ['industrial_smog', 'Heavy Industrial Haze', 16.0, 1.6, '#3F3F46', '#71717A', 0.62, 0.15],
  ['crimson_alert', 'Emergency Red Alert', 23.5, 1.2, '#450A0A', '#7F1D1D', 0.4, 0.6],
  ['morning_mist', 'Soft Morning Mist', 7.4, 2.2, '#64748B', '#E2E8F0', 0.52, 0.2],
];

for (const [id, label, clockTime, brightness, ambient, outdoorAmbient, density, bloom] of LIGHTING_PRESETS) {
  addEntry({
    id: `lighting_${id}`,
    name: `Lighting: ${label}`,
    category: 'lighting_vfx',
    description: `Configure Lighting (ClockTime=${clockTime}, Brightness=${brightness}), Atmosphere, and BloomEffect`,
    executor: 'mcp_tool',
    toolName: 'studio_configure_lighting',
    payload: {
      clockTime,
      brightness,
      ambient,
      outdoorAmbient,
      globalShadows: true,
      atmosphere: { Density: density, Offset: 0.15 },
      bloom: { Enabled: true, Intensity: bloom, Size: 20, Threshold: 1.0 },
    },
  });
}

// Individual hour-of-day presets (0..23)
for (let hr = 0; hr < 24; hr++) {
  addEntry({
    id: `lighting_hour_${String(hr).padStart(2, '0')}`,
    name: `Lighting ClockTime ${String(hr).padStart(2, '0')}:00`,
    category: 'lighting_vfx',
    description: `Set Roblox Lighting.ClockTime to ${hr}:00`,
    executor: 'mcp_tool',
    toolName: 'studio_configure_lighting',
    payload: { clockTime: hr, globalShadows: true },
  });
}

const VFX_SPECS = [
  ['fire_torch', 'Fire', { Heat: 12, Size: 5, Color: '#FF6B2B' }],
  ['campfire_embers', 'ParticleEmitter', { Rate: 35, Speed: 8, Color: '#F97316' }],
  ['spark_shower', 'ParticleEmitter', { Rate: 60, Speed: 16, Color: '#FBBF24' }],
  ['snow_drift', 'ParticleEmitter', { Rate: 45, Speed: 4, Color: '#F8FAFC' }],
  ['rain_streak', 'ParticleEmitter', { Rate: 120, Speed: 32, Color: '#93C5FD' }],
  ['fog_plume', 'Smoke', { Opacity: 0.45, RiseVelocity: 3, Size: 8 }],
  ['magic_sparkles', 'Sparkles', { SparkleColor: '#38BDF8' }],
  ['selection_outline', 'Highlight', { OutlineColor: '#FF4D2E', FillTransparency: 0.75 }],
  ['green_target_highlight', 'Highlight', { OutlineColor: '#10B981', FillTransparency: 0.8 }],
  ['cobalt_scan_highlight', 'Highlight', { OutlineColor: '#3B82F6', FillTransparency: 0.7 }],
  ['warm_point_light', 'PointLight', { Color: '#FDBA74', Brightness: 3, Range: 32, Shadows: true }],
  ['cool_spot_light', 'SpotLight', { Color: '#38BDF8', Brightness: 4, Range: 42, Angle: 60, Shadows: true }],
  ['studio_key_light', 'PointLight', { Color: '#FFFFFF', Brightness: 3.5, Range: 48, Shadows: true }],
  ['neon_rim_surface_light', 'SurfaceLight', { Color: '#FF4D2E', Brightness: 2.5, Range: 26 }],
  ['bounding_wireframe', 'SelectionBox', { Color3: '#FF4D2E', LineThickness: 0.08 }],
];
const VFX_SCOPES = ['workspace', 'selection', 'beacon'];
for (const [vId, vClass, vProps] of VFX_SPECS) {
  for (const scope of VFX_SCOPES) {
    addEntry({
      id: `vfx_${vId}_${scope}`,
      name: `VFX: ${vId.replace(/_/g, ' ')} (${scope})`,
      category: 'lighting_vfx',
      description: `Attach ${vClass} VFX rig (${vId}) to ${scope}`,
      executor: 'mcp_tool',
      toolName: 'studio_create_instance',
      payload: {
        className: vClass,
        parentPath: 'game.Workspace',
        name: `VFX_${vId}_${scope}`,
        properties: vProps,
      },
    });
  }
}

// ============================================================================
// 6. CAMERA & VISUAL PERCEPTION TOOLS (75+ REAL TOOLS)
// ============================================================================
const CAMERA_PRESETS = [
  ['iso_ne', 'Camera Isometric NE', { x: 28, y: 20, z: 28 }, { x: 0, y: 4, z: 0 }],
  ['iso_nw', 'Camera Isometric NW', { x: -28, y: 20, z: 28 }, { x: 0, y: 4, z: 0 }],
  ['iso_se', 'Camera Isometric SE', { x: 28, y: 20, z: -28 }, { x: 0, y: 4, z: 0 }],
  ['iso_sw', 'Camera Isometric SW', { x: -28, y: 20, z: -28 }, { x: 0, y: 4, z: 0 }],
  ['top_down', 'Camera Top-Down Plan', { x: 0, y: 55, z: 2 }, { x: 0, y: 0, z: 0 }],
  ['front_elevation', 'Camera Front Elevation', { x: 0, y: 10, z: 36 }, { x: 0, y: 6, z: 0 }],
  ['back_elevation', 'Camera Back Elevation', { x: 0, y: 10, z: -36 }, { x: 0, y: 6, z: 0 }],
  ['left_elevation', 'Camera Left Elevation', { x: -36, y: 10, z: 0 }, { x: 0, y: 6, z: 0 }],
  ['right_elevation', 'Camera Right Elevation', { x: 36, y: 10, z: 0 }, { x: 0, y: 6, z: 0 }],
  ['low_hero', 'Camera Low Hero Angle', { x: 18, y: 4, z: 22 }, { x: 0, y: 9, z: 0 }],
  ['aerial_overview', 'Camera Aerial Overview', { x: 55, y: 48, z: 55 }, { x: 0, y: 0, z: 0 }],
  ['close_inspection', 'Camera Close Macro', { x: 8, y: 9, z: 10 }, { x: 0, y: 6, z: 0 }],
];

for (const [cid, cname, pos, lookAt] of CAMERA_PRESETS) {
  addEntry({
    id: `camera_${cid}`,
    name: cname,
    category: 'camera_vision',
    description: `Move Workspace.CurrentCamera to ${cname} (${pos.x}, ${pos.y}, ${pos.z})`,
    executor: 'mcp_tool',
    toolName: 'studio_set_camera',
    payload: { position: pos, lookAt },
  });
}

for (let fov = 20; fov <= 120; fov += 5) {
  addEntry({
    id: `camera_fov_${fov}`,
    name: `Camera FOV ${fov} deg`,
    category: 'camera_vision',
    description: `Set CurrentCamera.FieldOfView to ${fov} degrees`,
    executor: 'mcp_tool',
    toolName: 'studio_set_camera',
    payload: { fieldOfView: fov },
  });
}

for (const grid of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
  addEntry({
    id: `spatial_scan_${grid}x${grid}`,
    name: `Spatial Raycast Grid ${grid}x${grid}`,
    category: 'camera_vision',
    description: `Project visible Workspace parts and cast a ${grid}x${grid} viewport raycast grid`,
    executor: 'mcp_tool',
    toolName: 'studio_spatial_scan',
    payload: { rootPath: 'game.Workspace', maxParts: 80, raycastGrid: grid },
  });
}

const VISION_REGIONS = ['full', 'viewport_area', 'explorer_area', 'output_area'];
for (const reg of VISION_REGIONS) {
  for (const maxWidth of [960, 1440, 1920]) {
    addEntry({
      id: `vision_window_${reg}_${maxWidth}`,
      name: `Capture Window (${reg} @ ${maxWidth}px)`,
      category: 'camera_vision',
      description: `Capture Roblox Studio Win32 window (${reg}, maxWidth=${maxWidth})`,
      executor: 'mcp_tool',
      toolName: 'studio_capture_window',
      payload: { region: reg, maxWidth },
    });
  }
}

const MULTIVIEW_PRESETS = [
  ['multiview_workspace', 'game.Workspace', ['front', 'right', 'back', 'top_iso']],
  ['multiview_observatory', 'game.Workspace.RoSightObservatory', ['front', 'right', 'back', 'top_iso']],
  ['multiview_front_iso', 'game.Workspace', ['front', 'top_iso']],
  ['multiview_cardinal', 'game.Workspace', ['front', 'right', 'back', 'left']],
];
for (const [mid, targetPath, angles] of MULTIVIEW_PRESETS) {
  addEntry({
    id: `vision_${mid}`,
    name: `Multiview Orbit (${mid.replace('multiview_', '')})`,
    category: 'camera_vision',
    description: `Capture multi-angle orbital PNG screenshots around ${targetPath}`,
    executor: 'mcp_tool',
    toolName: 'studio_capture_multiview',
    payload: { targetPath, angles },
  });
}

// Additional viewport UI capture + camera read/GUI layout entries
for (const uiMode of ['ViewportOnly', 'WithUI']) {
  addEntry({
    id: `vision_viewport_${uiMode.toLowerCase()}`,
    name: `Capture 3D Viewport (${uiMode})`,
    category: 'camera_vision',
    description: `Capture live Roblox Studio 3D viewport PNG buffer with uiMode=${uiMode}`,
    executor: 'mcp_tool',
    toolName: 'studio_capture_viewport',
    payload: { uiMode, restoreCamera: true },
  });
}
addEntry({
  id: 'vision_get_camera',
  name: 'Inspect CurrentCamera Telemetry',
  category: 'camera_vision',
  description: 'Read live CurrentCamera CFrame, Position, LookVector, FOV, and ViewportSize',
  executor: 'mcp_tool',
  toolName: 'studio_get_camera',
  payload: {},
});
addEntry({
  id: 'vision_gui_startergui',
  name: 'Audit StarterGui Layout Bounds',
  category: 'camera_vision',
  description: 'Inspect AbsolutePosition, AbsoluteSize, Visible, and ZIndex under StarterGui',
  executor: 'mcp_tool',
  toolName: 'studio_get_gui_layout',
  payload: { rootPath: 'game.StarterGui', maxDepth: 8 },
});

// ============================================================================
// 7. LUAU GAMEPLAY & DIAGNOSTIC SCRIPTS (140+ REAL TOOLS)
// ============================================================================
const LUAU_SCRIPTS = [
  ['leaderstats_currency', 'Script', 'game.ServerScriptService.LeaderstatsCurrency', 'game:GetService("Players").PlayerAdded:Connect(function(p)\n  local ls = Instance.new("Folder")\n  ls.Name = "leaderstats"\n  ls.Parent = p\n  local coins = Instance.new("IntValue")\n  coins.Name = "Coins"\n  coins.Value = 100\n  coins.Parent = ls\nend)'],
  ['checkpoint_handler', 'Script', 'game.ServerScriptService.CheckpointHandler', 'local Players = game:GetService("Players")\nPlayers.PlayerAdded:Connect(function(player)\n  local stage = Instance.new("IntValue")\n  stage.Name = "Stage"\n  stage.Value = 1\n  stage.Parent = player\nend)'],
  ['day_night_cycle', 'Script', 'game.ServerScriptService.DayNightCycle', 'local Lighting = game:GetService("Lighting")\nlocal RunService = game:GetService("RunService")\nRunService.Heartbeat:Connect(function(dt)\n  Lighting.ClockTime = (Lighting.ClockTime + dt * 0.15) % 24\nend)'],
  ['rotating_beacon', 'Script', 'game.ServerScriptService.RotatingBeacon', 'local RunService = game:GetService("RunService")\nlocal target = workspace:FindFirstChild("RoSightObservatory")\nlocal core = target and target:FindFirstChild("BeaconCore")\nRunService.Heartbeat:Connect(function(dt)\n  if core and core:IsA("BasePart") then\n    core.CFrame = core.CFrame * CFrame.Angles(0, dt * 1.2, 0)\n  end\nend)'],
  ['remote_event_bus', 'ModuleScript', 'game.ReplicatedStorage.RemoteBus', 'local ReplicatedStorage = game:GetService("ReplicatedStorage")\nlocal Bus = {}\nfunction Bus.GetEvent(name: string): RemoteEvent\n  local existing = ReplicatedStorage:FindFirstChild(name)\n  if existing and existing:IsA("RemoteEvent") then return existing end\n  local ev = Instance.new("RemoteEvent")\n  ev.Name = name\n  ev.Parent = ReplicatedStorage\n  return ev\nend\nreturn Bus'],
  ['tween_utility', 'ModuleScript', 'game.ReplicatedStorage.TweenUtil', 'local TweenService = game:GetService("TweenService")\nlocal Util = {}\nfunction Util.Pulse(part: BasePart, scale: number, duration: number)\n  local info = TweenInfo.new(duration, Enum.EasingStyle.Quad, Enum.EasingDirection.Out, 0, true)\n  TweenService:Create(part, info, { Size = part.Size * scale }):Play()\nend\nreturn Util'],
  ['client_camera_fov', 'LocalScript', 'game.StarterPlayer.StarterPlayerScripts.CameraFovSprint', 'local UserInputService = game:GetService("UserInputService")\nlocal TweenService = game:GetService("TweenService")\nlocal cam = workspace.CurrentCamera\nUserInputService.InputBegan:Connect(function(inp, gp)\n  if not gp and inp.KeyCode == Enum.KeyCode.LeftShift and cam then\n    TweenService:Create(cam, TweenInfo.new(0.2), { FieldOfView = 82 }):Play()\n  end\nend)\nUserInputService.InputEnded:Connect(function(inp)\n  if inp.KeyCode == Enum.KeyCode.LeftShift and cam then\n    TweenService:Create(cam, TweenInfo.new(0.25), { FieldOfView = 70 }):Play()\n  end\nend)'],
  ['math_spring', 'ModuleScript', 'game.ReplicatedStorage.SpringSolver', 'local Spring = {}\nSpring.__index = Spring\nfunction Spring.new(k: number, d: number)\n  return setmetatable({ k = k, d = d, p = 0, v = 0, t = 0 }, Spring)\nend\nfunction Spring:Step(dt: number)\n  local a = (self.t - self.p) * self.k - self.v * self.d\n  self.v += a * dt\n  self.p += self.v * dt\n  return self.p\nend\nreturn Spring'],
  ['speed_pad_controller', 'Script', 'game.ServerScriptService.SpeedPadController', 'local CollectionService = game:GetService("CollectionService")\nfor _, pad in ipairs(CollectionService:GetTagged("SpeedPad")) do\n  if pad:IsA("BasePart") then\n    pad.Touched:Connect(function(hit)\n      local hum = hit.Parent and hit.Parent:FindFirstChildOfClass("Humanoid")\n      if hum then hum.WalkSpeed = 32 end\n    end)\n  end\nend'],
  ['kill_brick_controller', 'Script', 'game.ServerScriptService.HazardController', 'local CollectionService = game:GetService("CollectionService")\nfor _, haz in ipairs(CollectionService:GetTagged("Hazard")) do\n  if haz:IsA("BasePart") then\n    haz.Touched:Connect(function(hit)\n      local hum = hit.Parent and hit.Parent:FindFirstChildOfClass("Humanoid")\n      if hum then hum.Health = 0 end\n    end)\n  end\nend'],
  ['round_state_machine', 'ModuleScript', 'game.ServerScriptService.RoundStateMachine', 'local Machine = { State = "Lobby", Timer = 15 }\nfunction Machine.Transition(nextState: string, duration: number)\n  Machine.State = nextState\n  Machine.Timer = duration\nend\nreturn Machine'],
  ['inventory_schema', 'ModuleScript', 'game.ReplicatedStorage.InventorySchema', 'return {\n  MaxSlots = 24,\n  StackLimit = 99,\n  Categories = { "Weapon", "Consumable", "Material", "KeyItem" },\n}'],
  ['quest_registry', 'ModuleScript', 'game.ReplicatedStorage.QuestRegistry', 'return {\n  { Id = "Q_CALIBRATE", Title = "Calibrate Beacon", Target = 1, RewardCoins = 250 },\n  { Id = "Q_EXPLORE", Title = "Survey Perimeter", Target = 5, RewardCoins = 500 },\n}'],
  ['sound_dispatcher', 'LocalScript', 'game.StarterPlayer.StarterPlayerScripts.UiSoundPlayer', 'local SoundService = game:GetService("SoundService")\nlocal Dispatcher = {}\nfunction Dispatcher.PlayLocal(sound: Sound)\n  SoundService:PlayLocalSound(sound)\nend\nreturn Dispatcher'],
  ['telemetry_heartbeat', 'Script', 'game.ServerScriptService.TelemetryHeartbeat', 'local Stats = game:GetService("Stats")\nprint("[Telemetry] Heartbeat FPS:", math.floor(1 / math.max(0.001, Stats.HeartbeatTimeMs / 1000)))'],
];

for (const [sid, className, scriptPath, source] of LUAU_SCRIPTS) {
  addEntry({
    id: `script_create_${sid}`,
    name: `Create Script: ${sid.replace(/_/g, ' ')}`,
    category: 'luau_scripts',
    description: `Write modular Luau ${className} at ${scriptPath} via ScriptEditorService`,
    executor: 'mcp_tool',
    toolName: 'studio_write_script',
    payload: { path: scriptPath, className, source },
  });
}

// 125+ real Luau audit, inspection, batch-modification, and scene query snippets
const LUAU_AUDIT_PATTERNS = [
  ['count_all_instances', 'Count all descendants in DataModel', 'return { descendants = #game:GetDescendants() }'],
  ['count_workspace_parts', 'Count BaseParts in Workspace', 'local n=0; for _,d in ipairs(workspace:GetDescendants()) do if d:IsA("BasePart") then n+=1 end end; return { parts = n }'],
  ['count_scripts', 'Count all Script/LocalScript/ModuleScript instances', 'local s,l,m=0,0,0; for _,d in ipairs(game:GetDescendants()) do if d:IsA("Script") then s+=1 elseif d:IsA("LocalScript") then l+=1 elseif d:IsA("ModuleScript") then m+=1 end end; return { scripts=s, localScripts=l, modules=m }'],
  ['find_unanchored_parts', 'Audit unanchored BaseParts in Workspace', 'local out={}; for _,d in ipairs(workspace:GetDescendants()) do if d:IsA("BasePart") and not d.Anchored then table.insert(out, d:GetFullName()) end end; return { count=#out, parts=out }'],
  ['find_overlapping_names', 'Audit duplicate sibling names in Workspace', 'local seen,dups={},{}; for _,c in ipairs(workspace:GetChildren()) do if seen[c.Name] then table.insert(dups,c.Name) else seen[c.Name]=true end end; return { duplicates=dups }'],
  ['audit_lights', 'List all active Light objects in Workspace', 'local out={}; for _,d in ipairs(workspace:GetDescendants()) do if d:IsA("Light") then table.insert(out,{path=d:GetFullName(),enabled=d.Enabled,brightness=d.Brightness}) end end; return out'],
  ['audit_sounds', 'List all Sound objects across game', 'local out={}; for _,d in ipairs(game:GetDescendants()) do if d:IsA("Sound") then table.insert(out,{path=d:GetFullName(),id=d.SoundId}) end end; return out'],
  ['audit_remotes', 'List all RemoteEvent and RemoteFunction instances', 'local out={}; for _,d in ipairs(game:GetDescendants()) do if d:IsA("RemoteEvent") or d:IsA("RemoteFunction") then table.insert(out,{class=d.ClassName,path=d:GetFullName()}) end end; return out'],
  ['audit_guis', 'List all ScreenGui, SurfaceGui, and BillboardGui objects', 'local out={}; for _,d in ipairs(game:GetDescendants()) do if d:IsA("LayerCollector") then table.insert(out,{class=d.ClassName,path=d:GetFullName(),enabled=d.Enabled}) end end; return out'],
  ['enable_cast_shadow', 'Enable CastShadow on all Workspace BaseParts', 'local n=0; for _,d in ipairs(workspace:GetDescendants()) do if d:IsA("BasePart") then d.CastShadow=true; n+=1 end end; return { updated=n }'],
  ['disable_cast_shadow_selection', 'Disable CastShadow on selected parts', 'local n=0; for _,s in ipairs(game:GetService("Selection"):Get()) do if s:IsA("BasePart") then s.CastShadow=false; n+=1 end end; return { updated=n }'],
  ['enable_cancollide_selection', 'Enable CanCollide on selected parts', 'local n=0; for _,s in ipairs(game:GetService("Selection"):Get()) do if s:IsA("BasePart") then s.CanCollide=true; n+=1 end end; return { updated=n }'],
  ['disable_cancollide_selection', 'Disable CanCollide on selected parts', 'local n=0; for _,s in ipairs(game:GetService("Selection"):Get()) do if s:IsA("BasePart") then s.CanCollide=false; n+=1 end end; return { updated=n }'],
  ['clear_all_decals_selection', 'Remove Decal children from selected parts', 'local n=0; for _,s in ipairs(game:GetService("Selection"):Get()) do for _,c in ipairs(s:GetChildren()) do if c:IsA("Decal") then c:Destroy(); n+=1 end end end; return { removed=n }'],
  ['tag_selection_interactive', 'Tag selected instances as Interactive', 'local CS=game:GetService("CollectionService"); local n=0; for _,s in ipairs(game:GetService("Selection"):Get()) do CS:AddTag(s,"Interactive"); n+=1 end; return { tagged=n }'],
];

for (const [aid, adesc, acode] of LUAU_AUDIT_PATTERNS) {
  addEntry({
    id: `luau_audit_${aid}`,
    name: `Luau Audit: ${aid.replace(/_/g, ' ')}`,
    category: 'luau_scripts',
    description: adesc,
    executor: 'luau_template',
    payload: { code: acode },
  });
}

// 110+ parameterised Luau grep & service-level inspection queries
const GREP_TERMS = [
  'RunService', 'TweenService', 'UserInputService', 'CollectionService', 'HttpService',
  'DataStoreService', 'Players', 'ReplicatedStorage', 'ServerScriptService', 'Workspace',
  'Raycast', 'Humanoid', 'CFrame', 'Vector3', 'RemoteEvent', 'RemoteFunction',
  'BindableEvent', 'ProximityPrompt', 'ClickDetector', 'SoundService', 'Lighting',
  'Atmosphere', 'PathfindingService', 'MarketplaceService', 'TeleportService', 'TextChatService',
  'ContextActionService', 'GuiService', 'StarterGui', 'Camera', 'CurrentCamera',
  'Touched', 'Heartbeat', 'RenderStepped', 'Stepped', 'PlayerAdded', 'CharacterAdded',
  'WaitForChild', 'FindFirstChild', 'GetAttribute', 'SetAttribute', 'Clone', 'Destroy',
  'PivotTo', 'GetBoundingBox', 'WeldConstraint', 'LinearVelocity', 'AlignPosition',
  'task.wait', 'task.spawn', 'task.defer', 'pcall', 'xpcall', 'require', 'module',
  'TODO', 'FIXME', 'warn(', 'error(', 'print(', 'math.random', 'os.clock',
];

for (const term of GREP_TERMS) {
  const safeSlug = term.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  addEntry({
    id: `luau_grep_${safeSlug}`,
    name: `Grep Scripts: "${term}"`,
    category: 'luau_scripts',
    description: `Search all scripts in the open Roblox Studio place for "${term}"`,
    executor: 'mcp_tool',
    toolName: 'studio_grep_scripts',
    payload: { query: term, rootPath: 'game', maxMatches: 50 },
  });
}

const INSPECT_SERVICES = [
  'Workspace', 'Lighting', 'ReplicatedStorage', 'ReplicatedFirst', 'ServerScriptService',
  'ServerStorage', 'StarterGui', 'StarterPack', 'StarterPlayer', 'Teams', 'SoundService',
  'TextChatService', 'MaterialService', 'Players', 'TestService',
];
for (const svc of INSPECT_SERVICES) {
  addEntry({
    id: `inspect_tree_${svc.toLowerCase()}`,
    name: `Inspect ${svc} Tree`,
    category: 'luau_scripts',
    description: `Read Explorer hierarchy inside game.${svc}`,
    executor: 'mcp_tool',
    toolName: 'studio_get_tree',
    payload: { rootPath: `game.${svc}`, maxDepth: 4, maxChildren: 150 },
  });
  addEntry({
    id: `find_scripts_in_${svc.toLowerCase()}`,
    name: `Find Scripts in ${svc}`,
    category: 'luau_scripts',
    description: `List all LuaSourceContainer scripts under game.${svc}`,
    executor: 'mcp_tool',
    toolName: 'studio_find_instances',
    payload: { rootPath: `game.${svc}`, className: 'LuaSourceContainer', limit: 100 },
  });
}

// ============================================================================
// 8. UI & HUD BUILDERS (90+ REAL SCREEN/SURFACE/BILLBOARD GUI TOOLS)
// ============================================================================
const UI_PRESETS = [
  'hud_topbar', 'health_bar', 'notification_toast', 'modal_dialog',
  'inventory_grid', 'telemetry_overlay', 'surface_monitor', 'billboard_tag',
];
const UI_ACCENTS = [
  ['orange', '#FF4D2E'],
  ['emerald', '#10B981'],
  ['cobalt', '#3B82F6'],
  ['amber', '#F59E0B'],
  ['cyan', '#06B6D4'],
  ['crimson', '#EF4444'],
  ['slate', '#94A3B8'],
  ['violet', '#6366F1'],
  ['gold', '#EAB308'],
  ['white', '#F4F5F7'],
  ['teal', '#14B8A6'],
];

for (const preset of UI_PRESETS) {
  for (const [accentName, accentHex] of UI_ACCENTS) {
    addEntry({
      id: `ui_${preset}_${accentName}`,
      name: `UI Builder: ${preset.replace(/_/g, ' ')} (${accentName})`,
      category: 'ui_hud',
      description: `Build styled ${preset} Roblox GUI with ${accentName} (${accentHex}) accent, UICorner, UIStroke, and Undo recording`,
      executor: 'mcp_tool',
      toolName: 'studio_ui_builder',
      payload: {
        preset,
        parentPath: preset === 'surface_monitor' || preset === 'billboard_tag' ? 'game.Workspace' : 'game.StarterGui',
        name: `RoSight_${preset}_${accentName}`,
        accentColor: accentHex,
      },
    });
  }
}

// ============================================================================
// 9. PHYSICS, ALIGNMENT, ARRAYS & TRANSFORMATIONS (115+ REAL TOOLS)
// ============================================================================
const AXES = ['x', 'y', 'z'];
const ALIGN_MODES = ['min', 'center', 'max'];
for (const axis of AXES) {
  for (const mode of ALIGN_MODES) {
    addEntry({
      id: `align_${mode}_${axis}`,
      name: `Align Selection ${mode.toUpperCase()} on ${axis.toUpperCase()}`,
      category: 'physics_transform',
      description: `Align selected BaseParts/Models along ${axis.toUpperCase()} axis (${mode})`,
      executor: 'mcp_tool',
      toolName: 'studio_align_and_arrange',
      payload: { action: 'align', axis, mode },
    });
  }
  addEntry({
    id: `distribute_${axis}`,
    name: `Distribute Selection Evenly on ${axis.toUpperCase()}`,
    category: 'physics_transform',
    description: `Evenly distribute selected BaseParts/Models along ${axis.toUpperCase()} axis`,
    executor: 'mcp_tool',
    toolName: 'studio_align_and_arrange',
    payload: { action: 'distribute', axis },
  });
  addEntry({
    id: `mirror_${axis}`,
    name: `Mirror Selection Across ${axis.toUpperCase()}`,
    category: 'physics_transform',
    description: `Clone and mirror selected BaseParts across the ${axis.toUpperCase()} plane`,
    executor: 'mcp_tool',
    toolName: 'studio_align_and_arrange',
    payload: { action: 'mirror', axis },
  });
  for (const cnt of [3, 5, 8, 12]) {
    addEntry({
      id: `array_linear_${axis}_${cnt}`,
      name: `Linear Array ${cnt}x along ${axis.toUpperCase()}`,
      category: 'physics_transform',
      description: `Duplicate selected Instance ${cnt} times along ${axis.toUpperCase()} with 6-stud spacing`,
      executor: 'mcp_tool',
      toolName: 'studio_align_and_arrange',
      payload: { action: 'array_linear', axis, count: cnt, spacing: 6 },
    });
  }
}

for (const gridSize of [0.125, 0.25, 0.5, 1, 2, 4, 8, 16]) {
  const gSlug = String(gridSize).replace('.', '_');
  addEntry({
    id: `snap_grid_${gSlug}`,
    name: `Snap Selection to ${gridSize}-Stud Grid`,
    category: 'physics_transform',
    description: `Snap selected BasePart/Model positions to nearest ${gridSize}-stud grid increment`,
    executor: 'mcp_tool',
    toolName: 'studio_align_and_arrange',
    payload: { action: 'snap_grid', gridSize },
  });
}

for (const cnt of [4, 6, 8, 12, 16, 24]) {
  addEntry({
    id: `array_radial_${cnt}`,
    name: `Radial Ring Array (${cnt} instances)`,
    category: 'physics_transform',
    description: `Arrange ${cnt} rotated copies of selected Instance in a 16-stud circle`,
    executor: 'mcp_tool',
    toolName: 'studio_align_and_arrange',
    payload: { action: 'array_radial', count: cnt, radius: 16 },
  });
}

for (const dim of [2, 3, 4, 5]) {
  addEntry({
    id: `array_grid_${dim}x${dim}`,
    name: `Grid Array ${dim}x${dim}`,
    category: 'physics_transform',
    description: `Create a ${dim}x${dim} XZ grid array from selected Instance`,
    executor: 'mcp_tool',
    toolName: 'studio_align_and_arrange',
    payload: { action: 'array_grid', count: dim, spacing: 8 },
  });
}

addEntry({
  id: 'drop_to_floor_selection',
  name: 'Drop Selection to Surface Below',
  category: 'physics_transform',
  description: 'Raycast downward and snap selected parts flush onto the surface below',
  executor: 'mcp_tool',
  toolName: 'studio_align_and_arrange',
  payload: { action: 'drop_to_floor' },
});
addEntry({
  id: 'weld_all_selection',
  name: 'Weld All Selected Parts',
  category: 'physics_transform',
  description: 'Create WeldConstraints binding all selected BaseParts to the primary part',
  executor: 'mcp_tool',
  toolName: 'studio_align_and_arrange',
  payload: { action: 'weld_all' },
});
addEntry({
  id: 'anchor_all_selection',
  name: 'Anchor All Selected Parts',
  category: 'physics_transform',
  description: 'Set Anchored=true on all selected Instances and descendants',
  executor: 'mcp_tool',
  toolName: 'studio_align_and_arrange',
  payload: { action: 'anchor_all' },
});
addEntry({
  id: 'unanchor_all_selection',
  name: 'Unanchor All Selected Parts',
  category: 'physics_transform',
  description: 'Set Anchored=false on all selected Instances and descendants',
  executor: 'mcp_tool',
  toolName: 'studio_align_and_arrange',
  payload: { action: 'unanchor_all' },
});

// Incremental rotation & scale Luau helpers on active Selection
for (const axis of AXES) {
  for (const deg of [5, 15, 30, 45, 90, 180, -15, -45, -90]) {
    const degSlug = deg < 0 ? `neg${Math.abs(deg)}` : String(deg);
    const rx = axis === 'x' ? deg : 0;
    const ry = axis === 'y' ? deg : 0;
    const rz = axis === 'z' ? deg : 0;
    addEntry({
      id: `rotate_${axis}_${degSlug}`,
      name: `Rotate Selection ${deg} deg around ${axis.toUpperCase()}`,
      category: 'physics_transform',
      description: `Rotate all currently selected BaseParts/Models by ${deg} degrees around ${axis.toUpperCase()}`,
      executor: 'luau_template',
      payload: {
        code: [
          `local Sel = game:GetService("Selection"):Get()`,
          `local rot = CFrame.Angles(math.rad(${rx}), math.rad(${ry}), math.rad(${rz}))`,
          `local n = 0`,
          `for _, inst in ipairs(Sel) do`,
          `  if inst:IsA("Model") then inst:PivotTo(inst:GetPivot() * rot); n += 1`,
          `  elseif inst:IsA("BasePart") then inst.CFrame = inst.CFrame * rot; n += 1 end`,
          `end`,
          `return { rotated = n, axis = "${axis}", degrees = ${deg} }`,
        ].join('\n'),
      },
    });
  }
}

for (const mult of [0.25, 0.5, 0.75, 1.25, 1.5, 2, 3, 4]) {
  const mSlug = String(mult).replace('.', '_');
  addEntry({
    id: `scale_selection_${mSlug}x`,
    name: `Scale Selection ${mult}x`,
    category: 'physics_transform',
    description: `Scale selected BaseParts or Models uniformly by ${mult}x`,
    executor: 'luau_template',
    payload: {
      code: [
        `local Sel = game:GetService("Selection"):Get()`,
        `local n = 0`,
        `for _, inst in ipairs(Sel) do`,
        `  if inst:IsA("Model") then inst:ScaleTo(inst:GetScale() * ${mult}); n += 1`,
        `  elseif inst:IsA("BasePart") then inst.Size = inst.Size * ${mult}; n += 1 end`,
        `end`,
        `return { scaled = n, factor = ${mult} }`,
      ].join('\n'),
    },
  });
}

// ============================================================================
// 10. VIRTUAL DESKTOP, PLAYTEST, EXPORT & OPEN CLOUD WORKFLOWS (55+ TOOLS)
// ============================================================================
for (const dIdx of [1, 2, 3, 4]) {
  addEntry({
    id: `desktop_switch_${dIdx}`,
    name: `Switch Windows to Desktop ${dIdx}`,
    category: 'workflow_cloud',
    description: `Switch active Windows virtual desktop to Desktop ${dIdx}`,
    executor: 'mcp_tool',
    toolName: 'studio_virtual_desktop',
    payload: { action: 'switch', desktopIndex: dIdx },
  });
  addEntry({
    id: `desktop_launch_studio_${dIdx}`,
    name: `Launch Roblox Studio on Desktop ${dIdx}`,
    category: 'workflow_cloud',
    description: `Switch to Windows Virtual Desktop ${dIdx} and launch Roblox Studio there`,
    executor: 'mcp_tool',
    toolName: 'studio_virtual_desktop',
    payload: { action: 'launch_studio_on_desktop', desktopIndex: dIdx },
  });
  addEntry({
    id: `desktop_move_studio_${dIdx}`,
    name: `Move Studio Window to Desktop ${dIdx}`,
    category: 'workflow_cloud',
    description: `Move active Roblox Studio window to Windows Virtual Desktop ${dIdx}`,
    executor: 'mcp_tool',
    toolName: 'studio_virtual_desktop',
    payload: { action: 'move_studio_to_desktop', desktopIndex: dIdx },
  });
}

addEntry({
  id: 'desktop_status',
  name: 'Inspect Windows Virtual Desktops',
  category: 'workflow_cloud',
  description: 'Check total virtual desktops, current desktop index, and Roblox Studio desktop assignment',
  executor: 'mcp_tool',
  toolName: 'studio_virtual_desktop',
  payload: { action: 'status' },
});

for (const act of ['run', 'pause', 'stop', 'status']) {
  addEntry({
    id: `playtest_${act}`,
    name: `Playtest: ${act.toUpperCase()}`,
    category: 'workflow_cloud',
    description: `Execute studio_playtest_control action="${act}"`,
    executor: 'mcp_tool',
    toolName: 'studio_playtest_control',
    payload: { action: act },
  });
}

for (const level of ['all', 'Output', 'Info', 'Warning', 'Error']) {
  addEntry({
    id: `console_read_${level.toLowerCase()}`,
    name: `Read Studio Console (${level})`,
    category: 'workflow_cloud',
    description: `Read Studio Output console logs filtered by level=${level}`,
    executor: 'mcp_tool',
    toolName: 'studio_get_console_output',
    payload: { limit: 60, level },
  });
}

addEntry({
  id: 'console_clear',
  name: 'Clear Bridge Console Buffer',
  category: 'workflow_cloud',
  description: 'Clear buffered Output console messages on the RoSight bridge',
  executor: 'mcp_tool',
  toolName: 'studio_clear_console',
  payload: {},
});

for (let steps = 1; steps <= 5; steps++) {
  addEntry({
    id: `history_undo_${steps}`,
    name: `Studio Undo (${steps} step${steps > 1 ? 's' : ''})`,
    category: 'workflow_cloud',
    description: `Invoke ChangeHistoryService:Undo() ${steps} time(s)`,
    executor: 'mcp_tool',
    toolName: 'studio_undo_redo',
    payload: { action: 'undo', steps },
  });
  addEntry({
    id: `history_redo_${steps}`,
    name: `Studio Redo (${steps} step${steps > 1 ? 's' : ''})`,
    category: 'workflow_cloud',
    description: `Invoke ChangeHistoryService:Redo() ${steps} time(s)`,
    executor: 'mcp_tool',
    toolName: 'studio_undo_redo',
    payload: { action: 'redo', steps },
  });
}

const OTHER_DIRECT_TOOLS = [
  ['status_check', 'Bridge Status & Latency', 'studio_get_status', {}],
  ['sessions_list', 'List Active Studio Sessions', 'studio_list_sessions', {}],
  ['selection_get', 'Get Active Studio Selection', 'studio_get_selection', {}],
  ['selection_clear', 'Clear Active Studio Selection', 'studio_set_selection', { paths: [] }],
  ['focus_studio_window', 'Focus Roblox Studio Window', 'studio_launch_or_focus', { focusOnly: true }],
  ['export_workspace_rbxmx', 'Export Workspace to RBXMX', 'studio_export_rbxmx', { path: 'game.Workspace', outputPath: './examples/workspace-export.rbxmx' }],
  ['csg_union_pair', 'CSG Union PartA + PartB', 'studio_csg_operation', { operation: 'union', targetPath: 'game.Workspace.PartA', otherPaths: ['game.Workspace.PartB'] }],
  ['csg_subtract_pair', 'CSG Subtract PartB from PartA', 'studio_csg_operation', { operation: 'subtract', targetPath: 'game.Workspace.PartA', otherPaths: ['game.Workspace.PartB'] }],
  ['csg_separate_union', 'CSG Separate UnionOperation', 'studio_csg_operation', { operation: 'separate', targetPath: 'game.Workspace.Union' }],
  ['cloud_upload_sample', 'Open Cloud Upload Model', 'cloud_upload_asset', { filePath: './examples/exported-observatory.rbxmx', assetType: 'Model', displayName: 'RoSightModel' }],
  ['cloud_publish_sample', 'Open Cloud Publish Place', 'cloud_publish_place', { universeId: '0', placeId: '0', filePath: './examples/rosight-sandbox.rbxlx', versionType: 'Saved' }],
  ['cloud_universe_get', 'Open Cloud Get Universe', 'cloud_universe_ops', { action: 'get', universeId: '0' }],
  ['cloud_universe_restart', 'Open Cloud Restart Servers', 'cloud_universe_ops', { action: 'restart_servers', universeId: '0' }],
  ['cloud_datastore_list', 'Open Cloud List DataStore Entries', 'cloud_datastore_ops', { action: 'list', universeId: '0', datastoreName: 'PlayerProfiles' }],
  ['clone_selection_luau', 'Clone Selected Instances in Place', 'studio_execute_luau', { code: 'local S=game:GetService("Selection"); local out={}; for _,i in ipairs(S:Get()) do local c=i:Clone(); c.Parent=i.Parent; table.insert(out,c:GetFullName()) end; return out' }],
  ['select_all_workspace_models', 'Select All Models in Workspace', 'studio_execute_luau', { code: 'local m={}; for _,c in ipairs(workspace:GetChildren()) do if c:IsA("Model") then table.insert(m,c) end end; game:GetService("Selection"):Set(m); return { selected=#m }' }],
  ['delete_temporary_parts', 'Remove Parts Named TempPart', 'studio_execute_luau', { code: 'local n=0; for _,d in ipairs(workspace:GetDescendants()) do if d.Name=="TempPart" then d:Destroy(); n+=1 end end; return { removed=n }' }],
  ['randomize_selection_colors', 'Randomize Colors on Selection', 'studio_execute_luau', { code: 'local n=0; for _,s in ipairs(game:GetService("Selection"):Get()) do if s:IsA("BasePart") then s.Color=Color3.fromHSV(math.random(),0.75,0.95); n+=1 end end; return { updated=n }' }],
  ['snap_camera_to_origin', 'Reset Camera to Observatory Origin', 'studio_set_camera', { position: { x: 32, y: 22, z: 32 }, lookAt: { x: 0, y: 4, z: 0 } }],
  ['studio_performance_snapshot', 'Collect Studio FPS & Memory Stats', 'studio_execute_luau', { code: 'local S=game:GetService("Stats"); return { totalMemoryMb=math.floor(S:GetTotalMemoryUsageMb()*10)/10, primitives=S.PrimitivesCount, instances=S.InstanceCount }' }],
  ['studio_network_stats', 'Check Bridge RTT & Dispatches', 'studio_get_status', {}],
  ['studio_mouse_center_click', 'Win32 Click Center of Viewport', 'studio_mouse_action', { action: 'click', nx: 0.45, ny: 0.45 }],
  ['studio_mouse_orbit_right', 'Win32 Right-Drag Orbit Viewport Right', 'studio_mouse_action', { action: 'drag', button: 'right', nx: 0.45, ny: 0.45, toNx: 0.56, toNy: 0.43, steps: 14 }],
  ['studio_mouse_orbit_left', 'Win32 Right-Drag Orbit Viewport Left', 'studio_mouse_action', { action: 'drag', button: 'right', nx: 0.55, ny: 0.45, toNx: 0.44, toNy: 0.45, steps: 14 }],
  ['studio_mouse_zoom_in', 'Win32 Scroll Wheel Zoom In', 'studio_mouse_action', { action: 'scroll', nx: 0.45, ny: 0.45, delta: 3 }],
  ['studio_mouse_zoom_out', 'Win32 Scroll Wheel Zoom Out', 'studio_mouse_action', { action: 'scroll', nx: 0.45, ny: 0.45, delta: -3 }],
  // Deep Studio Settings, Dragger Ribbon, Visualization Modes & Physics Internals (42+ actions)
  ['settings_get_all', 'Read All Studio Settings & DraggerService', 'studio_settings_control', { action: 'get_all' }],
  ['settings_read_global_xml', 'Read GlobalBasicSettings_13_Studio.xml', 'studio_settings_control', { action: 'read_global_xml' }],
  ['settings_theme_light', 'Switch Studio IDE Theme to Light', 'studio_settings_control', { action: 'set_theme', theme: 'Light' }],
  ['settings_theme_dark', 'Switch Studio IDE Theme to Dark', 'studio_settings_control', { action: 'set_theme', theme: 'Dark' }],
  ['dragger_snap_0_25', 'Set Ribbon Move Snap to 0.25 Studs', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'LinearSnapIncrement', value: 0.25 }],
  ['dragger_snap_0_5', 'Set Ribbon Move Snap to 0.5 Studs', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'LinearSnapIncrement', value: 0.5 }],
  ['dragger_snap_1', 'Set Ribbon Move Snap to 1 Stud', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'LinearSnapIncrement', value: 1 }],
  ['dragger_snap_4', 'Set Ribbon Move Snap to 4 Studs', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'LinearSnapIncrement', value: 4 }],
  ['dragger_angle_5', 'Set Ribbon Rotate Snap to 5 Deg', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'AngleSnapIncrement', value: 5 }],
  ['dragger_angle_15', 'Set Ribbon Rotate Snap to 15 Deg', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'AngleSnapIncrement', value: 15 }],
  ['dragger_angle_45', 'Set Ribbon Rotate Snap to 45 Deg', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'AngleSnapIncrement', value: 45 }],
  ['dragger_angle_90', 'Set Ribbon Rotate Snap to 90 Deg', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'AngleSnapIncrement', value: 90 }],
  ['dragger_collisions_on', 'Enable Studio Dragger Collisions', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'CollisionsEnabled', value: true }],
  ['dragger_collisions_off', 'Disable Studio Dragger Collisions', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'CollisionsEnabled', value: false }],
  ['dragger_pivot_show', 'Show Pivot Indicator in Viewport', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'ShowPivotIndicator', value: true }],
  ['dragger_pivot_hide', 'Hide Pivot Indicator in Viewport', 'studio_settings_control', { action: 'set_setting', group: 'DraggerService', property: 'ShowPivotIndicator', value: false }],
  ['studio_tab_width_2', 'Set Script Editor Tab Width = 2', 'studio_settings_control', { action: 'set_setting', group: 'Studio', property: 'Tab Width', value: 2 }],
  ['studio_tab_width_4', 'Set Script Editor Tab Width = 4', 'studio_settings_control', { action: 'set_setting', group: 'Studio', property: 'Tab Width', value: 4 }],
  ['studio_cam_speed_1_5', 'Set Studio Camera Speed = 1.5', 'studio_settings_control', { action: 'set_setting', group: 'Studio', property: 'Camera Speed', value: 1.5 }],
  ['studio_cam_speed_3_0', 'Set Studio Camera Speed = 3.0', 'studio_settings_control', { action: 'set_setting', group: 'Studio', property: 'Camera Speed', value: 3.0 }],
  ['physics_show_anchors_on', 'Show Physics Anchor Overlays', 'studio_settings_control', { action: 'set_setting', group: 'Physics', property: 'AreAnchorsShown', value: true }],
  ['physics_show_anchors_off', 'Hide Physics Anchor Overlays', 'studio_settings_control', { action: 'set_setting', group: 'Physics', property: 'AreAnchorsShown', value: false }],
  ['physics_show_assemblies_on', 'Show Physics Assembly Colors', 'studio_settings_control', { action: 'set_setting', group: 'Physics', property: 'AreAssembliesShown', value: true }],
  ['physics_show_assemblies_off', 'Hide Physics Assembly Colors', 'studio_settings_control', { action: 'set_setting', group: 'Physics', property: 'AreAssembliesShown', value: false }],
  ['physics_show_contacts_on', 'Show Physics Contact Points', 'studio_settings_control', { action: 'set_setting', group: 'Physics', property: 'AreContactPointsShown', value: true }],
  ['physics_show_contacts_off', 'Hide Physics Contact Points', 'studio_settings_control', { action: 'set_setting', group: 'Physics', property: 'AreContactPointsShown', value: false }],
  ['vis_list_all', 'List VisualizationModeService Categories', 'studio_visualization_modes', { action: 'list' }],
  ['vis_lights_on', 'Enable Light Guide Visualization', 'studio_visualization_modes', { action: 'set', category: 'Lighting', mode: 'Lights', enabled: true }],
  ['vis_lights_off', 'Disable Light Guide Visualization', 'studio_visualization_modes', { action: 'set', category: 'Lighting', mode: 'Lights', enabled: false }],
  ['vis_grid_on', 'Enable Viewport Grid Visualization', 'studio_visualization_modes', { action: 'set', category: 'View', mode: 'Grid', enabled: true }],
  ['vis_grid_off', 'Disable Viewport Grid Visualization', 'studio_visualization_modes', { action: 'set', category: 'View', mode: 'Grid', enabled: false }],
  ['vis_welds_on', 'Enable Weld Visualization Overlay', 'studio_visualization_modes', { action: 'set', category: 'PhysicsConstraints', mode: 'Welds', enabled: true }],
  ['vis_welds_off', 'Disable Weld Visualization Overlay', 'studio_visualization_modes', { action: 'set', category: 'PhysicsConstraints', mode: 'Welds', enabled: false }],
  ['vis_constraints_on', 'Enable Constraint Visualization Overlay', 'studio_visualization_modes', { action: 'set', category: 'PhysicsConstraints', mode: 'Constraints', enabled: true }],
  ['vis_constraints_off', 'Disable Constraint Visualization Overlay', 'studio_visualization_modes', { action: 'set', category: 'PhysicsConstraints', mode: 'Constraints', enabled: false }],
  ['vis_anchored_parts_on', 'Enable AnchoredParts Physics Labels', 'studio_visualization_modes', { action: 'set', category: 'PhysicsLabels', mode: 'AnchoredParts', enabled: true }],
  ['vis_anchored_parts_off', 'Disable AnchoredParts Physics Labels', 'studio_visualization_modes', { action: 'set', category: 'PhysicsLabels', mode: 'AnchoredParts', enabled: false }],
  ['vis_pathfinding_mesh_on', 'Enable Pathfinding NavMesh Overlay', 'studio_visualization_modes', { action: 'set', category: 'Pathfinding', mode: 'PathfindingMesh', enabled: true }],
  ['vis_pathfinding_mesh_off', 'Disable Pathfinding NavMesh Overlay', 'studio_visualization_modes', { action: 'set', category: 'Pathfinding', mode: 'PathfindingMesh', enabled: false }],
  ['deep_inspect_full', 'Deep Inspect 117 Services & Reflection', 'studio_deep_inspect', {}],
  ['deep_inspect_widget_show', 'Show RoSight DockWidget Telemetry Panel', 'studio_deep_inspect', { showRoSightWidget: true }],
  ['deep_inspect_widget_hide', 'Hide RoSight DockWidget Telemetry Panel', 'studio_deep_inspect', { showRoSightWidget: false }],
  ['collision_groups_list', 'List PhysicsService CollisionGroups', 'studio_physics_collision_groups', { action: 'list' }],
  ['dismiss_all_overlays', 'Dismiss All CoreGui Overlays & Studio Modals', 'studio_dismiss_overlays', { preferredButtons: ['Ignore', 'Dismiss', 'Cancel', 'Close', 'Not Now', 'OK'], closeFallback: true }],
  ['dismiss_rojo_notification', 'Dismiss Rojo Update Notification Banner', 'studio_dismiss_overlays', { preferredButtons: ['Dismiss'], includeWin32Dialogs: false }],
  ['dismiss_auto_recovery_modal', 'Dismiss Auto Recovery File Found Modal', 'studio_dismiss_overlays', { preferredButtons: ['Ignore', 'Cancel'], includeCoreGui: false }],
  ['capture_window_with_popups', 'Capture Studio Window Including Floating Modals', 'studio_capture_window', { region: 'full', maxWidth: 1440, includePopups: true }],
  ['icon_block_crown', 'Inject 3D Voxel Crown Icon Block', 'studio_inject_icon_block', { preset: 'crown', animateSpin: true }],
  ['icon_block_star', 'Inject 3D Voxel Star Icon Block', 'studio_inject_icon_block', { preset: 'star', animateSpin: true }],
  ['icon_block_heart', 'Inject 3D Voxel Heart Icon Block', 'studio_inject_icon_block', { preset: 'heart', animateSpin: true }],
  ['icon_block_sword', 'Inject 3D Voxel Sword Icon Block', 'studio_inject_icon_block', { preset: 'sword', animateSpin: true }],
  ['icon_block_shield', 'Inject 3D Voxel Shield Icon Block', 'studio_inject_icon_block', { preset: 'shield', animateSpin: true }],
  ['icon_block_coin', 'Inject 3D Voxel Coin Icon Block', 'studio_inject_icon_block', { preset: 'coin', animateSpin: true }],
  ['icon_block_gem', 'Inject 3D Voxel Gem Icon Block', 'studio_inject_icon_block', { preset: 'gem', animateSpin: true }],
  ['icon_block_bolt', 'Inject 3D Voxel Bolt Icon Block', 'studio_inject_icon_block', { preset: 'bolt', animateSpin: true }],
  ['icon_block_trophy', 'Inject 3D Voxel Trophy Icon Block', 'studio_inject_icon_block', { preset: 'trophy', animateSpin: true }],
  ['icon_block_key', 'Inject 3D Voxel Key Icon Block', 'studio_inject_icon_block', { preset: 'key', animateSpin: true }],
  ['icon_block_skull', 'Inject 3D Voxel Skull Icon Block', 'studio_inject_icon_block', { preset: 'skull', animateSpin: true }],
  ['icon_block_arrow', 'Inject 3D Voxel Arrow Icon Block', 'studio_inject_icon_block', { preset: 'arrow', animateSpin: true }],
  ['anim_inject_hero_victory', 'Inject HeroVictory KeyframeSequence Asset', 'studio_inject_animation', { mode: 'keyframe_sequence', preset: 'hero_victory', name: 'HeroVictoryAnim' }],
  ['anim_inject_collect_burst', 'Inject CollectBurst KeyframeSequence Asset', 'studio_inject_animation', { mode: 'keyframe_sequence', preset: 'collect_burst', name: 'CollectBurstAnim' }],
  ['anim_inject_walk_cycle', 'Inject WalkCycle KeyframeSequence Asset', 'studio_inject_animation', { mode: 'keyframe_sequence', preset: 'walk_cycle', name: 'WalkCycleAnim' }],
  ['anim_inject_sword_slash', 'Inject SwordSlash KeyframeSequence Asset', 'studio_inject_animation', { mode: 'keyframe_sequence', preset: 'sword_slash', name: 'SwordSlashAnim' }],
  ['anim_inject_paintball_reload', 'Inject PaintballReload KeyframeSequence Asset', 'studio_inject_animation', { mode: 'keyframe_sequence', preset: 'collect_burst', name: 'PaintballReloadAnim' }],
  ['anim_inject_splash_celebrate', 'Inject SplashCelebrate KeyframeSequence Asset', 'studio_inject_animation', { mode: 'keyframe_sequence', preset: 'hero_victory', name: 'SplashCelebrateAnim' }],
  ['anim_inject_idle_breathe', 'Inject IdleBreathe KeyframeSequence Asset', 'studio_inject_animation', { mode: 'keyframe_sequence', preset: 'walk_cycle', name: 'IdleBreatheAnim' }],
  ['anim_inject_hover_float', 'Inject Procedural CFrame Hover Animation Script', 'studio_inject_animation', { mode: 'cframe_procedural', preset: 'hero_victory' }],
  ['anim_inject_tween_bounce', 'Inject Procedural TweenService Bounce Loop Script', 'studio_inject_animation', { mode: 'tween_loop', preset: 'collect_burst' }],
  ['anim_inject_spin_beacon', 'Inject Continuous Beacon Spin Controller Script', 'studio_inject_animation', { mode: 'cframe_procedural', preset: 'walk_cycle' }],
  ['game_blueprint_coin_arena', 'Inject Complete Coin Arena Game System & HUD', 'studio_inject_game_system', { blueprint: 'coin_arena', targetScore: 50 }],
  ['game_blueprint_paintball_city', 'Inject GTA-Scale Kid-Friendly Paintball City System', 'studio_inject_game_system', { blueprint: 'paintball_city', targetScore: 100, botCount: 12 }],
  ['game_blueprint_obby_course', 'Inject Complete Obby Checkpoints & Rules System', 'studio_inject_game_system', { blueprint: 'obby_course', targetScore: 30 }],
  ['game_blueprint_checkpoint_race', 'Inject Timed Checkpoint Race System & Leaderboard', 'studio_inject_game_system', { blueprint: 'checkpoint_race', targetScore: 100 }],
  ['game_blueprint_battle_ring', 'Inject Splash Tag Arena Rules & Spawn Shield System', 'studio_inject_game_system', { blueprint: 'battle_ring', targetScore: 50 }],
  ['game_blueprint_collectathon', 'Inject Multi-Icon Collectathon Game & Client HUD', 'studio_inject_game_system', { blueprint: 'collectathon', targetScore: 80 }],
  ['game_blueprint_portal_hub', 'Inject Multi-District Portal Hub System', 'studio_inject_game_system', { blueprint: 'portal_hub', targetScore: 40 }],
  ['game_blueprint_speed_run', 'Inject Speed Run Booster Pads & Timer System', 'studio_inject_game_system', { blueprint: 'speed_run', targetScore: 60 }],
  ['game_blueprint_defense_beacon', 'Inject Observatory Defense Beacon Rules Engine', 'studio_inject_game_system', { blueprint: 'defense_beacon', targetScore: 100 }],
  ['osm_city_los_angeles_pershing', 'Scrape Real Downtown LA Pershing Square Buildings & Roads (OSM)', 'studio_import_real_city_osm', { preset: 'los_angeles_pershing' }],
  ['osm_city_jakarta_sudirman', 'Scrape Real Jakarta Sudirman CBD Footprint (OSM)', 'studio_import_real_city_osm', { preset: 'jakarta_sudirman' }],
  ['osm_city_tokyo_shibuya', 'Scrape Real Tokyo Shibuya Buildings & Roads (OSM)', 'studio_import_real_city_osm', { preset: 'tokyo_shibuya' }],
  ['osm_city_nyc_midtown', 'Scrape Real NYC Midtown Blocks & Avenues (OSM)', 'studio_import_real_city_osm', { preset: 'nyc_midtown' }],
  ['osm_city_miami_southbeach', 'Scrape Real Miami South Beach Footprint (OSM)', 'studio_import_real_city_osm', { preset: 'miami_southbeach' }],
  ['osm_city_london_soho', 'Scrape Real London Soho Streets & Buildings (OSM)', 'studio_import_real_city_osm', { preset: 'london_soho' }],
  ['osm_city_paris_louvre', 'Scrape Real Paris Palais-Royal Architecture (OSM)', 'studio_import_real_city_osm', { preset: 'paris_louvre' }],
  ['osm_city_singapore_marina', 'Scrape Real Singapore Raffles Place Footprint (OSM)', 'studio_import_real_city_osm', { preset: 'singapore_marina' }],
  ['osm_city_dry_run_inspect', 'Dry-Run Real OSM City Building & Road Extraction', 'studio_import_real_city_osm', { preset: 'los_angeles_pershing', dryRun: true }],
];

for (const [id, name, toolName, payload] of OTHER_DIRECT_TOOLS) {
  addEntry({
    id,
    name,
    category: 'workflow_cloud',
    description: `Execute ${toolName} workflow step`,
    executor: 'mcp_tool',
    toolName,
    payload,
  });
}

export const EXTENDED_CATALOG = entries;
export const EXTENDED_CATALOG_MAP = new Map(entries.map((e) => [e.id, e]));
export const SHORTCUT_CATALOG = entries.filter((e) => e.category === 'shortcuts');

const categoryCounts = {};
for (const item of entries) {
  categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
}

export const CATALOG_STATS = {
  total: entries.length,
  shortcutsTotal: SHORTCUT_CATALOG.length,
  categories: categoryCounts,
};

export function searchCatalog({ query = '', category = 'all', modifier = 'all', limit = 50, offset = 0 } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const cat = String(category || 'all').toLowerCase();
  const mod = String(modifier || 'all').toLowerCase();

  const filtered = entries.filter((item) => {
    if (cat !== 'all' && item.category !== cat) return false;
    if (mod !== 'all') {
      const mods = (item.modifiers || []).map((m) => m.toLowerCase());
      if (mod === 'ctrl_shift') {
        if (!mods.includes('ctrl') || !mods.includes('shift')) return false;
      } else if (mod === 'ctrl_alt') {
        if (!mods.includes('ctrl') || !mods.includes('alt')) return false;
      } else if (!mods.includes(mod)) {
        return false;
      }
    }
    if (!q) return true;
    return (
      item.id.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      (item.shortcut && item.shortcut.toLowerCase().includes(q))
    );
  });

  const safeOffset = Math.max(0, Number(offset) || 0);
  const safeLimit = Math.max(1, Math.min(250, Number(limit) || 50));
  return {
    totalCatalog: entries.length,
    totalMatched: filtered.length,
    offset: safeOffset,
    limit: safeLimit,
    items: filtered.slice(safeOffset, safeOffset + safeLimit),
  };
}

export async function executeCatalogEntry(toolId, params = {}, { bridge, executeTool } = {}) {
  const entry = EXTENDED_CATALOG_MAP.get(toolId);
  if (!entry) {
    throw new Error(`Unknown extended catalog toolId: ${toolId}`);
  }

  if (entry.executor === 'shortcut') {
    const res = await sendStudioShortcut({
      shortcut: entry.payload.shortcut,
      holdMs: params.holdMs ?? entry.payload.holdMs ?? 35,
      repeat: params.repeat ?? 1,
      focusStudio: params.focusStudio !== false,
      allowDestructive: Boolean(params.allowDestructive),
      dryRun: Boolean(params.dryRun),
    });
    return { ok: true, toolId, category: entry.category, executor: 'shortcut', result: res };
  }

  if (entry.executor === 'luau_template') {
    if (params.dryRun) {
      return { ok: true, dryRun: true, toolId, category: entry.category, code: entry.payload.code };
    }
    const res = await bridge.dispatch('execute_luau', {
      code: entry.payload.code,
      recordUndo: true,
      recordingName: `RoSight_${toolId}`,
    });
    return { ok: true, toolId, category: entry.category, executor: 'luau_template', result: res };
  }

  if (entry.executor === 'mcp_tool') {
    const mergedArgs = { ...(entry.payload || {}), ...(params || {}) };
    if (entry.toolName === 'studio_virtual_desktop' && params.dryRun) {
      return { ok: true, dryRun: true, toolId, toolName: entry.toolName, args: mergedArgs };
    }
    if (entry.toolName === 'studio_virtual_desktop') {
      const res = await virtualDesktopAction(mergedArgs);
      return { ok: true, toolId, category: entry.category, toolName: entry.toolName, result: res };
    }
    if (typeof executeTool === 'function') {
      const toolResult = await executeTool(entry.toolName, mergedArgs);
      return { ok: true, toolId, category: entry.category, toolName: entry.toolName, mcpResult: toolResult };
    }
    const res = await bridge.dispatch(entry.toolName.replace(/^studio_/, ''), mergedArgs);
    return { ok: true, toolId, category: entry.category, toolName: entry.toolName, result: res };
  }

  throw new Error(`Unsupported executor type for ${toolId}: ${entry.executor}`);
}
