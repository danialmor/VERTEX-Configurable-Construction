"""Model 04 independent prototype. Dimensions are provisional, not surveyed."""
import bpy, math, json, os
from mathutils import Vector
from pathlib import Path
out=Path(os.environ.get("MODEL04_OUTPUT","model04-output"))
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def mat(name,c,metal=0,rough=.5):
    m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF"); p.inputs["Base Color"].default_value=(*c,1); p.inputs["Metallic"].default_value=metal; p.inputs["Roughness"].default_value=rough
    return m
con=mat("Concrete",(.48,.49,.51)); stone=mat("Stone",(.65,.62,.57)); steel=mat("Steel",(.12,.16,.19),.65); wood=mat("Timber",(.38,.21,.11)); green=mat("Foliage",(.12,.32,.08)); blue=mat("Cold water",(.04,.32,.8)); red=mat("Hot water",(.7,.05,.04)); gold=mat("Electrical",(.8,.55,.04)); soil=mat("Soil",(.27,.14,.08)); fabrics=[mat("Fabric "+str(i),c) for i,c in enumerate([(.6,.48,.35),(.28,.38,.43),(.45,.48,.31),(.55,.36,.31),(.42,.42,.48),(.68,.62,.49),(.34,.45,.44)])]
screed=mat("Foam concrete screed",(.57,.56,.53),rough=.88)
groups={}
def attach(o,key,name,m):
    if key not in groups:
        c=bpy.data.collections.new(key); scene.collection.children.link(c); groups[key]=c
    c=groups[key]
    for old in list(o.users_collection): old.objects.unlink(o)
    c.objects.link(o); o.name=key+"::"+name; o["layer_id"]=key; o["object_id"]=o.name; o.data.materials.append(m)
    return o
def box(key,name,pos,size,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos); o=bpy.context.object; o.dimensions=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return attach(o,key,name,m)
def pipe(key,name,a,b,r,m):
    v=Vector(b)-Vector(a); bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=v.length,location=(Vector(a)+Vector(b))/2); o=bpy.context.object; o.rotation_euler=v.to_track_quat('Z','Y').to_euler(); return attach(o,key,name,m)
def k(kind,level,part): return "m4:"+kind+":"+(level+":" if level else "")+part
W,D,H=36,16,3.15
for i in range(12):
    x=1.5+i*3
    pipe(k("foundation",None,"foundation-piles"),f"pile{i}",(x,4,-13),(x,4,-9.7),.4,con)
    pipe(k("retention",None,"retaining-piles"),f"pile{i}",(x,16.6,-10),(x,16.6,0),.35,con)
box(k("foundation",None,"foundation-slab"),"raft",(18,8,-9.7),(36,16,.6),con)
box(k("excavation",None,"excavated-soil"),"cutaway base",(18,8,-13.4),(39,19,.5),soil)
for n in range(-3,8):
    level="B"+str(-n) if n<0 else "G" if n==0 else "L"+str(n)
    z=n*H
    box(k("structure",level,"floor-slab"),"slab",(18,8,z),(36,16,.24),con)
    for i,x in enumerate([.5,7,14,21,28,35.5]):
        for j,y in enumerate([.5,8,15.5]):
            box(k("structure",level,"columns"),f"column{i}-{j}",(x,y,z+H/2),(.45,.45,H-.24),con)
        box(k("structure",level,"beams"),f"beam{i}",(x,8,z+H-.3),(.35,16,.4),con)
    for i,y in enumerate([.5,8,15.5]):
        box(k("structure",level,"beams"),f"cross{i}",(18,y,z+H-.3),(36,.35,.4),con)
    for i,(part,m) in enumerate([("cold-water-pipes",blue),("hot-water-pipes",red),("drainage-pipes",steel)]):
        x=10+i*.3; key=k("mech",level,part)
        pipe(key,"riser",(x,1,z),(x,1,z+H),.08,m)
        pipe(key,"branch",(x,1,z+2.5-i*.2),(x,13,z+2.5-i*.2),.07,m)
    key=k("elec",level,"conduits-and-trays")
    box(key,"tray",(18,2,z+2.65),(30,.24,.07),gold)
    # Separate non-structural screed on every applicable level.
    box(k("foam",level,"floor-screed"),"screed",(18,8,z+.155),(35.8,15.8,.07),screed)
    if n>0:
        for i,x in enumerate([4,12,24,32]):
            box(k("masonry",level,"partitions"),f"wall{i}",(x,11,z+1.4),(.15,9,2.6),stone)
            key=k("decor",level,"seating-and-tables"); m=fabrics[(n+i)%7]
            box(key,f"sofa{i}-base",(x,5,z+.38),(2.2,.85,.45),m)
            box(key,f"sofa{i}-back",(x,5.36,z+.78),(2.2,.18,.55),m)
            for j in range(3): box(key,f"sofa{i}-cushion{j}",(x-.7+j*.7,4.9,z+.65),(.65,.64,.15),m)
            box(key,f"table{i}",(x,3.7,z+.48),(1.1,.65,.12),wood)
            box(k("decor",level,"beds-and-cabinets"),f"bed{i}",(x,12,z+.45),(1.6,2,.55),m)
        for i in range(9):
            x=2+i*4
            box(k("facade",level,"cladding-panels"),f"pier{i}",(x,15.8,z+1.5),(.65,.3,2.8),stone)
            box(k("frames",level,"window-frames"),f"frame{i}",(x+.5,15.8,z+1.5),(.08,.15,2.6),steel)
    if n<0:
        for i in range(8): box(k("parking",level,"parking-markings"),f"line{i}",(2+i*4,4,z+.20),(.06,4,.015),gold)
        for i in range(3):
            key=k("mech",level,"equipment"); x=30+i*1.5
            pipe(key,f"tank{i}",(x,12,z+.2),(x,12,z+1.9),.45,red)
            pipe(key,f"outlet{i}",(x,12,z+1.2),(x,10.8,z+1.2),.1,steel)
            box(key,f"pump{i}-base",(x,10.4,z+.22),(.85,.65,.16),con)
            pipe(key,f"pump{i}-motor",(x-.32,10.4,z+.48),(x+.32,10.4,z+.48),.19,steel)
            pipe(key,f"pump{i}-housing",(x+.28,10.4,z+.48),(x+.46,10.4,z+.48),.24,blue)
            pipe(key,f"pump{i}-discharge",(x+.38,10.4,z+.48),(x+.38,10.4,z+1.2),.08,blue)
            for j in range(5):
                pipe(key,f"pump{i}-fin{j}",(x-.27+j*.09,10.4,z+.48),(x-.24+j*.09,10.4,z+.48),.205,steel)
            pipe(key,f"valve{i}-body",(x,11.25,z+1.2),(x,11.55,z+1.2),.16,steel)
            pipe(key,f"valve{i}-stem",(x,11.4,z+1.2),(x,11.4,z+1.48),.035,steel)
            pipe(key,f"valve{i}-handle",(x-.16,11.4,z+1.48),(x+.16,11.4,z+1.48),.035,red)
z=8*H
box(k("roof",None,"paving"),"roof deck",(18,8,z),(36,16,.25),stone)
for i in range(8):
    x=2+i*4.5
    box(k("roof",None,"planter-boxes"),f"planter{i}",(x,14,z+.4),(2,1,.6),wood)
    for j in range(3):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.55,location=(x-.6+j*.6,14,z+1)); attach(bpy.context.object,k("roof",None,"vegetation"),f"plant{i}-{j}",green)
for i,x in enumerate([5,12,24,31]):
    for j,y in enumerate([4,8]): box(k("roof",None,"pergolas-and-timber"),f"post{i}-{j}",(x,y,z+1.3),(.15,.15,2.5),wood)
for i in range(16): box(k("roof",None,"pergolas-and-timber"),f"slat{i}",(5+i*.45,6,z+2.6),(.15,4.5,.15),wood)
box(k("roof",None,"stair-equipment-room"),"room",(18,12,z+1.4),(4,4,2.6),con)
meshes=[o for o in scene.objects if o.type=="MESH"]
assert len(meshes)>300 and len({o["object_id"] for o in meshes})==len(meshes)
assert all(o["layer_id"] in groups for o in meshes)
assert all(k("foam",level,"floor-screed") in groups for level in ["B3","B2","B1","G"]+["L"+str(i) for i in range(1,8)])
manifest={"status":"prototype","visual_validation":"pending","objects":[{"name":o.name,"layer_id":o["layer_id"]} for o in meshes]}
(out/"manifest.json").write_text(json.dumps(manifest,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str((out/"Model04.blend").resolve()))
bpy.ops.export_scene.gltf(filepath=str((out/"Model04.glb").resolve()),export_format="GLB",export_extras=True)
bpy.ops.object.camera_add(location=(63,-52,45)); cam=bpy.context.object; cam.rotation_euler=(Vector((18,8,8))-cam.location).to_track_quat("-Z","Y").to_euler(); cam.data.type="ORTHO"; cam.data.ortho_scale=61; scene.camera=cam
scene.world=bpy.data.worlds.new("Studio"); scene.world.use_nodes=True; scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.32,.36,.45,1)
bpy.ops.object.light_add(type="AREA",location=(12,-10,40)); bpy.context.object.data.energy=3500; bpy.context.object.data.shape="DISK"; bpy.context.object.data.size=25
scene.render.engine="CYCLES"; scene.cycles.samples=32; scene.cycles.use_denoising=False; scene.render.resolution_x=1000; scene.render.resolution_y=1000; scene.render.resolution_percentage=100; scene.render.filepath=str((out/"preview.png").resolve()); bpy.ops.render.render(write_still=True)
