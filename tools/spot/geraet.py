"""
Rechnet die iPhones für die Plakate als echte 3D Geräte, mit Cycles.

    python geraet.py szenen.json <ausgabe> [name ...]

Braucht das Paket bpy (Blender als Modul, Python 3.13). Heraus kommt je Szene
ein PNG mit durchsichtigem Grund. Hintergrund, Partikel und Text setzt
`bilder4.html` darüber und darunter, damit die Schrift scharf bleibt.
Auf den Geräten sind nur echte Aufnahmen aus `app/`.
"""
import bpy, bmesh, json, math, os, sys
from mathutils import Euler, Matrix, Vector
from PIL import Image, ImageDraw, ImageFont

HIER = os.path.dirname(os.path.abspath(__file__))
W, H, T, R = 7.18, 14.96, 0.84, 1.12   # Zentimeter, iPhone Pro
SCHIRM = 0.155                          # Rand bis zum Bild
PX = (1170, 2532)


def schrift():
    """Satoshi fett als TTF, PIL liest kein woff2."""
    ziel = "/tmp/satoshi-fett.ttf"
    if not os.path.exists(ziel):
        from fontTools.ttLib import TTFont
        from fontTools.varLib.instancer import instantiateVariableFont
        f = TTFont(f"{HIER}/../../apps/ios/www/schrift/satoshi-variable.woff2"); f.flavor = None
        instantiateVariableFont(f, {"wght": 700}).save(ziel)
    return ziel


def schirmbild(name, ziel, uhr="9:41", ab=0):
    """Aufnahme mit Statusleiste. Die Aufnahmen beginnen unter ihr, deshalb rückt das Bild herunter."""
    quelle = Image.open(f"{HIER}/app/{name}.jpg").convert("RGB")
    kopf = 118
    bild = Image.new("RGB", PX, quelle.getpixel((4, 4)))
    bild.paste(quelle.crop((0, ab, PX[0], min(quelle.height, ab + PX[1] - kopf))), (0, kopf))
    if ab:  # gescrollt: die Kopfzeile bleibt oben stehen, wie in der App
        bild.paste(quelle.crop((0, 0, PX[0], 150)), (0, kopf))
    if quelle.height - ab < PX[1] - kopf:
        rest = quelle.crop((0, quelle.height - 1, PX[0], quelle.height)).resize((PX[0], PX[1] - kopf - quelle.height + ab))
        bild.paste(rest, (0, kopf + quelle.height - ab))
    d = ImageDraw.Draw(bild)
    f = ImageFont.truetype(schrift(), 50)
    d.text((205, 78), uhr, font=f, fill="white", anchor="mm")
    x = 905
    for i, h in enumerate((14, 21, 28, 36)):
        d.rounded_rectangle((x + i * 14, 96 - h, x + i * 14 + 9, 96), 3, fill="white")
    d.rounded_rectangle((985, 60, 1053, 96), 11, outline=(190, 190, 195), width=3)
    d.rounded_rectangle((991, 66, 1036, 90), 6, fill="white")
    d.rounded_rectangle((1057, 71, 1061, 85), 2, fill=(190, 190, 195))
    d.rounded_rectangle((400, 2496, 770, 2508), 6, fill=(225, 228, 232))
    bild.save(ziel)
    return ziel


def umriss(inset, n=14):
    """Rechteck mit weichen Ecken, wie das Gehäuse: Superellipse statt Kreisbogen."""
    w, h, r = W / 2 - inset, H / 2 - inset, max(0.05, R - inset)
    p = []
    for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(n + 1):
            a = (q + i / n) * math.pi / 2
            c, s = abs(math.cos(a)), abs(math.sin(a))
            e = 2 / 2.35
            p.append((sx * (w - r + r * c ** e), sy * (h - r + r * s ** e)))
    return p


def flaeche(name, inset, z, mat, uv=False):
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z)) for x, y in umriss(inset, 24)]
    f = bm.faces.new(vs)
    if uv:
        l = bm.loops.layers.uv.new()
        w, h = W - 2 * inset, H - 2 * inset
        for k in f.loops:
            k[l].uv = (k.vert.co.x / w + .5, k.vert.co.y / h + .5)
    return objekt(name, bm, mat, False)


def objekt(name, bm, mat, glatt=True):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    me.materials.append(mat)
    if glatt:
        for p in me.polygons: p.use_smooth = True
    return o


def stoff(name, farbe, metall=0.0, rau=0.4, lack=0.0, leuchten=0.0, bild=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*farbe, 1)
    b.inputs["Metallic"].default_value = metall
    b.inputs["Roughness"].default_value = rau
    b.inputs["Coat Weight"].default_value = lack
    b.inputs["Coat Roughness"].default_value = 0.03
    if bild:
        # Der Schirm spiegelt kaum, sonst liegt ein grauer Schleier über der App
        b.inputs["Specular IOR Level"].default_value = .06
        t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(bild); t.interpolation = "Cubic"
        m.node_tree.links.new(t.outputs[0], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = leuchten
    return m


def geraet(bild, rahmen):
    teile = []
    metall = stoff("Rahmen", rahmen, 1.0, 0.24)
    bm = bmesh.new()
    k = 0.17
    profil = [(k * (1 - math.sin(a)), T / 2 - k * (1 - math.cos(a))) for a in [i / 6 * math.pi / 2 for i in range(7)]]
    ringe = [(i, z) for i, z in profil] + [(i, -z) for i, z in reversed(profil)]
    reihen = [[bm.verts.new((x, y, z)) for x, y in umriss(i, 24)] for i, z in ringe]
    for a, b in zip(reihen, reihen[1:]):
        for j in range(len(a)):
            q = (j + 1) % len(a)
            bm.faces.new((a[j], b[j], b[q], a[q]))
    bm.faces.new(reihen[0]); bm.faces.new(list(reversed(reihen[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    koerper = objekt("Körper", bm, metall); teile.append(koerper)
    # Deckel flach halten, sonst zieht das Glätten Schlieren über die Kante
    koerper.data.polygons[-1].use_smooth = koerper.data.polygons[-2].use_smooth = False
    teile.append(flaeche("Glas", 0.085, T / 2 + .004, stoff("Glas", (.002, .002, .003), 0, .12, 1)))
    teile.append(flaeche("Bild", SCHIRM, T / 2 + .008, stoff("Bild", (0, 0, 0), 0, .4, .1, 1.0, bild), True))

    def kasten(x, y, z, bx, by, bz, mat, rund):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object
        o.scale = (bx, by, bz); bpy.ops.object.transform_apply(location=False, scale=True)
        m = o.modifiers.new("r", "BEVEL"); m.width = rund; m.segments = 8
        o.data.materials.append(mat)
        for p in o.data.polygons: p.use_smooth = True
        teile.append(o)
    schwarz = stoff("Insel", (0, 0, 0), 0, .3, 0)
    kasten(0, H / 2 - .76, T / 2 + .009, 2.12, .62, .012, schwarz, .005)
    insel = teile.pop(); bpy.data.objects.remove(insel)
    # Dynamic Island als flache Pille
    bm = bmesh.new(); hw, hr = 1.06, .305
    vs = [bm.verts.new((s * (hw - hr) + hr * math.cos(a), H / 2 - .72 + hr * math.sin(a), T / 2 + .012))
          for s, von in ((1, -math.pi / 2), (-1, math.pi / 2)) for a in [von + i / 20 * math.pi for i in range(21)]]
    bm.faces.new(vs); teile.append(objekt("Insel", bm, schwarz, False))
    for r, z, mat in ((.13, .014, stoff("Linse", (.004, .008, .03), 0, .1, 1)), (.055, .016, stoff("Linse2", (.02, .05, .16), .3, .1, 1))):
        bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=32, radius=r)
        o = objekt("Linse", bm, mat, False); o.location = (.74, H / 2 - .72, T / 2 + z); teile.append(o)
    for x, y, l in ((W / 2, 2.6, 1.75), (-W / 2, 4.1, .55), (-W / 2, 2.75, 1.05), (-W / 2, 1.35, 1.05)):
        kasten(x, y, 0, .1, l, .3, metall, .045)
    # Antennenstreifen
    streifen = stoff("Streifen", tuple(c * .35 for c in rahmen), .2, .5)
    for sx in (1, -1):
        for sy in (1, -1):
            kasten(sx * W / 2 - sx * .046, sy * (H / 2 - 1.75), 0, .1, .055, T - .3, streifen, .01)
    e = bpy.data.objects.new("Gerät", None); bpy.context.collection.objects.link(e)
    for o in teile: o.parent = e
    return e


def licht(ort, ziel, groesse, watt, farbe=(1, 1, 1), glanz=True):
    d = bpy.data.lights.new("L", "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y = groesse
    d.energy = watt; d.color = farbe
    o = bpy.data.objects.new("L", d); bpy.context.collection.objects.link(o)
    o.visible_glossy = glanz
    o.location = ort; o.rotation_euler = (Vector(ziel) - Vector(ort)).to_track_quat("-Z", "Y").to_euler()


def rechne(s, aus):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    hell = s.get("hell", False)
    ton = s.get("ton", [.35, .75, 1])
    for i, g in enumerate(s["geraete"]):
        b = schirmbild(g["bild"], f"{aus}/schirm-{s['name']}-{i}.png", s.get("uhr", "9:41"), g.get("ab", 0))
        e = geraet(b, (.62, .66, .7) if hell else (.36, .39, .43))
        e.location = g["ort"]; e.rotation_euler = Euler([math.radians(x) for x in g["dreh"]], "YXZ")
        e.scale = [g.get("gross", 1)] * 3
    w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    # Ein Studio aus Verlauf: oben hell, unten dunkel. Das Metall braucht etwas zum Spiegeln.
    tc, sep, ramp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB")
    l.new(tc.outputs["Generated"], sep.inputs[0]); l.new(sep.outputs["Y"], ramp.inputs[0]); l.new(ramp.outputs[0], n["Background"].inputs[0])
    ramp.color_ramp.elements[0].color = (.30, .42, .55, 1) if hell else (.004, .008, .012, 1)
    ramp.color_ramp.elements[1].color = (.95, .98, 1, 1) if hell else (.05, .09, .12, 1)
    n["Background"].inputs[1].default_value = .75 if hell else .6
    licht((-16, 14, 20), (0, 0, 0), (9, 18), 2600 if hell else 1500, glanz=False)
    licht((19, 4, 5), (0, 0, 0), (3, 22), 2200 if hell else 2300, (.9, .97, 1) if hell else ton)
    licht((-19, 0, -3), (0, 0, 0), (3, 22), 900 if hell else 2600, (.85, .95, 1) if hell else ton)
    licht((0, 20, -8), (0, 0, 0), (26, 4), 1500 if hell else 2200, (1, 1, 1) if hell else ton)
    if s.get("boden") is not None:
        bpy.ops.mesh.primitive_plane_add(size=300, location=(0, s["boden"], 0), rotation=(math.radians(-90), 0, 0))
        bpy.context.object.is_shadow_catcher = True
    cam = bpy.data.cameras.new("K"); k = bpy.data.objects.new("K", cam); bpy.context.collection.objects.link(k); sc.camera = k
    c = s.get("kamera", {})
    cam.lens = c.get("linse", 85); cam.sensor_width = 36; cam.sensor_fit = "HORIZONTAL"
    k.location = c.get("ort", [0, 0, 62]); ziel = Vector(c.get("ziel", [0, 0, 0]))
    # Oben bleibt oben. Mit to_track_quat kippte das Bild, sobald das Ziel neben der Achse lag.
    z = (k.location - ziel).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x)
    k.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
    if c.get("blende"):
        cam.dof.use_dof = True; cam.dof.aperture_fstop = c["blende"]; cam.dof.focus_distance = (Vector(c.get("scharf", ziel)) - k.location).length
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"
    f = float(os.environ.get("FEIN", "1"))
    sc.cycles.samples = int(os.environ.get("PROBEN", "96")); sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6; sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = (int(m * f) for m in s.get("mass", (1080, 1350)))
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
    sc.render.filepath = os.path.join(aus, s["name"] + ".png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    schrift()
    szenen, aus, nur = json.load(open(sys.argv[1])), os.path.abspath(sys.argv[2]), sys.argv[3:]
    os.makedirs(aus, exist_ok=True)
    for s in szenen:
        if not nur or s["name"] in nur: rechne(s, aus)
