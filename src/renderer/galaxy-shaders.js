// 歌单星图的星球着色器：星球表面全部现算，不用贴图。
// 一种音乐风格对应一种星球（uType），同风格的星球靠 uSeed 长得各不相同。
;(function (root) {
  'use strict'

  // 风格 → 星球类型编号（和 PLANET_FRAGMENT 里的分支一一对应）
  const STYLE_TYPES = {
    unknown: 0, classical: 1, jazz: 2, rock: 3, electronic: 4, folk: 5,
    ambient: 6, anime: 7, hiphop: 8, pop: 9, ost: 10,
  }

  // 风格的代表色：大气光晕、界面上的小圆点都用它
  const STYLE_COLORS = {
    unknown: '#9aa0aa', classical: '#a9d8ff', jazz: '#e9a85c', rock: '#ff6a2a', electronic: '#35e8ff',
    folk: '#6fc45a', ambient: '#a99cf5', anime: '#ff9bcf', hiphop: '#e8a85a', pop: '#4aa8ff', ost: '#9a72ff',
  }

  const NOISE = `
    float hash(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float noise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x),
            mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
        mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x),
            mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
        f.z);
    }
    // 小星球少叠几层噪声，省显卡
    float fbm(vec3 p) {
      float amplitude = 0.5;
      float sum = 0.0;
      float total = 0.0;
      for (int i = 0; i < 5; i++) {
        if (float(i) >= uOctaves) break;
        sum += amplitude * noise(p);
        total += amplitude;
        p = p * 2.02 + vec3(13.1, 7.7, 3.3);
        amplitude *= 0.5;
      }
      return sum / max(total, 0.001);
    }
    // 返回：到最近格点的距离、到第二近的距离、最近格点的编号
    vec3 voronoi(vec3 x) {
      vec3 p = floor(x);
      vec3 f = fract(x);
      float d1 = 8.0;
      float d2 = 8.0;
      float id = 0.0;
      for (int k = -1; k <= 1; k++) {
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec3 g = vec3(float(i), float(j), float(k));
            float h = hash(p + g);
            vec3 o = vec3(h, hash(p + g + 11.3), hash(p + g + 23.7));
            vec3 r = g + o - f;
            float d = dot(r, r);
            if (d < d1) { d2 = d1; d1 = d; id = h; }
            else if (d < d2) { d2 = d; }
          }
        }
      }
      return vec3(sqrt(d1), sqrt(d2), id);
    }
  `

  const PLANET_VERTEX = `
    varying vec3 vObj;
    varying vec3 vNormalW;
    varying vec3 vPosW;
    void main() {
      vObj = position;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vPosW = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `

  const PLANET_FRAGMENT = `
    uniform int uType;
    uniform float uSeed;
    uniform float uTime;
    uniform float uOctaves;
    uniform float uDim;
    uniform vec3 uLightDir;
    uniform vec3 uAtmo;
    varying vec3 vObj;
    varying vec3 vNormalW;
    varying vec3 vPosW;
    ${NOISE}

    vec3 hueShift(vec3 color, float angle) {
      vec3 k = vec3(0.57735);
      float c = cos(angle);
      return color * c + cross(k, color) * sin(angle) + k * dot(k, color) * (1.0 - c);
    }

    void surface(in vec3 p, out vec3 col, out vec3 emi, out float spec) {
      vec3 q = p + vec3(uSeed * 1.37, uSeed * 0.71, uSeed * 2.13);
      emi = vec3(0.0);
      spec = 0.05;

      if (uType == 1) {
        // 古典 · 冰环星球：冰面、深蓝裂纹、白色极冠
        float n = fbm(q * 2.4);
        vec3 v = voronoi(q * 3.2);
        float crack = 1.0 - smoothstep(0.0, 0.07, v.y - v.x);
        col = mix(vec3(0.58, 0.78, 0.95), vec3(0.96, 0.99, 1.0), smoothstep(0.3, 0.75, n));
        col = mix(col, vec3(0.16, 0.38, 0.66), crack * 0.8);
        col = mix(col, vec3(1.0), smoothstep(0.7, 0.92, abs(p.y)));
        spec = 0.4;
      } else if (uType == 2) {
        // 爵士 · 气态星球：暖色条带慢慢流动，带一个风暴眼
        float warp = fbm(q * vec3(1.4, 5.0, 1.4) + vec3(uTime * 0.015, 0.0, 0.0));
        float band = sin(p.y * 11.0 + warp * 3.4 + uSeed);
        float fine = sin(p.y * 37.0 + warp * 6.0) * 0.5 + 0.5;
        col = mix(vec3(0.86, 0.60, 0.32), vec3(0.97, 0.89, 0.72), smoothstep(-0.3, 0.6, band));
        col = mix(col, vec3(0.44, 0.23, 0.13), smoothstep(0.35, 0.95, -band) * 0.85);
        col *= 0.9 + 0.1 * fine;
        vec3 eye = normalize(vec3(cos(uSeed), -0.28, sin(uSeed)));
        float d = length((p - eye) * vec3(1.0, 2.4, 1.0));
        col = mix(col, vec3(0.80, 0.30, 0.15), smoothstep(0.2, 0.09, d) * 0.9);
        spec = 0.08;
      } else if (uType == 3) {
        // 摇滚 · 熔岩星球：黑色玄武岩，裂缝和岩浆池自己发光
        float n = fbm(q * 3.0);
        vec3 v = voronoi(q * 2.6 + n * 0.6);
        float crack = smoothstep(0.12, 0.0, v.y - v.x);
        float pool = smoothstep(0.58, 0.72, n);
        float heat = clamp(crack + pool, 0.0, 1.0);
        col = mix(vec3(0.07, 0.05, 0.05), vec3(0.27, 0.20, 0.18), smoothstep(0.2, 0.8, n));
        col = mix(col, vec3(0.05, 0.02, 0.02), heat * 0.6);
        float pulse = 0.82 + 0.18 * sin(uTime * 1.3 + n * 18.0);
        emi = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.82, 0.32), heat * heat) * heat * pulse * 1.25;
        spec = 0.12;
      } else if (uType == 4) {
        // 电子 · 霓虹星球：深色地表上亮着经纬线，格子一闪一闪
        float lon = atan(p.z, p.x);
        float lat = asin(clamp(p.y, -1.0, 1.0));
        vec2 g = vec2(lon * 8.0 / 3.14159265, lat * 10.0 / 3.14159265);
        vec2 f = abs(fract(g) - 0.5);
        float line = smoothstep(0.455, 0.5, max(f.x, f.y));
        float h = hash(vec3(floor(g), floor(uSeed)));
        float lit = step(0.7, h) * (0.55 + 0.45 * sin(uTime * (1.0 + h * 2.0) + h * 40.0));
        vec3 neonA = vec3(0.10, 0.95, 1.0);
        vec3 neonB = vec3(1.0, 0.20, 0.92);
        col = vec3(0.02, 0.03, 0.08) + vec3(0.04, 0.05, 0.12) * fbm(q * 4.0);
        float nearPole = smoothstep(1.45, 1.1, abs(lat));
        emi = (mix(neonA, neonB, sin(lon * 2.0 + uSeed) * 0.5 + 0.5) * line
          + mix(neonA, neonB, step(0.5, fract(h * 7.3))) * lit * 0.55) * nearPole;
        spec = 0.35;
      } else if (uType == 5) {
        // 民谣 · 森林星球：大片绿地，零星的海，薄云
        float h = fbm(q * 2.1);
        float land = smoothstep(0.44, 0.48, h);
        vec3 sea = mix(vec3(0.05, 0.19, 0.32), vec3(0.11, 0.42, 0.48), smoothstep(0.28, 0.44, h));
        vec3 ground = mix(vec3(0.16, 0.40, 0.15), vec3(0.50, 0.66, 0.28), smoothstep(0.48, 0.62, h));
        ground = mix(ground, vec3(0.42, 0.35, 0.27), smoothstep(0.64, 0.74, h));
        col = mix(sea, ground, land);
        float cloud = smoothstep(0.58, 0.74, fbm(q * 3.3 + vec3(uTime * 0.012, 0.0, 7.0)));
        col = mix(col, vec3(1.0), cloud * 0.7);
        spec = 0.5 * (1.0 - land);
      } else if (uType == 6) {
        // 氛围 · 云海星球：整颗都是慢慢翻卷的淡紫色云
        float w1 = fbm(q * 1.8 + vec3(0.0, uTime * 0.01, 0.0));
        float w = fbm(q * 2.2 + w1 * 2.4);
        col = mix(vec3(0.27, 0.35, 0.68), vec3(0.80, 0.74, 0.97), smoothstep(0.3, 0.7, w));
        col = mix(col, vec3(0.50, 0.89, 0.84), smoothstep(0.52, 0.78, w1) * 0.55);
        col = mix(col, vec3(1.0), smoothstep(0.66, 0.88, w) * 0.5);
        spec = 0.1;
      } else if (uType == 7) {
        // 日系 · 糖果星球：粉、白、薄荷三色螺旋，撒着亮片
        float a = atan(p.z, p.x);
        float t = sin(p.y * 9.0 + a * 3.0 + fbm(q * 2.0) * 2.5 + uSeed) * 0.5 + 0.5;
        col = mix(vec3(1.0, 0.52, 0.76), vec3(1.0, 0.95, 0.98), smoothstep(0.28, 0.38, t));
        col = mix(col, vec3(0.55, 0.91, 0.82), smoothstep(0.62, 0.72, t));
        vec3 cell = floor(q * 26.0);
        float sparkle = step(0.985, hash(cell));
        emi = vec3(1.0) * sparkle * (0.5 + 0.5 * sin(uTime * 3.0 + hash(cell + 3.0) * 30.0));
        spec = 0.25;
      } else if (uType == 8) {
        // 说唱 · 沙漠星球：沙丘纹路和深色峡谷
        float n = fbm(q * 2.4);
        float dunes = sin((q.x * 1.3 + q.y * 2.1 + q.z * 0.7) * 9.0 + n * 7.0) * 0.5 + 0.5;
        col = mix(vec3(0.64, 0.33, 0.16), vec3(0.93, 0.76, 0.49), smoothstep(0.25, 0.75, n));
        col *= 0.86 + 0.14 * dunes;
        float ridge = 1.0 - abs(fbm(q * 1.5 + 3.0) * 2.0 - 1.0);
        col = mix(col, vec3(0.34, 0.16, 0.09), smoothstep(0.9, 0.98, ridge) * 0.7);
        spec = 0.05;
      } else if (uType == 9) {
        // 流行 · 海陆星球：蓝色大洋、金色海岸、白色冰盖和云
        float h = fbm(q * 1.8);
        float land = smoothstep(0.53, 0.56, h);
        vec3 sea = mix(vec3(0.03, 0.20, 0.62), vec3(0.10, 0.66, 0.86), smoothstep(0.38, 0.53, h));
        vec3 ground = mix(vec3(0.92, 0.82, 0.56), vec3(0.30, 0.68, 0.36), smoothstep(0.56, 0.64, h));
        col = mix(sea, ground, land);
        col = mix(col, vec3(1.0), smoothstep(0.82, 0.92, abs(p.y) + (h - 0.5) * 0.3));
        float cloud = smoothstep(0.55, 0.72, fbm(q * 2.6 + fbm(q * 1.3) * 1.6 + vec3(uTime * 0.015, 0.0, 0.0)));
        col = mix(col, vec3(1.0), cloud * 0.8);
        spec = 0.65 * (1.0 - land);
      } else if (uType == 10) {
        // 原声 · 水晶星球：一块块紫色晶面，棱线发青光
        vec3 v = voronoi(q * 3.0);
        col = mix(vec3(0.16, 0.08, 0.40), vec3(0.48, 0.30, 1.0), v.z);
        col = mix(col, vec3(0.22, 0.85, 1.0), smoothstep(0.4, 0.9, fract(v.z * 5.3)) * 0.5);
        col *= 0.7 + 0.55 * (1.0 - v.x);
        float edge = smoothstep(0.07, 0.0, v.y - v.x);
        emi = vec3(0.62, 0.95, 1.0) * edge * 0.6 + col * 0.15;
        spec = 0.45;
      } else {
        // 认不出风格 · 荒月：灰色，带陨石坑
        float n = fbm(q * 3.0);
        vec3 v = voronoi(q * 4.5);
        col = mix(vec3(0.24), vec3(0.58), smoothstep(0.2, 0.8, n)) * (0.62 + 0.38 * smoothstep(0.05, 0.3, v.x));
        spec = 0.03;
      }
    }

    void main() {
      vec3 col;
      vec3 emi;
      float spec;
      surface(normalize(vObj), col, emi, spec);
      float tint = (fract(uSeed * 0.618) - 0.5) * 0.7;
      col = max(hueShift(col, tint), 0.0);
      emi = max(hueShift(emi, tint), 0.0);

      vec3 N = normalize(vNormalW);
      vec3 V = normalize(cameraPosition - vPosW);
      vec3 L = normalize(uLightDir);
      float ndl = dot(N, L);
      float diffuse = smoothstep(-0.12, 0.75, ndl);
      float highlight = pow(max(dot(N, normalize(L + V)), 0.0), 60.0) * spec * step(0.0, ndl);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);

      vec3 color = col * (0.14 + 0.98 * diffuse) + vec3(highlight) + emi + uAtmo * rim * (0.25 + 0.6 * diffuse);
      gl_FragColor = vec4(color * uDim, 1.0);
    }
  `

  // 大气光晕：比星球大一圈的球，只画背面，贴着星球边缘最亮、往外淡出
  const HALO_VERTEX = `
    varying vec3 vNormalV;
    void main() {
      vNormalV = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `
  const HALO_FRAGMENT = `
    uniform vec3 uColor;
    uniform float uDim;
    varying vec3 vNormalV;
    void main() {
      float glow = pow(clamp(-vNormalV.z / 0.6, 0.0, 1.0), 2.2);
      gl_FragColor = vec4(uColor * glow * uDim * 0.9, 1.0);
    }
  `

  // 星环：按半径分出一道道明暗，中间留一条缝
  const RING_VERTEX = `
    varying float vRadius;
    void main() {
      vRadius = length(position.xy);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `
  const RING_FRAGMENT = `
    uniform float uSeed;
    uniform float uDim;
    uniform float uInner;
    uniform float uOuter;
    varying float vRadius;
    float hash1(float n) { return fract(sin(n) * 43758.5453); }
    float noise1(float x) {
      float i = floor(x);
      float f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(hash1(i), hash1(i + 1.0), f);
    }
    void main() {
      float t = (vRadius - uInner) / (uOuter - uInner);
      float bands = noise1(t * 16.0 + uSeed) * 0.6 + noise1(t * 53.0 + uSeed * 3.0) * 0.4;
      float alpha = smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.88, t) * (0.12 + 0.55 * bands);
      alpha *= smoothstep(0.0, 0.035, abs(t - 0.56));
      vec3 color = mix(vec3(0.55, 0.74, 0.95), vec3(1.0), bands);
      gl_FragColor = vec4(color * uDim, alpha);
    }
  `

  // 星球表面的地点（歌）：一粒白色小点，外面一圈柔和的暗晕（压在亮色星球上也看得见）。
  // 像地图一样分远近：地点挤在一起时平时不画（uBase 为 0），只有鼠标照到的那一小片亮起来；
  // 推近到地点之间松快了才常亮。贴近星球边缘的会挤成一圈，提前淡掉。
  const SPOT_VERTEX = `
    uniform float uSize;
    uniform float uOpacity;
    uniform float uBase;
    uniform float uLight;
    uniform float uReach;
    uniform float uAspect;
    uniform vec2 uPointer;
    varying float vAlpha;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      vec3 normalW = normalize(mat3(modelMatrix) * position);
      vec3 toCamera = normalize(cameraPosition - world.xyz);
      gl_Position = projectionMatrix * viewMatrix * world;
      vec2 offset = gl_Position.xy / gl_Position.w - uPointer;
      offset.x *= uAspect;
      float lit = uLight * (1.0 - smoothstep(0.55, 1.0, length(offset) / uReach));
      vAlpha = smoothstep(0.08, 0.42, dot(normalW, toCamera)) * uOpacity * max(uBase, lit);
      gl_PointSize = uSize * (1.0 + 0.5 * lit);
    }
  `
  const SPOT_FRAGMENT = `
    varying float vAlpha;
    void main() {
      if (vAlpha < 0.01) discard;
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float core = 1.0 - smoothstep(0.3, 0.46, d);
      float shade = (1.0 - smoothstep(0.3, 1.0, d)) * 0.4;
      float alpha = (core + (1.0 - core) * shade) * vAlpha;
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(0.02, 0.03, 0.07), vec3(1.0), core), alpha);
    }
  `

  root.GalaxyShaders = {
    STYLE_TYPES,
    STYLE_COLORS,
    PLANET_VERTEX,
    PLANET_FRAGMENT,
    HALO_VERTEX,
    HALO_FRAGMENT,
    RING_VERTEX,
    RING_FRAGMENT,
    SPOT_VERTEX,
    SPOT_FRAGMENT,
  }
})(window)
