// Decides whether this device should get the 3D splat scene or the still
// backup image. Screen size no longer matters: a capable phone gets the scene
// (GaussianCanvas already lowers its splat budget and pixel ratio on phones).
//
// The backup image is used when:
//  - the visitor has data saver switched on
//  - the device reports little memory or very few CPU cores (Chrome/Android
//    report these; Safari doesn't, so iPhones are judged on WebGL alone)
//  - WebGL2 isn't available, or only through a slow software renderer
export default function canRender3D(): boolean {
  if (typeof window === "undefined") return false;

  const nav = window.navigator as any;
  if (nav.connection && nav.connection.saveData) return false;
  if (nav.deviceMemory && nav.deviceMemory < 4) return false;
  if (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) return false;

  let gl: WebGL2RenderingContext | null = null;
  try {
    const canvas = document.createElement("canvas");
    // failIfMajorPerformanceCaveat refuses software (CPU) rendering
    gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  } catch (e) {
    gl = null;
  }
  if (!gl) return false;

  let capable = true;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = String(
    info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  );
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu)) capable = false;
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) capable = false;

  // free the test context straight away; browsers cap how many can exist
  const lose = gl.getExtension("WEBGL_lose_context");
  if (lose) lose.loseContext();

  return capable;
}
