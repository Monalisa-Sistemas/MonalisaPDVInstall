import * as T from "three";

// Keep the quantized Meshopt geometry and its decode transform. The shader bends
// windward tips in world space, leaving roots fixed and preserving the mesh.
const gardens = new WeakMap();
function garden(parent, model) {
  const clock = { value: 0 };
  function layer(name) {
    const original = model.getObjectByName(name);
    original.updateWorldMatrix(true, false);
    const material = original.material.clone();
    material.vertexColors = true;
    material.side = T.DoubleSide;
    material.roughness = 0.81;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = clock;
      shader.vertexShader =
        "uniform float breeze; attribute vec3 _blade; varying vec2 blade;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
 #include <begin_vertex>
 blade=_blade.xy; vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 float height=max(0.,p.y-.6);
 float gust=sin(1.61*breeze+p.z*.51+p.x*.34)+.39*sin(2.13*breeze+p.z*.41-height);
 float rustle=sin(dot(p,vec3(7.,4.,3.))+breeze*4.15);
 float flex=height*height*.0067;
 float flutter=smoothstep(0.,.38,height)*(1.-smoothstep(.46,.78,height)+smoothstep(1.95,2.7,height));
 vec3 offset=vec3(flex*gust+flutter*(.037*gust+.018*rustle),.017*flutter*rustle,flex*.49*gust+.012*flutter*rustle);
 mat3 orientation=mat3(instanceMatrix);
 transformed+=offset*orientation/dot(orientation[0],orientation[0]);
 `,
        );
      shader.fragmentShader =
        "varying vec2 blade;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
       #include <color_fragment>
       vec2 bladeUV=blade*2.-1.;
       if(dot(bladeUV,bladeUV)>1.) discard;
       float midrib=1.-smoothstep(.0,.07,abs(bladeUV.x));
       diffuseColor.rgb*=.91+midrib*.29+bladeUV.y*.14;
      `,
        );
    };
    const mesh = new T.InstancedMesh(original.geometry, material, 8);
    mesh.count = 0;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    parent.add(mesh);
    return (x, z, angle) => {
      const place = new T.Matrix4().makeRotationY(angle).setPosition(x, 0, z);
      mesh.setMatrixAt(mesh.count++, place.multiply(original.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
    };
  }
  return {
    canopy: layer("Canopy"),
    border: layer("Border"),
    update(time) {
      clock.value = time;
    },
  };
}
export function plant(scene, gltfScene, x, z, tree) {
  if (!gardens.has(scene)) gardens.set(scene, garden(scene, gltfScene));
  const plants = gardens.get(scene);
  plants.border(x, z, x * 2.31 + z);
  if (tree) plants.canopy(x, z, x * 1.11 - z * 0.87);
  return plants.update;
}
