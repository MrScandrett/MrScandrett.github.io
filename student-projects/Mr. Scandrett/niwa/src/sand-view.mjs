/* sand-view.mjs: lights the raked sand. The heights go to the graphics card as a picture; each pixel works out which way the sand
 * faces there, so a groove two centimetres deep catches the sun on one side and holds shade on the other. */
import { THREE } from '../../../../assets/vendor/three-bundle.min.js';
import { bumps, shared } from './materials.mjs';

export function createSandView(sand, { x, z, width, depth }) {
  const half = new Uint16Array(sand.cols * sand.rows), seen = new Float32Array(sand.cols * sand.rows).fill(9), map = new THREE.DataTexture(half, sand.cols, sand.rows, THREE.RedFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter; map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; let version = -1;
  const g = new THREE.PlaneGeometry(width, depth); g.rotateX(-Math.PI / 2); g.translate(x + width / 2, 0.021, z + depth / 2);
  const material = new THREE.MeshStandardMaterial({ color: '#d8d1c2', roughness: 1 }), u = { uSand: { value: map }, uGrain: { value: bumps }, uCell: { value: new THREE.Vector2(1 / sand.cols, 1 / sand.rows) }, uSize: { value: new THREE.Vector2(width, depth) }, uCorner: { value: new THREE.Vector2(x, z) }, uHand: { value: new THREE.Vector3(0, 0, 0) } };
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCourt; uniform vec2 uCorner, uSize;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCourt = ( position.xz - uCorner ) / uSize;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vCourt; uniform sampler2D uSand, uGrain; uniform vec2 uCell, uSize; uniform float uSnow; uniform vec3 uHand;
      float deep( vec2 p ) { return texture2D( uSand, p ).r; }
      // Slope of the sand, averaged along the pixel's long side so far-off grooves fade instead of shimmering.
      vec3 slopeAt( vec2 p ) { float l = deep( p - vec2( uCell.x, 0.0 ) ), r = deep( p + vec2( uCell.x, 0.0 ) ), d = deep( p - vec2( 0.0, uCell.y ) ), t = deep( p + vec2( 0.0, uCell.y ) ); return vec3( ( l - r ) / ( 2.0 * uCell.x * uSize.x ), ( d - t ) / ( 2.0 * uCell.y * uSize.y ), deep( p ) ); }
      vec3 softSlope( vec2 p ) { vec2 dx = dFdx( p ), dy = dFdy( p ), w = length( dx ) > length( dy ) ? dx : dy; vec3 s = vec3( 0.0 ); for ( int i = 0; i < 6; i++ ) s += slopeAt( p + w * ( float( i ) / 6.0 - 0.417 ) ); return s / 6.0; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 sandy = softSlope( vCourt ); float speck = texture2D( uGrain, vCourt * uSize * 2.3 ).r, near = 1.0 - smoothstep( 0.002, 0.012, length( fwidth( vCourt * uSize ) ) );
        diffuseColor.rgb *= 1.0 + clamp( sandy.z * 15.0, -0.42, 0.14 ) + ( speck - 0.5 ) * 0.22 * near;
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.9, 0.93, 0.97 ), uSnow * 0.6 );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize( mat3( viewMatrix ) * normalize( vec3( sandy.x * 1.5, 1.0, sandy.y * 1.5 ) ) );`);
  };
  const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true;
  return {
    mesh,
    /* Sends only what changed, at most once a frame. */
    sync() {
      if (version === sand.version) return; version = sand.version; const h = sand.heights, to = THREE.DataUtils.toHalfFloat;
      for (let i = 0; i < h.length; i++) if (h[i] !== seen[i]) { seen[i] = h[i]; half[i] = to(h[i]); }
      map.needsUpdate = true;
    },
  };
}
