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

  // 星球按真实天体的样子画：颜色压着不艳，光从侧面打过来、有明暗交界，背光面是黑的。
  const PLANET_FRAGMENT = `
    uniform int uType;
    uniform float uSeed;
    uniform float uTime;
    uniform float uOctaves;
    uniform float uDetail;
    uniform float uDim;
    uniform vec3 uLightDir;
    uniform vec3 uAtmo;
    uniform mat4 modelMatrix;
    varying vec3 vObj;
    varying vec3 vNormalW;
    varying vec3 vPosW;
    ${NOISE}

    vec3 hueShift(vec3 color, float angle) {
      vec3 k = vec3(0.57735);
      float c = cos(angle);
      return color * c + cross(k, color) * sin(angle) + k * dot(k, color) * (1.0 - c);
    }

    // 气态星球的云带：沿纬度拉长的噪声，被湍流搅得不那么齐
    float bands(vec3 p, vec3 q, float freq, float turbulence) {
      float warp = fbm(q * vec3(1.2, 3.5, 1.2) + vec3(uTime * 0.01, 0.0, 0.0));
      return fbm(vec3(q.x * 0.35, p.y * freq + warp * turbulence, q.z * 0.35));
    }

    // bump：把这一点的朝向掰歪多少（星球自己的坐标里），只有切面的水晶星球用
    void surface(in vec3 p, out vec3 col, out vec3 emi, out float spec, out vec3 bump) {
      vec3 q = p + vec3(uSeed * 1.37, uSeed * 0.71, uSeed * 2.13);
      emi = vec3(0.0);
      bump = vec3(0.0);
      spec = 0.05;

      if (uType == 1) {
        // 古典 · 冰环星球：灰白偏蓝的冰巨星，淡淡的云带，两极更白（样子参考土星）
        float b = bands(p, q, 5.0, 0.9);
        col = mix(vec3(0.50, 0.57, 0.68), vec3(0.84, 0.86, 0.88), smoothstep(0.32, 0.68, b));
        col = mix(col, vec3(0.72, 0.69, 0.62), smoothstep(0.52, 0.74, fbm(q * 1.4)) * 0.4);
        col = mix(col, vec3(0.92, 0.94, 0.96), smoothstep(0.78, 0.95, abs(p.y)));
        spec = 0.12;
      } else if (uType == 2) {
        // 爵士 · 气态星球：米色和棕色的云带慢慢流动，带一个风暴眼（样子参考木星）
        float b = bands(p, q, 7.0, 1.6);
        float fine = fbm(vec3(q.x * 0.5, p.y * 22.0, q.z * 0.5));
        col = mix(vec3(0.40, 0.27, 0.20), vec3(0.70, 0.54, 0.39), smoothstep(0.30, 0.50, b));
        col = mix(col, vec3(0.87, 0.79, 0.66), smoothstep(0.50, 0.70, b));
        col *= 0.9 + 0.3 * (fine - 0.5);
        vec3 eye = normalize(vec3(cos(uSeed), -0.28, sin(uSeed)));
        float d = length((p - eye) * vec3(1.0, 2.4, 1.0));
        col = mix(col, vec3(0.60, 0.29, 0.19), smoothstep(0.2, 0.09, d) * 0.75);
        spec = 0.06;
      } else if (uType == 3) {
        // 摇滚 · 熔岩星球：黑色玄武岩，只有几片地方裂开、露出发红的岩浆
        float n = fbm(q * 2.6);
        vec3 v = voronoi(q * 2.2 + (fbm(q * 3.0 + 5.0) - 0.5) * 1.4);
        float zone = smoothstep(0.34, 0.56, fbm(q * 1.2 + 9.0));
        float crack = smoothstep(0.07, 0.0, v.y - v.x) * zone;
        float pool = smoothstep(0.66, 0.78, n) * zone;
        float heat = clamp(crack + pool, 0.0, 1.0);
        col = mix(vec3(0.06, 0.05, 0.05), vec3(0.21, 0.18, 0.17), smoothstep(0.25, 0.8, n));
        col = mix(col, vec3(0.03, 0.02, 0.02), heat * 0.5);
        float pulse = 0.85 + 0.15 * sin(uTime * 1.1 + n * 18.0);
        emi = mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.62, 0.22), heat * heat) * heat * pulse * 1.25;
        spec = 0.1;
      } else if (uType == 4) {
        // 电子 · 霓虹星球：一颗暗色的星球，背光面亮着成片的城市灯
        float land = smoothstep(0.46, 0.60, fbm(q * 2.4));
        col = vec3(0.05, 0.07, 0.12) + vec3(0.07, 0.09, 0.14) * fbm(q * 3.0) + vec3(0.03, 0.04, 0.05) * land;
        vec3 g = q * 34.0;
        vec3 cell = floor(g);
        float h = hash(cell);
        float lamp = step(0.72, h) * smoothstep(0.42, 0.12, length(fract(g) - 0.5));
        float density = land * smoothstep(0.35, 0.75, fbm(q * 6.0 + 3.0));
        // 离得远时一盏盏灯小于一个像素，会闪：换成一片均匀的微光
        float lights = mix(density * 0.55, lamp * density * 1.7, uDetail);
        vec3 tint = mix(vec3(0.25, 0.85, 1.0), vec3(0.95, 0.35, 0.85), smoothstep(0.40, 0.65, fbm(q * 1.1 + 20.0)));
        emi = tint * lights * (0.85 + 0.15 * sin(uTime * (0.8 + h * 1.5) + h * 40.0));
        spec = 0.3;
      } else if (uType == 5) {
        // 民谣 · 森林星球：大片深绿的陆地，零星的海，薄云
        float h = fbm(q * 2.1);
        float land = smoothstep(0.44, 0.47, h);
        vec3 sea = mix(vec3(0.03, 0.09, 0.18), vec3(0.07, 0.22, 0.30), smoothstep(0.28, 0.44, h));
        vec3 ground = mix(vec3(0.10, 0.22, 0.11), vec3(0.28, 0.36, 0.17), smoothstep(0.47, 0.60, h));
        ground = mix(ground, vec3(0.36, 0.31, 0.24), smoothstep(0.62, 0.72, h));
        col = mix(sea, ground, land);
        float cloud = smoothstep(0.58, 0.74, fbm(q * 3.3 + vec3(uTime * 0.012, 0.0, 7.0)));
        col = mix(col, vec3(0.90), cloud * 0.55);
        spec = 0.4 * (1.0 - land);
      } else if (uType == 6) {
        // 氛围 · 云海星球：整颗裹在灰蓝色的云里，云带很淡（样子参考海王星）
        float b = bands(p, q, 3.2, 2.2);
        float w = fbm(q * 2.0 + b * 1.5 + vec3(0.0, uTime * 0.008, 0.0));
        col = mix(vec3(0.22, 0.28, 0.44), vec3(0.52, 0.58, 0.73), smoothstep(0.3, 0.7, w));
        col = mix(col, vec3(0.76, 0.78, 0.84), smoothstep(0.62, 0.85, w) * 0.55);
        col = mix(col, vec3(0.34, 0.48, 0.55), smoothstep(0.5, 0.75, b) * 0.3);
        spec = 0.08;
      } else if (uType == 7) {
        // 日系 · 糖果星球：粉色和奶白色云带的气态星球，夹一点薄荷色
        float b = bands(p, q, 6.0, 1.3);
        float fine = fbm(vec3(q.x * 0.5, p.y * 20.0, q.z * 0.5));
        col = mix(vec3(0.62, 0.37, 0.49), vec3(0.86, 0.60, 0.66), smoothstep(0.30, 0.48, b));
        col = mix(col, vec3(0.94, 0.86, 0.83), smoothstep(0.50, 0.66, b));
        col = mix(col, vec3(0.66, 0.80, 0.78), smoothstep(0.70, 0.80, b) * 0.5);
        col *= 0.92 + 0.24 * (fine - 0.5);
        spec = 0.08;
      } else if (uType == 8) {
        // 说唱 · 沙漠星球：红褐色的沙地、深色峡谷、小小的极冠（样子参考火星）
        float n = fbm(q * 2.4);
        float dunes = sin((q.x * 1.3 + q.y * 2.1 + q.z * 0.7) * 9.0 + n * 7.0) * 0.5 + 0.5;
        col = mix(vec3(0.42, 0.23, 0.14), vec3(0.74, 0.55, 0.38), smoothstep(0.25, 0.75, n));
        col *= 0.9 + 0.1 * dunes;
        float ridge = 1.0 - abs(fbm(q * 1.5 + 3.0) * 2.0 - 1.0);
        col = mix(col, vec3(0.26, 0.13, 0.08), smoothstep(0.9, 0.98, ridge) * 0.7);
        col = mix(col, vec3(0.88, 0.86, 0.84), smoothstep(0.88, 0.96, abs(p.y) + (n - 0.5) * 0.2) * 0.85);
        spec = 0.04;
      } else if (uType == 9) {
        // 流行 · 海陆星球：深蓝的大洋、陆地、白色冰盖和云（样子参考地球）
        float h = fbm(q * 1.8);
        float land = smoothstep(0.53, 0.56, h);
        vec3 sea = mix(vec3(0.02, 0.07, 0.22), vec3(0.05, 0.24, 0.42), smoothstep(0.38, 0.53, h));
        vec3 ground = mix(vec3(0.52, 0.47, 0.33), vec3(0.17, 0.32, 0.17), smoothstep(0.56, 0.64, h));
        ground = mix(ground, vec3(0.34, 0.29, 0.22), smoothstep(0.68, 0.80, h));
        col = mix(sea, ground, land);
        col = mix(col, vec3(0.93), smoothstep(0.82, 0.92, abs(p.y) + (h - 0.5) * 0.3));
        float cloud = smoothstep(0.55, 0.72, fbm(q * 2.6 + fbm(q * 1.3) * 1.6 + vec3(uTime * 0.015, 0.0, 0.0)));
        col = mix(col, vec3(0.93), cloud * 0.7);
        spec = 0.55 * (1.0 - land);
      } else if (uType == 10) {
        // 原声 · 水晶星球：像一颗切过面的宝石。每个切面朝向不同，受光就一块亮一块暗，不画棱线
        vec3 v = voronoi(q * 2.3);
        bump = (vec3(v.z, fract(v.z * 17.3), fract(v.z * 71.7)) - 0.5) * 0.38;
        float n = fbm(q * 1.4);
        col = mix(vec3(0.14, 0.14, 0.32), vec3(0.34, 0.30, 0.56), smoothstep(0.3, 0.7, n));
        col = mix(col, vec3(0.40, 0.55, 0.72), smoothstep(0.7, 1.0, v.z) * 0.4);
        spec = 0.35;
      } else {
        // 认不出风格 · 荒月：灰色，带陨石坑
        float n = fbm(q * 3.0);
        vec3 v = voronoi(q * 4.5);
        col = mix(vec3(0.20), vec3(0.46), smoothstep(0.2, 0.8, n)) * (0.7 + 0.3 * smoothstep(0.05, 0.3, v.x));
        spec = 0.03;
      }
    }

    void main() {
      vec3 col;
      vec3 emi;
      vec3 bump;
      float spec;
      surface(normalize(vObj), col, emi, spec, bump);
      // 同风格的星球：色相只偏一点点，明暗各不相同
      float tint = (fract(uSeed * 0.618) - 0.5) * 0.24;
      col = max(hueShift(col, tint), 0.0) * (0.88 + 0.24 * fract(uSeed * 0.377));
      emi = max(hueShift(emi, tint), 0.0);

      vec3 smoothN = normalize(vNormalW);
      vec3 N = normalize(smoothN + mat3(modelMatrix) * bump / length(modelMatrix[0].xyz));
      vec3 V = normalize(cameraPosition - vPosW);
      vec3 L = normalize(uLightDir);
      // 切面只改明暗的深浅；哪边是白天、哪边是黑夜还是按球面算
      float ndl = dot(N, L) * smoothstep(-0.25, 0.2, dot(smoothN, L)) - (1.0 - smoothstep(-0.25, 0.2, dot(smoothN, L)));
      float diffuse = smoothstep(-0.1, 0.55, ndl);
      // 城市灯是晚上才亮的
      if (uType == 4) emi *= 1.0 - 0.8 * diffuse;
      float highlight = pow(max(dot(N, normalize(L + V)), 0.0), 48.0) * spec * smoothstep(0.0, 0.2, ndl);
      float fresnel = pow(1.0 - max(dot(smoothN, V), 0.0), 3.0);

      // 远看背光面是全黑的；凑近了要在上面找歌，给背光面留一点底光
      float fill = mix(0.03, 0.15, uDetail);
      // 大气只是贴着边缘的一层薄光，背光那一侧几乎没有
      vec3 color = col * (fill + diffuse) + vec3(highlight) + emi + uAtmo * fresnel * (0.04 + 0.5 * diffuse);
      gl_FragColor = vec4(color * uDim, 1.0);
    }
  `

  // 大气光晕：比星球大一小圈的球，只画背面。贴着星球边缘最亮、往外很快淡出，只有受光那一侧明显
  const HALO_VERTEX = `
    varying vec3 vNormalV;
    void main() {
      vNormalV = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `
  const HALO_FRAGMENT = `
    uniform vec3 uColor;
    uniform vec3 uLightDir;
    uniform float uEdge;
    uniform float uDim;
    varying vec3 vNormalV;
    void main() {
      float glow = pow(clamp(-vNormalV.z / uEdge, 0.0, 1.0), 3.0);
      vec3 lightV = normalize((viewMatrix * vec4(uLightDir, 0.0)).xyz);
      float lit = smoothstep(-0.35, 0.45, dot(vec3(vNormalV.xy, -vNormalV.z), lightV));
      gl_FragColor = vec4(uColor * glow * uDim * (0.06 + 0.55 * lit), 1.0);
    }
  `

  // 远处的星星：每颗有自己的大小和亮度，边缘是柔的
  const STAR_VERTEX = `
    attribute float size;
    attribute vec3 tint;
    uniform float uScale;
    varying vec3 vTint;
    void main() {
      vTint = tint;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * uScale;
    }
  `
  const STAR_FRAGMENT = `
    varying vec3 vTint;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      gl_FragColor = vec4(vTint * (1.0 - smoothstep(0.35, 1.0, d)), 1.0);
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
    STAR_VERTEX,
    STAR_FRAGMENT,
    SPOT_VERTEX,
    SPOT_FRAGMENT,
  }
})(window)
