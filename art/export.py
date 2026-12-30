"""Exports each collection of the "Models" scene to assets/models/<collection>.glb.

Run it with `pnpm models`. In the .blend file:
- 1 unit is 1 game unit, models face -Y, with their feet at the origin of their parent;
- models may be moved apart to work on them: they are exported from the origin;
- each colour is a material, whose name can be used by the game to replace it.
"""

import os

import bpy

output = os.path.join(os.path.dirname(bpy.data.filepath), "..", "assets", "models")
os.makedirs(output, exist_ok=True)

scene = bpy.data.scenes["Models"]
bpy.context.window.scene = scene

for collection in scene.collection.children:
    for item in scene.objects:
        item.select_set(item.name in collection.objects)
        if item.name in collection.objects and item.parent is None:
            item.location = (0, 0, 0)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(output, f"{collection.name}.glb"),
        export_format="GLB",
        use_selection=True,
        use_active_scene=True,
        export_apply=True,
        export_yup=True,
        export_animations=False,
        export_texcoords=False,
    )
