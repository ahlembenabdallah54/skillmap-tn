// Soft glow around the lights, on a transparent page. Lighter than the usual bloom: two blurs on small images.
import * as THREE from "three";

const vertexShader = "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({
  uniforms, vertexShader, fragmentShader: `varying vec2 at; ${fragmentShader}`, depthTest: false, depthWrite: false, blending: THREE.NoBlending });

const BRIGHT = pass({ map: { value: null }, floor: { value: 1 } }, `uniform sampler2D map; uniform float floor;
  void main() { vec3 c = min(texture2D(map, at).rgb, vec3(6.)); float m = max(c.r, max(c.g, c.b));
    gl_FragColor = vec4(c * smoothstep(floor, floor + .5, m), 1.); }`);
const BLUR = pass({ map: { value: null }, step: { value: new THREE.Vector2() } }, `uniform sampler2D map; uniform vec2 step;
  void main() { vec3 c = texture2D(map, at).rgb * .1964;
    c += (texture2D(map, at + step * 1.41).rgb + texture2D(map, at - step * 1.41).rgb) * .2969;
    c += (texture2D(map, at + step * 3.29).rgb + texture2D(map, at - step * 3.29).rgb) * .0945;
    c += (texture2D(map, at + step * 5.18).rgb + texture2D(map, at - step * 5.18).rgb) * .0104;
    gl_FragColor = vec4(c, 1.); }`);
const FINAL = pass({ map: { value: null }, near: { value: null }, far: { value: null }, power: { value: 0.6 }, exposure: { value: 1 } }, `
  uniform sampler2D map, near, far; uniform float power, exposure;
  vec3 tone(vec3 c) { c *= exposure; float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o;
    float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float d = .24; float q = 1. - d * d / (p + d - .76); c *= q / p;
    float g = 1. - 1. / (.15 * (p - q) + 1.); return mix(c, vec3(q), g); }
  vec3 srgb(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  void main() { vec4 s = texture2D(map, at); float a = clamp(s.a, 0., 1.);
    vec3 light = (texture2D(near, at).rgb * .6 + texture2D(far, at).rgb) * power;
    vec3 solid = srgb(tone(s.rgb / max(a, .004) + light)); vec3 air = srgb(tone(s.rgb * step(a, .004) + light));
    float cover = max(air.r, max(air.g, air.b)); gl_FragColor = vec4(solid * a + air * (1. - a), a + cover * (1. - a)); }`);

export function createGlow(renderer) {
  const target = (samples = 0, depthBuffer = false) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer });
  const scene = target(4, true);
  const small = [target(), target()];
  const tiny = [target(), target()];
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const camera = new THREE.Camera();
  const draw = (material, to) => {
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(quad, camera);
  };
  const blur = ([from, to], radius) => {
    [[from, to, radius / from.width, 0], [to, from, 0, radius / from.height]].forEach(([a, b, x, y]) => {
      BLUR.uniforms.map.value = a.texture;
      BLUR.uniforms.step.value.set(x, y);
      draw(BLUR, b);
    });
  };
  return {
    active: true,
    settings({ power, floor, exposure }) {
      this.power = power;
      BRIGHT.uniforms.floor.value = floor;
      FINAL.uniforms.exposure.value = exposure;
    },
    resize(width, height) {
      scene.setSize(width, height);
      small.forEach((item) => item.setSize(Math.ceil(width / 4), Math.ceil(height / 4)));
      tiny.forEach((item) => item.setSize(Math.ceil(width / 12), Math.ceil(height / 12)));
    },
    render(worlds, view) {
      renderer.setRenderTarget(scene);
      renderer.clear();
      worlds.forEach((world) => renderer.render(world, view));
      if (this.active) {
        BRIGHT.uniforms.map.value = scene.texture;
        draw(BRIGHT, small[0]);
        blur(small, 1);
        BRIGHT.uniforms.map.value = small[0].texture;
        BLUR.uniforms.map.value = small[0].texture;
        BLUR.uniforms.step.value.set(1 / small[0].width, 0);
        draw(BLUR, tiny[0]);
        blur(tiny, 1);
        blur(tiny, 1.8);
      }
      Object.assign(FINAL.uniforms.map, { value: scene.texture });
      Object.assign(FINAL.uniforms.near, { value: small[0].texture });
      Object.assign(FINAL.uniforms.far, { value: tiny[0].texture });
      FINAL.uniforms.power.value = this.active ? this.power : 0;
      draw(FINAL, null);
    },
    dispose() { [scene, ...small, ...tiny].forEach((item) => item.dispose()); quad.geometry.dispose(); },
  };
}
