struct Params {
  texel: vec2f,
  time: f32,
  darkMode: f32,
}

@group(0) @binding(0) var<uniform> params: Params;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let aspect = select(1.0, params.texel.y / max(params.texel.x, 0.0001), params.texel.x > 0.0);
  let p = vec2f((uv.x - 0.5) * aspect, uv.y - 0.5);
  let dist = length(p);

  // Subtle Vercel-style architectural coordinate grid
  let scale = 14.0;
  let gv = abs(fract(p * scale - 0.5) - 0.5) / (fwidth(p * scale) + 0.001);
  let gridLine = 1.0 - min(min(gv.x, gv.y), 1.0);

  // Subtle monochrome radar pulse
  let ringWave = sin(dist * 16.0 - params.time * 1.0) * 0.5 + 0.5;
  let radialFade = smoothstep(0.95, 0.08, dist);
  let spotGlow = smoothstep(0.65, 0.0, length(p - vec2f(0.16, -0.12)));

  let darkBase = vec3f(0.0, 0.0, 0.0);        // #000000 pure black
  let lightBase = vec3f(0.980, 0.980, 0.980); // #FAFAFA pure off-white
  let neutralInk = vec3f(0.93, 0.93, 0.93);
  let darkGrid = vec3f(0.18, 0.18, 0.18);
  let lightGrid = vec3f(0.84, 0.84, 0.84);

  let base = mix(lightBase, darkBase, params.darkMode);
  let gridTint = mix(lightGrid, darkGrid, params.darkMode);

  var color = mix(base, gridTint, gridLine * radialFade * 0.28);
  let highlightColor = mix(vec3f(0.88, 0.88, 0.88), neutralInk, params.darkMode);
  color = mix(color, highlightColor, spotGlow * (0.03 + 0.015 * ringWave) * params.darkMode);
  color += highlightColor * gridLine * ringWave * radialFade * 0.025 * params.darkMode;

  return vec4f(color, 1.0);
}
