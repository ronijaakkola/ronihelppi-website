precision highp float;

/** @resolution */
uniform vec2 u_resolution;

/** @backdrop */
uniform sampler2D u_backdrop;

/**
 * @label Node width in px
 * @default 1440
 */
uniform float u_width;

/**
 * @label Edge (0 top, 1 bottom, 2 left, 3 right)
 * @default 0
 */
uniform float u_edge;

/**
 * @label Blur at the edge in px
 * @default 12
 * @range 0, 40
 */
uniform float u_blur;

/**
 * @label Dim at the edge
 * @default 0.9
 * @range 0, 1
 */
uniform float u_dim;

/**
 * @label Solid part before the fade
 * @default 0
 * @range 0, 1
 */
uniform float u_hold;

/**
 * @label Blur reach, 0 follows the dim
 * @default 0
 * @range 0, 1
 */
uniform float u_reach;

/**
 * @label Background
 * @color
 * @default #161616
 */
uniform vec3 u_bg;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float d = u_edge < 0.5 ? 1.0 - uv.y : u_edge < 1.5 ? uv.y : u_edge < 2.5 ? uv.x : 1.0 - uv.x;
  float t = 1.0 - smoothstep(u_hold, 1.0, d);
  float b = u_reach > 0.0 ? 1.0 - smoothstep(0.0, u_reach, d) : t;
  float radius = u_blur * b * u_resolution.x / u_width;

  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 96; i++) {
    float f = (float(i) + 0.5) / 96.0;
    float a = float(i) * 2.399963;
    float w = exp(-2.0 * f);
    vec2 p = gl_FragCoord.xy + vec2(cos(a), sin(a)) * sqrt(f) * radius * 2.0;
    vec4 c = texture2D(u_backdrop, p / u_resolution);
    sum += (c.rgb + u_bg * (1.0 - c.a)) * w;
    total += w;
  }
  gl_FragColor = vec4(mix(sum / total, u_bg, u_dim * t), 1.0);
}
