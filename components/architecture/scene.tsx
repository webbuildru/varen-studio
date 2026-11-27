"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import * as THREE from "three";
import {
  daylight,
  type Model,
  type Part,
  type Settings,
  type Shape,
  type Vector,
} from "@/lib/architecture";

const textured = new Set([
  "ash",
  "oak",
  "larch",
  "travertine",
  "stone",
  "concrete",
  "linen",
  "metal",
]);
const SurfaceMaps = createContext<Record<string, THREE.Texture>>({});
const explode: Record<string, number> = {
  slab: 0.15,
  wall: 0.79,
  frame: 0.89,
  glazing: 0.89,
  cladding: 0.83,
  furniture: 0.66,
  stair: 0.1,
  roof: 2.0,
  fixture: 0.71,
  deck: 0.1,
  landscape: 0,
};
const isStructural = (part: Part) => part.category !== "landscape";

function createGeometry(shape: Shape, size: Part["size"]) {
  if (shape === "box") return new THREE.BoxGeometry();
  if (shape === "cylinder") return new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
  if (shape === "cone") return new THREE.CylinderGeometry(0.06, 0.5, 1, 11);
  if (shape === "organic") return new THREE.IcosahedronGeometry(0.5, 2);
  const [w, h, d] = size;
  const outline = new THREE.Shape();
  outline.moveTo(-w / 2, 0);
  outline.lineTo(0, h);
  outline.lineTo(w / 2, 0);
  if (shape === "gable") {
    outline.lineTo(w / 2 - 0.14, -0.12);
    outline.lineTo(0, h - 0.2);
    outline.lineTo(-w / 2 + 0.14, -0.12);
  }
  outline.closePath();
  return new THREE.ExtrudeGeometry(outline, {
    depth: d,
    bevelEnabled: false,
  }).translate(0, 0, -d / 2);
}

function Geometry({
  model,
  settings,
  reduced,
}: {
  model: Model;
  settings: Settings;
  reduced: boolean;
}) {
  const groups = useMemo(() => {
    const buckets = new Map<string, Part[]>();
    for (const part of model.parts) {
      const size =
        part.shape === "gable" || part.shape === "triangle"
          ? part.size.join(",")
          : "";
      const key = [
        part.shape,
        part.material,
        part.category,
        part.level,
        size,
      ].join("/");
      const bucket = buckets.get(key) ?? [];
      bucket.push(part);
      buckets.set(key, bucket);
    }
    return [...buckets.entries()];
  }, [model]);
  const sectionPlane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 0, -1), settings.cut),
    [settings.cut],
  );
  return (
    <group>
      {groups.map(([key, parts]) => (
        <Assembly
          key={key}
          parts={parts}
          model={model}
          settings={settings}
          sectionPlane={sectionPlane}
          reduced={reduced}
        />
      ))}
      {settings.mode === "Section View" && (
        <SectionFaces model={model} cut={settings.cut} roof={settings.roof} />
      )}
    </group>
  );
}

function Assembly({
  parts,
  model,
  settings,
  sectionPlane,
  reduced,
}: {
  parts: Part[];
  model: Model;
  settings: Settings;
  sectionPlane: THREE.Plane;
  reduced: boolean;
}) {
  const first = parts[0];
  const [color, roughness] = model.palette[first.material];
  const shape = first.shape;
  const geometricSize = useMemo(() => first.size, [first]);
  const geometry = useMemo(
    () => createGeometry(shape, geometricSize),
    [shape, geometricSize],
  );
  const ref = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const glass = first.material === "glass",
    lit = first.material === "light";
  const muted =
    settings.mode === "Material View" &&
    Boolean(settings.material) &&
    settings.material !== first.material;
  const selected =
    settings.mode === "Material View" && settings.material === first.material;
  const isRoof = first.category === "roof";
  const offset =
    settings.mode === "Exploded View" && first.level >= 0
      ? (explode[first.category] ?? 0.5) + first.level * 1.93
      : 0;
  const visible =
    (!isRoof || settings.roof) &&
    (settings.mode !== "Floor View" ||
      first.level === settings.floor ||
      first.level === -1) &&
    (settings.mode !== "Interior" || first.category !== "landscape");
  const maps = useContext(SurfaceMaps);
  const split = settings.mode === "Section View" && isStructural(first);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      dummy.position.set(...part.position);
      dummy.rotation.y = part.rotation;
      if (shape === "gable" || shape === "triangle") dummy.scale.setScalar(1);
      else dummy.scale.set(...part.size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (
        part.category === "cladding" ||
        part.category === "deck" ||
        part.category === "landscape"
      ) {
        const shift = 1 + Math.sin(i * 343.8) * 0.09;
        mesh.setColorAt(i, new THREE.Color(shift, shift, shift));
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [parts, shape]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    if (reduced || Math.abs(mesh.position.y - offset) < 0.005)
      mesh.position.y = offset;
    else {
      mesh.position.y = THREE.MathUtils.damp(mesh.position.y, offset, 8, delta);
      invalidate();
    }
  });
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, undefined, parts.length]}
      visible={visible}
      castShadow={!glass}
      receiveShadow={!glass}
    >
      <meshStandardMaterial
        color={muted ? "#ada799" : color}
        emissive={
          lit ? "#ffb568" : selected ? color : glass ? "#ffac63" : "#000000"
        }
        emissiveIntensity={
          lit
            ? daylight[settings.time].lamps * 0.54
            : selected
              ? 0.25
              : glass && daylight[settings.time].lamps > 2
                ? 0.15
                : 0
        }
        roughness={roughness}
        metalness={
          glass
            ? 0.25
            : first.material === "metal"
              ? 0.57
              : first.material === "water"
                ? 0.4
                : 0.03
        }
        bumpMap={maps[first.material]}
        bumpScale={textured.has(first.material) ? 0.06 : 0}
        wireframe={settings.mode === "Wireframe"}
        transparent={glass || muted}
        opacity={
          muted ? 0.24 : glass && settings.mode !== "Wireframe" ? 0.32 : 1
        }
        depthWrite={!glass && !muted}
        side={split ? THREE.DoubleSide : THREE.FrontSide}
        clippingPlanes={split ? [sectionPlane] : []}
        clipShadows={split}
      />
    </instancedMesh>
  );
}

function SectionFaces({
  model,
  cut,
  roof,
}: {
  model: Model;
  cut: number;
  roof: boolean;
}) {
  return (
    <group>
      {model.parts
        .filter(
          (part) =>
            ["wall", "slab", "roof"].includes(part.category) &&
            (roof || part.category !== "roof") &&
            part.shape === "box" &&
            !part.rotation &&
            Math.abs(part.position[2] - cut) < part.size[2] / 2,
        )
        .map((p, i) => (
          <mesh key={i} position={[p.position[0], p.position[1], cut - 0.002]}>
            <planeGeometry args={[p.size[0], p.size[1]]} />
            <meshBasicMaterial color="#79654c" side={THREE.DoubleSide} />
          </mesh>
        ))}
    </group>
  );
}

function Ground({ model, settings }: { model: Model; settings: Settings }) {
  const geometry = useMemo(() => {
    const span = model.extent * 3;
    const terrain = new THREE.PlaneGeometry(span, span, 46, 46).rotateX(
      -Math.PI / 2,
    );
    const positions = terrain.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        z = positions.getZ(i);
      const r = THREE.MathUtils.clamp(
        Math.max(Math.abs(x) - model.extent * 0.52, Math.abs(z) - 7) / 8,
        0,
        1,
      );
      let y =
        -0.36 +
        r *
          (0.29 * Math.sin(x * 0.42) * Math.cos(z * 0.26) +
            0.19 * Math.sin(z * 0.57 + x * 0.17));
      if (model.scene === "fjord" && z > 6.5)
        y -= Math.min(2.3, (z - 6.5) * 0.4);
      if (model.scene === "ridge") y -= r * Math.max(0, Math.min(3, z * 0.12));
      if (model.scene === "dune")
        y += r * (0.85 * Math.sin(z * 0.15 + x * 0.04) ** 2 - 0.2);
      positions.setY(i, y);
    }
    terrain.computeVertexNormals();
    return terrain;
  }, [model]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const terrain =
    model.scene === "dune" || model.scene === "gallery"
      ? "#a39881"
      : model.scene === "forest"
        ? "#75785c"
        : "#87836b";
  return (
    <group visible={settings.mode !== "Interior"}>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial color={terrain} roughness={0.95} />
      </mesh>
      {["fjord", "dune"].includes(model.scene) && (
        <mesh
          position={[
            0,
            -0.63,
            model.scene === "fjord" ? model.extent * 1.1 : model.extent * 1.45,
          ]}
          rotation-x={-Math.PI / 2}
          receiveShadow
        >
          <planeGeometry args={[model.extent * 3.2, model.extent * 1.6]} />
          <meshStandardMaterial
            color="#6a8a8a"
            metalness={0.36}
            roughness={0.36}
          />
        </mesh>
      )}
    </group>
  );
}

function Lighting({
  model,
  settings,
  reduced,
}: {
  model: Model;
  settings: Settings;
  reduced: boolean;
}) {
  const state = daylight[settings.time];
  const sun = useRef<THREE.DirectionalLight>(null);
  const ambient = useRef<THREE.HemisphereLight>(null);
  const [sky] = useState(() => new THREE.Color(daylight.Daylight.sky));
  const fog = useRef<THREE.Fog>(null);
  const invalidate = useThree((s) => s.invalidate);
  const targets = useMemo(
    () => ({
      source: new THREE.Vector3(...state.sun),
      shade: new THREE.Color(state.color),
      sky: new THREE.Color(state.sky),
      ground: new THREE.Color(state.ground),
    }),
    [state],
  );
  useFrame((_, delta) => {
    const d = sun.current,
      h = ambient.current;
    if (!d || !h) return;
    const t = reduced ? 1 : 1 - Math.exp(-delta * 7);
    d.position.lerp(targets.source, t);
    d.color.lerp(targets.shade, t);
    d.intensity = THREE.MathUtils.lerp(d.intensity, state.power, t);
    h.intensity = THREE.MathUtils.lerp(h.intensity, state.ambient, t);
    h.color.lerp(targets.sky, t);
    h.groundColor.lerp(targets.ground, t);
    sky.lerp(targets.sky, t);
    fog.current?.color.copy(sky);
    if (
      !reduced &&
      (d.position.distanceTo(targets.source) > 0.015 ||
        Math.abs(h.intensity - state.ambient) > 0.006)
    )
      invalidate();
  });
  const fixtures = useMemo(
    () => model.parts.filter((x) => x.material === "light").slice(0, 8),
    [model],
  );
  const mobile = useThree((s) => s.size.width < 700);
  return (
    <>
      <primitive object={sky} attach="background" />
      <fog
        ref={fog}
        attach="fog"
        args={[daylight.Daylight.sky, model.extent * 1.9, model.extent * 3.3]}
      />
      <hemisphereLight
        ref={ambient}
        args={[
          daylight.Daylight.sky,
          daylight.Daylight.ground,
          daylight.Daylight.ambient,
        ]}
      />
      <directionalLight
        ref={sun}
        position={daylight.Daylight.sun}
        intensity={daylight.Daylight.power}
        castShadow
        shadow-mapSize={[mobile ? 1024 : 2048, mobile ? 1024 : 2048]}
        shadow-camera-left={-model.extent}
        shadow-camera-right={model.extent}
        shadow-camera-top={model.extent}
        shadow-camera-bottom={-model.extent}
        shadow-camera-near={0.4}
        shadow-camera-far={model.extent * 4}
        shadow-normalBias={0.028}
        shadow-bias={-0.00014}
        shadow-radius={2.5}
      />
      {fixtures.map((f, i) => (
        <pointLight
          key={i}
          position={[f.position[0], f.position[1] - 0.19, f.position[2]]}
          intensity={state.lamps * 12}
          color="#ffbb73"
          distance={7.9}
          decay={2}
          visible={settings.mode !== "Floor View" || f.level === settings.floor}
        />
      ))}
    </>
  );
}

type ZoomControl = RefObject<((factor: number) => void) | null>;

function Camera({
  model,
  settings,
  reduced,
  zoomControlRef,
}: {
  model: Model;
  settings: Settings;
  reduced: boolean;
  zoomControlRef: ZoomControl;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, invalidate, gl } = useThree();
  const moving = useRef(false);
  const last = useRef("");
  const interior =
    settings.mode === "Interior" || settings.angle === "Interior";
  const signature = [
    settings.angle,
    interior,
    settings.room,
    settings.reset,
    settings.mode === "Floor View" ? settings.floor : "",
    settings.mode === "Exploded View",
  ].join("/");
  const destination = useMemo(() => {
    const e = model.extent,
      h = model.height,
      room = model.rooms[settings.room] ?? model.rooms[0];
    const target = new THREE.Vector3(0, h * 0.36, 0);
    const perspective: Record<string, Vector> = {
      "northwood-house": [0.3, 6.4, 20],
      "norr-boutique-hotel": [15, 15, 32],
    };
    const positions: Record<Settings["angle"], Vector> = {
      Perspective: perspective[model.slug] ?? [e * 0.89, h * 0.95, e * 1.13],
      Front: [0, h * 0.45, e * 1.55],
      Rear: [0, h * 0.45, -e * 1.55],
      Left: [-e * 1.42, h * 0.43, 0],
      Right: [e * 1.42, h * 0.43, 0],
      Top: [0.01, e * 1.64, 0.02],
      Isometric: [e, e * 0.92, e],
      Interior: room.eye,
    };
    if (interior)
      return {
        position: new THREE.Vector3(...room.eye),
        target: new THREE.Vector3(...room.target),
      };
    if (settings.mode === "Floor View")
      target.y = settings.floor === 0 ? 0.5 : 3.5;
    if (settings.mode === "Exploded View") target.y = h * 0.66;
    const position = new THREE.Vector3(...positions[settings.angle]);
    if (settings.mode === "Exploded View") position.y += h * 0.32;
    return { position, target };
  }, [model, settings, interior]);
  useLayoutEffect(() => {
    if (last.current === signature) return;
    if (!last.current || reduced) {
      camera.position.copy(destination.position);
      controls.current?.target.copy(destination.target);
      camera.lookAt(destination.target);
      controls.current?.update();
    } else moving.current = true;
    last.current = signature;
    invalidate();
  }, [signature, destination, camera, invalidate, reduced]);
  useFrame((_, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    if (moving.current) {
      const t = 1 - Math.exp(-delta * 9);
      camera.position.lerp(destination.position, t);
      orbit.target.lerp(destination.target, t);
      orbit.update();
      if (
        camera.position.distanceTo(destination.position) < 0.018 &&
        orbit.target.distanceTo(destination.target) < 0.018
      )
        moving.current = false;
      invalidate();
    }
    if (settings.turn && !reduced && !interior) invalidate();
  });
  const zoom = useCallback(
    (factor: number) => {
      const orbit = controls.current;
      if (!orbit) return;
      moving.current = false;
      const offset = camera.position.clone().sub(orbit.target);
      const distance = THREE.MathUtils.clamp(
        offset.length() * factor,
        orbit.minDistance,
        orbit.maxDistance,
      );
      camera.position.copy(orbit.target).add(offset.setLength(distance));
      orbit.update();
      invalidate();
    },
    [camera, invalidate],
  );

  useLayoutEffect(() => {
    zoomControlRef.current = zoom;
    return () => {
      zoomControlRef.current = null;
    };
  }, [zoom, zoomControlRef]);

  useEffect(() => {
    const element = gl.domElement;
    element.setAttribute("tabindex", "0");
    element.setAttribute(
      "aria-label",
      "Камера 3D. Стрелки вращают модель, Shift со стрелками смещает камеру, плюс и минус меняют масштаб.",
    );
    const keyboard = (event: KeyboardEvent) => {
      const orbit = controls.current;
      if (
        !orbit ||
        ![
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "=",
          "-",
        ].includes(event.key)
      )
        return;
      event.preventDefault();
      if (event.key === "+" || event.key === "=" || event.key === "-") {
        zoom(event.key === "-" ? 1.13 : 0.885);
        return;
      }
      moving.current = false;
      const offset = camera.position.clone().sub(orbit.target);
      const direction =
        event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 1;
      if (event.shiftKey) {
        const horizontal =
          event.key === "ArrowLeft" || event.key === "ArrowRight";
        const shift = new THREE.Vector3(
          horizontal ? direction : 0,
          horizontal ? 0 : direction,
          0,
        )
          .applyQuaternion(camera.quaternion)
          .multiplyScalar(Math.max(0.1, offset.length() / 23));
        camera.position.add(shift);
        orbit.target.add(shift);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        orbit.setAzimuthalAngle(orbit.getAzimuthalAngle() + direction * 0.16);
      } else {
        orbit.setPolarAngle(
          THREE.MathUtils.clamp(
            orbit.getPolarAngle() - direction * 0.14,
            orbit.minPolarAngle,
            orbit.maxPolarAngle,
          ),
        );
      }
      orbit.update();
      invalidate();
    };
    element.addEventListener("keydown", keyboard);
    return () => element.removeEventListener("keydown", keyboard);
  }, [camera, gl, invalidate, zoom]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping={!reduced}
      autoRotate={settings.turn && !reduced && !interior}
      autoRotateSpeed={0.6}
      minDistance={interior ? 0.45 : 2.4}
      maxDistance={model.extent * 2.9}
      maxPolarAngle={interior ? Math.PI - 0.05 : Math.PI * 0.51}
      minPolarAngle={0.003}
      keyPanSpeed={10}
      onStart={() => {
        moving.current = false;
      }}
    />
  );
}

function ContextEvents({
  onFail,
  onReady,
  active,
}: {
  onFail: () => void;
  onReady: () => void;
  active: boolean;
}) {
  const { gl, invalidate, setFrameloop } = useThree();
  useEffect(() => {
    const element = gl.domElement;
    const loss = (event: Event) => {
      event.preventDefault();
      onFail();
    };
    element.addEventListener("webglcontextlost", loss);
    onReady();
    return () => element.removeEventListener("webglcontextlost", loss);
  }, [gl, onFail, onReady]);
  useEffect(() => {
    const visibility = () => {
      setFrameloop(active && !document.hidden ? "demand" : "never");
      if (active && !document.hidden) invalidate();
    };
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [active, setFrameloop, invalidate]);
  return null;
}

function Textures({ model, children }: { model: Model; children: ReactNode }) {
  const invalidate = useThree((s) => s.invalidate);
  const anisotropy = useThree((s) =>
    Math.min(8, s.gl.capabilities.getMaxAnisotropy()),
  );
  const [surfaces, setSurfaces] = useState<Record<string, THREE.Texture>>({});
  useEffect(() => {
    const maps: Record<string, THREE.Texture> = {};
    const loader = new THREE.TextureLoader();
    let stopped = false;
    for (const id of new Set(
      model.parts.map((part) => part.material).filter((id) => textured.has(id)),
    ))
      loader.load(
        `/images/materials/${id}-bump.webp`,
        (texture) => {
          if (stopped) {
            texture.dispose();
            return;
          }
          texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
          texture.anisotropy = anisotropy;
          maps[id] = texture;
          setSurfaces({ ...maps });
          invalidate();
        },
        undefined,
        () => {},
      );
    return () => {
      stopped = true;
      Object.values(maps).forEach((texture) => texture.dispose());
    };
  }, [model, invalidate, anisotropy]);
  return (
    <SurfaceMaps.Provider value={surfaces}>{children}</SurfaceMaps.Provider>
  );
}

export default function ArchitectureScene({
  model,
  settings,
  reduced,
  active,
  onFail,
  onReady,
  onSelect,
  selected,
  zoomControlRef,
}: {
  model: Model;
  settings: Settings;
  reduced: boolean;
  active: boolean;
  onFail: () => void;
  onReady: () => void;
  onSelect: (index: number) => void;
  selected: number | null;
  zoomControlRef: ZoomControl;
}) {
  const region = useRef<HTMLDivElement>(null);
  const [dpr, setDpr] = useState(1);
  useLayoutEffect(() => {
    const element = region.current;
    if (!element) return;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const update = () => {
      const { clientWidth, clientHeight } = element;
      if (!clientWidth || !clientHeight) return;
      const budget = touch ? 1_800_000 : 3_300_000;
      const limit = Math.sqrt(budget / (clientWidth * clientHeight));
      const requested = Math.max(1.6, window.devicePixelRatio || 1);
      setDpr(Math.max(1, Math.min(touch ? 3 : 2.5, requested, limit)));
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <div className="webgl-stage" ref={region}>
      <Canvas
        shadows
        dpr={settings.turn && !reduced ? Math.min(dpr, 1.25) : dpr}
        frameloop="demand"
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          localClippingEnabled: true,
        }}
        camera={{
          fov: 46,
          near: 0.06,
          far: model.extent * 6,
          position: [model.extent, model.height, model.extent],
        }}
        aria-label="Интерактивная модель. Настройки камеры расположены под ней."
      >
        <ContextEvents onReady={onReady} onFail={onFail} active={active} />
        <Lighting model={model} settings={settings} reduced={reduced} />
        <Ground model={model} settings={settings} />
        <Textures model={model}>
          <Geometry model={model} settings={settings} reduced={reduced} />
        </Textures>
        <Camera
          model={model}
          settings={settings}
          reduced={reduced}
          zoomControlRef={zoomControlRef}
        />
        {settings.pins &&
          settings.mode !== "Exploded View" &&
          model.hotspots.map((pin, index) => {
            if (
              (settings.mode === "Floor View" &&
                pin.level !== settings.floor) ||
              (settings.mode === "Section View" &&
                pin.position[2] > settings.cut)
            )
              return null;
            if (!settings.roof && pin.roof) return null;
            return (
              <Html
                key={pin.name}
                position={pin.position}
                center
                zIndexRange={[8, 1]}
              >
                <button
                  className="scene-pin"
                  type="button"
                  aria-label={`${index + 1}. ${pin.name}`}
                  aria-pressed={selected === index}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => onSelect(index)}
                >
                  {index + 1}
                </button>
              </Html>
            );
          })}
      </Canvas>
    </div>
  );
}
