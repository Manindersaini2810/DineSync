import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCcw } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

function canUseWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

const STATUS_COLOR = {
  Occupied: 0xc6f432,
  Reserved: 0xf59e0b,
  Available: 0x6b7280, // brighter open tables so they read clearly on the dark floor
};

function createTableLabelSprite(text, status) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dark pill backing for crisp contrast above any table color
  ctx.fillStyle = "rgba(11, 11, 12, 0.88)";
  ctx.strokeStyle =
    status === "Occupied"
      ? "#C6F432"
      : status === "Reserved"
        ? "#F59E0B"
        : "#71717A";
  ctx.lineWidth = 3;

  const r = 10;
  const x = 12;
  const y = 6;
  const w = 104;
  const h = 36;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 20px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.95, 0.36, 1);
  return { sprite, texture, material };
}

/**
 * Three.js isometric dining floor view.
 * Supports `embedded` mode inside the unified Dining floor card.
 * Disposes all geometries, materials, textures, renderer, and listeners on unmount.
 */
export function FloorView3D({
  tables = [],
  selectedTable = null,
  onSelectTable,
  embedded = false,
}) {
  const containerRef = useRef(null);
  const selectCallbackRef = useRef(onSelectTable);
  const selectedRef = useRef(selectedTable);
  const tableMeshesRef = useRef([]);
  const renderOnceRef = useRef(null);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [hovered, setHovered] = useState(null);
  const [resetTick, setResetTick] = useState(0);
  const prefersReduced = usePrefersReducedMotion();

  useEffect(() => {
    selectCallbackRef.current = onSelectTable;
  }, [onSelectTable]);

  useEffect(() => {
    selectedRef.current = selectedTable;
    tableMeshesRef.current.forEach(({ mesh, baseColor, tableNumber }) => {
      if (tableNumber === selectedTable) {
        mesh.material.color.setHex(0xffffff);
        mesh.material.emissive.setHex(0x323238);
      } else {
        mesh.material.color.setHex(baseColor);
        mesh.material.emissive.setHex(0x000000);
      }
    });
    renderOnceRef.current?.();
  }, [selectedTable]);

  useEffect(() => {
    if (!canUseWebGL()) {
      setWebglAvailable(false);
      return undefined;
    }

    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 320;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setWebglAvailable(false);
      return undefined;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x0b0b0c, 1);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Closer camera framing the full floor generously
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const defaultPos = new THREE.Vector3(1.05, 5.9, 7.8);
    camera.position.copy(defaultPos);
    camera.lookAt(1.05, 0.22, 0.55);

    // Brighter flat architectural lighting so open tables and chairs pop cleanly
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(5, 11, 9);
    scene.add(dirLight);
    const rimLight = new THREE.DirectionalLight(0xd4d4d8, 0.35);
    rimLight.position.set(-6, 5, -4);
    scene.add(rimLight);

    // Floor slab + grid
    const floorGeo = new THREE.BoxGeometry(11.6, 0.12, 7.8);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x171719,
      roughness: 0.92,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(1.05, -0.06, 0.5);
    scene.add(floor);

    const grid = new THREE.GridHelper(11.2, 12, 0x2c2c31, 0x222226);
    grid.position.set(1.05, 0.01, 0.5);
    scene.add(grid);

    const geometries = [floorGeo];
    const materials = [floorMat];
    const textures = [];
    const interactives = [];
    tableMeshesRef.current = [];

    // Distinct visible chairs (seat cushion + backrest)
    const seatGeo = new THREE.BoxGeometry(0.28, 0.1, 0.28);
    const backGeo = new THREE.BoxGeometry(0.28, 0.28, 0.06);
    const legGeo = new THREE.BoxGeometry(0.14, 0.44, 0.14);
    const chairMat = new THREE.MeshStandardMaterial({
      color: 0x4b515c,
      roughness: 0.72,
      metalness: 0.1,
    });
    const legMat = new THREE.MeshStandardMaterial({
      color: 0x2c2c32,
      roughness: 0.85,
    });
    geometries.push(seatGeo, backGeo, legGeo);
    materials.push(chairMat, legMat);

    tables.forEach((t) => {
      const topW = t.seats >= 6 ? 1.48 : t.seats === 2 ? 0.88 : 1.1;
      const topD = 0.84;
      const topGeo = new THREE.BoxGeometry(topW, 0.14, topD);
      const baseColor = STATUS_COLOR[t.status] ?? 0x6b7280;
      const topMat = new THREE.MeshStandardMaterial({
        color: t.number === selectedRef.current ? 0xffffff : baseColor,
        roughness: 0.55,
        metalness: 0.08,
      });

      const group = new THREE.Group();
      group.position.set(t.x, 0, t.z);

      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.y = 0.22;
      group.add(leg);

      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.position.y = 0.5;
      topMesh.userData = { tableNumber: t.number, tableData: t };
      group.add(topMesh);

      // Visible chairs oriented toward the table
      const offsets =
        t.seats >= 6
          ? [
              [-0.46, -0.62, -1],
              [0, -0.62, -1],
              [0.46, -0.62, -1],
              [-0.46, 0.62, 1],
              [0, 0.62, 1],
              [0.46, 0.62, 1],
            ]
          : t.seats === 2
            ? [
                [0, -0.6, -1],
                [0, 0.6, 1],
              ]
            : [
                [-0.31, -0.6, -1],
                [0.31, -0.6, -1],
                [-0.31, 0.6, 1],
                [0.31, 0.6, 1],
              ];

      offsets.forEach(([cx, cz, side]) => {
        const chair = new THREE.Group();
        chair.position.set(cx, 0, cz);

        const seat = new THREE.Mesh(seatGeo, chairMat);
        seat.position.y = 0.25;
        chair.add(seat);

        const back = new THREE.Mesh(backGeo, chairMat);
        back.position.set(0, 0.41, side * 0.12);
        chair.add(back);

        group.add(chair);
      });

      // Crisp floating table number label
      const label = createTableLabelSprite(t.number, t.status);
      if (label) {
        label.sprite.position.set(0, 0.88, 0);
        group.add(label.sprite);
        textures.push(label.texture);
        materials.push(label.material);
      }

      scene.add(group);
      geometries.push(topGeo);
      materials.push(topMat);
      interactives.push(topMesh);
      tableMeshesRef.current.push({
        mesh: topMesh,
        baseColor,
        tableNumber: t.number,
      });
    });

    // Raycasting for hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const updatePointer = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handleMove = (event) => {
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactives, false);
      if (hits.length > 0) {
        setHovered(hits[0].object.userData.tableData);
        renderer.domElement.style.cursor = "pointer";
      } else {
        setHovered(null);
        renderer.domElement.style.cursor = "default";
      }
    };

    const handleClick = (event) => {
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactives, false);
      if (hits.length > 0) {
        const num = hits[0].object.userData.tableNumber;
        selectCallbackRef.current?.(selectedRef.current === num ? null : num);
      }
    };

    renderer.domElement.addEventListener("pointermove", handleMove);
    renderer.domElement.addEventListener("click", handleClick);

    let frameId = 0;
    const clock = new THREE.Clock();

    const renderNow = () => {
      renderer.render(scene, camera);
    };
    renderOnceRef.current = renderNow;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          renderNow();
        }
      }
    });
    resizeObserver.observe(container);

    const renderLoop = () => {
      const t = clock.getElapsedTime();
      if (!prefersReduced) {
        camera.position.x = defaultPos.x + Math.sin(t * 0.22) * 0.55;
        camera.lookAt(1.05, 0.22, 0.55);
      }
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      window.cancelAnimationFrame(frameId);
      renderOnceRef.current = null;
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointermove", handleMove);
      renderer.domElement.removeEventListener("click", handleClick);
      textures.forEach((tx) => tx.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      tableMeshesRef.current = [];
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [tables, prefersReduced, resetTick]);

  const body = (
    <div className="relative flex flex-col">
      <div className="flex items-center justify-between gap-2 px-4 py-2 text-[11px] text-[#A1A1AA] border-b border-[#303034]/60 sm:px-5">
        <span>
          {hovered
            ? `${hovered.number} · ${hovered.status} · ${hovered.guests}/${hovered.seats} guests`
            : selectedTable
              ? `Filtering orders by ${selectedTable}`
              : "Click any 3D table to filter recent orders"}
        </span>
        {webglAvailable && (
          <button
            type="button"
            onClick={() => {
              onSelectTable?.(null);
              setResetTick((n) => n + 1);
            }}
            aria-label="Reset 3D view"
            title="Reset view"
            className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-[#303034] text-[#A1A1AA] hover:bg-[#202023] hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </div>

      {webglAvailable ? (
        <div
          ref={containerRef}
          className="h-[310px] w-full bg-[#0B0B0C]"
        />
      ) : (
        <div className="flex h-[310px] flex-col items-center justify-center bg-[#0B0B0C] p-6 text-center">
          <p className="text-xs font-medium text-white">
            3D view unavailable on this device
          </p>
          <p className="mt-1 text-[11px] text-[#A1A1AA]">
            WebGL is disabled or unsupported. Switch back to Plan view to filter tables.
          </p>
        </div>
      )}
    </div>
  );

  if (embedded) return body;

  return (
    <Card aria-label="3D dining floor view" className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-[#303034] px-4 py-3 sm:px-5">
        <CardTitle>Dining floor (3D)</CardTitle>
      </CardHeader>
      {body}
    </Card>
  );
}

export default FloorView3D;
