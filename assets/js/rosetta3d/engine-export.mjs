// Engine handoff. The game3d file is the editable source of features outside this subset.
import { makeZip } from '../rosetta2d/export/zip.mjs';
import { rotationAxes, validateScene } from './scene.mjs';
import { readLand } from './terrain.mjs';
import { unityFiles } from './unity-export.mjs';

const number = n => Math.round(n * 1e6) / 1e6;
const vec = v => 'Vector3(' + v.map(number).join(', ') + ')';
function terrainData(terrain) {
  const { row, cell, heights, half } = readLand(terrain);
  const vertices = [], triangles = [];
  for (let i=0;i<heights.length;i++) {
    const x=i%row,z=Math.floor(i/row);
    vertices.push(x*cell-half,number(heights[i]),z*cell-half);
    if (x+1<row && z+1<row) triangles.push(i,i+row,i+1,i+1,i+row,i+row+1);
  }
  return { vertices, triangles };
}
function propData(asset) {
  const bytes=atob(asset.data),vertices=[],triangles=[];
  for(let i=0;i<bytes.length;i+=9) {
    for(let j=i;j<i+6;j+=2) vertices.push(number((bytes.charCodeAt(j)*256+bytes.charCodeAt(j+1))/65535-.5));
    triangles.push(i/9);
  }
  return {vertices,triangles};
}
function meshOBJ({vertices,triangles}) {
  let text='o Mesh\n';
  for(let i=0;i<vertices.length;i+=3) text+='v '+vertices.slice(i,i+3).join(' ')+'\n';
  for(let i=0;i<triangles.length;i+=3) text+='f '+triangles.slice(i,i+3).map(n=>n+1).join(' ')+'\n';
  return text;
}
function convert(scene) {
  const meshes=[], ids=new Map();
  const objects=scene.objects.map(o=>{
    if(o.prop && !ids.has(o.prop)) ids.set(o.prop,meshes.push(propData(scene.props[o.prop]))-1);
    return { name:o.name || o.id, pos:o.pos, size:o.size, rot:o.rot, color:o.color, solid:o.solid,
      ball:o.type==='ball', mass:o.physics?.weight || 0, bounce:o.physics?.bounce || 0,
      grip:o.physics?.grip ?? .6, mesh:o.prop ? ids.get(o.prop) : -1 };
  });
  if(scene.terrain) objects.push({name:'Terrain',pos:[0,0,0],size:[1,1,1],rot:[0,0,0],color:'#679561',
    solid:true,terrain:true,mesh:meshes.push(terrainData(scene.terrain))-1});
  const exits=scene.zones.filter(z=>z.destination).map(z=>({pos:z.pos,size:z.size,target:Number(z.destination.slice(6)),label:z.label}));
  return {name:scene.name, spawn:scene.spawn.pos, yaw:scene.spawn.yaw, objects, meshes, exits};
}

function godot(files,levels,movement) {
  files['project.godot']='; Game Studio 3D\nconfig_version=5\n[application]\nconfig/name="Game Studio 3D Export"\nrun/main_scene="res://Level0.tscn"\n[rendering]\nrenderer/rendering_method="gl_compatibility"\n[physics]\n3d/default_gravity='+movement.gravity+'\n';
  files['Player.gd']=`extends CharacterBody3D

@export var speed := ${movement.walk}
@export var sprint := ${movement.run}
@export var gravity := ${movement.gravity}
@export var jump_height := ${movement.jump}
@onready var start := global_transform
var was_pressed := true

func _physics_process(dt):
    if Input.is_key_pressed(KEY_R) or position.y < -20:
        global_transform = start
        velocity = Vector3.ZERO
    var turn = float(Input.is_key_pressed(KEY_Q)) - float(Input.is_key_pressed(KEY_E))
    rotate_y(turn * dt * 2.2)
    var x = float(Input.is_key_pressed(KEY_D)) - float(Input.is_key_pressed(KEY_A))
    var z = float(Input.is_key_pressed(KEY_S)) - float(Input.is_key_pressed(KEY_W))
    var wish = transform.basis * Vector3(x, 0, z).normalized()
    var rate = sprint if Input.is_key_pressed(KEY_SHIFT) else speed
    velocity.x = wish.x * rate
    velocity.z = wish.z * rate
    if not is_on_floor():
        velocity.y -= gravity * dt
    elif Input.is_action_just_pressed("ui_accept"):
        velocity.y = sqrt(2.0 * gravity * jump_height)
    move_and_slide()
    var pressed := Input.is_key_pressed(KEY_F)
    var travel := pressed and not was_pressed
    was_pressed = pressed
    if travel:
        for exit in get_tree().get_nodes_in_group("doors"):
            if exit.overlaps_body(self):
                get_tree().change_scene_to_file(exit.get_meta("next"))
                return
`;
  levels.forEach((level,i)=>{
    const ext=['[gd_scene format=3]','[ext_resource type="Script" path="res://Player.gd" id="1"]'];
    const res=[],nodes=['[node name="Level" type="Node3D"]','[node name="Sun" type="DirectionalLight3D" parent="."]\nrotation_degrees = Vector3(-55,-30,0)\nshadow_enabled = true'];
    function resource(type,body) {
      const id='r'+res.length;
      res.push('[sub_resource type="'+type+'" id="'+id+'"]\n'+body);
      return 'SubResource("'+id+'")';
    }
    level.meshes.forEach((mesh,j)=>{
      const path='mesh_'+i+'_'+j+'.obj';
      files[path]=meshOBJ(mesh);
      ext.push('[ext_resource type="ArrayMesh" path="res://'+path+'" id="mesh'+j+'"]');
    });
    level.objects.forEach((o,j)=>{
      const name='Part'+j+'_'+o.name.replace(/[^a-zA-Z0-9_-]/g,'_');
      const type=o.mass?'RigidBody3D':o.solid?'StaticBody3D':'Node3D';
      const basis=rotationAxes(o.rot).flat().concat(o.pos).map(number);
      const body=o.mass?'\nmass = '+o.mass+'\nphysics_material_override = '+resource('PhysicsMaterial','friction = '+o.grip+'\nbounce = '+o.bounce):'';
      nodes.push('[node name="'+name+'" type="'+type+'" parent="."]\ntransform = Transform3D('+basis.join(', ')+')'+body);
      const rgb=o.color.slice(1).match(/../g).map(c=>number(parseInt(c,16)/255));
      const mat=resource('StandardMaterial3D','albedo_color = Color('+rgb.join(', ')+', 1)\ncull_mode = 2');
      const dims=o.ball?'radius = '+o.size[0]/2:'size = '+vec(o.size);
      const mesh=o.mesh>=0?'ExtResource("mesh'+o.mesh+'")':resource(o.ball?'SphereMesh':'BoxMesh',dims+(o.ball?'\nheight = '+o.size[0]:''));
      nodes.push('[node name="Visual" type="MeshInstance3D" parent="'+name+'"]\nmesh = '+mesh+'\nmaterial_override = '+mat+(o.mesh>=0?'\nscale = '+vec(o.size):''));
      if (o.solid) {
        let shape;
        if(o.terrain) {
          const m=level.meshes[o.mesh], faces=[];
          for(let k=0;k<m.triangles.length;k+=3) for(const axis of [0,2,1]) {
            const at=m.triangles[k+axis]*3;
            faces.push(...m.vertices.slice(at,at+3));
          }
          shape=resource('ConcavePolygonShape3D','backface_collision = true\ndata = PackedVector3Array('+faces.join(',')+')');
        } else shape=resource(o.ball?'SphereShape3D':'BoxShape3D',dims);
        nodes.push('[node name="Collision" type="CollisionShape3D" parent="'+name+'"]\nshape = '+shape);
      }
    });
    level.exits.forEach((door,j)=>{
      const name='Exit'+j;
      nodes.push('[node name="'+name+'" type="Area3D" parent="." groups=["doors"]]\nposition = '+vec(door.pos)+'\nmetadata/next = "res://Level'+door.target+'.tscn"',
        '[node name="Trigger" type="CollisionShape3D" parent="'+name+'"]\nshape = '+resource('BoxShape3D','size = '+vec(door.size)),
        '[node name="Sign" type="Label3D" parent="'+name+'"]\nbillboard = 1\nposition = Vector3(0,1,0)\ntext = "F - Level '+(door.target+1)+'"');
    });
    nodes.push('[node name="Player" type="CharacterBody3D" parent="."]\nposition = '+vec(level.spawn)+'\nrotation_degrees = Vector3(0,'+(180+level.yaw)+',0)\nscript = ExtResource("1")',
      '[node name="Body" type="CollisionShape3D" parent="Player"]\nposition = Vector3(0,0.85,0)\nshape = '+resource('CapsuleShape3D','radius = 0.28\nheight = 1.7'),
      '[node name="Eyes" type="Camera3D" parent="Player"]\nposition = Vector3(0,1.55,0)\ncurrent = true');
    files['Level'+i+'.tscn']=[...ext,...res,...nodes].join('\n\n')+'\n';
  });
}

export function engineArchive(target,scenes,settings,source) {
  const levels=scenes.map(s=>convert(validateScene(s)));
  if(!levels.length || levels.some(l=>l.exits.some(e=>!levels[e.target]))) throw new Error('Check the linked levels before exporting.');
  const movement={walk:settings.walkSpeed,run:settings.runSpeed,jump:settings.jumpHeight,gravity:settings.gravity};
  if(!Object.values(movement).every(v=>Number.isFinite(v)&&v>=0)) throw new Error('Check movement settings.');
  const files={'Source.game3d':source};
  if(target==='godot') godot(files,levels,movement);
  else if(target==='unity') Object.assign(files,unityFiles(levels,movement));
  else throw new Error('Unknown engine.');
  files['README.txt']=(target==='godot'?'Godot 4: Import project.godot. Wait for meshes to import and press F5. Edit Level0.tscn.':
    'Unity 6: Copy Assets/GameStudio into a new 3D project. Set Active Input Handling to Both or Input Manager (Old). Open Tools > Game Studio > Build levels, then press Play. The command creates a new scene folder and adds levels to Build Settings.')+
    '\nWASD move, Q/E turn, Space jump, Shift sprint, R reset. Press F inside a marked exit to travel.\n'+
    'First-person starter with boxes, spheres, static prop geometry, terrain, loose bodies and linked exits. Exits are direct triggers without goal prerequisites.\n'+
    'Rebuild vehicle motors, moving platforms, joints, scripts, quests, NPCs, character animation, lights, plants, water and custom materials inside the engine. Open Source.game3d in Game Studio 3D for the original.\n'+
    levels.map((l,i)=>'Level '+(i+1)+' = '+l.name).join('\n');
  return new Blob([makeZip(files)],{type:'application/zip'});
}
