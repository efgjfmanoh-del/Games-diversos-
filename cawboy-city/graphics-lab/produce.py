"""Blender headless authoring for the original Cawboy City district library."""
import argparse
import json
import math
import random
import sys
import tempfile
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from textures import SURFACES, maps

manifest = json.loads((HERE / "library.json").read_text())
parser = argparse.ArgumentParser()
parser.add_argument("--output", type=Path, required=True)
parser.add_argument("--asset", action="append", choices=manifest["assets"])
options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
options.output.mkdir(parents=True, exist_ok=True)


class Workshop:
    def __init__(self, directory, low):
        self.directory = directory
        self.low = low
        self.groups = defaultdict(list)
        self.materials = {}
        self.rng = random.Random(1885)

    def material(self, name):
        if name in self.materials:
            return self.materials[name]
        rgb, rough, metal, style = SURFACES[name]
        material = bpy.data.materials.new(name)
        material.diffuse_color = tuple(v/255 for v in rgb)+(1,)
        material.use_nodes = True
        nodes = material.node_tree.nodes
        link = material.node_tree.links.new
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = rough
        shader.inputs["Metallic"].default_value = metal
        color, normal = maps(name, self.directory)
        image = nodes.new("ShaderNodeTexImage")
        image.image = bpy.data.images.load(str(color), check_existing=True)
        link(image.outputs["Color"], shader.inputs["Base Color"])
        if style == "leaf":
            material.use_backface_culling = False
            if bpy.app.version < (4,2,0):
                material.blend_method = "CLIP"
                material.alpha_threshold = .5
            mask = nodes.new("ShaderNodeMath")
            mask.operation = "GREATER_THAN"
            mask.inputs[1].default_value = .5
            link(image.outputs["Alpha"], mask.inputs[0])
            link(mask.outputs[0], shader.inputs["Alpha"])
        elif name != "glass":
            material.use_backface_culling = True
        if name == "glass":
            shader.inputs["Emission Color"].default_value = (.26,.12,.042,1)
            shader.inputs["Emission Strength"].default_value = .20
        if not self.low and style not in ("leaf","plain"):
            detail = nodes.new("ShaderNodeTexImage")
            detail.image = bpy.data.images.load(str(normal), check_existing=True)
            detail.image.colorspace_settings.name = "Non-Color"
            normal_map = nodes.new("ShaderNodeNormalMap")
            normal_map.inputs["Strength"].default_value = .48
            link(detail.outputs["Color"], normal_map.inputs["Color"])
            link(normal_map.outputs["Normal"], shader.inputs["Normal"])
        self.materials[name] = material
        return material

    def mesh(self, label, verts, faces, mat, bevel=0, card=False):
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(verts, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(label, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(self.material(mat))
        uv = mesh.uv_layers.new(name="UVMap")
        for polygon in mesh.polygons:
            axis = max(range(3), key=lambda k: abs(polygon.normal[k]))
            axes = [k for k in range(3) if k != axis]
            for idx, loop in enumerate(polygon.loop_indices):
                v = mesh.vertices[mesh.loops[loop].vertex_index].co
                uv.data[loop].uv = [(0,0),(1,0),(1,1),(0,1)][idx] if card else (v[axes[0]]*2.25, v[axes[1]]*2.25)
        if bevel and not self.low:
            if hasattr(mesh, "use_auto_smooth"):
                mesh.use_auto_smooth = True
            modifier = obj.modifiers.new("Soft tool-cut edges", "BEVEL")
            modifier.width = bevel
            modifier.segments = 1
            normal = obj.modifiers.new("Weighted planed normals", "WEIGHTED_NORMAL")
            normal.keep_sharp = True
        self.groups[mat].append(obj)
        return obj

    def board(self, name, x, y, z, w, d, h, mat, tilt=0, edge=.003):
        verts = [(a*w/2,b*d/2,c*h/2) for a,b,c in
                 [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
        obj = self.mesh(name, verts, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat,edge)
        obj.location = (x,y,z)
        obj.rotation_euler.y = tilt
        return obj

    def limb(self, name, points, radii, mat, sides=7):
        vertices, faces = [], []
        for i, point in enumerate(points):
            heading = (Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])).normalized()
            frame = heading.to_track_quat("Z","Y")
            for j in range(sides):
                angle = j*math.tau/sides
                irregular = 1 + .12*math.sin(j*2+i)
                vertices.append(Vector(point)+frame@Vector((math.cos(angle)*radii[i]*irregular,math.sin(angle)*radii[i],0)))
            if i:
                for j in range(sides):
                    a=(i-1)*sides+j
                    b=(i-1)*sides+(j+1)%sides
                    faces.append((a,b,b+sides,a+sides))
        faces.extend((tuple(reversed(range(sides))),tuple(range(len(vertices)-sides,len(vertices)))))
        obj = self.mesh(name, vertices, faces, mat)
        for poly in obj.data.polygons:
            poly.use_smooth = len(poly.vertices)==4
        return obj

    def join(self):
        bpy.ops.object.select_all(action="DESELECT")
        for name, objects in self.groups.items():
            for obj in objects:
                bpy.context.view_layer.objects.active = obj
                obj.select_set(True)
                for modifier in list(obj.modifiers):
                    bpy.ops.object.modifier_apply(modifier=modifier.name)
            bpy.context.view_layer.objects.active = objects[0]
            bpy.ops.object.join()
            joined = bpy.context.object
            joined.name = "surface_" + name
            joined.select_set(False)


def glazing(a, x, y, z, large=False):
    w = .148 if large else .11
    h = .20 if large else .146
    a.board("recess lining",x,y,z,w+.043,.024,h+.042,"timber")
    a.board("pane",x,y+.015,z,w,.015,h,"glass")
    for side in [-1,1]:
        a.board("window stile",x+side*w/2,y+.028,z,.017,.015,h+.023,"paint_cream")
        a.board("window rail",x,y+.028,z+side*h/2,w+.025,.015,.018,"paint_cream")
    a.board("mullion",x,y+.028,z,.011,.015,h,"paint_cream")
    if not a.low:
        a.board("window sill",x,y+.041,z-h*.56,w+.060,.047,.026,"oak")


def shell(a,w,d,h,mat,base=.06,center=.0):
    a.board("rough sill",0,center,base/2,w+.024,d+.022,base,"sandstone")
    a.board("wall lining",0,center,base+h/2,w-.016,d-.015,h,"timber",edge=.007)
    n = 8 if not a.low else 4
    for i in range(n):
        z=base+h*(i+.5)/n
        bias=a.rng.uniform(-.003,.003)
        for side in [-1,1]:
            a.board("lap siding",0,center+side*d/2,z,w,.024,h/n*.95,mat,edge=.004)
            a.board("side siding",side*(w/2-.002),center,z,.021,d+.013,h/n*.94,mat,edge=.004)
        if bias and not a.low:
            a.board("exposed wood edge",bias,center+d/2+.013,z-h/(n*2),w*.96,.004,.004,"oak",edge=0)
    for x in [-w/2,w/2]:
        for y in [-d/2,d/2]:
            a.board("corner timber",x,center+y,base+h/2,.043,.039,h+.016,"timber")


def gable(a,w,d,z,rise,center=0):
    for y in [-d/2,d/2]:
        a.mesh("gable infill",[(-w/2,center+y,z),(w/2,center+y,z),(0,center+y,z+rise)],
               [(0,1,2) if y<0 else (2,1,0)],"timber")
    angle=math.atan2(rise,w/2)
    slope=math.hypot(rise,w/2)+.046
    for side in [-1,1]:
        a.board("roof underdeck",side*w*.255,center,z+rise*.52,slope,d+.126,.032,"roof",tilt=side*angle)
        # Alternating shingle joints, varying overlap and color by course.
        cols=7 if not a.low else 3
        steps=5 if not a.low else 2
        for course in range(steps):
            t=(course+.53)/steps
            for i in range(cols):
                yy=center+(i-(cols-1)/2)*((d+.112)/cols)
                yy+= ((course%2)*.007)+a.rng.uniform(-.003,.003)
                zz=z+rise*(1-t)+.025+a.rng.uniform(-.001,.003)
                mat="roof" if (i+2*course)%5 else "timber"
                a.board("split cedar shingle",side*t*w/2,yy,zz,slope/steps*1.13,(d+.11)/cols*.94,.014,mat,tilt=side*angle,edge=.002)
    a.board("ridge flashing",0,center,z+rise+.033,.051,d+.121,.025,"timber")


def entrance(a,x,y,z=.205,h=.27):
    a.board("door recess",x,y,z,.206,.028,h+.033,"timber")
    for i in range(4):
        a.board("door plank",x+(i-1.5)*.039,y+.019,z,.037,.015,h,"oak")
    for dx in [-.103,.103]:
        a.board("door casing",x+dx,y+.024,z,.025,.024,h+.045,"paint_cream")
    a.board("lintel",x,y+.024,z+h*.55,.228,.024,.023,"paint_cream")
    a.board("handle",x+.052,y+.039,z,.019,.012,.026,"copper")


def porch(a,w,front,height):
    a.board("porch deck",0,front+.10,.077,w,.20,.054,"timber")
    for i in range(6 if not a.low else 3):
        a.board("worn porch plank",0,front+.026+i*(.028 if not a.low else .055),.106,w,.025 if not a.low else .048,.017,"oak")
    a.board("step",0,front+.215,.031,w*.55,.095,.057,"timber")
    for x in [-w*.435,w*.435]:
        a.board("turned support",x,front+.174,(height+.09)/2,.034,.039,height-.085,"paint_cream")
        a.board("post foot",x,front+.174,.131,.047,.049,.055,"timber")
        a.board("corbel",x,front+.17,height-.038,.062,.07,.038,"oak")
    canopy=a.board("porch canopy",0,front+.092,height,w+.03,.233,.040,"roof")
    canopy.rotation_euler.x=-.105
    a.board("porch fascia",0,front+.207,height-.017,w+.04,.022,.043,"paint_cream")


def barrel(a,x,y,z,scale=1):
    a.limb("oak staves",[(x,y,z),(x,y,z+.066*scale),(x,y,z+.115*scale)],[.040*scale,.052*scale,.043*scale],"oak",10)
    for height in [.023,.087]:
        a.limb("iron hoop",[(x,y,z+height*scale),(x,y,z+(height+.012)*scale)],[.050*scale]*2,"rusted_iron",10)


def building(a,name):
    if name == "tower":
        for x in [-.245,.245]:
            for y in [-.243,.243]:
                a.board("masonry pier",x,y,.05,.102,.10,.10,"sandstone")
                a.board("principal post",x,y,.41,.066,.066,.74,"oak")
        for sign in [-1,1]:
            a.limb("tension bracing",[(-.23,sign*.244,.14),(.24,sign*.244,.70)],[.019,.019],"timber",5)
            a.limb("tension bracing",[(sign*.244,-.24,.70),(sign*.244,.24,.14)],[.017,.019],"timber",5)
        a.board("tank carrier",0,0,.793,.65,.65,.079,"timber")
        n=18 if not a.low else 10
        for j in range(n):
            angle=j*math.tau/n
            board=a.board("vertical stave",math.cos(angle)*.263,math.sin(angle)*.263,1.025,.031,.092,.423,"oak")
            board.rotation_euler.z=angle
        for z in [.852,1.006,1.189]:
            a.limb("riveted tank ring",[(0,0,z),(0,0,z+.025)],[.280,.28],"rusted_iron",24)
        a.limb("conical fitted roof",[(0,0,1.244),(0,0,1.366)],[.317,.042],"roof",18)
        a.limb("supply pipe",[(.19,.14,.05),(.19,.14,.78),(.15,.14,.889)],[.021,.021,.021],"copper",8)
        for x in [-.069,.069]:
            a.board("ladder rail",x,.34,.52,.019,.028,1.0,"timber")
        for z in (i*.087+.11 for i in range(11)):
            a.board("ladder rung",0,.346,z,.137,.021,.018,"oak")
        return
    residential=name in ("cabin","ranch")
    w,d,h,offset,paint = {
        "cabin":(.68,.59,.43,-.026,"oak"),
        "ranch":(.77,.52,.50,-.075,"paint_sage"),
        "saloon":(.76,.56,.76,-.058,"paint_red"),
        "sheriff":(.73,.61,.63,-.045,"paint_cream"),
        "store":(.79,.56,.62,-.06,"oak"),
    }[name]
    front=d/2+offset
    shell(a,w,d,h,paint,center=offset)
    roof_base=h+.063
    gable(a,w,d,roof_base,.19 if residential else .11,offset)
    entrance(a,0 if name!="ranch" else -.14,front+.014,.247 if name=="saloon" else .207,.31 if name=="saloon" else .258)
    for x in ([-w*.29,w*.29] if name!="ranch" else [.14,.27]):
        glazing(a,x,front+.012,h*.60,name=="store")
    if name!="cabin":
        porch(a,w*.99,front,.46 if residential else .46)
    if name=="cabin":
        a.board("threshold plank",0,front+.060,.055,.277,.139,.062,"timber")
        a.board("wood pile ledge",.19,front+.081,.085,.215,.107,.035,"oak")
        for i in range(5):
            a.limb("split firewood",[(.13+i*.024,front+.06,.11),(.13+i*.024,front+.14,.145)],[.019,.015],"timber",5)
    if name=="ranch":
        shell(a,.26,.27,.26,"oak",center=-.31)
        gable(a,.26,.25,.31,.09,-.31)
        for x in [-.37,.36]:
            a.board("fence post",x,.425,.08,.028,.030,.16,"oak")
    if residential or name=="sheriff":
        a.board("brick stack",w*.29,offset-.13,roof_base+.139,.098,.106,.322,"brick")
        a.board("chimney crown",w*.29,offset-.13,roof_base+.313,.130,.132,.042,"sandstone")
        a.board("flue mouth",w*.29,offset-.13,roof_base+.334,.075,.073,.006,"timber")
    if not residential:
        a.board("false front",0,front+.013,h+.081,w+.023,.052,.20,paint)
        a.board("cornice",0,front+.020,h+.196,w+.082,.081,.037,"timber")
        a.board("carved sign backing",0,front+.054,h+.081,w*.77,.031,.101,"timber")
        text = bpy.data.curves.new("set sign text","FONT")
        text.body={"saloon":"SALOON", "sheriff":"SHERIFF", "store":"GENERAL"}[name]
        text.align_x="CENTER"
        text.align_y="CENTER"
        text.size=.081 if name=="saloon" else .074
        text.extrude=.0008
        letters=bpy.data.objects.new("raised sign lettering",text)
        bpy.context.collection.objects.link(letters)
        letters.location=(0,front+.076,h+.080)
        letters.rotation_euler=(math.pi/2,0,math.pi)
        letters.data.materials.append(a.material("paint_cream"))
        if name=="saloon":
            for x in [-.24,.24]:
                glazing(a,x,front+.018,.58)
        if name=="store":
            barrel(a,.28,front+.130,.105,.95)
            a.board("freight crate",-.25,front+.138,.14,.130,.118,.137,"oak")
        if name=="sheriff":
            for x in [-.244,-.213,-.183]:
                a.board("forged window bar",x,front+.045,h*.60,.011,.019,.161,"rusted_iron")


def foliage(a):
    a.limb("crooked cottonwood substrate",[(0,0,0),(-.025,.02,.22),(.013,.016,.59),(.075,-.04,.95),(.105,-.065,1.12)],[.087,.065,.054,.029,.008],"bark")
    for i in range(4):
        phi=i*math.pi/2+.18*i
        a.limb("exposed root",[(0,0,.09),(math.cos(phi)*.10,math.sin(phi)*.10,.036),(math.cos(phi)*.23,math.sin(phi)*.23,.007)],[.052,.029,.008],"bark",6)
    for i in range(7 if not a.low else 5):
        phi=i*2.399
        x,y=math.cos(phi)*(.17+i*.026),math.sin(phi)*(.17+i*.026)
        h=.72+(i%4)*.102
        tip=(x,y,h+.15)
        a.limb("ascending branch",[(.005,.009,.44+i*.043),(x*.49,y*.48,h-.08),tip],[.026,.017,.005],"bark",6)
        cards=15 if not a.low else 7
        for j in range(cards):
            phi2=j*2.4
            pl=Vector(tip)+Vector((math.cos(phi2)*a.rng.uniform(.012,.21),math.sin(phi2)*a.rng.uniform(.01,.20),a.rng.uniform(-.07,.19)))
            ax=Vector((math.cos(phi2),math.sin(phi2),a.rng.uniform(-.55,.55))).normalized()*a.rng.uniform(.09,.15)
            ay=Vector((math.cos(phi2+1.4),math.sin(phi2+1.4),a.rng.uniform(.55,1.3))).normalized()*a.rng.uniform(.10,.16)
            a.mesh("foliage card",[pl-ax-ay,pl+ax-ay,pl+ax+ay,pl-ax+ay],[(0,1,2,3)],"leaf",card=True)


def forage(a):
    for i in range(3):
        x=(i-1)*.13
        a.board("forage core",x,0,.07,.13,.17,.13,"straw",edge=.011)
        for j in range(7 if not a.low else 3):
            a.board("split stalk",x+math.sin(j*5)*.053,math.cos(j)*.06,.133,.006,.162,.008,"straw",edge=0)
        for j in [-.05,.05]:
            a.board("bale twine",x+j,0,.14,.009,.178,.011,"timber",edge=0)


with tempfile.TemporaryDirectory(prefix="efg-textures-") as directory:
    texture_dir = Path(directory)
    for name in options.asset or list(manifest["assets"]):
        levels = [False,True] if manifest["assets"][name]["lod"] else [False]
        for low in levels:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            art = Workshop(texture_dir, low)
            func={"cottonwood":foliage,"hay":forage}.get(name)
            if func:
                func(art)
            else:
                building(art,name)
            # glTF has no text curve primitive.
            for item in list(bpy.context.scene.objects):
                if item.type=="FONT":
                    bpy.ops.object.select_all(action="DESELECT")
                    item.select_set(True)
                    bpy.context.view_layer.objects.active=item
                    bpy.ops.object.convert(target="MESH")
                    art.groups["paint_cream"].append(bpy.context.object)
            art.join()
            name_out = name + ("-lod" if low else "") + ".glb"
            bpy.ops.export_scene.gltf(filepath=str(options.output / name_out), export_format="GLB",
                export_apply=True, export_animations=False, export_materials="EXPORT", export_texcoords=True, export_normals=True)
            print("Graphics Lab produced", name_out, flush=True)
