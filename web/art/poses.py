import sys; from mappy import *
def welcome():
    mappy(('happy','happy'),'grin',head=(0,math.radians(-7),math.radians(-6)),R=((.72,0,.05),(1.35,-.15,.0),(1.42,-.35,.95)),L=((-.72,0,0),(-1.15,-.15,-.35),(-.95,-.5,-.62)))
def thinking():
    mappy(('big','small'),'flat',head=(math.radians(-6),math.radians(9),math.radians(16)),R=((.72,0,-.05),(1.15,-.55,-.25),(.55,-1.12,.22)),L=((-.72,0,-.05),(-1.05,-.5,-.6),(-.35,-.85,-.5)))
def analyzing():
    mappy(('open','open'),'smile',head=(math.radians(5),0,math.radians(20)),body=(0,0,math.radians(10)),R=((.72,0,0),(1.25,-.6,-.2),(1.25,-1.25,.25)),L=((-.72,0,0),(-1.15,-.5,-.3),(-.72,-1.2,.02)),loc=(-.55,0,0))
    e=holo(1.32,.40,1.25,1.2,y=-1.75,rot=(0,0,math.radians(-14)))
    for i,(v,c) in enumerate(((.78,MINT),(.56,BLUE),(.44,VIOLET),(.28,AMBER))): box((-.41+i*.27,-.05,-.5+v/2),(.16,.04,v),mat(c,.3,emit=2.2),bevel=.02,parent=e)
def guiding():
    mappy(('open','open'),'smile',head=(0,math.radians(5),math.radians(24)),body=(0,math.radians(4),0),R=((.72,0,.0),(1.2,-.25,.1),(1.62,-.4,.42)),L=((-.72,0,0),(-1.15,-.1,-.4),(-.95,-.4,-.7)),point=1,loc=(-.22,0,0))
def celebrating():
    mappy(('happy','happy'),'grin',head=(math.radians(-9),0,0),R=((.72,0,.1),(1.35,-.05,.35),(1.3,-.25,1.35)),L=((-.72,0,.1),(-1.35,-.05,.35),(-1.3,-.25,1.35)))
    random.seed(4)
    for i in range(22):
        a=random.uniform(0,6.28); r=random.uniform(1.55,2.05); p=(r*math.cos(a)*.98,random.uniform(-.8,.6),.45+r*math.sin(a)*1.05); box(p,(.13,.03,.09),mat(random.choice([MINT,AMBER,BLUE,VIOLET]),.4,emit=.4),rot=[random.uniform(0,3) for _ in range(3)],bevel=.01)
def curious():
    mappy(('big','open'),'o',head=(math.radians(4),math.radians(-13),math.radians(-12)),R=((.72,0,-.05),(1.2,-.1,-.4),(1.1,-.55,-.45)),L=((-.72,0,-.05),(-1.2,-.1,-.4),(-1.1,-.55,-.45)))
def concerned():
    mappy(('sad','sad'),'flat',head=(math.radians(10),0,0),R=((.72,0,-.05),(1.05,-.4,-.55),(.28,-.95,-.5)),L=((-.72,0,-.05),(-1.05,-.4,-.55),(-.28,-.95,-.5)))
def loading():
    mappy(('dots','dots'),None,head=(0,0,0),R=((.72,0,-.05),(1.2,-.1,-.4),(1.0,-.45,-.7)),L=((-.72,0,-.05),(-1.2,-.1,-.4),(-1.0,-.45,-.7)))
if __name__=='__main__':
    test='--test' in sys.argv; names=[a for a in sys.argv[1:] if a[0]!='-'] or ['welcome','thinking','analyzing','guiding','celebrating','curious','concerned','loading']
    for n in names:
        studio(*((360,400,24) if test else (720,800,72))); globals()[n](); render(OUT+f'/mappy-{n}.png')
