// A Unity editor tool builds actual editable GameObjects. All student data stays in JSON.
export function unityFiles(levels,movement) {
  return {
    'Assets/GameStudio/Editor/World.json': JSON.stringify({levels,...movement}),
    'Assets/GameStudio/StudioPlayer.cs': `using UnityEngine;
using UnityEngine.SceneManagement;

[RequireComponent(typeof(CharacterController))]
public class StudioPlayer : MonoBehaviour {
    public float walk, run, gravity, jump;
    public string[] destinations;
    public Bounds[] doors;
    Vector3 start;
    Quaternion heading;
    float vertical;
    CharacterController body;
    void Start() {
        body = GetComponent<CharacterController>();
        start = transform.position;
        heading = transform.rotation;
    }
    void Update() {
        if (transform.position.y < -20 || Input.GetKeyDown(KeyCode.R)) {
            body.enabled = false;
            transform.SetPositionAndRotation(start,heading);
            body.enabled = true;
            vertical = 0;
        }
        float dt = Time.deltaTime;
        transform.Rotate(0, ((Input.GetKey(KeyCode.E)?1:0)-(Input.GetKey(KeyCode.Q)?1:0))*126f*dt, 0);
        var dir = transform.right*Input.GetAxisRaw("Horizontal") + transform.forward*Input.GetAxisRaw("Vertical");
        float rate = Input.GetKey(KeyCode.LeftShift) ? run : walk;
        if (body.isGrounded) vertical = Input.GetKeyDown(KeyCode.Space) ? Mathf.Sqrt(2*gravity*jump) : -1;
        vertical -= gravity*dt;
        var collisions = body.Move((dir.normalized*rate + Vector3.up*vertical)*dt);
        if ((collisions & CollisionFlags.Above) != 0) vertical = Mathf.Min(0,vertical);
        if (Input.GetKeyDown(KeyCode.F)) for(int i=0;i<doors.Length;i++) {
            if (!doors[i].Intersects(body.bounds)) continue;
            SceneManager.LoadScene(destinations[i]);
            return;
        }
    }
}
`,
    'Assets/GameStudio/Editor/BuildLevels.cs': `using System;
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;

public static class BuildLevels {
    [Serializable] class Shape { public float[] vertices; public int[] triangles; }
    [Serializable] class Part {
        public string name, color;
        public bool solid, ball, terrain;
        public float[] pos, rot, size;
        public float mass, grip, bounce;
        public int mesh;
    }
    [Serializable] class Exit { public float[] pos, size; public int target; }
    [Serializable] class Level {
        public float[] spawn; public float yaw;
        public Part[] objects; public Shape[] meshes; public Exit[] exits;
    }
    [Serializable] class World { public Level[] levels; public float walk,run,jump,gravity; }
    static Vector3 Point(float[] p) => new Vector3(-p[0],p[1],p[2]);
    static Vector3 Size(float[] p) => new Vector3(p[0],p[1],p[2]);
    [MenuItem("Tools/Game Studio/Build levels")]
    public static void Generate() {
        if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        var world = JsonUtility.FromJson<World>(File.ReadAllText("Assets/GameStudio/Editor/World.json"));
        var folder = AssetDatabase.GenerateUniqueAssetPath("Assets/GameStudio/Levels");
        AssetDatabase.CreateFolder("Assets/GameStudio",Path.GetFileName(folder));
        var scenes = new List<EditorBuildSettingsScene>(EditorBuildSettings.scenes);
        string PathFor(int n) => folder+"/Level"+n+".unity";
        for(int i=0;i<world.levels.Length;i++) {
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            var level = world.levels[i];
            var light = new GameObject("Sun").AddComponent<Light>();
            light.type = LightType.Directional;
            light.transform.rotation = Quaternion.Euler(55,-35,0);
            var meshes = new List<Mesh>();
            foreach(var data in level.meshes) {
                var vertices = new Vector3[data.vertices.Length/3];
                for(int v=0;v<vertices.Length;v++) vertices[v] = new Vector3(-data.vertices[v*3],data.vertices[v*3+1],data.vertices[v*3+2]);
                var indices = data.triangles;
                for(int k=0;k<indices.Length;k+=3) { int swap=indices[k]; indices[k]=indices[k+1]; indices[k+1]=swap; }
                var m=new Mesh {indexFormat=IndexFormat.UInt32, vertices=vertices, triangles=indices};
                m.RecalculateNormals(); m.RecalculateBounds();
                AssetDatabase.CreateAsset(m,folder+"/Mesh"+i+"_"+meshes.Count+".asset");
                meshes.Add(m);
            }
            int n=0;
            var colors = new Dictionary<string,Material>();
            foreach(var p in level.objects) {
                var obj=GameObject.CreatePrimitive(p.ball?PrimitiveType.Sphere:PrimitiveType.Cube);
                obj.name=p.name;
                obj.transform.position=Point(p.pos);
                obj.transform.localScale=Size(p.size);
                obj.transform.rotation=Quaternion.AngleAxis(p.rot[0],Vector3.right)*Quaternion.AngleAxis(-p.rot[1],Vector3.up)*Quaternion.AngleAxis(-p.rot[2],Vector3.forward);
                if (p.mesh>=0) obj.GetComponent<MeshFilter>().sharedMesh=meshes[p.mesh];
                if (!p.solid || p.terrain) UnityEngine.Object.DestroyImmediate(obj.GetComponent<Collider>());
                if (p.terrain) obj.AddComponent<MeshCollider>().sharedMesh=meshes[p.mesh];
                if (!colors.TryGetValue(p.color,out var mat)) {
                    mat=new Material(Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard"));
                    if (ColorUtility.TryParseHtmlString(p.color,out var color)) mat.color=color;
                    AssetDatabase.CreateAsset(mat,folder+"/Color"+i+"_"+colors.Count+".mat");
                    colors[p.color]=mat;
                }
                obj.GetComponent<Renderer>().sharedMaterial=mat;
                if(p.mass>0) {
                    obj.AddComponent<Rigidbody>().mass=p.mass;
                    var surface = new PhysicsMaterial {bounciness=p.bounce,staticFriction=p.grip,dynamicFriction=p.grip};
                    AssetDatabase.CreateAsset(surface,folder+"/Surface"+i+"_"+n+".physicMaterial");
                    obj.GetComponent<Collider>().sharedMaterial=surface;
                }
                n++;
            }
            var player=new GameObject("Player");
            player.transform.position=Point(level.spawn);
            player.transform.rotation=Quaternion.Euler(0,-level.yaw,0);
            var body=player.AddComponent<CharacterController>();
            body.height=1.7f; body.radius=.28f; body.center=Vector3.up*.85f; body.stepOffset=.3f;
            var control=player.AddComponent<StudioPlayer>();
            control.walk=world.walk; control.run=world.run; control.jump=world.jump; control.gravity=world.gravity;
            control.destinations=new string[level.exits.Length]; control.doors=new Bounds[level.exits.Length];
            for(int j=0;j<level.exits.Length;j++) {
                var exit=level.exits[j];
                control.destinations[j]=PathFor(exit.target).Replace(".unity","");
                control.doors[j]=new Bounds(Point(exit.pos),Size(exit.size));
                var sign=new GameObject("Exit").AddComponent<TextMesh>();
                sign.transform.position=Point(exit.pos)+Vector3.up;
                sign.characterSize=.15f; sign.anchor=TextAnchor.MiddleCenter;
                sign.text="F - Level "+(exit.target+1);
            }
            var cam=new GameObject("Main Camera").AddComponent<Camera>();
            cam.tag="MainCamera"; cam.transform.SetParent(player.transform,false);
            cam.transform.localPosition=Vector3.up*1.55f;
            cam.gameObject.AddComponent<AudioListener>();
            if(!EditorSceneManager.SaveScene(scene,PathFor(i))) throw new IOException("Could not save level");
            scenes.Add(new EditorBuildSettingsScene(PathFor(i),true));
        }
        EditorBuildSettings.scenes=scenes.ToArray();
        AssetDatabase.SaveAssets();
        EditorSceneManager.OpenScene(PathFor(0));
    }
}
`
  };
}
