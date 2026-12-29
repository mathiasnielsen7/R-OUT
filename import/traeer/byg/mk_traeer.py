# Bygger træmodellerne (modeller/traeer.json + teksturer/*.webp) ud fra de to CC-BY-4.0-GLB-filer fra Sketchfab.
# Brug: python3 mk_traeer.py <Birk.glb> <low_poly_forest_tree_pack.glb> <udmappe>
# Kræver: pip install trimesh numpy pillow matplotlib
# Hver model normaliseres: fod i y=0, højde 1, kroneradius ca. 1 (95 %-fraktil af kronen over 35 % af højden).
# Ved placering skaleres modellen til træets højde (y) og kroneradius (x og z) i meter.
import sys,os,io,json,hashlib
import numpy as np,trimesh
from PIL import Image
import matplotlib.colors as mc
BIRK,PAKKE,UD=sys.argv[1],sys.argv[2],sys.argv[3]
os.makedirs(os.path.join(UD,'modeller'),exist_ok=True);os.makedirs(os.path.join(UD,'teksturer'),exist_ok=True)
TEX=[];MODELS=[];tcache={}
def greenify(img):
  # efterårsgule blade i løvtræspakken farves grønne (ændring af originalen, jf. CC BY 4.0)
  a=np.asarray(img.convert('RGBA')).astype(np.float32)/255;hsv=mc.rgb_to_hsv(a[...,:3]);h=hsv[...,0]*360
  m=(h>28)&(h<70)&(hsv[...,1]>0.3)
  hsv[...,0]=np.where(m,(95+(h-45)*0.3)/360,hsv[...,0]);hsv[...,2]=np.where(m,hsv[...,2]*0.85,hsv[...,2])
  a[...,:3]=mc.hsv_to_rgb(hsv);return Image.fromarray((a*255).astype(np.uint8),'RGBA')
def addtex(img,maxs,green=False):
  k=(hashlib.md5(img.tobytes()).hexdigest(),green)
  if k not in tcache:
    im=(greenify(img) if green else img).convert('RGBA');im.thumbnail((maxs,maxs),Image.LANCZOS)
    fn='tex_%d.webp'%len(TEX);im.save(os.path.join(UD,'teksturer',fn),'WEBP',quality=85,method=6);TEX.append(fn);tcache[k]=len(TEX)-1
  return tcache[k]
def model(name,art,typ,meshes,maxs=1024,green=False,w=1):
  V=np.vstack([m.vertices for m in meshes]);y0=V[:,1].min();H=V[:,1].max()-y0
  base=V[V[:,1]<y0+0.1*H];cx,cz=np.median(base[:,[0,2]],axis=0)
  up=V[V[:,1]>y0+0.35*H];R=np.percentile(np.hypot(up[:,0]-cx,up[:,2]-cz),95)
  parts=[]
  for m in meshes:
    v=m.vertices.copy();v[:,0]=(v[:,0]-cx)/R;v[:,2]=(v[:,2]-cz)/R;v[:,1]=(v[:,1]-y0)/H
    ti=addtex(m.visual.material.baseColorTexture,maxs,green)
    parts.append({'t':ti,'p':np.round(v,4).ravel().tolist(),'u':np.round(m.visual.uv,4).ravel().tolist(),'n':np.round(m.vertex_normals,3).ravel().tolist(),'i':m.faces.ravel().tolist()})
  MODELS.append({'name':name,'art':art,'type':typ,'w':w,'kildeHoejde':round(float(H),2),'flader':int(sum(len(m.faces) for m in meshes)),'parts':parts})
def load(p):
  s=trimesh.load(p);ms={}
  for n in s.graph.nodes_geometry:
    T,g=s.graph[n];m=s.geometry[g].copy();m.apply_transform(T);ms[n]=m
  return ms
B=load(BIRK)
for i,m in enumerate(B.values()):model('birk%d'%i,'løvtræ (birk)',0,[m],1024,w=2)
L=load(PAKKE)
g=lambda k:L['Background_Tree_Atlas%s_Background_Tree_Atlas_0'%k]
model('birk_lp','løvtræ',0,[L['Tree_Trunk_02_Tree_Trunk_02_0'],L['Tree_Branches_02_Tree_Branches_02_0']],1024,True)
model('birk_lp2','løvtræ (enkel)',0,[g('.001')],1024,True)
model('gran_B','nåletræ (gran)',1,[L['Tree_Trunk_01.002_Tree_Trunk_01_0'],L['Tree_Branches_01.002_Tree_Branches_01_0']])
model('gran_C','nåletræ (gran)',1,[L['Tree_Trunk_01.001_Tree_Trunk_01_0'],L['Tree_Branches_01_Tree_Branches_01_0']])
model('gran_D','nåletræ (gran)',1,[L['Tree_Trunk_01_Tree_Trunk_01_0'],L['Tree_Branches_01.001_Tree_Branches_01_0']])
for k,n,a in [('','aedelgran','nåletræ (ædelgran)'),('.002','gran','nåletræ (gran, enkel)'),('.003','fyr','nåletræ (fyr)'),('.005','fyr2','nåletræ (fyr)'),('.006','aedelgran2','nåletræ (ædelgran)'),('.007','fyr3','nåletræ (fyr)')]:model(n,a,1,[g(k)])
json.dump({'teksturer':TEX,'modeller':MODELS},open(os.path.join(UD,'modeller','traeer.json'),'w'),separators=(',',':'),ensure_ascii=False)
print(len(TEX),'teksturer',len(MODELS),'modeller')
