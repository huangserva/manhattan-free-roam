"""Blender 5.3, run with --background --factory-startup --disable-autoexec --python this.py -- <source dir>.
Extract only the CC0 fittings used on this block. No linked or external files are evaluated.
"""
from pathlib import Path
import bpy, math, hashlib, sys, struct
from mathutils import Vector

files = {
 'Charge_Assets_Geometry_Nodes.blend': '7e212ef5b0c86edcf8550a7f8fa61bb86001b06c2e7ebac0ba7d09a890efc29e',
 'Charge_Assets_Industrial_Factory_Tech_Panels.blend': 'c59d3e921cdc8d6435960f35bf309bf9c335f7f43d84bd56e7203cc83bde4c51'
}
source = Path(sys.argv[sys.argv.index('--') + 1])
dest = Path(__file__).resolve().parents[1] / 'src/midtown/fittings.bin'
out = bytearray(b'NYS1')
for name,sha in files.items():
    src = source/name
    assert hashlib.sha256(src.read_bytes()).hexdigest() == sha
    bpy.ops.wm.open_mainfile(filepath=str(src), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    if 'Tech Panel Ventilation' in bpy.data.collections:
        scene.collection.children.link(bpy.data.collections['Tech Panel Ventilation'])
    else:
        for key in ('GEO Grated Floor', 'GEO Pipe'):
            scene.collection.objects.link(bpy.data.objects[key])
    for ob in list(scene.objects):
        ob.hide_viewport = False
        ob.hide_set(False)
        for mod in list(ob.modifiers):
            if mod.type == 'BEVEL': mod.show_viewport = False
            if mod.type != 'NODES' or not ob.name.startswith('GEO '): continue
            tree = mod.node_group
            slot = next(n for n in tree.nodes if n.type=='GROUP_OUTPUT' and n.is_active_output).inputs[0]
            orig = slot.links[0].from_socket
            if ob.name == 'GEO Grated Floor':
                # Export one authentic grate cell. Repeat it at the size of this roof's air intake.
                orig = tree.nodes['Extrude Mesh.005'].outputs[0]
            else:
                for k,v in {'Input_4':10,'Input_6':5,'Input_13':5,'Input_12':False,'Input_11':True}.items():
                    getattr(mod.properties.inputs,k).value = v
            real = tree.nodes.new('GeometryNodeRealizeInstances')
            tree.links.new(orig,real.inputs[0])
            tree.links.new(real.outputs[0],slot)
        if ob.name == 'GEO Pipe':
            dec = ob.modifiers.new('Reduce fittings for WebGL','DECIMATE')
            dec.ratio = .16
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    for ob in sorted(scene.objects,key=lambda o:o.name):
        inst = ob.evaluated_get(deps)
        mesh = inst.to_mesh()
        mesh.calc_loop_triangles()
        part = {'GEO Grated Floor':1,'GEO Pipe':2}.get(ob.name,3+int(ob.name.split('.')[-1] if '.' in ob.name else 0))
        pos = [inst.matrix_world @ v.co for v in mesh.vertices]
        tris = [t for t in mesh.loop_triangles if t.area > 1e-9]
        assert 0 < len(pos) < 65536 and 0<len(tris)<65536
        out.extend(struct.pack('<4H',part,len(pos),len(tris),0))
        # A tenth of a millimeter, from Blender Z-up into the game's Y-up.
        for x,y,z in pos: out.extend(struct.pack('<3h',round(x*10000),round(z*10000),round(-y*10000)))
        for t in tris: out.extend(struct.pack('<3H',*t.vertices))
        print(part,ob.name,len(pos),len(tris))
        inst.to_mesh_clear()
dest.write_bytes(out)
print(len(out),'bytes',hashlib.sha256(out).hexdigest())
