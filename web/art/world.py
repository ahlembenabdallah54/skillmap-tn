import sys; from kit import *
def terrain(R=1.55,depth=1.5,seed=1,top='#9be3c4',rock='#6d63b8',rim='#efeaff',flat=1.0,loc=(0,0,0),n=72,parent=None):
    rnd=random.Random(seed); ph=[rnd.uniform(0,6.28) for _ in range(6)]
    def out(a): return 1+.07*math.sin(2*a+ph[0])+.05*math.sin(3*a+ph[1])+.03*math.sin(5*a+ph[2])
    def ringm(levels,m,cap0=False,cap1=False,jag=0):
        v=[];f=[]
        for li,(r,z) in enumerate(levels):
            for j in range(n):
                a=2*math.pi*j/n; q=out(a)*r; dz=0
                if jag and li>0: q*=1+jag*(.5*math.sin(7*a+ph[3]+li)+.5*math.sin(11*a+ph[4]-li*1.7)); dz=jag*.8*math.sin(5*a+ph[5]+li*2)
                v.append((q*math.cos(a),q*math.sin(a)*flat,z+dz))
        for i in range(len(levels)-1):
            for j in range(n): f.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
        if cap0:
            c=mesh('cap',v[:n],[tuple(range(n))],m,smooth=False,parent=parent); c.location=loc
        if cap1: f.append(tuple(range((len(levels)-1)*n,len(levels)*n))[::-1])
        o=mesh('terr',v,[t[::-1] for t in f],m,parent=parent); o.location=loc; return o
    ringm([(R*.93,.0),(R*.985,-.012),(R,-.05),(R*.985,-.13)],mat(top,.8),cap0=True)
    ringm([(R*.985,-.12),(R*1.0,-.16),(R*.985,-.24),(R*.93,-.28)],mat(rim,.55))
    ringm([(R*.94,-.26),(R*.86,-.26-depth*.16),(R*.66,-.26-depth*.40),(R*.42,-.26-depth*.68),(R*.2,-.26-depth*.9),(R*.04,-.26-depth)],mat(rock,.75),jag=.13,cap1=True)
def tree(x,y,s=1,col='#4fcf9f',z=0):
    cyl((x,y,z+.09*s),.03*s,.18*s,mat('#7a63b5',.7),bevel=0); ball((x,y,z+.30*s),(.17*s,.17*s,.2*s),mat(col,.65))
def pad(x=0,y=-1.12,acc=BLUE,z=0):
    cyl((x,y,z+.035),.27,.07,mat('#f5f3ff',.4),bevel=.02); ring((x,y,z+.075),.2,.022,mat(acc,.3,emit=2.2))
def windows(x,y,z0,w,d,h,col,emit,seed,sx=.07,sz=.10,dens=.75,parent=None):
    r=random.Random(seed); v=[];f=[]
    def quad(a,b,c,e): i=len(v); v.extend([a,b,c,e]); f.append((i,i+1,i+2,i+3))
    nx=max(1,int(w/sx/1.7)); ny=max(1,int(d/sx/1.7)); nz=max(1,int((h-.1)/sz/1.6)); e=.004
    for k in range(nz):
        z=z0+.08+(k+.5)*(h-.12)/nz
        for i in range(nx):
            if r.random()<dens: u=x-w/2+(i+.5)*w/nx; quad((u-sx/2,y-d/2-e,z-sz/2),(u+sx/2,y-d/2-e,z-sz/2),(u+sx/2,y-d/2-e,z+sz/2),(u-sx/2,y-d/2-e,z+sz/2))
        for i in range(ny):
            for s in(-1,1):
                if r.random()<dens: u=y-d/2+(i+.5)*d/ny; X=x+s*(w/2+e); quad((X,u-sx/2,z-sz/2),(X,u+sx/2,z-sz/2),(X,u+sx/2,z+sz/2),(X,u-sx/2,z+sz/2))
    if v: mesh('win',v,f,mat(col,.3,emit=emit),smooth=False,parent=parent)
def scene(w,h,samples,target=(0,0,.05),ortho=4.3,night=False):
    reset(w,h,samples); world('#cfdcff' if not night else '#5a6fd0',.62 if not night else .42)
    k=1 if not night else .36
    sun((math.radians(48),math.radians(-22),math.radians(-28)),3.0*k,'#fff1de' if not night else '#a9bbff',.12)
    area((5,-3,3),target,5,260*(1 if not night else .5),'#a9c2ff'); area((-3,5,2),target,4,260,'#a98cff')
    cam((0,-12,7.6),target,ortho=ortho)
W=lambda:mat('#f6f5ff',.35,coat=.4)
def programming():
    terrain(seed=2,top='#a8c8ff',rock='#5a6cc4'); pad(acc=BLUE)
    b=mat(BLUE,.35,coat=.5)
    for s in(-1,1):
        tube([(s*.42,.1,1.5),(s*.70,.1,1.5),(s*.72,.1,1.1),(s*.72,.1,.98),(s*.95,.1,.80),(s*.72,.1,.62),(s*.72,.1,.5),(s*.70,.1,.1),(s*.42,.1,.1)],.105,b)
    for i,(w,c) in enumerate(((.5,MINT),(.72,'#f6f5ff'),(.38,AMBER),(.6,VIOLET))): box((-.36+w/2,.08,1.32-i*.28),(w,.16,.13),mat(c,.35,emit=.5),bevel=.05)
    tree(-1.15,.35);tree(1.2,.25,.8);tree(-1.0,-.55,.7)
    box((.85,-.65,.13),(.26,.26,.26),W(),rot=(0,0,.5));box((1.08,-.45,.09),(.18,.18,.18),b,rot=(0,0,.2))
def data():
    terrain(seed=5,top='#9fdcf0',rock='#4f74bd'); pad(acc=BLUE)
    for i,(h,c) in enumerate(((.55,VIOLET),(.95,BLUE),(1.4,'#2f6ff0'),(1.05,MINT))): box((-.72+i*.44,.28-.05*i,h/2),(.33,.33,h),mat(c,.3,coat=.6),bevel=.05); box((-.72+i*.44,.28-.05*i,h+.012),(.25,.25,.03),mat('#eafcff',.3,emit=1.4),bevel=.01)
    e=empty((.98,-.42,.34),(math.radians(70),0,math.radians(-12)))
    import math as m
    for a0,a1,c,off in((0,250,AMBER,0),(250,360,BLUE,.05)):
        n=30; mid=m.radians((a0+a1)/2); v=[(0,0,-.05),(0,0,.05)]; 
        for i in range(n+1):
            a=m.radians(a0+(a1-a0)*i/n); v+= [(.33*m.cos(a),.33*m.sin(a),-.05),(.33*m.cos(a),.33*m.sin(a),.05)]
        f=[]
        for i in range(n): b=2+2*i; f+=[(0,b+2,b),(1,b+1,b+3),(b,b+2,b+3,b+1)]
        f+=[(0,2,3,1),(0,1,2*n+3,2*n+2)]
        o=mesh('pie',v,f,mat(c,.35,coat=.4),smooth=False,parent=e); o.location=(off*m.cos(mid),off*m.sin(mid),0)
    tree(-1.2,.0);tree(-1.0,-.6,.8);tree(1.2,.4,.9)
def ai():
    terrain(seed=8,top='#cbb9ff',rock='#6a4fc0'); pad(acc=VIOLET)
    cyl((0,.15,.10),.62,.2,W(),r2=.5,bevel=.04); cyl((0,.15,.28),.30,.18,mat(VIOLET,.35,coat=.5),r2=.2)
    ball((0,.15,1.02),.36,mat('#c9b8ff',.2,emit=2.4)); ring((0,.15,1.02),.62,.028,W(),rot=(1.15,.3,0)); ring((0,.15,1.02),.74,.022,mat(BLUE,.3,emit=1),rot=(1.75,-.45,0))
    pts=[(-.72,.15,1.45),(.70,.1,1.50),(.92,.15,.78),(-.95,.1,.82),(.1,.2,1.85)]
    for i,p in enumerate(pts): ball(p,.115,mat([MINT,AMBER,BLUE,MINT,VIOLET][i],.3,emit=1.2)); tube([(0,.15,1.02),p],.018,W(),smooth_curve=False)
    tree(-1.15,-.1,1,'#8f7bff');tree(1.2,-.15,.9,'#8f7bff');tree(-.85,-.7,.7,'#8f7bff')
def databases():
    terrain(seed=11,top='#ffd9b0',rock='#8a5f9e'); pad(acc=AMBER)
    def stack(x,y,r,n,c):
        for i in range(n):
            cyl((x,y,.15+i*.30),r,.25,mat(c,.32,coat=.6),bevel=.05); 
            if i<n-1: cyl((x,y,.30+i*.30),r*.9,.06,mat('#fff2dd',.3,emit=1.3),bevel=0)
        for i in range(n): ball((x+r*.45,y-r*.89,.16+i*.30),.028,mat(MINT,.3,emit=4))
    stack(-.42,.3,.46,5,AMBER);stack(.55,.1,.38,3,'#f59a4a');stack(1.05,-.45,.2,2,'#f6f5ff')
    tree(-1.2,.1);tree(-1.0,-.6,.8);tree(1.25,.35,.8)
def web():
    terrain(seed=14,top='#a4ead0',rock='#4c7fae'); pad(acc=MINT)
    e=empty((-.25,.3,.82),(math.radians(-8),0,math.radians(8)))
    box((0,0,0),(1.65,.12,1.15),W(),bevel=.05,parent=e); box((0,-.065,.46),(1.65,.03,.2),mat(MINT,.35,coat=.4),bevel=.01,parent=e)
    for i,c in enumerate(('#ffffff',AMBER,BLUE)): ball((-.70+i*.12,-.09,.46),.037,mat(c,.3),parent=e)
    box((-.38,-.075,-.02),(.66,.03,.55),mat(BLUE,.35,emit=.25),bevel=.02,parent=e)
    for i,w in enumerate((.62,.5,.62,.4)): box((.06+w/2,-.075,.20-i*.155),(w,.03,.07),mat('#c8cdf0',.5),bevel=.01,parent=e)
    p=empty((.98,-.22,.52),(math.radians(-8),0,math.radians(-16)))
    box((0,0,0),(.46,.09,.9),mat('#26335f',.3,coat=.6),bevel=.05,parent=p); box((0,-.05,.0),(.39,.02,.76),mat('#dff9ee',.3,emit=.7),bevel=.02,parent=p); box((0,-.066,.14),(.27,.02,.26),mat(MINT,.3),bevel=.01,parent=p); box((0,-.066,-.16),(.27,.02,.07),mat(VIOLET,.3),bevel=.01,parent=p)
    cyl((-.25,.33,.13),.10,.28,W()); tree(-1.25,-.05);tree(-.95,-.65,.8);tree(1.3,.35,.7)
def cloud():
    terrain(seed=17,top='#b9e0ff',rock='#5169ad'); pad(acc=BLUE)
    w=mat('#fbfbff',.55)
    for p,r in(((-.45,.25,1.45),.36),((0,.2,1.62),.47),((.46,.25,1.47),.34),((-.12,.1,1.36),.36),((.28,.1,1.36),.32),((-.72,.25,1.32),.22),((.76,.25,1.33),.21)): ball(p,r,w)
    for x in(-.35,0,.35): 
        for i in range(4): box((x,.15,.98-i*.14),(.045,.045,.07),mat('#8fd0ff',.3,emit=2.2),bevel=0)
    for (x,y,z,c) in((-.55,.05,.17,BLUE),(.02,.0,.17,MINT),(.60,.05,.17,VIOLET),(-.26,.06,.50,AMBER)):
        box((x,y,z),(.52,.36,.31),mat(c,.4,coat=.3),bevel=.025)
        for i in range(5): box((x-.18+i*.09,y-.185,z),(.025,.02,.22),mat(c,.5),bevel=0)
    tree(-1.25,.1);tree(1.25,.15,.9);tree(-1.0,-.6,.7)
def security():
    terrain(seed=20,top='#d9c6f7',rock='#5c4a9c'); pad(acc=VIOLET)
    prof=[(0,.95),(.28,.86),(.60,.78),(.60,.20),(.50,-.18),(.27,-.50),(0,-.70)]
    pts=prof+[(-x,z) for x,z in prof[-2:0:-1]]
    def shield(s,y0,y1,m):
        n=len(pts); v=[(x*s,y0,z*s) for x,z in pts]+[(x*s,y1,z*s) for x,z in pts]; f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
        o=mesh('sh',v,f,m,bevel=.035); o.location=(0,.2,.92); o.rotation_euler=(math.radians(-6),0,math.radians(8)); return o
    shield(1.0,-.10,.10,W()); shield(.84,-.155,-.05,mat(VIOLET,.32,coat=.6))
    e=empty((0,.2,.92),(math.radians(-6),0,math.radians(8))); box((0,-.19,-.03),(.36,.09,.30),mat('#fdf6e8',.35),bevel=.05,parent=e); tube([(-.11,-.19,.10),(-.11,-.19,.30),(0,-.19,.40),(.11,-.19,.30),(.11,-.19,.10)],.036,mat('#fdf6e8',.35),parent=e); ball((0,-.24,-.02),.042,mat(MINT,.3,emit=3),parent=e)
    cyl((0,.2,.12),.3,.24,W(),r2=.18)
    cyl((1.0,-.1,.33),.05,.66,W()); ball((1.0,-.1,.72),.09,mat(MINT,.3,emit=3)); ring((1.0,-.1,.72),.18,.015,mat(MINT,.3,emit=1.5)); 
    tree(-1.2,.1,1,'#8f7bff');tree(-1.0,-.6,.8);tree(1.2,.5,.7)
def embedded():
    terrain(seed=23,top='#a7e6c6',rock='#5b7a6e',rim='#f3efe2'); pad(acc=AMBER)
    e=empty((0,.25,.52),(math.radians(28),0,math.radians(10)))
    box((0,0,0),(1.25,1.25,.20),mat('#2b3a69',.35,coat=.5),bevel=.05,parent=e); box((0,0,.12),(.74,.74,.10),mat('#e9ecfb',.25,metal=.3,coat=.5),bevel=.03,parent=e); box((0,0,.18),(.34,.34,.03),mat(AMBER,.3,emit=1.4),bevel=.01,parent=e)
    g=mat('#f3c98a',.25,metal=.7)
    for s in range(4):
        q=empty((0,0,0),(0,0,s*math.pi/2),parent=e)
        for i in range(5): box((-.44+i*.22,-.72,-.02),(.10,.26,.06),g,bevel=.012,parent=q)
    cyl((0,.35,.12),.3,.3,W(),r2=.2)
    cyl((1.05,-.15,.36),.035,.72,W())
    for r in(.12,.21,.30): tube([(1.05+r*math.cos(a),-.15,.76+r*math.sin(a)) for a in [math.radians(d) for d in(20,45,70,90)]],.018,mat(MINT,.3,emit=2))
    ball((1.05,-.15,.76),.055,mat(MINT,.3,emit=3)); tree(-1.2,.1);tree(-1.0,-.6,.8);tree(1.25,.45,.7)
def career():
    terrain(seed=26,top='#b6e8d3',rock='#6f62b0'); pad(acc=MINT)
    cyl((-.1,.3,.62),.30,1.25,W(),r2=.2,bevel=.03)
    for i in(0,1): cyl((-.1,.3,.35+i*.45),.29-.036*i*1.6,.16,mat(BLUE,.35,coat=.5),r2=.27-.036*i*1.6,bevel=.01)
    cyl((-.1,.3,1.29),.30,.07,mat(BLUE,.35)); cyl((-.1,.3,1.43),.17,.22,mat('#ffe2b0',.2,emit=3),bevel=.01); cyl((-.1,.3,1.65),.26,.24,mat(VIOLET,.35,coat=.5),r2=.02,bevel=.01)
    cyl((.85,-.05,.42),.035,.84,mat('#7a63b5',.6))
    for z,s,c in((.70,1,MINT),(.48,-1,AMBER)): box((.85+s*.12,-.08,z),(.48,.06,.16),mat(c,.4),rot=(0,0,.12*s),bevel=.02)
    box((-.92,-.35,.10),(.30,.22,.16),mat('#f59a4a',.5),rot=(0,0,.4)); tree(-1.15,.25);tree(1.25,.3,.9);tree(.45,-.62,.6)
def city(night=False):
    global W_
    e='#ffdf9e' if night else '#dbe9ff'; em=3.4 if night else .25; dens=.62 if night else .9
    terrain(R=4.1,depth=2.3,seed=31,top='#9edbc6' if not night else '#4c8f8a',rock='#6a62b6',flat=.62,n=120)
    r=random.Random(12); cols=['#f5f5ff','#e3e5ff','#cfdcff','#d8ccff','#f5f5ff']; 
    if night: cols=['#5a69ad','#4d5a9c','#6a64b8','#47539a','#6473b8']
    P=[(-2.7,.5,.6,1.5),(-2.05,.95,.62,2.3),(-1.35,.35,.70,1.75),(-.75,1.05,.66,3.0),(0,.55,.86,3.9),(.8,1.1,.66,2.75),(1.35,.3,.68,2.2),(2.05,.85,.62,2.85),(2.7,.35,.58,1.45),(-1.9,-.35,.5,.95),(1.95,-.4,.5,1.05),(-.75,-.1,.46,1.15),(.85,-.25,.46,1.25)]
    for i,(x,y,w,h) in enumerate(P):
        c=mat(cols[i%5],.32,coat=.4); acc=[BLUE,VIOLET,MINT,AMBER][i%4]
        if i in(1,7):
            cyl((x,y,h/2),w*.52,h,c,bevel=.08)
            for k in range(int(h/.24)): ring((x,y,.2+k*.24),w*.522,.022,mat(e,.3,emit=em*.8))
            ball((x,y,h),w*.50,mat(acc,.25,coat=.8))
        else:
            box((x,y,h*.36),(w,w*.9,h*.72),c,bevel=.06); windows(x,y,0,w,w*.9,h*.70,e,em,i,dens=dens)
            box((x,y,h*.84),(w*.70,w*.62,h*.32),c,bevel=.05); windows(x,y,h*.70,w*.70,w*.62,h*.28,e,em,i+50,dens=dens)
            box((x,y,h*.725),(w*1.03,w*.93,.05),mat(acc,.3,emit=.9 if night else .25),bevel=.01)
            if i%2==0: cyl((x,y,h+.22),.02,.5,c,bevel=0,verts=12); ball((x,y,h+.5),.045,mat(acc,.3,emit=4))
    # central tower crown: the brand line
    tube([(-.32,.02,4.15),(-.02,.02,4.15),(.24,.02,4.42),(.46,.02,4.42)],.05,mat(BLUE,.3,emit=.8),smooth_curve=False); ball((.5,.02,4.42),.12,mat(MINT,.3,emit=4)); cyl((-.1,.3,4.05),.03,.3,mat(cols[0],.4),bevel=0)
    # elevated metro
    rail=[]
    for i in range(41):
        t=i/40; x=-4.6+9.2*t; y=-1.45-.45*math.cos((t-.5)*3.0); rail.append((x,y,.72+.10*math.sin(t*6.3)))
    tube(rail,.052,mat(BLUE,.3,emit=.7 if night else .2)); tube([(x,y+.16,z) for x,y,z in rail],.03,mat('#f5f5ff',.4))
    for i in range(6,36,5): x,y,z=rail[i]; cyl((x,y+.08,z/2-.04),.04,z,mat('#e8e9ff',.4),bevel=0,verts=20)
    for k in range(4):
        i=15+k*2; x,y,z=rail[i]; x2,y2,z2=rail[i+1]; a=math.atan2(y2-y,x2-x); o=empty((x,y+.08,z+.20),(0,0,a)); box((0,0,0),(.45,.24,.27),mat('#fbfbff',.28,coat=.7),bevel=.09,parent=o); box((0,-.115,.035),(.36,.025,.09),mat('#26335f' if not night else '#ffe6a8',.15,emit=0 if not night else 3),bevel=.01,parent=o); box((0,-.122,-.07),(.44,.02,.035),mat(MINT,.3,emit=1),bevel=0,parent=o)
    # holographic signs
    for x,y,z,w,h,c in((-1.35,-.12,1.75+.38,.62,.42,MINT),(1.35,-.15,2.2+.38,.62,.42,AMBER)):
        box((x,y,z),(w,.02,h),mat(c,.2,alpha=.35,emit=.9),bevel=.01)
        for q in range(3): box((x-.16+q*.16,y-.02,z-.1+[.05,.10,.075][q]),(.07,.02,[.12,.22,.17][q]),mat('#ffffff',.3,emit=2),bevel=0)
    # dome and trees
    ball((-3.15,-.35,.0),(.55,.5,.48),mat('#a8dcff',.15,coat=1,emit=.15 if not night else .9)); ring((-3.15,-.35,.02),.55,.04,mat('#f5f5ff',.4))
    for i in range(26):
        a=r.uniform(3.5,5.95); q=r.uniform(.78,.93); tree(4.1*q*math.cos(a),4.1*.62*q*math.sin(a),r.uniform(.7,1.25),'#4fcf9f' if not night else '#2f8f82')
    for x,y in((3.25,-.3),(3.45,.1),(-3.5,.35)): tree(x,y,1.3,'#4fcf9f' if not night else '#2f8f82')
    # small satellites islands with links
    for x,y,z,R,s in((-4.95,.4,1.3,.52,41),(4.95,.6,1.75,.60,42)):
        terrain(R=R,depth=.7,seed=s,loc=(x,y,z),n=48,top='#9edbc6' if not night else '#4c8f8a'); box((x,y,z+.30),(.26,.26,.6),mat(cols[0],.35),bevel=.03); windows(x,y,z,.26,.26,.55,e,em,s,dens=dens); tree(x+.27,y-.1,.7,'#4fcf9f' if not night else '#2f8f82',z)
def planet(c1,c2,ringc,seed,tilt=.35):
    reset(560,496,SAMPLES); world('#9fb4ff',.35)
    sun((math.radians(52),math.radians(-35),math.radians(-30)),3.4,'#fff3e2',.1); area((4,3,2),(0,0,0),3,420,'#a98cff')
    cam((0,-12,2.4),(0,0,0),ortho=3.7)
    m=bpy.data.materials.new('p'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.6
    tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(seed*3.1,seed,0); mp.inputs['Scale'].default_value=(1,1,1.7)
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.7; n.inputs['Detail'].default_value=5; n.inputs['Roughness'].default_value=.5
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.47; cr.color_ramp.elements[1].position=.53; cr.color_ramp.elements[0].color=hexc(c1); cr.color_ramp.elements[1].color=hexc(c2)
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.12
    l=nt.links.new; l(tc.outputs['Object'],mp.inputs[0]); l(mp.outputs[0],n.inputs[0]); l(n.outputs[0],cr.inputs[0]); l(cr.outputs[0],b.inputs['Base Color']); l(cr.outputs[0],bp.inputs['Height']); l(bp.outputs[0],b.inputs['Normal'])
    ball((0,0,0),1.12,m)
    ring((0,0,0),1.60,.035,mat(ringc,.35,emit=.5),rot=(tilt,.28,0)); ring((0,0,0),1.44,.018,mat('#f5f5ff',.4,emit=.3),rot=(tilt,.28,0))
    M=Euler((tilt,.28,0)).to_matrix(); p=M@Vector((1.60*math.cos(-1.0),1.60*math.sin(-1.0),0)); ball(p,.12,mat(MINT,.3,emit=2.5))
ISL=['programming','data','ai','databases','web','cloud','security','embedded','career']
PL={'data':('#2f63d8','#7fb2ff',BLUE,1),'software':('#c4405a','#ff9a8a','#ff8d8d',2),'cloud':('#0f7f73','#5fe0b4',MINT,3),'embedded':('#b8622a','#ffc487',AMBER,4),'network':('#5a3cc0','#b79cff',VIOLET,5)}
SAMPLES=110
if __name__=='__main__':
    T='--test' in sys.argv; A=[a for a in sys.argv[1:] if a[0]!='-']; SAMPLES=20 if T else 64
    for n in A or ISL+['city-day','city-night']+['planet-'+k for k in PL]:
        if n in ISL: scene(*((330,330) if T else (600,600)),20 if T else 64,target=(0,0,.10),ortho=3.9); globals()[n](); 
        elif n.startswith('city'): scene(*((900,560) if T else (1700,1056)),20 if T else 72,target=(0,0,1.15),ortho=11.2,night=n.endswith('night')); city(n.endswith('night'))
        else: planet(*PL[n[7:]])
        if T and n.startswith('planet'): bpy.context.scene.render.resolution_percentage=40
        render(OUT+f'/{n if not n in ISL else "island-"+n}.png')
