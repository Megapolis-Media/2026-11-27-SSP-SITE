"""Build the SSP Softik walking character in metres, facing +Z."""
import argparse
import json
import math
import struct
from pathlib import Path

document = {"asset": {"version": "2.0", "generator": "SSP SOFT · New Year Softik"},
            "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [], "meshes": [],
            "materials": [], "bufferViews": [], "accessors": [], "animations": []}
binary = bytearray()

def accessor(values, width, target=None):
    is_index = width == 1 and target == 34963
    fmt = "H" if is_index else "f"
    while len(binary) % 4:
        binary.append(0)
    offset = len(binary)
    flat = [v for row in values for v in row]
    binary.extend(struct.pack("<" + fmt * len(flat), *flat))
    view = {"buffer": 0, "byteOffset": offset, "byteLength": len(binary) - offset}
    if target:
        view["target"] = target
    i = len(document["bufferViews"])
    document["bufferViews"].append(view)
    acc = {"bufferView": i, "componentType": 5123 if is_index else 5126,
           "count": len(values), "type": {1:"SCALAR", 3:"VEC3", 2:"VEC2", 4:"VEC4"}[width],
           "min": list(map(min, zip(*values))), "max": list(map(max, zip(*values)))}
    document["accessors"].append(acc)
    return len(document["accessors"]) - 1

def surface(ear=False):
    p, n, indices = [], [], []
    rows, cols = 24, 36
    for j in range(rows + 1):
        u = j / rows
        for i in range(cols + 1):
            a = 2 * math.pi * i / cols
            if ear:
                # Smooth tapered capsule: a round tip instead of a cone apex.
                b = math.pi*u
                rad = math.sin(b)*(1-.32*u)
                point = (rad*math.cos(a), -math.cos(b), rad*math.sin(a))
                normal = (math.sin(b)*math.cos(a), -math.cos(b), math.sin(b)*math.sin(a))
            else:
                b = math.pi*u
                point = (math.sin(b)*math.cos(a), -math.cos(b), math.sin(b)*math.sin(a))
                normal = point
            p.append(point)
            n.append(normal)
    for j in range(rows):
        for i in range(cols):
            a = j*(cols+1)+i
            indices.extend([(a,), (a+cols+1,), (a+1,), (a+1,), (a+cols+1,), (a+cols+2,)])
    return {"attributes":{"POSITION":accessor(p,3,34962),"NORMAL":accessor(n,3,34962)},
            "indices":accessor(indices,1,34963)}

def material(name, rgb, roughness=.26, metalness=.08):
    document["materials"].append({"name":name,"pbrMetallicRoughness":{
        "baseColorFactor":[*rgb,1],"roughnessFactor":roughness,"metallicFactor":metalness}})
    return len(document["materials"])-1

blue=material("Cobalt enamel",(.004,.095,.85),.27)
black=material("Nose and eyes",(.012,.014,.021))
lime=material("Yellow collar",(1,.72,.008),.30)
ivory=material("Eye sparkle",(.94,.97,1))
silver=material("Medal",(.74,.78,.86),.21,.65)

shapes = [surface(), surface(True)]
mesh_ids={}
def node(name, parent=None, pos=(0,0,0), scale=None, mat=None, shape=0):
    record={"name":name,"translation":list(pos)}
    if scale: record["scale"]=list(scale)
    if mat is not None:
        key=(shape,mat)
        if key not in mesh_ids:
            mesh_ids[key]=len(document["meshes"])
            document["meshes"].append({"primitives":[{**shapes[shape],"material":mat}]})
        record["mesh"]=mesh_ids[key]
    idx=len(document["nodes"]); document["nodes"].append(record)
    if parent is not None: document["nodes"][parent].setdefault("children",[]).append(idx)
    return idx

def rot(angle, axis=0):
    q=[0,0,0,math.cos(angle/2)];q[axis]=math.sin(angle/2);return q

root=node("Softik"); body=node("Body",root,(0,.57,0))
node("Chest",body,(0,.12,-.12),(.37,.45,.56),blue)
node("Collar",body,(0,.47,.15),(.32,.094,.28),lime)
node("MedalLink",body,(0,.412,.432),(.019,.037,.015),silver)
node("Tag",body,(0,.341,.435),(.078,.079,.019),silver)
# Use the actual SSP symbol from the supplied vector logo on the medallion.
logo_file=Path(__file__).resolve().parents[2]/'public/assets/ssp-symbol.png'
while len(binary)%4: binary.append(0)
image_start=len(binary);binary.extend(logo_file.read_bytes())
document['bufferViews'].append({'buffer':0,'byteOffset':image_start,'byteLength':len(binary)-image_start})
document['images']=[{'bufferView':len(document['bufferViews'])-1,'mimeType':'image/png'}]
document['samplers']=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]
document['textures']=[{'sampler':0,'source':0}]
logo_mat=material('SSP official insignia',(1,1,1),.3,0)
document['materials'][logo_mat]['pbrMetallicRoughness']['baseColorTexture']={'index':0}
document['materials'][logo_mat]['alphaMode']='BLEND'
shapes.append({'attributes':{'POSITION':accessor([(-.054,-.054,0),(.054,-.054,0),(.054,.054,0),(-.054,.054,0)],3,34962),
 'NORMAL':accessor([(0,0,1)]*4,3,34962),'TEXCOORD_0':accessor([(0,1),(1,1),(1,0),(0,0)],2,34962)},'indices':accessor([(0,),(1,),(2,),(0,),(2,),(3,)],1,34963)})
node('SSPInsignia',body,(0,.341,.456),mat=logo_mat,shape=len(shapes)-1)
head=node("HeadAim",body,(0,.63,.19))
node("Crown",head,(0,.12,.035),(.42,.47,.42),blue)
node("Muzzle",head,(0,.045,.30),(.345,.27,.315),blue)
node("Nose",head,(0,.135,.573),(.174,.132,.094),black)
for sign, side in [(-1,"L"),(1,"R")]:
    ear=node("Ear"+side,head,(sign*.239,.55,-.095),(.16,.27,.14),blue,1)
    document["nodes"][ear]["rotation"]=rot(-sign*.15,2)
    eye=node("Eye"+side,head,(sign*.175,.245,.38))
    node("Pupil"+side,eye,(0,0,0),(.06,.085,.047),black)
    node("Glint"+side,eye,(-.019,.025,.044),(.010,.026,.008),ivory)
    node("GlintSecondary"+side,eye,(.009,.008,.047),(.006,.016,.005),ivory)
# A single continuous smile follows the surface of the muzzle.
def smile_point(t):
    x=-.205+.457*t
    y=-.115+.096*((2*t-1)**2)+.016*t
    z=.30+.315*math.sqrt(max(.025,1-(x/.34)**2-((y-.045)/.252)**2))
    return [x,y,z+.004]

def smile_mesh():
    positions, normals, indices = [], [], []
    steps, sides = 48, 8
    for i in range(steps+1):
        t=i/steps; point=smile_point(t)
        p=smile_point(max(0,t-.002)); q=smile_point(min(1,t+.002))
        axis=[q[k]-p[k] for k in range(3)]
        length=math.hypot(*axis); x,y,z=[v/length for v in axis]
        d=math.hypot(x,y); normal=(-y/d,x/d,0); side=(-z*x/d,-z*y/d,d)
        radius=.0035+.006*math.sin(t*math.pi)**.6
        for j in range(sides):
            a=j*math.tau/sides
            n=[normal[k]*math.cos(a)+side[k]*math.sin(a) for k in range(3)]
            normals.append(n);positions.append([point[k]+radius*n[k] for k in range(3)])
        if i:
            for j in range(sides):
                k=(i-1)*sides+j; h=(i-1)*sides+(j+1)%sides
                indices.extend([(k,), (h,), (k+sides,), (h,), (h+sides,), (k+sides,)])
    return {"attributes":{"POSITION":accessor(positions,3,34962),"NORMAL":accessor(normals,3,34962)},"indices":accessor(indices,1,34963)}
shapes.append(smile_mesh())
node("Smile",head,mat=black,shape=len(shapes)-1)
legs=[]
for name,x,z in [("FL",-.21,.22),("FR",.21,.22),("BL",-.24,-.43),("BR",.24,-.43)]:
    joint=node("Leg"+name,body,(x,-.005,z)); legs.append(joint)
    node("Limb"+name,joint,(0,-.22,0),(.105,.25,.115),blue)
    node("Paw"+name,joint,(0,-.475,.055),(.131,.094,.168),blue)
    for toe in [-1,0,1]:
        node("Toe"+name+str(toe),joint,(toe*.060,-.487,.144),(.051,.067,.082),blue)
tail=node("Tail",body,(0,.12,-.52))
# One continuous, tapered comma-shaped curl; keep Tail pivot for animation.
def tail_mesh():
    positions,normals,indices=[],[],[]
    steps,sides=64,20
    for i in range(steps+1):
        t=i/steps;angle=-math.pi/2+t*math.pi*1.35
        center=(.04,.22+.22*math.sin(angle),-.12-.22*math.cos(angle))
        radius=.075*(1-t)**.55+.004
        for j in range(sides):
            a=j*math.tau/sides;n=(math.cos(a),math.sin(a)*math.sin(angle),-math.sin(a)*math.cos(angle))
            positions.append([center[k]+radius*n[k] for k in range(3)]);normals.append(n)
        if i:
            for j in range(sides):
                k=(i-1)*sides+j;h=(i-1)*sides+(j+1)%sides
                indices.extend([(k,),(h,),(k+sides,),(h,),(h+sides,),(k+sides,)])
    return {'attributes':{'POSITION':accessor(positions,3,34962),'NORMAL':accessor(normals,3,34962)},'indices':accessor(indices,1,34963)}
shapes.append(tail_mesh());node('TailCurl',tail,mat=blue,shape=len(shapes)-1)

def clip(name, keys):
    animation={"name":name,"samplers":[],"channels":[]}
    for idx, path, values in keys:
        t=accessor([(v[0],) for v in values],1)
        out=accessor([v[1] for v in values],len(values[0][1]))
        n=len(animation["samplers"])
        animation["samplers"].append({"input":t,"output":out,"interpolation":"LINEAR"})
        animation["channels"].append({"sampler":n,"target":{"node":idx,"path":path}})
    document["animations"].append(animation)

def rotations(idx, angles, time, axis=0):
    return (idx,"rotation",[(i*time/(len(angles)-1),rot(v,axis)) for i,v in enumerate(angles)])

clip("Idle",[(body,"translation",[(0,[0,.57,0]),(1,[0,.586,0]),(2,[0,.57,0])]),rotations(tail,[-.16,.16,-.16],2,1)])
walk=[]
for joint,sign in zip(legs,[1,-1,-1,1]):
    walk.append(rotations(joint,[0,.50*sign,0,-.50*sign,0],.8))
walk.append((body,"translation",[(i*.2,[0,.57+(.018 if i%2 else 0),0]) for i in range(5)]))
clip("Walk",walk)
clip("PressEnter",[rotations(legs[1],[0,-.82,-.18,.04,0],.60),rotations(head,[0,.055,.10,.035,0],.60)])
clip("Listen",[rotations(body,[0,.065,0],1.4,2),rotations(head,[0,-.095,0],1.4,2)])
clip("Celebrate",[rotations(tail,[0,.65,-.65,.58,-.49,0],.88,1),rotations(head,[0,-.12,0],.88,2)])
def main():
    parser=argparse.ArgumentParser();parser.add_argument("output",type=Path);args=parser.parse_args()
    args.output.parent.mkdir(parents=True,exist_ok=True)
    document["buffers"]=[{"byteLength":len(binary)}]
    chunk=json.dumps(document,separators=(",",":")).encode()
    chunk+=b" "*((-len(chunk))%4);binary.extend(b"\0"*((-len(binary))%4))
    data=struct.pack("<III",0x46546C67,2,28+len(chunk)+len(binary))
    data+=struct.pack("<II",len(chunk),0x4E4F534A)+chunk+struct.pack("<II",len(binary),0x004E4942)+binary
    args.output.write_bytes(data)
if __name__=="__main__": main()
