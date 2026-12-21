"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildPack, packShape } from "./packGeometry";

// The pack in 3D, standing on its shadow and reflection. The canvas is
// see-through, over the white of the gallery's stage. There are no controls: the pack turns
// smoothly from side to side by itself and leans a little toward the pointer. Reduced motion gets
// it still.

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vHeight;
  void main() {
    vUv = uv;
    vHeight = position.y;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -view.xyz;
    gl_Position = projectionMatrix * view;
  }
`;

// The photograph already carries its own lighting, so the studio light here
// only models the form: a key light from the upper left, shade toward the
// edges, a gloss and a cool rim. uReflect > 0 draws the fading mirror image.
const fragmentShader = `
  uniform sampler2D map;
  uniform float uReflect;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vHeight;
  void main() {
    vec4 tex = texture2D(map, vUv);
    if (tex.a < 0.5) discard;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vView);
    if (dot(n, v) < 0.0) n = -n;
    vec3 key = normalize(vec3(-0.55, 0.6, 0.6));
    float diffuse = max(dot(n, key), 0.0);
    float edge = pow(1.0 - max(dot(n, v), 0.0), 2.0);
    float gloss = pow(max(dot(reflect(-key, n), v), 0.0), 24.0);
    float strip = pow(max(dot(n, normalize(vec3(0.75, 0.1, 0.66))), 0.0), 60.0);
    vec3 color = tex.rgb * (0.8 + 0.27 * diffuse);
    color *= 1.0 - edge * 0.34;
    color += vec3(1.0) * (gloss * 0.2 + strip * 0.12);
    color += vec3(1.0) * edge * 0.12;
    color *= mix(0.9, 1.0, smoothstep(0.0, 0.22, abs(vHeight)));
    float alpha = 1.0;
    if (uReflect > 0.0) alpha = uReflect * (1.0 - smoothstep(0.0, 0.42, vHeight));
    gl_FragColor = vec4(color, alpha);
  }
`;

// A soft round shadow, drawn once on a small canvas.
function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(14,14,20,0.55)");
  g.addColorStop(0.5, "rgba(14,14,20,0.24)");
  g.addColorStop(1, "rgba(14,14,20,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

const dispose = (object) =>
  object.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });

export default function PackScene({ src, label, onError }) {
  const holder = useRef(null);
  const [ready, setReady] = useState(false);
  const fail = useRef(onError);
  useEffect(() => {
    fail.current = onError;
  }, [onError]);

  useEffect(() => {
    const host = holder.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      fail.current?.();
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(renderer.domElement);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
    const target = new THREE.Vector3(0, 0.92, 0);
    const elevation = THREE.MathUtils.degToRad(9);
    camera.position.set(0, target.y + Math.sin(elevation) * 5.9, Math.cos(elevation) * 5.9);
    camera.lookAt(target);

    const shadow = shadowTexture();
    const pointer = { x: 0, y: 0 };
    const lean = { x: 0, y: 0 };
    let pack;
    let frame = 0;
    let visible = true;
    let start = 0;
    let disposed = false;
    let texture;

    const draw = (now) => {
      if (pack) {
        start ||= now;
        const t = (now - start) / 1000;
        // The entrance: it settles onto the floor and turns to face front.
        const enter = still ? 1 : 1 - (1 - Math.min(t / 1.4, 1)) ** 3;
        lean.x += (pointer.x - lean.x) * 0.05;
        lean.y += (pointer.y - lean.y) * 0.05;
        pack.rotation.y = still ? -0.12 : Math.sin(t * 0.85) * 0.55 * enter - (1 - enter) * 0.9 + lean.x * 0.35;
        pack.rotation.x = still ? 0 : lean.y * 0.06;
        pack.position.y = still ? 0 : (1 - enter) * 0.28;
        pack.scale.setScalar(0.92 + 0.08 * enter);
      }
      renderer.render(scene, camera);
    };
    const loop = (now) => {
      draw(now);
      frame = visible && !still ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };

    const resize = new ResizeObserver(() => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      wake();
    });
    resize.observe(host);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    seen.observe(host);

    const move = (e) => {
      if (e.pointerType === "touch") return;
      const r = host.getBoundingClientRect();
      pointer.x = (e.clientX - r.left) / r.width - 0.5;
      pointer.y = (e.clientY - r.top) / r.height - 0.5;
    };
    const leave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);

    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      const { positions, uvs, index, width } = buildPack(image, packShape(src));
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
      geometry.setIndex(index);
      geometry.computeVertexNormals();

      texture = new THREE.Texture(image);
      texture.colorSpace = THREE.NoColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      texture.needsUpdate = true;
      const material = (reflect) =>
        new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader,
          side: THREE.DoubleSide,
          transparent: reflect > 0,
          depthWrite: !reflect,
          depthTest: !reflect,
          uniforms: { map: { value: texture }, uReflect: { value: reflect } },
        });

      // The shadow where it stands.
      const contact = new THREE.Mesh(
        new THREE.PlaneGeometry(width * 1.55, width * 0.8),
        new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })
      );
      contact.rotation.x = -Math.PI / 2;
      contact.position.y = 0.004;
      pack = new THREE.Group();
      pack.add(new THREE.Mesh(geometry, material(0)));
      // Its faint reflection in the floor.
      const mirror = new THREE.Mesh(geometry, material(0.16));
      mirror.scale.y = -1;
      mirror.renderOrder = 2;
      pack.add(mirror);
      scene.add(contact, pack);
      setReady(true);
      wake();
    };
    image.onerror = () => fail.current?.();
    image.src = src;

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      dispose(scene);
      texture?.dispose();
      shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [src]);

  return (
    <div
      ref={holder}
      role="img"
      aria-label={label}
      className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
