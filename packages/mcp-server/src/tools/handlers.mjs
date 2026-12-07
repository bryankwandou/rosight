import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loopbackRequest } from '../bridge.mjs';
import { dismissStudioDialogs, sendStudioKeySequence, sendStudioMouseAction, sendStudioShortcut, virtualDesktopAction } from '../desktop-input.mjs';
import { captureStudioWindow, launchOrFocusStudio } from '../desktop-vision.mjs';
import { datastoreOps, publishPlace, universeOps, uploadAsset } from '../open-cloud.mjs';
import { fetchRealCityOsm } from '../osm-city.mjs';
import { rbxmxXmlToTree, writeRbxmxFile } from '../rbxmx.mjs';
import { CATALOG_STATS, SHORTCUT_CATALOG, executeCatalogEntry, searchCatalog } from './catalog-1000.mjs';

function textResult(obj) {
  return {
    content: [{ type: 'text', text: JSON.stringify(obj, null, 2) }],
  };
}

function imageAndTextResult(images, metadata) {
  const content = [];
  for (const img of images) {
    if (img && img.base64Png) {
      content.push({
        type: 'image',
        data: img.base64Png,
        mimeType: 'image/png',
      });
    }
  }
  content.push({ type: 'text', text: JSON.stringify(metadata, null, 2) });
  return { content };
}

function maybeSavePng(base64Png, saveToPath) {
  if (!saveToPath || !base64Png) return null;
  const abs = path.resolve(saveToPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, Buffer.from(base64Png, 'base64'));
  return abs;
}

function getScriptExtension(className) {
  if (className === 'LocalScript') return '.client.luau';
  if (className === 'ModuleScript') return '.luau';
  return '.server.luau';
}

function parseScriptFilename(filename) {
  if (filename.endsWith('.server.luau') || filename.endsWith('.server.lua')) {
    return {
      className: 'Script',
      name: filename.replace(/\.server\.luau?$/, ''),
    };
  }
  if (filename.endsWith('.client.luau') || filename.endsWith('.client.lua')) {
    return {
      className: 'LocalScript',
      name: filename.replace(/\.client\.luau?$/, ''),
    };
  }
  if (filename.endsWith('.luau') || filename.endsWith('.lua')) {
    return {
      className: 'ModuleScript',
      name: filename.replace(/\.luau?$/, ''),
    };
  }
  return null;
}

export function createToolExecutor(bridge) {
  return async function executeTool(name, args = {}) {
    switch (name) {
      // ================= VISION & SPATIAL =================
      case 'studio_capture_viewport': {
        let capture = null;
        let captureSource = 'StudioCaptureService';
        let pluginError = null;
        try {
          capture = await bridge.dispatch('capture_viewport', args);
          if (!capture || !capture.base64Png) {
            pluginError = capture?.error || 'StudioCaptureService returned empty buffer';
            capture = null;
          }
        } catch (err) {
          pluginError = err.message;
        }

        if (!capture) {
          captureSource = 'win32_viewport_fallback';
          capture = await captureStudioWindow({
            region: 'viewport_area',
            maxWidth: 1280,
          });
        }

        const savedPath = maybeSavePng(capture.base64Png, args.saveToPath);
        return imageAndTextResult([capture], {
          ok: true,
          captureSource,
          pluginFallbackReason: pluginError,
          width: capture.width,
          height: capture.height,
          bytes: Buffer.from(capture.base64Png, 'base64').length,
          savedPath,
          rttMs: capture._rttMs,
        });
      }

      case 'studio_capture_window': {
        const cap = await captureStudioWindow({
          region: args.region || 'full',
          maxWidth: args.maxWidth || 1440,
          includePopups: Boolean(args.includePopups),
          saveToPath: args.saveToPath,
        });
        return imageAndTextResult([cap], {
          ok: true,
          captureSource: 'win32_window',
          region: args.region || 'full',
          width: cap.width,
          height: cap.height,
          fullWidth: cap.fullWidth,
          fullHeight: cap.fullHeight,
          windowTitle: cap.title,
          savedPath: cap.savedPath || null,
        });
      }

      case 'studio_capture_multiview': {
        const res = await bridge.dispatch('capture_multiview', args, { timeoutMs: 45_000 });
        const frames = Array.isArray(res.frames) ? res.frames : [];
        const meta = frames.map((f) => ({
          angle: f.angle,
          width: f.width,
          height: f.height,
          bytes: f.base64Png ? Buffer.from(f.base64Png, 'base64').length : 0,
          error: f.error || null,
        }));
        return imageAndTextResult(frames, {
          ok: true,
          targetPath: args.targetPath,
          frames: meta,
          rttMs: res._rttMs,
        });
      }

      case 'studio_get_camera':
        return textResult(await bridge.dispatch('get_camera', args));

      case 'studio_set_camera':
        return textResult(await bridge.dispatch('set_camera', args));

      case 'studio_spatial_scan':
        return textResult(await bridge.dispatch('spatial_scan', args));

      case 'studio_get_gui_layout':
        return textResult(await bridge.dispatch('get_gui_layout', args));

      // ================= HIERARCHY & SELECTION =================
      case 'studio_get_status':
        return textResult(await bridge.getStatusAsync());

      case 'studio_list_sessions': {
        const st = await bridge.getStatusAsync();
        return textResult({
          connected: st.connected,
          activeSessionId: st.activeSessionId,
          sessions: st.sessions || [],
        });
      }

      case 'studio_select_session': {
        if (bridge.mode === 'proxy') {
          const r = await loopbackRequest({
            port: bridge.port,
            path: '/api/sessions/select',
            method: 'POST',
            headers: { 'X-RoSight-Token': bridge.token },
            body: { sessionId: args.sessionId },
            timeoutMs: 4000,
          });
          return textResult(r.json || {});
        }
        const sess = bridge.selectSession(args.sessionId);
        return textResult({ ok: true, activeSessionId: sess.sessionId, placeName: sess.placeName });
      }

      case 'studio_get_tree':
        return textResult(await bridge.dispatch('get_tree', args));

      case 'studio_find_instances':
        return textResult(await bridge.dispatch('find_instances', args));

      case 'studio_get_properties':
        return textResult(await bridge.dispatch('get_properties', args));

      case 'studio_get_selection':
        return textResult(await bridge.dispatch('get_selection', args));

      case 'studio_set_selection':
        return textResult(await bridge.dispatch('set_selection', args));

      // ================= 3D WORLD, TERRAIN & LIGHTING =================
      case 'studio_create_instance':
        return textResult(await bridge.dispatch('create_instance', args));

      case 'studio_set_properties':
        return textResult(await bridge.dispatch('set_properties', args));

      case 'studio_transform_instance':
        return textResult(await bridge.dispatch('transform_instance', args));

      case 'studio_clone_reparent_delete':
        return textResult(await bridge.dispatch('clone_reparent_delete', args));

      case 'studio_build_composite':
        return textResult(await bridge.dispatch('build_composite', args));

      case 'studio_edit_terrain':
        return textResult(await bridge.dispatch('edit_terrain', args));

      case 'studio_configure_lighting':
        return textResult(await bridge.dispatch('configure_lighting', args));

      case 'studio_csg_operation':
        return textResult(await bridge.dispatch('csg_operation', args));

      case 'studio_undo_redo':
        return textResult(await bridge.dispatch('undo_redo', args));

      // ================= SCRIPT IDE & LUAU =================
      case 'studio_read_script':
        return textResult(await bridge.dispatch('read_script', args));

      case 'studio_write_script':
        return textResult(await bridge.dispatch('write_script', args));

      case 'studio_patch_script':
        return textResult(await bridge.dispatch('patch_script', args));

      case 'studio_grep_scripts':
        return textResult(await bridge.dispatch('grep_scripts', args));

      case 'studio_open_script':
        return textResult(await bridge.dispatch('open_script', args));

      case 'studio_execute_luau':
        return textResult(await bridge.dispatch('execute_luau', args));

      case 'studio_sync_filesystem': {
        const localDir = path.resolve(args.localDir);
        if (args.direction === 'pull_to_disk') {
          const dumped = await bridge.dispatch('dump_scripts', {
            rootPath: args.studioRoot || 'game.ServerScriptService',
          });
          fs.mkdirSync(localDir, { recursive: true });
          const written = [];
          for (const s of dumped.scripts || []) {
            const rel = (s.relativePath || s.name).replace(/[^a-zA-Z0-9_./-]/g, '_');
            const outFile = path.join(localDir, rel + getScriptExtension(s.className));
            fs.mkdirSync(path.dirname(outFile), { recursive: true });
            fs.writeFileSync(outFile, s.source || '', 'utf8');
            written.push(outFile);
          }
          return textResult({ ok: true, direction: 'pull_to_disk', count: written.length, files: written });
        }

        if (!fs.existsSync(localDir)) {
          throw new Error(`Directory does not exist: ${localDir}`);
        }
        const pushed = [];
        const walk = (dir, prefixParts) => {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              walk(full, [...prefixParts, entry.name]);
            } else {
              const info = parseScriptFilename(entry.name);
              if (!info) continue;
              const source = fs.readFileSync(full, 'utf8');
              const targetPath = [args.studioRoot || 'game.ServerScriptService', ...prefixParts, info.name].join('.');
              pushed.push({ path: targetPath, className: info.className, source });
            }
          }
        };
        walk(localDir, []);
        for (const item of pushed) {
          await bridge.dispatch('write_script', item);
        }
        return textResult({
          ok: true,
          direction: 'push_to_studio',
          count: pushed.length,
          scripts: pushed.map((p) => p.path),
        });
      }

      // ================= PLAYTEST, ASSETS & LIFECYCLE =================
      case 'studio_playtest_control':
        return textResult(await bridge.dispatch('playtest_control', args));

      case 'studio_get_console_output': {
        const buf = await bridge.getConsoleLogsAsync(args.limit || 60, args.level || 'all');
        let studioHist = [];
        try {
          const res = await bridge.dispatch('get_console_output', args);
          studioHist = res.logs || [];
        } catch {
          // Return bridge ring buffer even when Studio is offline
        }
        return textResult({
          bridgeBuffer: buf.logs || [],
          studioHistory: studioHist,
        });
      }

      case 'studio_clear_console':
        return textResult(await bridge.clearConsoleLogsAsync());

      case 'studio_insert_asset':
        return textResult(await bridge.dispatch('insert_asset', args));

      case 'studio_launch_or_focus':
        return textResult(await launchOrFocusStudio(args));

      // ================= EXPORT, IMPORT & OPEN CLOUD =================
      case 'studio_export_rbxmx': {
        const res = await bridge.dispatch('export_tree_json', { path: args.path });
        const written = writeRbxmxFile(args.outputPath, res.tree);
        return textResult({ ok: true, ...written, rootPath: args.path });
      }

      case 'studio_import_rbxmx': {
        const abs = path.resolve(args.filePath);
        if (!fs.existsSync(abs)) {
          throw new Error(`RBXMX file not found: ${abs}`);
        }
        const xml = fs.readFileSync(abs, 'utf8');
        const tree = rbxmxXmlToTree(xml);
        const res = await bridge.dispatch('import_tree_json', {
          parentPath: args.parentPath || 'game.Workspace',
          tree,
        });
        return textResult({ ok: true, filePath: abs, ...res });
      }

      case 'cloud_upload_asset':
        return textResult(await uploadAsset(args));

      case 'cloud_publish_place':
        return textResult(await publishPlace(args));

      case 'cloud_universe_ops':
        return textResult(await universeOps(args));

      case 'cloud_datastore_ops':
        return textResult(await datastoreOps(args));

      // ================= KEYBOARD, MOUSE & VIRTUAL DESKTOP =================
      case 'studio_send_shortcut':
        return textResult(await sendStudioShortcut(args));

      case 'studio_send_key_sequence':
        return textResult(await sendStudioKeySequence(args));

      case 'studio_mouse_action':
        return textResult(await sendStudioMouseAction(args));

      case 'studio_virtual_desktop':
        return textResult(await virtualDesktopAction(args));

      case 'studio_list_shortcuts': {
        const q = String(args.query || '').trim().toLowerCase();
        const mod = String(args.modifier || 'all').toLowerCase();
        const sub = args.subGroup ? String(args.subGroup).toLowerCase() : null;
        const limit = Math.max(1, Math.min(400, Number(args.limit) || 100));

        const matched = SHORTCUT_CATALOG.filter((item) => {
          if (sub && String(item.subGroup || '').toLowerCase() !== sub) return false;
          if (mod !== 'all') {
            const mods = (item.modifiers || []).map((m) => m.toLowerCase());
            if (mod === 'ctrl_shift') {
              if (!mods.includes('ctrl') || !mods.includes('shift')) return false;
            } else if (mod === 'ctrl_alt') {
              if (!mods.includes('ctrl') || !mods.includes('alt')) return false;
            } else if (mod === 'shift_alt') {
              if (!mods.includes('shift') || !mods.includes('alt')) return false;
            } else if (!mods.includes(mod)) {
              return false;
            }
          }
          if (!q) return true;
          return (
            item.id.toLowerCase().includes(q) ||
            item.name.toLowerCase().includes(q) ||
            item.shortcut.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q)
          );
        });

        return textResult({
          totalShortcuts: SHORTCUT_CATALOG.length,
          matchedCount: matched.length,
          shortcuts: matched.slice(0, limit),
        });
      }

      // ================= 1,250+ COMMAND MATRIX & ADVANCED STUDIO =================
      case 'studio_catalog_search':
        return textResult({
          stats: CATALOG_STATS,
          ...searchCatalog(args),
        });

      case 'studio_catalog_execute':
        return textResult(
          await executeCatalogEntry(args.toolId, args.params || {}, {
            bridge,
            executeTool,
          })
        );

      case 'studio_batch_execute': {
        const results = [];
        for (let i = 0; i < (args.steps || []).length; i++) {
          const step = args.steps[i];
          if (step.tool === 'studio_batch_execute') {
            throw new Error('Nested studio_batch_execute is not allowed.');
          }
          try {
            const out = await executeTool(step.tool, step.args || {});
            results.push({ index: i, tool: step.tool, ok: true, result: out });
            if (args.captureAfterEach) {
              const cap = await executeTool('studio_capture_viewport', { restoreCamera: true });
              results[results.length - 1].capture = cap?.content?.find((c) => c.type === 'text')?.text || null;
            }
          } catch (err) {
            results.push({ index: i, tool: step.tool, ok: false, error: err?.message || String(err) });
            if (args.stopOnError !== false) break;
          }
        }
        return textResult({
          ok: results.every((r) => r.ok),
          executedCount: results.length,
          results,
        });
      }

      case 'studio_align_and_arrange':
        return textResult(await bridge.dispatch('align_and_arrange', args));

      case 'studio_ui_builder':
        return textResult(await bridge.dispatch('ui_builder', args));

      // ================= DEEP STUDIO SETTINGS, INTERNALS & PHYSICS =================
      case 'studio_settings_control': {
        if (args.action === 'read_global_xml') {
          const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
          const xmlPath = path.join(localAppData, 'Roblox', 'GlobalBasicSettings_13_Studio.xml');
          if (!fs.existsSync(xmlPath)) {
            throw new Error(`GlobalBasicSettings_13_Studio.xml not found at ${xmlPath}`);
          }
          const raw = fs.readFileSync(xmlPath, 'utf8');
          const parsed = {};
          const re = /<(bool|int|float|token|string)\s+name="([^"]+)">([^<]*)<\/\1>/g;
          let m;
          while ((m = re.exec(raw)) !== null) {
            parsed[m[2]] = m[3];
          }
          return textResult({
            ok: true,
            xmlPath,
            bytes: Buffer.byteLength(raw, 'utf8'),
            propertyCount: Object.keys(parsed).length,
            properties: parsed,
          });
        }
        return textResult(await bridge.dispatch('settings_control', args));
      }

      case 'studio_visualization_modes':
        return textResult(await bridge.dispatch('visualization_modes', args));

      case 'studio_deep_inspect':
        return textResult(await bridge.dispatch('deep_inspect', args));

      case 'studio_physics_collision_groups':
        return textResult(await bridge.dispatch('physics_collision_groups', args));

      case 'studio_dismiss_overlays': {
        if (args.dryRun) {
          return textResult({
            ok: true,
            dryRun: true,
            preferredButtons: args.preferredButtons || ['Ignore', 'Dismiss', 'Cancel', 'Close', 'Not Now', 'OK'],
            includeCoreGui: args.includeCoreGui !== false,
            includeWin32Dialogs: args.includeWin32Dialogs !== false,
          });
        }
        const report = { ok: true, coreGui: null, win32Dialogs: null };
        if (args.includeCoreGui !== false) {
          try {
            report.coreGui = await bridge.dispatch('dismiss_overlays', {
              preferredButtons: args.preferredButtons,
            });
          } catch (err) {
            report.coreGui = { ok: false, error: err?.message || String(err) };
          }
        }
        if (args.includeWin32Dialogs !== false) {
          try {
            report.win32Dialogs = await dismissStudioDialogs({
              preferredButtons: args.preferredButtons,
              closeFallback: args.closeFallback !== false,
            });
          } catch (err) {
            report.win32Dialogs = { ok: false, error: err?.message || String(err) };
          }
        }
        return textResult(report);
      }

      case 'studio_inject_icon_block':
        return textResult(await dispatch('inject_icon_block', args));

      case 'studio_inject_animation':
        return textResult(await dispatch('inject_animation', args));

      case 'studio_inject_game_system':
        return textResult(await dispatch('inject_game_system', args));

      case 'studio_import_real_city_osm': {
        const citySpec = await fetchRealCityOsm({
          preset: args.preset,
          minLat: args.minLat,
          minLon: args.minLon,
          maxLat: args.maxLat,
          maxLon: args.maxLon,
          scaleStudsPerMeter: args.scaleStudsPerMeter,
          maxBuildings: args.maxBuildings,
          saveSnapshotPath: args.saveSnapshotPath,
        });
        if (args.dryRun) {
          return textResult({
            ok: true,
            dryRun: true,
            preset: citySpec.preset,
            label: citySpec.label,
            stats: citySpec.stats,
            namedRoads: citySpec.namedRoads.slice(0, 12),
            sampleBuildings: citySpec.buildings.slice(0, 8),
          });
        }
        return textResult({
          ok: true,
          preset: citySpec.preset,
          label: citySpec.label,
          stats: citySpec.stats,
          savedSnapshotPath: citySpec.savedSnapshotPath || null,
          buildings: citySpec.buildings,
          roads: citySpec.roads.slice(0, 180),
        });
      }

      default:
        throw new Error(`Unknown RoSight MCP tool: ${name}`);
    }
  };
}
