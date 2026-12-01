"""Normalize a licensed external GLB to a single grounded, sized lot for review."""
import argparse
import hashlib
import json
import sys
from pathlib import Path
import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument("--input", type=Path, required=True)
parser.add_argument("--receipt", type=Path, required=True)
parser.add_argument("--output", type=Path, required=True)
parser.add_argument("--width", type=float, default=.92)
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
receipt = json.loads(args.receipt.read_text())
if not all(receipt.get(field) for field in ("author","source","license","sha256","approvedBy")):
    raise ValueError("An asset needs an explicit license and provenance review")
if hashlib.sha256(args.input.read_bytes()).hexdigest()!=receipt["sha256"]:
    raise ValueError("Receipt is for a different source file")
if args.input.suffix.lower()!=".glb" or args.output.suffix.lower()!=".glb" or not 0<args.width<=1:
    raise ValueError("Expected GLB and a lot width in (0,1]")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(args.input.resolve()))
meshes=[node for node in bpy.context.scene.objects if node.type=="MESH"]
if not meshes:
    raise ValueError("No mesh in asset")
points=[obj.matrix_world@Vector(point) for obj in meshes for point in obj.bound_box]
lo=Vector([min(v[i] for v in points) for i in range(3)])
hi=Vector([max(v[i] for v in points) for i in range(3)])
extent=max(hi.x-lo.x,hi.y-lo.y)
if extent<.000001:
    raise ValueError("Degenerate footprint")
anchor=bpy.data.objects.new("EFG lot pivot",None)
bpy.context.collection.objects.link(anchor)
for node in list(bpy.context.scene.objects):
    if node!=anchor and not node.parent:
        node.parent=anchor
scale=args.width/extent
anchor.scale=(scale,)*3
anchor.location=Vector((-(hi.x+lo.x)/2,-(hi.y+lo.y)/2,-lo.z))*scale
for item in meshes:
    if item.data.uv_layers:
        continue
    bpy.ops.object.select_all(action="DESELECT")
    item.select_set(True)
    bpy.context.view_layer.objects.active=item
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(island_margin=.015)
    bpy.ops.object.mode_set(mode="OBJECT")
bpy.ops.export_scene.gltf(filepath=str(args.output.resolve()),export_format="GLB",export_apply=True)
args.output.with_suffix(".provenance.json").write_text(json.dumps({**receipt,"input":args.input.name,
    "outputSha256":hashlib.sha256(args.output.read_bytes()).hexdigest(),"status":"experimental"},indent=2)+"\n")
