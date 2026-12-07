'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Camera, Crosshair, RotateCcw } from 'lucide-react';
import { useApp, type SpatialScanHit, type SpatialScanResult } from './AppProvider';

interface ViewportProps {
  heightClass?: string;
}

export function HeroViewport3D({ heightClass = 'h-[420px] sm:h-[480px]' }: ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const {
    parts,
    lighting,
    terrainRing,
    selectedPartId,
    setSelectedPartId,
    registerCaptureFn,
    registerSpatialScanFn,
    spatialScanResult,
    clearSpatialScan,
    bridge,
    t,
  } = useApp();

  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [cameraAngleLabel, setCameraAngleLabel] = useState<string>('3D ISO 45°');

  const sceneRef = useRef<THREE.Scene | null>(null);
  const partsGroupRef = useRef<THREE.Group | null>(null);
  const raycastGroupRef = useRef<THREE.Group | null>(null);
  const baseplateRef = useRef<THREE.Mesh | null>(null);
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);
  const partsRef = useRef(parts);
  partsRef.current = parts;
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const beaconLightRef = useRef<THREE.PointLight | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sphericalRef = useRef({ theta: 0.72, phi: 0.98, radius: 22 });

  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) || parts[0],
    [parts, selectedPartId]
  );

  // Initialize Three.js WebGL scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090C12');
    scene.fog = new THREE.Fog('#090C12', 30, 85);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 200);
    cameraRef.current = camera;

    const updateCamera = () => {
      const { theta, phi, radius } = sphericalRef.current;
      const targetY = 3.2;
      camera.position.set(
        radius * Math.sin(phi) * Math.cos(theta),
        targetY + radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
      );
      camera.lookAt(0, targetY, 0);
    };
    updateCamera();

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Register real PNG viewport capture callback
    registerCaptureFn(() => {
      try {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    });

    // Studio Grid + Baseplate
    const baseGeo = new THREE.BoxGeometry(44, 0.6, 44);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#11151E',
      roughness: 0.78,
      metalness: 0.15,
    });
    const baseplate = new THREE.Mesh(baseGeo, baseMat);
    baseplate.position.set(0, -0.3, 0);
    baseplate.receiveShadow = true;
    baseplate.userData = { partName: 'Baseplate', partPath: 'game.Workspace.Baseplate' };
    baseplateRef.current = baseplate;
    scene.add(baseplate);

    const grid = new THREE.GridHelper(44, 22, '#2B3242', '#1B202C');
    grid.position.y = 0.02;
    scene.add(grid);

    // Sculpted Basalt Terrain Ring
    const terrainGeo = new THREE.TorusGeometry(9.6, 1.35, 14, 48);
    const terrainMat = new THREE.MeshStandardMaterial({
      color: '#232936',
      roughness: 0.92,
      metalness: 0.08,
      flatShading: true,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.rotation.x = Math.PI / 2;
    terrainMesh.scale.set(1, 1, 0.42);
    terrainMesh.position.y = 0.12;
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    terrainMeshRef.current = terrainMesh;
    scene.add(terrainMesh);

    // Lighting rig
    const hemi = new THREE.HemisphereLight('#DCE6FF', '#1C1E26', 0.85);
    hemiLightRef.current = hemi;
    scene.add(hemi);

    const dir = new THREE.DirectionalLight('#FFD2A6', 2.4);
    dir.position.set(16, 20, 12);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 65;
    const d = 18;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    dirLightRef.current = dir;
    scene.add(dir);

    const beaconLight = new THREE.PointLight('#FF4D2E', 14, 26, 1.6);
    beaconLight.position.set(0, 5.4, 0);
    beaconLightRef.current = beaconLight;
    scene.add(beaconLight);

    const partsGroup = new THREE.Group();
    partsGroupRef.current = partsGroup;
    scene.add(partsGroup);

    const raycastGroup = new THREE.Group();
    raycastGroupRef.current = raycastGroup;
    scene.add(raycastGroup);

    const clearRayMeshes = () => {
      while (raycastGroup.children.length > 0) {
        const obj = raycastGroup.children[0] as THREE.Mesh | THREE.Line;
        raycastGroup.remove(obj);
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose();
      }
    };

    registerSpatialScanFn((): SpatialScanResult | null => {
      clearRayMeshes();
      const targets: THREE.Object3D[] = [...partsGroup.children];
      if (terrainMeshRef.current && terrainMeshRef.current.visible) {
        targets.push(terrainMeshRef.current);
      }
      if (baseplateRef.current) {
        targets.push(baseplateRef.current);
      }
      const raycasterFn = new THREE.Raycaster();
      const gridOffsets = [-0.46, 0, 0.46];
      const hits: SpatialScanHit[] = [];
      let idx = 0;

      for (const ndcY of gridOffsets) {
        for (const ndcX of gridOffsets) {
          idx += 1;
          const ndc = new THREE.Vector2(ndcX, -ndcY);
          raycasterFn.setFromCamera(ndc, camera);
          const intersected = raycasterFn.intersectObjects(targets, false);
          const originPt = raycasterFn.ray.origin.clone().add(raycasterFn.ray.direction.clone().multiplyScalar(2.4));

          if (intersected.length > 0) {
            const first = intersected[0];
            const hitPt = first.point.clone();
            const isPrimary = Boolean(first.object.userData?.partId);
            const tName =
              (first.object.userData?.partName as string) ||
              (first.object === terrainMeshRef.current ? 'BasaltTerrainRing' : 'Baseplate');
            const tPath =
              (first.object.userData?.partPath as string) ||
              (first.object === terrainMeshRef.current
                ? 'game.Workspace.Terrain'
                : 'game.Workspace.RoSightObservatory');

            const lineColor = isPrimary ? '#10B981' : '#FF4D2E';
            const lineGeo = new THREE.BufferGeometry().setFromPoints([originPt, hitPt]);
            const lineMat = new THREE.LineBasicMaterial({ color: lineColor });
            raycastGroup.add(new THREE.Line(lineGeo, lineMat));

            const marker = new THREE.Mesh(
              new THREE.SphereGeometry(isPrimary ? 0.24 : 0.16, 12, 12),
              new THREE.MeshBasicMaterial({ color: lineColor })
            );
            marker.position.copy(hitPt);
            raycastGroup.add(marker);

            const proj = hitPt.clone().project(camera);
            hits.push({
              index: idx,
              targetName: tName,
              targetPath: tPath,
              position: [
                Math.round(hitPt.x * 100) / 100,
                Math.round(hitPt.y * 100) / 100,
                Math.round(hitPt.z * 100) / 100,
              ],
              distance: Math.round(first.distance * 10) / 10,
              screenX: Math.round(((proj.x + 1) * 0.5) * 1000) / 10,
              screenY: Math.round(((-proj.y + 1) * 0.5) * 1000) / 10,
              isPrimaryPart: isPrimary,
            });
          }
        }
      }

      renderer.render(scene, camera);
      return {
        timestamp: new Date().toLocaleTimeString(),
        raysCast: 9,
        hitCount: hits.length,
        visiblePartCount: partsRef.current.length,
        hits,
      };
    });

    // Pointer Orbit + Raycast selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let draggedDist = 0;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      draggedDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        draggedDist += Math.hypot(dx, dy);
        lastX = e.clientX;
        lastY = e.clientY;
        sphericalRef.current.theta -= dx * 0.008;
        sphericalRef.current.phi = Math.max(0.25, Math.min(1.42, sphericalRef.current.phi - dy * 0.008));
        updateCamera();
        const deg = Math.round(((sphericalRef.current.theta * 180) / Math.PI) % 360);
        setCameraAngleLabel(`ORBIT ${deg < 0 ? deg + 360 : deg}°`);
        return;
      }

      if (partsGroupRef.current) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(partsGroupRef.current.children, false);
        if (hits.length > 0) {
          const hitName = hits[0].object.userData?.partName as string | undefined;
          setHoveredName(hitName || null);
          renderer.domElement.style.cursor = 'pointer';
        } else {
          setHoveredName(null);
          renderer.domElement.style.cursor = 'grab';
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDragging && draggedDist < 6 && partsGroupRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(partsGroupRef.current.children, false);
        if (hits.length > 0 && hits[0].object.userData?.partId) {
          setSelectedPartId(String(hits[0].object.userData.partId));
        }
      }
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      sphericalRef.current.radius = Math.max(
        11,
        Math.min(36, sphericalRef.current.radius + e.deltaY * 0.015)
      );
      updateCamera();
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      if (partsGroupRef.current) {
        for (const child of partsGroupRef.current.children) {
          if (child.userData?.partId === 'beacon-core') {
            child.rotation.y = elapsed * 0.75;
            child.position.y = 5.4 + Math.sin(elapsed * 2.1) * 0.28;
            if (beaconLightRef.current) {
              beaconLightRef.current.position.y = child.position.y;
            }
          }
        }
      }
      if (!isDragging) {
        sphericalRef.current.theta += 0.0012;
        updateCamera();
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      registerCaptureFn(null);
      registerSpatialScanFn(null);
      clearRayMeshes();
      renderer.dispose();
    };
  }, [registerCaptureFn, registerSpatialScanFn, setSelectedPartId]);

  useEffect(() => {
    const raycastGroup = raycastGroupRef.current;
    if (!spatialScanResult && raycastGroup) {
      while (raycastGroup.children.length > 0) {
        const obj = raycastGroup.children[0] as THREE.Mesh | THREE.Line;
        raycastGroup.remove(obj);
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose();
      }
    }
  }, [spatialScanResult]);

  // Sync SceneParts into Three.js meshes
  useEffect(() => {
    const group = partsGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const obj = group.children[0] as THREE.Mesh;
      group.remove(obj);
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material?.dispose();
    }

    for (const part of parts) {
      const geo = new THREE.BoxGeometry(part.size[0], part.size[1], part.size[2]);
      const isSelected = part.id === selectedPartId;
      const isNeon = part.material === 'Neon';
      const isGlass = part.material === 'Glass';
      const isMetal = part.material === 'Metal';

      const mat = new THREE.MeshStandardMaterial({
        color: part.color,
        roughness: isMetal ? 0.28 : isGlass ? 0.15 : 0.65,
        metalness: isMetal ? 0.78 : isGlass ? 0.2 : 0.1,
        emissive: isNeon ? new THREE.Color(part.color) : isSelected ? new THREE.Color('#FF4D2E') : new THREE.Color('#000000'),
        emissiveIntensity: isNeon ? 0.85 : isSelected ? 0.18 : 0,
        transparent: isGlass,
        opacity: isGlass ? 0.86 : 1,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(part.position[0], part.position[1], part.position[2]);
      if (part.rotationDeg) {
        mesh.rotation.set(
          THREE.MathUtils.degToRad(part.rotationDeg[0]),
          THREE.MathUtils.degToRad(part.rotationDeg[1]),
          THREE.MathUtils.degToRad(part.rotationDeg[2])
        );
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { partId: part.id, partName: part.name, partPath: part.path };

      if (isSelected) {
        const edges = new THREE.EdgesGeometry(geo);
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: '#FF4D2E' })
        );
        mesh.add(line);
      }

      group.add(mesh);
    }
  }, [parts, selectedPartId]);

  // Sync Terrain Ring visibility
  useEffect(() => {
    if (terrainMeshRef.current) {
      terrainMeshRef.current.visible = terrainRing;
    }
  }, [terrainRing]);

  // Sync Lighting Preset
  useEffect(() => {
    const scene = sceneRef.current;
    const dir = dirLightRef.current;
    const hemi = hemiLightRef.current;
    if (!scene || !dir || !hemi) return;

    if (lighting === 'golden_hour') {
      scene.background = new THREE.Color('#0E1119');
      scene.fog = new THREE.Fog('#0E1119', 30, 82);
      dir.color.set('#FFB978');
      dir.intensity = 2.6;
      dir.position.set(18, 16, 12);
      hemi.color.set('#FFD8B8');
      hemi.groundColor.set('#181C26');
      hemi.intensity = 0.85;
    } else if (lighting === 'midnight_lab') {
      scene.background = new THREE.Color('#06080D');
      scene.fog = new THREE.Fog('#06080D', 24, 72);
      dir.color.set('#9CC2FF');
      dir.intensity = 1.25;
      dir.position.set(-14, 22, -10);
      hemi.color.set('#5C7AA8');
      hemi.groundColor.set('#0B0D14');
      hemi.intensity = 0.55;
    } else {
      scene.background = new THREE.Color('#182130');
      scene.fog = new THREE.Fog('#182130', 36, 92);
      dir.color.set('#FFFFFF');
      dir.intensity = 2.9;
      dir.position.set(12, 28, 16);
      hemi.color.set('#EEF3FF');
      hemi.groundColor.set('#283040');
      hemi.intensity = 1.1;
    }
  }, [lighting]);

  const resetOrbit = () => {
    sphericalRef.current = { theta: 0.72, phi: 0.98, radius: 22 };
    setCameraAngleLabel('3D ISO 45°');
  };

  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[#090C12] ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full" aria-label="Interactive 3D Roblox Studio Viewport" />

      {/* Top HUD Bar */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#08090C]/85 px-2.5 py-1.5 font-mono text-[11px] text-[#F4F5F7] backdrop-blur-sm">
          <span
            className={`h-2 w-2 rounded-full ${
              bridge.connected ? 'bg-[#10B981]' : 'bg-[#FF4D2E]'
            }`}
          />
          <span>{bridge.connected ? t.hero.liveMode : t.hero.sandboxMode}</span>
          <span className="text-white/30">|</span>
          <span className="text-white/70">{cameraAngleLabel}</span>
          {spatialScanResult && (
            <>
              <span className="text-white/30">|</span>
              <span className="text-[#10B981]">
                RAYCAST {spatialScanResult.hitCount}/{spatialScanResult.raysCast} HITS
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {spatialScanResult && (
            <button
              type="button"
              onClick={clearSpatialScan}
              className="pointer-events-auto rounded-md border border-[#10B981]/50 bg-[#08090C]/90 px-2.5 py-1.5 font-mono text-[11px] text-[#10B981] hover:border-[#10B981]"
            >
              Clear Rays
            </button>
          )}
          <button
            type="button"
            onClick={resetOrbit}
            className="pointer-events-auto flex items-center gap-1.5 rounded-md border border-white/12 bg-[#08090C]/85 px-2.5 py-1.5 font-mono text-[11px] text-[#F4F5F7] transition-colors duration-100 hover:border-[#FF4D2E]/60"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Cam</span>
          </button>
        </div>
      </div>

      {/* Live 2D Raycast Reticle Pins Overlay */}
      {spatialScanResult && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-label="Spatial Raycast Reticle Overlay">
          {spatialScanResult.hits.map((hit) => (
            <div
              key={hit.index}
              style={{ left: `${hit.screenX}%`, top: `${hit.screenY}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <div
                className={`h-4 w-4 rounded-full border-2 ${
                  hit.isPrimaryPart
                    ? 'border-[#10B981] bg-[#10B981]/25'
                    : 'border-[#FF4D2E] bg-[#FF4D2E]/20'
                }`}
              />
              <span className="mt-0.5 block whitespace-nowrap rounded bg-[#08090C]/85 px-1 py-0.5 font-mono text-[9px] text-[#F4F5F7]">
                #{hit.index} {hit.targetName}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Telemetry Strip */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="rounded-md border border-white/10 bg-[#08090C]/85 px-3 py-2 font-mono text-[11px] text-[#F4F5F7] backdrop-blur-sm">
          <div className="flex items-center gap-1.5 text-[#FF4D2E]">
            <Crosshair className="h-3.5 w-3.5" />
            <span>{hoveredName ? `HOVER: ${hoveredName}` : `SELECTED: ${selectedPart?.name || 'BeaconCore'}`}</span>
          </div>
          {selectedPart && (
            <div className="mt-1 text-white/70">
              CFrame({selectedPart.position.join(', ')}) | Size({selectedPart.size.join(', ')})
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 rounded-md border border-white/10 bg-[#08090C]/85 px-2.5 py-1.5 text-[11px] text-white/75 backdrop-blur-sm">
          <Camera className="h-3.5 w-3.5 text-[#10B981]" />
          <span>{t.hero.viewportHint}</span>
        </div>
      </div>
    </div>
  );
}
