import { THREE as T, GLTFLoader, MeshoptDecoder } from '../../vendor/three-bundle.min.js';

// Only opt in to same-site GLBs. A generic canvas has no extractable scene.
export function lessonModel(doc, root) {
  for (const el of doc.querySelectorAll('model-viewer[src], [data-xr-model]')) {
    try {
      const url = new URL(el.dataset.xrModel || el.getAttribute('src'), doc.baseURI);
      if (url.href.startsWith(root.href) && /\.glb$/i.test(url.pathname)) return url.href;
    } catch {}
  }
  return null;
}

export async function loadModel(url) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync(url);
  const bounds = new T.Box3().setFromObject(scene);
  if (bounds.isEmpty()) throw new Error('Empty model');
  const centre = bounds.getCenter(new T.Vector3());
  const size = bounds.getSize(new T.Vector3());
  scene.position.sub(centre);
  const body = new T.Group();
  body.add(scene);
  body.scale.setScalar(0.36 / Math.max(size.x, size.y, size.z));
  const model = new T.Group();
  model.add(body);
  model.userData.inspect = () => {
    const copy = new T.Group();
    copy.add(body.clone());
    return copy;
  };
  return model;
}
