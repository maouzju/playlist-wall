// 歌单星图的着色器：星球表面全部现算，不用贴图。
// 一种音乐风格对应一种星球（uType），同风格的星球靠 uSeed 长得各不相同。
// 每种星球有一个一眼认得出的点子（五线谱环、黑胶唱片、频谱、金链子……），
// 点子里要用到的环、碎石、树这些东西由 galaxy-view.js 摆，这里只管它们怎么上色。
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

  // 星球本体：颜色压着不艳，光从侧面打过来、有明暗交界，背光面是暗的。
  const PLANET_FRAGMENT = `
    uniform int uType;
    uniform float uSeed;
    uniform float uTime;
    uniform float uOctaves;
    uniform float uDetail;
    uniform float uDim;
    uniform vec3 uLightDir;
    uniform vec3 uAtmo;
    uniform vec4 uStorms[5];
    varying vec3 vObj;
    varying vec3 vNormalW;
    varying vec3 vPosW;
    ${NOISE}

    // 气态星球上没有山：最常听的几首歌各是一个风暴眼（xyz 是位置，w 是大小，0 表示没有），听得越多越大。
    // 椭圆顺着云带的方向拉长，里面的云绕着中心拧，外面有一圈暗边。
    void storms(in vec3 p, in vec3 dark, in vec3 light, inout vec3 col) {
      for (int i = 0; i < 5; i++) {
        vec4 storm = uStorms[i];
        if (storm.w <= 0.0 || dot(p, storm.xyz) < 0.5) continue;
        vec3 east = cross(vec3(0.0, 1.0, 0.0), storm.xyz);
        east = dot(east, east) < 0.0004 ? vec3(1.0, 0.0, 0.0) : normalize(east);
        vec3 north = cross(storm.xyz, east);
        vec3 offset = p - storm.xyz;
        vec2 uv = vec2(dot(offset, east) / (storm.w * 1.7), dot(offset, north) / storm.w);
        float r = length(uv);
        if (r > 1.5) continue;
        float angle = atan(uv.y, uv.x) + (1.0 - r) * 3.2 - uTime * 0.04;
        float swirl = fbm(vec3(cos(angle) * 1.4, sin(angle) * 1.4, r * 5.0 + uSeed + float(i) * 7.0));
        vec3 eye = mix(dark, light, smoothstep(0.3, 0.7, swirl) * (0.35 + 0.65 * r));
        float edge = fwidth(r) + 0.02;
        col = mix(col, eye, 1.0 - smoothstep(1.0 - edge * 2.0, 1.0, r));
        col *= 1.0 - 0.3 * smoothstep(0.85, 1.0, r) * (1.0 - smoothstep(1.0, 1.35, r));
      }
    }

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

    // 夜里亮的灯：凑近了是一盏一盏的，离远了小于一个像素会闪，换成一片均匀的微光
    float lamps(vec3 q, float density, out float id) {
      vec3 g = q * 34.0;
      id = hash(floor(g));
      float lamp = step(0.72, id) * smoothstep(0.42, 0.12, length(fract(g) - 0.5));
      return mix(density * 0.5, lamp * density * 1.7, uDetail);
    }

    // night：这颗星球自己发的光有多少只在背光面亮（城市灯是晚上才亮的）
    void surface(in vec3 p, out vec3 col, out vec3 emi, out float spec, out float night) {
      vec3 q = p + vec3(uSeed * 1.37, uSeed * 0.71, uSeed * 2.13);
      emi = vec3(0.0);
      spec = 0.05;
      night = 0.0;

      if (uType == 1) {
        // 古典 · 五线谱星球：白瓷一样的星球，灰蓝的大理石纹里嵌着几道金线
        float m = fbm(q * 2.2 + fbm(q * 1.1) * 1.8);
        col = mix(vec3(0.74, 0.75, 0.79), vec3(0.94, 0.93, 0.90), smoothstep(0.3, 0.7, m));
        col = mix(col, vec3(0.50, 0.54, 0.64), (1.0 - smoothstep(0.0, 0.04, abs(m - 0.5))) * 0.55);
        float gold = 1.0 - smoothstep(0.0, 0.014, abs(fbm(q * 1.6 + 7.0) - 0.5));
        col = mix(col, vec3(0.84, 0.65, 0.30), gold * 0.85 * uDetail);
        spec = 0.35;
      } else if (uType == 2) {
        // 爵士 · 唱片星球：星球是唱片中间那张标，琥珀色的云带慢慢转
        float b = bands(p, q, 7.0, 1.6);
        float fine = fbm(vec3(q.x * 0.5, p.y * 22.0, q.z * 0.5));
        col = mix(vec3(0.45, 0.22, 0.14), vec3(0.76, 0.50, 0.28), smoothstep(0.30, 0.50, b));
        col = mix(col, vec3(0.90, 0.78, 0.58), smoothstep(0.50, 0.70, b));
        col *= 0.9 + 0.3 * (fine - 0.5);
        storms(p, vec3(0.42, 0.13, 0.08), vec3(0.84, 0.44, 0.26), col);
        spec = 0.06;
      } else if (uType == 3) {
        // 摇滚 · 碎裂星球：黑色玄武岩，几片地方裂开、露出发红的岩浆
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
        // 电子 · 频谱星球：一颗暗色的星球，背光面亮着成片的城市灯
        float land = smoothstep(0.46, 0.60, fbm(q * 2.4));
        col = vec3(0.05, 0.07, 0.12) + vec3(0.07, 0.09, 0.14) * fbm(q * 3.0) + vec3(0.03, 0.04, 0.05) * land;
        float id;
        float lights = lamps(q, land * smoothstep(0.35, 0.75, fbm(q * 6.0 + 3.0)), id);
        vec3 tint = mix(vec3(0.25, 0.85, 1.0), vec3(0.95, 0.35, 0.85), smoothstep(0.40, 0.65, fbm(q * 1.1 + 20.0)));
        emi = tint * lights * (0.85 + 0.15 * sin(uTime * (0.8 + id * 1.5) + id * 40.0));
        night = 0.8;
        spec = 0.3;
      } else if (uType == 5) {
        // 民谣 · 森林星球：大片深绿的陆地，零星的海，薄云（树是真长出来的，见 galaxy-view.js）
        float h = fbm(q * 2.1);
        float land = smoothstep(0.44, 0.47, h);
        vec3 sea = mix(vec3(0.03, 0.10, 0.20), vec3(0.08, 0.26, 0.34), smoothstep(0.28, 0.44, h));
        vec3 ground = mix(vec3(0.13, 0.27, 0.12), vec3(0.34, 0.42, 0.18), smoothstep(0.47, 0.60, h));
        ground = mix(ground, vec3(0.40, 0.33, 0.24), smoothstep(0.62, 0.72, h));
        col = mix(sea, ground, land);
        float cloud = smoothstep(0.60, 0.76, fbm(q * 3.3 + vec3(uTime * 0.012, 0.0, 7.0)));
        col = mix(col, vec3(0.90), cloud * 0.45);
        spec = 0.4 * (1.0 - land);
      } else if (uType == 6) {
        // 氛围 · 极光星球：整颗裹在灰蓝色的雾里，两极顶着极光
        float b = bands(p, q, 3.2, 2.2);
        float w = fbm(q * 2.0 + b * 1.5 + vec3(0.0, uTime * 0.008, 0.0));
        col = mix(vec3(0.16, 0.21, 0.36), vec3(0.42, 0.49, 0.66), smoothstep(0.3, 0.7, w));
        col = mix(col, vec3(0.70, 0.74, 0.82), smoothstep(0.62, 0.85, w) * 0.5);
        col = mix(col, vec3(0.26, 0.46, 0.50), smoothstep(0.5, 0.75, b) * 0.35);
        storms(p, vec3(0.09, 0.12, 0.26), vec3(0.80, 0.86, 0.94), col);
        spec = 0.08;
      } else if (uType == 7) {
        // 日系 · 樱花星球：粉色和奶白色的云带，外面飘着一圈花瓣
        float b = bands(p, q, 6.0, 1.3);
        float fine = fbm(vec3(q.x * 0.5, p.y * 20.0, q.z * 0.5));
        col = mix(vec3(0.66, 0.38, 0.50), vec3(0.90, 0.62, 0.69), smoothstep(0.30, 0.48, b));
        col = mix(col, vec3(0.96, 0.88, 0.85), smoothstep(0.50, 0.66, b));
        col *= 0.92 + 0.24 * (fine - 0.5);
        storms(p, vec3(0.52, 0.17, 0.32), vec3(0.99, 0.90, 0.91), col);
        spec = 0.08;
      } else if (uType == 8) {
        // 说唱 · 金链星球：红褐色的沙地和深色峡谷，脖子上挂着一条金链子
        float n = fbm(q * 2.4);
        float dunes = sin((q.x * 1.3 + q.y * 2.1 + q.z * 0.7) * 9.0 + n * 7.0) * 0.5 + 0.5;
        col = mix(vec3(0.36, 0.20, 0.14), vec3(0.66, 0.46, 0.32), smoothstep(0.25, 0.75, n));
        col *= 0.9 + 0.1 * dunes;
        float ridge = 1.0 - abs(fbm(q * 1.5 + 3.0) * 2.0 - 1.0);
        col = mix(col, vec3(0.20, 0.10, 0.07), smoothstep(0.9, 0.98, ridge) * 0.7);
        spec = 0.04;
      } else if (uType == 9) {
        // 流行 · 海陆星球：深蓝的大洋、陆地、冰盖和云，夜里陆地上亮着灯，带着小月亮
        float h = fbm(q * 1.8);
        float land = smoothstep(0.53, 0.56, h);
        vec3 sea = mix(vec3(0.02, 0.08, 0.26), vec3(0.06, 0.28, 0.48), smoothstep(0.38, 0.53, h));
        vec3 ground = mix(vec3(0.54, 0.48, 0.33), vec3(0.18, 0.36, 0.18), smoothstep(0.56, 0.64, h));
        ground = mix(ground, vec3(0.34, 0.29, 0.22), smoothstep(0.68, 0.80, h));
        col = mix(sea, ground, land);
        col = mix(col, vec3(0.93), smoothstep(0.82, 0.92, abs(p.y) + (h - 0.5) * 0.3));
        float cloud = smoothstep(0.55, 0.72, fbm(q * 2.6 + fbm(q * 1.3) * 1.6 + vec3(uTime * 0.015, 0.0, 0.0)));
        col = mix(col, vec3(0.93), cloud * 0.7);
        float id;
        emi = vec3(1.0, 0.76, 0.42) * lamps(q, land * (1.0 - cloud) * smoothstep(0.40, 0.70, fbm(q * 5.0 + 3.0)), id) * 0.8;
        night = 1.0;
        spec = 0.55 * (1.0 - land);
      } else if (uType == 10) {
        // 原声 · 水晶星球：深靛色的岩石星球，地表长着一簇簇发光的水晶（水晶见 galaxy-view.js）
        float n = fbm(q * 2.6);
        col = mix(vec3(0.09, 0.09, 0.19), vec3(0.25, 0.23, 0.42), smoothstep(0.25, 0.8, n));
        col = mix(col, vec3(0.20, 0.36, 0.46), smoothstep(0.62, 0.80, fbm(q * 1.4 + 4.0)) * 0.5);
        spec = 0.3;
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
      float spec;
      float night;
      surface(normalize(vObj), col, emi, spec, night);
      // 同风格的星球：色相只偏一点点，明暗各不相同
      float tint = (fract(uSeed * 0.618) - 0.5) * 0.24;
      col = max(hueShift(col, tint), 0.0) * (0.88 + 0.24 * fract(uSeed * 0.377));
      emi = max(hueShift(emi, tint), 0.0);

      vec3 N = normalize(vNormalW);
      vec3 V = normalize(cameraPosition - vPosW);
      vec3 L = normalize(uLightDir);
      float ndl = dot(N, L);
      float diffuse = smoothstep(-0.1, 0.55, ndl);
      emi *= 1.0 - night * diffuse;
      float highlight = pow(max(dot(N, normalize(L + V)), 0.0), 48.0) * spec * smoothstep(0.0, 0.2, ndl);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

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

  // 绕着星球的一圈平面：uMode 1 是五线谱（五条细线），2 是黑胶唱片（细密的纹路 + 一道跟着光走的反光）
  const RING_VERTEX = `
    uniform vec3 uLightDir;
    varying float vRadius;
    varying vec2 vPos;
    varying vec3 vLightLocal;
    void main() {
      vRadius = length(position.xy);
      vPos = position.xy;
      vLightLocal = uLightDir * mat3(modelMatrix);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `
  const RING_FRAGMENT = `
    uniform int uMode;
    uniform float uDim;
    uniform float uInner;
    uniform float uOuter;
    varying float vRadius;
    varying vec2 vPos;
    varying vec3 vLightLocal;
    void main() {
      float t = (vRadius - uInner) / (uOuter - uInner);
      if (t < 0.0 || t > 1.0) discard;
      // 一个像素在环上占多宽：线比像素还细时加粗并调淡，离远了不闪
      float aa = fwidth(t) + 0.0001;
      vec3 color;
      float alpha;
      if (uMode == 1) {
        float line = 0.0;
        for (int i = 0; i < 5; i++) {
          float center = 0.1 + 0.2 * float(i);
          float width = max(0.02, aa * 1.2);
          line += (1.0 - smoothstep(width * 0.5, width, abs(t - center))) * min(1.0, 0.02 / aa + 0.3);
        }
        color = vec3(0.93, 0.87, 0.74);
        alpha = clamp(line, 0.0, 1.0) * 0.85;
      } else {
        float groove = mix(0.5, 0.5 + 0.5 * sin(t * 300.0), clamp(0.01 / aa, 0.0, 1.0));
        // 曲目之间那几道光面的空槽
        float gap = min(smoothstep(0.004, 0.012, abs(t - 0.36)), smoothstep(0.004, 0.012, abs(t - 0.7)));
        float sheen = pow(abs(cos(atan(vPos.y, vPos.x) - atan(vLightLocal.y, vLightLocal.x))), 22.0);
        color = vec3(0.05, 0.05, 0.06) + vec3(0.045) * groove * gap + vec3(0.06) * (1.0 - gap)
          + vec3(0.62, 0.56, 0.46) * sheen * (0.3 + 0.7 * groove);
        alpha = smoothstep(0.0, aa * 2.0, t) * smoothstep(1.0, 1.0 - aa * 2.0, t) * 0.97;
      }
      gl_FragColor = vec4(color * uDim, alpha);
    }
  `

  // 星球身上的小东西（碎石、频谱柱、树、水晶、金链子、花瓣、音符、月亮）：
  // 很多个共用一个模型、各有各的位置和颜色。uPulse 让每一个沿自己的长轴一伸一缩（频谱柱在跳）
  const FEATURE_VERTEX = `
    uniform float uTime;
    uniform float uSeed;
    uniform float uPulse;
    varying vec3 vNormalW;
    varying vec3 vPosW;
    varying vec3 vTint;
    void main() {
      vec3 p = position;
      mat4 m = modelMatrix;
      vTint = vec3(1.0);
      #ifdef USE_INSTANCING
        float phase = fract(float(gl_InstanceID) * 0.618034 + uSeed);
        float beat = (0.5 + 0.5 * sin(uTime * (2.2 + phase * 3.5) + phase * 40.0)) * (0.6 + 0.4 * sin(uTime * 0.7 + phase * 9.0));
        p.y *= 1.0 + uPulse * beat;
        m = modelMatrix * instanceMatrix;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vTint = instanceColor;
      #endif
      vNormalW = normalize(mat3(m) * normal);
      vec4 world = m * vec4(p, 1.0);
      vPosW = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `
  const FEATURE_FRAGMENT = `
    uniform vec3 uColor;
    uniform vec3 uEmissive;
    uniform float uSpec;
    uniform float uFlat;
    uniform float uDim;
    uniform vec3 uLightDir;
    varying vec3 vNormalW;
    varying vec3 vPosW;
    varying vec3 vTint;
    void main() {
      // uFlat：按一个个平面上光（石头、水晶、树要有棱角），否则是圆滑的
      vec3 N = uFlat > 0.5 ? normalize(cross(dFdx(vPosW), dFdy(vPosW))) : normalize(vNormalW);
      vec3 V = normalize(cameraPosition - vPosW);
      if (dot(N, V) < 0.0) N = -N;
      vec3 L = normalize(uLightDir);
      float ndl = dot(N, L);
      float diffuse = smoothstep(-0.1, 0.6, ndl);
      float highlight = pow(max(dot(N, normalize(L + V)), 0.0), 36.0) * uSpec * step(0.0, ndl);
      vec3 base = uColor * vTint;
      vec3 color = base * (0.07 + diffuse) + mix(vec3(1.0), base, 0.6) * highlight + uEmissive * vTint;
      gl_FragColor = vec4(color * uDim, 1.0);
    }
  `

  // 极光：立在星球两极上的一圈光幕，一条条竖纹慢慢漂
  const AURORA_VERTEX = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `
  const AURORA_FRAGMENT = `
    uniform float uTime;
    uniform float uSeed;
    uniform float uDim;
    varying vec2 vUv;
    float hash1(float n) { return fract(sin(n) * 43758.5453); }
    // 绕一圈首尾接得上的噪声
    float loop(float x, float period) {
      float i = floor(x);
      float f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(hash1(mod(i, period) + uSeed), hash1(mod(i + 1.0, period) + uSeed), f);
    }
    void main() {
      float n = loop(vUv.x * 40.0 + uTime * 0.09, 40.0) * 0.6 + loop(vUv.x * 110.0 - uTime * 0.15, 110.0) * 0.4;
      float curtain = 0.25 + 0.75 * smoothstep(0.25, 0.75, n);
      float fade = smoothstep(0.0, 0.1, vUv.y) * pow(1.0 - vUv.y, 1.5);
      vec3 color = mix(vec3(0.22, 0.90, 0.66), vec3(0.50, 0.36, 0.95), vUv.y);
      gl_FragColor = vec4(color * curtain * fade * uDim * 0.85, 1.0);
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
    FEATURE_VERTEX,
    FEATURE_FRAGMENT,
    AURORA_VERTEX,
    AURORA_FRAGMENT,
    STAR_VERTEX,
    STAR_FRAGMENT,
    SPOT_VERTEX,
    SPOT_FRAGMENT,
  }
})(window)
