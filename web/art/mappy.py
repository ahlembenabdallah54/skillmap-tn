from kit import *
def eye(kind,x,face,side):
    g=mat('#bff3ff',.3,emit=5); y=-1.0
    # face points on the visor surface: small depth correction toward the edges
    def P(px,pz): return (px,-1.062+.34*px*px+.30*pz*pz,pz)
    if kind=='open': return ball(P(x,.02),(.125,.05,.19),g,rot=(0,0,x*.55),parent=face)
    if kind=='big': return ball(P(x,.04),(.165,.05,.22),g,rot=(0,0,x*.55),parent=face)
    if kind=='small': return ball(P(x,.0),(.105,.05,.12),g,rot=(0,0,x*.55),parent=face)
    if kind=='happy': return tube([P(x+dx,-.04+.17*(1-(dx/.17)**2)) for dx in [i*.17/5 for i in range(-5,6)]],.047,g,parent=face)
    if kind=='down': return tube([P(x+dx,.10-.13*(1-(dx/.17)**2)) for dx in [i*.17/5 for i in range(-5,6)]],.043,g,parent=face)
    if kind=='sad':
        ball(P(x,-.03),(.115,.05,.15),g,rot=(0,0,x*.55),parent=face)
        return tube([P(x-side*.17,.29),P(x,.27),P(x+side*.15,.185)],.032,g,parent=face)
    if kind=='dots': return [ball(P(d,.02),r,g,parent=face) for d,r in((-.36,.085),(0,.125),(.36,.085))]
def mouth(kind,face):
    g=mat('#bff3ff',.3,emit=5)
    def P(px,pz): return (px,-1.062+.34*px*px+.30*pz*pz,pz)
    if kind=='smile': tube([P(dx,-.27+.07*(dx/.13)**2) for dx in [i*.13/4 for i in range(-4,5)]],.028,g,parent=face)
    if kind=='o': ring(P(0,-.27),.055,.022,g,rot=(math.pi/2,0,0),parent=face)
    if kind=='grin': tube([P(dx,-.29+.12*(dx/.19)**2) for dx in [i*.19/4 for i in range(-4,5)]],.036,g,parent=face)
    if kind=='flat': tube([P(-.08,-.27),P(0,-.245),P(.08,-.27)],.026,g,parent=face)
def mappy(eyes=('open','open'),smile='smile',head=(0,0,0),body=(0,0,0),L=((-.75,0,-.05),(-1.2,-.1,-.4),(-1.05,-.35,-.75)),R=((.75,0,-.05),(1.2,-.1,-.4),(1.05,-.35,-.75)),point=None,loc=(0,0,0),scale=1,rot=(0,0,0)):
    W=mat('#F7F8FF',.28,coat=.6); LAV=mat('#B7A4FF',.35,coat=.5); BL=mat(BLUE,.3,coat=.6); GL=mat('#101a38',.22,coat=.35); MT=mat(MINT,.3,emit=3.2)
    root=empty(loc,rot,scale); b=empty((0,0,0),body,parent=root)
    # body: a rounded gumdrop with a lavender belly band and a route badge
    superball((0,0,-.55),(.74,.62,.66),W,2.5,parent=b)
    superball((0,0,-.83),(.70,.585,.24),LAV,2.7,parent=b)
    tube([(-.27,-.615,-.42),(-.04,-.635,-.42),(.10,-.632,-.28),(.24,-.60,-.28)],.036,BL,smooth_curve=False,parent=b)
    ball((-.27,-.62,-.42),.062,BL,parent=b); ball((.26,-.60,-.28),.078,MT,parent=b)
    ring((0,0,.06),.40,.10,LAV,parent=b)
    # hover ring instead of legs
    cyl((0,0,-1.24),.30,.16,BL,r2=.42,parent=b); ring((0,0,-1.36),.27,.05,mat('#8fd8ff',.3,emit=4),parent=b)
    # head
    h=empty((0,0,.86),head,parent=b)
    superball((0,0,0),(1.12,.92,.84),W,2.75,parent=h)
    face=empty((0,.0,-.02),parent=h)
    superball((0,-.165,0),(.93,.835,.62),GL,2.8,parent=face)
    vis=superball((0,-.10,0),(1.0,.852,.70),LAV,2.8,parent=face)
    if eyes[0]=='dots': eye('dots',0,face,1)
    else: eye(eyes[0],-.37,face,-1); eye(eyes[1],.37,face,1)
    mouth(smile,face)
    for s in(-1,1):
        cyl((s*1.12,0,0),.33,.20,BL,rot=(0,math.pi/2,0),bevel=.06,parent=h); cyl((s*1.225,0,0),.19,.08,LAV,rot=(0,math.pi/2,0),bevel=.03,parent=h)
    # the antenna is bent like a metro line and ends with a mint stop
    cyl((-.10,0,.83),.17,.12,LAV,bevel=.04,parent=h)
    tube([(-.10,0,.84),(-.10,0,1.16),(.24,0,1.50),(.42,0,1.50)],.062,BL,smooth_curve=False,parent=h)
    for p in((-.10,0,1.16),(.24,0,1.50)): ball(p,.062,BL,parent=h)
    ball((.52,0,1.50),.165,MT,parent=h); ring((.52,0,1.50),.185,.04,W,rot=(math.pi/2,0,0),parent=h)
    for a,s in((L,-1),(R,1)):
        a=[Vector(p)+Vector((0,0,-.25)) for p in a]
        ball(a[0],.17,LAV,parent=b); tube(a,.115,W,parent=b,radii=[1,.95,1.1]); d=(a[2]-a[1]).normalized(); hnd=a[2]+d*.10
        ball(hnd,.205,BL,parent=b)
        side=Vector((-s,0,0)); up=Vector((0,0,1)) if abs(d.z)<.8 else Vector((0,-1,0))
        if point==s: tube([hnd,hnd+d*.26,hnd+d*.40],.08,BL,parent=b)
        else:
            ball(hnd+side*.15+up*.09+d*.05,.085,BL,parent=b)
    return root,b,h
def studio(w=720,h=800,samples=110):
    reset(w,h,samples); world('#dde5ff',.6)
    area((-4,-6,5),(0,0,.3),4,620,'#fff6ea'); area((5,-4,1.5),(0,0,.3),4,210,'#a8c4ff'); area((3.5,4,4),(0,0,.6),3,380,'#b79cff'); area((-4,3.5,1),(0,0,.2),3,260,'#7ff0c8')
    cam((0,-13.5,1.25),(0,0,.36),lens=92)
def holo(cx,cz,w,h,y=-1.35,rot=(0,0,0)):
    """Floating data panel."""
    e=empty((cx,y,cz),rot); box((0,0,0),(w,.03,h),mat('#5fa0ff',.2,alpha=.28,emit=.55),bevel=.012,parent=e)
    for z in(h/2,-h/2): box((0,-.02,z),(w,.03,.025),mat('#a9d2ff',.3,emit=3),bevel=0,parent=e)
    return e
